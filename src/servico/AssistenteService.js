// US-06 / RNF04: assistente que só responde com base nas fichas do acervo (ver ADR-0003).
import { RespostaAssistente, ModoResposta } from '../dominio/RespostaAssistente.js';
import { PerguntaInvalidaError } from '../dominio/erros.js';
import { loggerPadrao, limparDadosPessoais } from '../infra/Logger.js';

export const MAX_CARACTERES_PERGUNTA = 500;
const MAX_CARACTERES_RESPOSTA_NO_REGISTO = 300;

export const MENSAGEM_RECUSA =
  'Só consigo responder a perguntas sobre as obras do Museu Nacional Soares dos Reis. Experimenta uma destas perguntas:';

// palavras que não ajudam a encontrar a obra (já sem acentos)
const PALAVRAS_IGNORADAS = new Set(
  ('o a os as um uma uns umas de do da dos das e em no na nos nas ao aos por para com sem sobre que quem qual quais ' +
    'quando onde como porque se me te lhe eu tu ele ela isto isso este esta esse essa deste desta neste nesta foi era ' +
    'sao ha tem tens existe existem fala diz conta explica sabes podes pode mais muito muita obra obras museu quadro ' +
    'pintura pinturas escultura esculturas quadros pintou fez feito feita autor autora ano quero saber')
    .split(' '),
);

// palavras que mostram que a pergunta é sobre o museu, mesmo sem nomear uma obra
const PALAVRAS_DO_MUSEU = new Set(
  'museu obra obras acervo pintura pinturas pintor pintora escultura esculturas escultor quadro quadros arte artista artistas sala salas galeria exposicao'
    .split(' '),
);

/** Minúsculas e sem acentos, para comparar "Pousão" com "pousao". */
export function normalizar(texto) {
  return String(texto ?? '')
    .toLocaleLowerCase('pt-PT')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function palavras(texto) {
  return normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean);
}

// "desterro" e "desterrado" contam como a mesma palavra (6 primeiras letras iguais)
function coincide(palavraPergunta, palavraFicha) {
  if (palavraPergunta === palavraFicha) return true;
  return palavraPergunta.length >= 6 && palavraFicha.length >= 6 && palavraPergunta.slice(0, 6) === palavraFicha.slice(0, 6);
}

/**
 * Pesquisa simples por palavras: o título vale 3, o autor 2 e o resto da ficha 1.
 * Devolve as obras com pontos, da mais relevante para a menos relevante.
 */
export function encontrarObrasRelevantes(pergunta, obras) {
  const termos = [...new Set(palavras(pergunta))].filter((p) => p.length >= 3 && !PALAVRAS_IGNORADAS.has(p));
  if (termos.length === 0) return [];

  const resultado = [];
  for (const obra of obras) {
    const campos = [
      { peso: 3, palavras: palavras(obra.titulo) },
      { peso: 2, palavras: palavras(obra.autor) },
      { peso: 1, palavras: palavras(`${obra.ano} ${obra.tecnica} ${obra.descricao}`) },
    ];
    let pontos = 0;
    for (const termo of termos) {
      const pesos = campos.filter((c) => c.palavras.some((p) => coincide(termo, p))).map((c) => c.peso);
      pontos += pesos.length ? Math.max(...pesos) : 0;
    }
    if (pontos > 0) resultado.push({ obra, pontos });
  }
  return resultado.sort((a, b) => b.pontos - a.pontos || a.obra.id.localeCompare(b.obra.id));
}

function falaDoMuseu(pergunta) {
  return palavras(pergunta).some((p) => PALAVRAS_DO_MUSEU.has(p));
}

function fichaCurta(obra) {
  const ano = obra.ano ? `, ${obra.ano}` : '';
  const tecnica = obra.tecnica ? ` (${obra.tecnica})` : '';
  return `«${obra.titulo}» — ${obra.autor}${ano}${tecnica}. ${obra.descricao}`;
}

/** Texto com as fichas do catálogo que vai para a IA como única fonte de informação. */
export function formatarFichas(obras) {
  return obras
    .map((o) => `[${o.id}] «${o.titulo}» | Autor: ${o.autor} | Ano: ${o.ano || '—'} | Técnica: ${o.tecnica || '—'} | Descrição: ${o.descricao}`)
    .join('\n');
}

function validarPergunta(pergunta) {
  if (typeof pergunta !== 'string' || !pergunta.trim()) {
    throw new PerguntaInvalidaError('Escreve uma pergunta.');
  }
  const texto = pergunta.trim();
  if (texto.length > MAX_CARACTERES_PERGUNTA) {
    throw new PerguntaInvalidaError(`A pergunta é demasiado longa (máximo ${MAX_CARACTERES_PERGUNTA} caracteres).`);
  }
  return texto;
}

export class AssistenteService {
  /**
   * @param {{ obraRepository, gateway?, registo?, logger? }} deps interfaces injetadas (ADR-0002)
   *   gateway: { modelo, responder({ pergunta, fichas }) } — null = modo catálogo, sem IA
   *   registo: { registar(entrada) } — guarda cada pergunta feita (pedido do docente)
   */
  constructor({ obraRepository, gateway = null, registo = null, logger = loggerPadrao }) {
    this.obras = obraRepository;
    this.gateway = gateway;
    this.registo = registo;
    this.logger = logger;
  }

