import { loggerPadrao } from '../infra/Logger.js';

// mesmas pistas no envio e no dispositivo? (a ordem não interessa)
function mesmasPistas(a, b) {
  return a.pistas.size === b.pistas.size && [...a.pistas].every((c) => b.pistas.has(c));
}

export class SincronizacaoService {
  /**
   * @param {{ progressoRepository, remoto: { enviarProgresso: (dados) => Promise<void> }, logger? }} deps
   */
  constructor({ progressoRepository, remoto, logger = loggerPadrao }) {
    this.progressos = progressoRepository;
    this.remoto = remoto;
    this.logger = logger;
    this.emCurso = null; // promessa da sincronização a decorrer (só uma de cada vez)
    this.repetir = false; // houve um pedido novo enquanto se enviava
  }

  /**
   * Envia o progresso pendente. Se a rede falhar, mantém-no pendente e não lança erro.
   * Chamadas seguidas não se atropelam: esperam pela que está a correr e, se entretanto
   * houve pistas novas, é feita mais uma volta no fim.
   */
  sincronizar() {
    if (this.emCurso) {
      this.repetir = true;
      return this.emCurso;
    }
    this.emCurso = this._enviarTudo().finally(() => {
      this.emCurso = null;
    });
    return this.emCurso;
  }

  async _enviarTudo() {
    const total = { enviados: 0, falhados: 0 };
    do {
      this.repetir = false;
      const volta = await this._enviarPendentes();
      total.enviados += volta.enviados;
      total.falhados += volta.falhados;
    } while (this.repetir && total.falhados === 0);
    return total;
  }

  async _enviarPendentes() {
    const pendentes = await this.progressos.listarPorSincronizar();
    let enviados = 0;
    let falhados = 0;
    for (const progresso of pendentes) {
      try {
        await this.remoto.enviarProgresso(progresso.toJSON());
        // durante o envio pode ter sido lida outra pista: só marca como enviado
        // se o que está no dispositivo é igual ao que foi enviado (nunca apaga pistas novas)
        const atual = await this.progressos.obter(progresso.idAnonimo);
        if (atual && mesmasPistas(atual, progresso)) {
          atual.marcarSincronizado();
          await this.progressos.guardar(atual);
        } else {
          this.repetir = true;
        }
        enviados++;
        this.logger.info('PROGRESSO_SINCRONIZADO', { idAnonimo: progresso.idAnonimo });
      } catch (erro) {
        falhados++; // sem rede: tenta outra vez mais tarde
        this.logger.warn('SINCRONIZACAO_ADIADA_OFFLINE', {
          idAnonimo: progresso.idAnonimo,
          motivo: erro.message,
        });
      }
    }
    return { enviados, falhados };
  }
}
