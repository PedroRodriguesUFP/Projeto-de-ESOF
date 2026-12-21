// Erros de domínio: permitem à interface mostrar mensagens claras (sem depender de texto).

export class TempoInsuficienteError extends Error {
  constructor(minutosPedidos, minutosMinimos) {
    super(`Tempo insuficiente: ${minutosPedidos} min. Mínimo sugerido: ${minutosMinimos} min.`);
    this.name = 'TempoInsuficienteError';
    this.minutosMinimos = minutosMinimos; // usado pela UI para sugerir o ajuste
  }
}

export class ObrasInsuficientesError extends Error {
  constructor(disponiveis, necessarias) {
    super(`Só há ${disponiveis} obras disponíveis; são necessárias ${necessarias}.`);
    this.name = 'ObrasInsuficientesError';
  }
}

export class QRInvalidoError extends Error {
  constructor(codigo) {
    super(`QR não reconhecido: ${codigo}`);
    this.name = 'QRInvalidoError';
  }
}

// dados recebidos pela API com formato errado (o servidor responde com HTTP 400)
export class DadosInvalidosError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'DadosInvalidosError';
  }
}

// US-06: pergunta vazia ou demasiado longa (o servidor responde com HTTP 400)
export class PerguntaInvalidaError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'PerguntaInvalidaError';
  }
}
