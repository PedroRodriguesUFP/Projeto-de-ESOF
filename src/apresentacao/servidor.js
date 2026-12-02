// Servidor HTTP: ficheiros da interface + API REST do assistente (/api/v1, ADR-0002).
// Só usa módulos nativos do Node.js.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { PerguntaInvalidaError } from '../dominio/erros.js';
import { loggerPadrao } from '../infra/Logger.js';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

// segurança: só estas pastas são públicas (nunca .env, logs/, .git/, package.json...)
const PASTAS_PUBLICAS = ['/public/', '/src/', '/data/'];
const LIMITE_CORPO_BYTES = 2048;
const JANELA_MS = 60_000;

class ErroHttp extends Error {
  constructor(estado, mensagem) {
    super(mensagem);
    this.estado = estado;
  }
}

function enviarJSON(res, estado, dados) {
  res.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(dados));
}

async function lerCorpoJSON(req) {
  const partes = [];
  let tamanho = 0;
  for await (const parte of req) {
    tamanho += parte.length;
    if (tamanho > LIMITE_CORPO_BYTES) throw new ErroHttp(413, 'Pedido demasiado grande.');
    partes.push(parte);
  }
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf-8') || '{}');
  } catch {
    throw new ErroHttp(400, 'O corpo do pedido tem de ser JSON válido.');
  }
}

// limite simples de perguntas por IP, para não gastar a chave da IA sem controlo
function criarLimitador(maximo) {
  const pedidos = new Map();
  return (ip) => {
    const agora = Date.now();
    if (pedidos.size > 1000) pedidos.clear(); // evita crescer sem fim
    const atual = pedidos.get(ip);
    if (!atual || agora - atual.inicio > JANELA_MS) {
      pedidos.set(ip, { inicio: agora, contagem: 1 });
      return true;
    }
    atual.contagem++;
    return atual.contagem <= maximo;
  };
}

/**
 * @param {{ raiz: string, assistente, logger?, limitePorMinuto? }} opcoes
 *   assistente: { estado(), perguntar({ pergunta, idAnonimo }) } (AssistenteService)
 */
export function criarServidor({ raiz, assistente, logger = loggerPadrao, limitePorMinuto = 10 }) {
  const raizComSep = raiz.endsWith(sep) ? raiz : raiz + sep;
  const podePerguntar = criarLimitador(limitePorMinuto);

  async function tratarApi(req, res, pathname) {
    if (pathname === '/api/v1/assistente/estado' && req.method === 'GET') {
      return enviarJSON(res, 200, assistente.estado());
    }
    if (pathname === '/api/v1/assistente' && req.method === 'POST') {
      if (!podePerguntar(req.socket.remoteAddress)) {
        throw new ErroHttp(429, 'Demasiadas perguntas seguidas. Espera um minuto.');
      }
      const corpo = await lerCorpoJSON(req);
      const resposta = await assistente.perguntar({ pergunta: corpo.pergunta, idAnonimo: corpo.idAnonimo });
      return enviarJSON(res, 200, resposta.toJSON ? resposta.toJSON() : resposta);
    }
    throw new ErroHttp(404, 'Recurso da API não encontrado.');
  }

  async function servirFicheiro(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new ErroHttp(405, 'Método não permitido.');
    const pedido = pathname === '/' ? '/public/index.html' : pathname;
    const escondido = pedido.split('/').some((parte) => parte.startsWith('.'));
    if (escondido || !PASTAS_PUBLICAS.some((p) => pedido.startsWith(p))) throw new ErroHttp(404, 'Não encontrado');

    const caminho = resolve(raiz, `.${pedido}`);
    if (!caminho.startsWith(raizComSep)) throw new ErroHttp(403, 'Proibido');
    const info = await stat(caminho).catch(() => null);
    if (!info?.isFile()) throw new ErroHttp(404, 'Não encontrado');

    const conteudo = await readFile(caminho);
    res.writeHead(200, {
      'content-type': TIPOS[extname(caminho)] || 'application/octet-stream',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : conteudo);
  }

  return createServer(async (req, res) => {
    let pathname = '/';
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname.startsWith('/api/')) await tratarApi(req, res, pathname);
      else await servirFicheiro(req, res, pathname);
    } catch (erro) {
      const api = pathname.startsWith('/api/');
      let estado = 500;
      let mensagem = 'Erro interno do servidor.';
      if (erro instanceof ErroHttp) [estado, mensagem] = [erro.estado, erro.message];
      else if (erro instanceof PerguntaInvalidaError) [estado, mensagem] = [400, erro.message];
      else if (erro instanceof URIError) [estado, mensagem] = [400, 'Endereço inválido.'];
      else logger.error('ERRO_SERVIDOR', { caminho: pathname, erro: erro.message });

      if (res.headersSent) return res.end();
      if (api) return enviarJSON(res, estado, { erro: mensagem });
      res.writeHead(estado, { 'content-type': 'text/plain; charset=utf-8' });
      res.end(mensagem);
    }
  });
}
