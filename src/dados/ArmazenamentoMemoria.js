// Imita a interface do localStorage do browser (getItem, setItem, removeItem, key, length).
// Usado nos testes em Node.js e como recurso se o browser bloquear o localStorage (ex.: modo privado).
export class ArmazenamentoMemoria {
  constructor() {
    this.dados = new Map();
  }

  get length() {
    return this.dados.size;
  }

  key(indice) {
    return [...this.dados.keys()][indice] ?? null;
  }

  getItem(chave) {
    return this.dados.has(chave) ? this.dados.get(chave) : null;
  }

  setItem(chave, valor) {
    this.dados.set(chave, String(valor));
  }

  removeItem(chave) {
    this.dados.delete(chave);
  }
}
