// US-04 / US-05 / RNF01: progresso da caça guardado no dispositivo (sobrevive a recarregar a página).
// Mesma interface do ProgressoRepositoryMemoria, por isso os serviços não mudam (ADR-0002).
import { ProgressoCaca } from '../dominio/ProgressoCaca.js';

const PREFIXO = 'mnsr.progresso.';

export class ProgressoRepositoryLocal {
  /** @param {Storage} armazenamento localStorage no browser, ArmazenamentoMemoria nos testes */
  constructor(armazenamento) {
    this.armazenamento = armazenamento;
  }

  async obter(idAnonimo) {
    const texto = this.armazenamento.getItem(PREFIXO + idAnonimo);
    return texto ? ProgressoCaca.fromJSON(JSON.parse(texto)) : null;
  }

  async guardar(progresso) {
    this.armazenamento.setItem(PREFIXO + progresso.idAnonimo, JSON.stringify(progresso.toJSON()));
  }

  async apagar(idAnonimo) {
    this.armazenamento.removeItem(PREFIXO + idAnonimo);
  }

  async listarPorSincronizar() {
    const pendentes = [];
    for (let i = 0; i < this.armazenamento.length; i++) {
      const chave = this.armazenamento.key(i);
      if (!chave?.startsWith(PREFIXO)) continue;
      let dados;
      try {
        dados = JSON.parse(this.armazenamento.getItem(chave));
      } catch {
        continue; // entrada estragada no localStorage: ignora-a em vez de parar a sincronização
      }
      if (dados && !dados.sincronizado) pendentes.push(ProgressoCaca.fromJSON(dados));
    }
    return pendentes;
  }
}