  estado() {
    return { iaAtiva: Boolean(this.gateway), modelo: this.gateway?.modelo ?? null };
  }

  async perguntar({ pergunta, idAnonimo } = {}) {
    const texto = validarPergunta(pergunta);
    const inicio = performance.now();
    const obras = await this.obras.listarObras();

    let resposta = null;
    let erroIA = null;
    if (this.gateway) {
      try {
        resposta = await this._responderComIA(texto, obras);
      } catch (erro) {
        // sem rede, sem saldo ou resposta inválida: cai para o catálogo em vez de falhar
        erroIA = erro.message;
        this.logger.warn('ASSISTENTE_IA_FALHOU', { motivo: erro.message });
      }
    }
    if (!resposta) resposta = this._responderComCatalogo(texto, obras);

    const duracaoMs = Number((performance.now() - inicio).toFixed(2));
    this.logger.info('PERGUNTA_ASSISTENTE', {
      idAnonimo,
      modo: resposta.modo,
      dentroDoDominio: resposta.dentroDoDominio,
      duracaoMs,
    });
    await this._registar({ idAnonimo, texto, resposta, duracaoMs, erroIA });
    return resposta;
  }

  async _responderComIA(pergunta, obras) {
    const r = await this.gateway.responder({ pergunta, fichas: formatarFichas(obras) });
    if (!r.dentroDoDominio) return this._recusar(obras, ModoResposta.IA, r.modelo);

    const texto = String(r.texto ?? '').trim();
    if (!texto) throw new Error('A IA devolveu uma resposta vazia');

    // OA11: não confiar cegamente na IA — só aceitamos IDs de obras que existem no catálogo
    const ids = Array.isArray(r.obrasCitadas) ? r.obrasCitadas : [];
    const citadas = obras.filter((o) => ids.includes(o.id));
    // RNF04: uma resposta que não se apoia em nenhuma ficha do acervo não é mostrada
    if (citadas.length === 0) {
      this.logger.warn('IA_SEM_FONTES_NO_ACERVO', { obrasCitadas: ids.slice(0, 5) });
      return this._responderComCatalogo(pergunta, obras);
    }
    return new RespostaAssistente({ texto, modo: ModoResposta.IA, obrasCitadas: citadas, modelo: r.modelo });
  }

  _responderComCatalogo(pergunta, obras) {
    const relevantes = encontrarObrasRelevantes(pergunta, obras);
    if (relevantes.length > 0) {
      const empatadas = relevantes.filter((r) => r.pontos === relevantes[0].pontos).map((r) => r.obra);
      if (empatadas.length > 2) {
        // ex.: "obras de Henrique Pousão" — lista os títulos em vez de despejar todas as fichas
        const lista = empatadas.map((o) => `«${o.titulo}» (${o.autor}${o.ano ? `, ${o.ano}` : ''})`).join('; ');
        return new RespostaAssistente({
          texto: `Encontrei estas obras no acervo: ${lista}. Pergunta-me por uma delas para saberes mais.`,
          modo: ModoResposta.CATALOGO,
          obrasCitadas: empatadas,
        });
      }
      const escolhidas = relevantes.slice(0, 2).map((r) => r.obra);
      return new RespostaAssistente({
        texto: escolhidas.map(fichaCurta).join('\n\n'),
        modo: ModoResposta.CATALOGO,
        obrasCitadas: escolhidas,
      });
    }
    if (falaDoMuseu(pergunta)) {
      const titulos = obras.map((o) => `«${o.titulo}»`).join(', ');
      return new RespostaAssistente({
        texto: `O acervo desta demonstração tem ${obras.length} obras: ${titulos}. Pergunta-me por uma delas!`,
        modo: ModoResposta.CATALOGO,
      });
    }
    return this._recusar(obras, ModoResposta.CATALOGO);
  }

  // US-06: fora do domínio do museu → recusa educada com sugestões de perguntas
  _recusar(obras, modo, modelo = null) {
    const sugestoes = obras.slice(0, 3).map((o) => `Quem fez «${o.titulo}»?`);
    return new RespostaAssistente({ texto: MENSAGEM_RECUSA, modo, dentroDoDominio: false, sugestoes, modelo });
  }

  async _registar({ idAnonimo, texto, resposta, duracaoMs, erroIA }) {
    if (!this.registo) return;
    const entrada = {
      data: new Date().toISOString(),
      visitante: typeof idAnonimo === 'string' && idAnonimo ? `anon-${idAnonimo.slice(0, 8)}` : 'anonimo',
      pergunta: limparDadosPessoais(texto),
      modo: resposta.modo,
      modelo: resposta.modelo,
      dentroDoDominio: resposta.dentroDoDominio,
      obrasCitadas: resposta.idsObrasCitadas,
      resposta: limparDadosPessoais(resposta.texto).slice(0, MAX_CARACTERES_RESPOSTA_NO_REGISTO),
      duracaoMs,
      erroIA,
    };
    try {
      await this.registo.registar(entrada);
    } catch (erro) {
      // um problema no ficheiro de registo não deve impedir o visitante de ter resposta
      this.logger.error('REGISTO_IA_FALHOU', { motivo: erro.message });
    }
  }
}
