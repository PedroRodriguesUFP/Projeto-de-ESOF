// US-06: registo simples de tudo o que é perguntado ao assistente (pedido do docente).
// Uma linha JSON por pergunta (formato JSON Lines), fácil de ler, filtrar e analisar.
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class RegistoPerguntasFicheiro {
  constructor(caminho) {
    this.caminho = caminho;
  }

  async registar(entrada) {
    await mkdir(dirname(this.caminho), { recursive: true });
    await appendFile(this.caminho, `${JSON.stringify(entrada)}\n`, 'utf-8');
  }

  /** Lê todas as entradas; linhas estragadas são ignoradas. */
  async ler() {
    let conteudo;
    try {
      conteudo = await readFile(this.caminho, 'utf-8');
    } catch (erro) {
      if (erro.code === 'ENOENT') return []; // ainda ninguém perguntou nada
      throw erro;
    }
    const entradas = [];
    for (const linha of conteudo.split('\n')) {
      if (!linha.trim()) continue;
      try {
        entradas.push(JSON.parse(linha));
      } catch {
        // linha incompleta (ex.: servidor desligado a meio): ignora
      }
    }
    return entradas;
  }
}
