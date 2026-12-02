// US-02 / US-04: o servidor recebe o progresso que ficou pendente no telemóvel (sincronização).
// RNF03: só aceita um identificador anónimo e códigos de pistas — nenhum dado pessoal.
import { ProgressoCaca } from '../dominio/ProgressoCaca.js';
import { DadosInvalidosError } from '../dominio/erros.js';
import { loggerPadrao } from '../infra/Logger.js';

const ID_VALIDO = /^[\w-]{8,64}$/;
const CODIGO_VALIDO = /^[\w-]{1,20}$/;
const MAX_PISTAS = 50;

function validar(dados) {
  if (!dados || typeof dados.idAnonimo !== 'string' || !ID_VALIDO.test(dados.idAnonimo)) {
    throw new DadosInvalidosError('idAnonimo inválido.');
  }
  if (!Array.isArray(dados.pistas) || dados.pistas.length > MAX_PISTAS || !dados.pistas.every((c) => typeof c === 'string' && CODIGO_VALIDO.test(c))) {
    throw new DadosInvalidosError('pistas inválidas.');
  }
  if (!Number.isInteger(dados.totalPistas) || dados.totalPistas < 0 || dados.totalPistas > MAX_PISTAS) {
    throw new DadosInvalidosError('totalPistas inválido.');
  }
}

export class ProgressoServidorService {
  /** @param {{ progressoRepository, logger? }} deps repositório do lado do servidor (injetado) */
  constructor({ progressoRepository, logger = loggerPadrao }) {
    this.progressos = progressoRepository;
    this.logger = logger;
  }

  async receber(dados) {
    validar(dados);
    // ADR-0001 (conflitos): junta as pistas já conhecidas com as novas — nunca se perde progresso
    const existente = await this.progressos.obter(dados.idAnonimo);
    const pistas = new Set([...(existente?.pistas ?? []), ...dados.pistas]);
    const progresso = new ProgressoCaca({
      idAnonimo: dados.idAnonimo,
      totalPistas: Math.max(dados.totalPistas, existente?.totalPistas ?? 0),
      pistas: [...pistas],
      sincronizado: true,
    });
    await this.progressos.guardar(progresso);
    this.logger.info('PROGRESSO_RECEBIDO', { idAnonimo: dados.idAnonimo, pistasConcluidas: progresso.pistasConcluidas });
    return progresso;
  }
}
