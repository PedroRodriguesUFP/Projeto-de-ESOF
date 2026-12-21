// US-02 / RNF01: guarda o último roteiro no dispositivo para o consultar sem rede (ADR-0001).
import { Roteiro } from '../dominio/Roteiro.js';
import { Obra } from '../dominio/Obra.js';

const CHAVE = 'mnsr.ultimoRoteiro';

export class RoteiroRepositoryLocal {
  /** @param {Storage} armazenamento localStorage no browser, ArmazenamentoMemoria nos testes */
  constructor(armazenamento) {
    this.armazenamento = armazenamento;
  }

  async guardar(roteiro, agora = new Date()) {
    const dados = {
      guardadoEm: agora.toISOString(),
      minutosDisponiveis: roteiro.minutosDisponiveis,
      obras: roteiro.paragens.map((p) => ({ ...p.obra })), // a ordem das paragens é a ordem do array
    };
    this.armazenamento.setItem(CHAVE, JSON.stringify(dados));
  }

  /** Devolve { roteiro, guardadoEm } ou null se não houver roteiro guardado (ou estiver estragado). */
  async obterUltimo() {
    const texto = this.armazenamento.getItem(CHAVE);
    if (!texto) return null;
    try {
      const dados = JSON.parse(texto);
      const roteiro = new Roteiro(dados.minutosDisponiveis);
      dados.obras.forEach((o) => roteiro.adicionarParagem(new Obra(o)));
      return { roteiro, guardadoEm: dados.guardadoEm };
    } catch {
      return null; // dados antigos ou corrompidos: é como se não houvesse roteiro
    }
  }
}
