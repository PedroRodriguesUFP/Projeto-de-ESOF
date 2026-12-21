// US-06: resposta do assistente, sempre ligada às obras do acervo que a fundamentam (RNF04).

export const ModoResposta = Object.freeze({
  IA: 'IA', // texto escrito pelo modelo de IA, a partir das fichas do catálogo
  CATALOGO: 'CATALOGO', // texto tirado diretamente do catálogo (sem IA ou se a IA falhar)
});

export class RespostaAssistente {
  constructor({ texto, modo, dentroDoDominio = true, obrasCitadas = [], sugestoes = [], modelo = null }) {
    this.texto = texto;
    this.modo = modo;
    this.dentroDoDominio = dentroDoDominio; // false = pergunta fora do museu, foi recusada
    this.obrasCitadas = obrasCitadas; // objetos Obra que suportam a resposta
    this.sugestoes = sugestoes; // perguntas sugeridas quando a pergunta é recusada
    this.modelo = modelo; // modelo de IA usado (null no modo catálogo)
  }

  get geradaPorIA() {
    return this.modo === ModoResposta.IA;
  }

  get idsObrasCitadas() {
    return this.obrasCitadas.map((o) => o.id);
  }

  toJSON() {
    return {
      texto: this.texto,
      modo: this.modo,
      geradaPorIA: this.geradaPorIA,
      dentroDoDominio: this.dentroDoDominio,
      obrasCitadas: this.obrasCitadas.map((o) => ({ id: o.id, titulo: o.titulo })),
      sugestoes: this.sugestoes,
      modelo: this.modelo,
    };
  }
}
