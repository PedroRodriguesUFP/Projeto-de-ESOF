import { Roteiro } from '../dominio/Roteiro.js';
import { TempoInsuficienteError, ObrasInsuficientesError, DadosInvalidosError } from '../dominio/erros.js';
import { loggerPadrao } from '../infra/Logger.js';
import { ESTRATEGIAS_PADRAO } from './estrategias/EstrategiasRoteiro.js';

export const MIN_OBRAS = 5; // US01: roteiros com 5 a 7 obras
export const MAX_OBRAS = 7;

export class RoteiroService {
  /**
   * @param {{ listarObrasDisponiveis: () => Promise<Array> }} obraRepository
   * @param {{ info: Function, warn: Function, medirTempo: Function }} [logger]
   * @param {Array<{ id: string, nome: string, ordenar: (obras: Array) => Array }>} [estrategias] padrão Strategy (ADR-0004)
   */
  constructor(obraRepository, logger = loggerPadrao, estrategias = ESTRATEGIAS_PADRAO) {
    this.obras = obraRepository;
    this.logger = logger;
    this.estrategias = new Map(estrategias.map((e) => [e.id, e]));
  }

  /** Lista das estratégias disponíveis, para a interface mostrar as opções. */
  tiposDeRoteiro() {
    return [...this.estrategias.values()].map(({ id, nome }) => ({ id, nome }));
  }

  async gerarRoteiro(minutos, tipo = 'mais-obras') {
    const estrategia = this.estrategias.get(tipo);
    if (!estrategia) throw new DadosInvalidosError(`Tipo de roteiro desconhecido: ${tipo}`);
    return this.logger.medirTempo(
      'ROTEIRO_GERADO',
      async () => {
        const disponiveis = await this.obras.listarObrasDisponiveis();
        if (disponiveis.length < MIN_OBRAS) {
          throw new ObrasInsuficientesError(disponiveis.length, MIN_OBRAS);
        }

        // a estratégia escolhida decide que obras entram primeiro
        const candidatas = estrategia.ordenar(disponiveis);

        const escolhidas = [];
        let total = 0;
        for (const obra of candidatas) {
          if (escolhidas.length === MAX_OBRAS) break;
          if (total + obra.minutosVisita <= minutos) {
            escolhidas.push(obra);
            total += obra.minutosVisita;
          }
        }

        if (escolhidas.length < MIN_OBRAS) {
          // o mínimo sugerido usa sempre as obras mais curtas (é o menor tempo possível)
          const minimo = [...disponiveis].sort((a, b) => a.minutosVisita - b.minutosVisita).slice(0, MIN_OBRAS).reduce((s, o) => s + o.minutosVisita, 0);
          throw new TempoInsuficienteError(minutos, minimo);
        }

        // Percurso coerente: por piso e depois por sala, para evitar voltas desnecessárias.
        escolhidas.sort(
          (a, b) => a.piso - b.piso || a.salaId.localeCompare(b.salaId) || a.id.localeCompare(b.id),
        );

        const roteiro = new Roteiro(minutos);
        escolhidas.forEach((obra) => roteiro.adicionarParagem(obra));
        return roteiro;
      },
      { minutosPedidos: minutos, tipo },
    );
  }
}