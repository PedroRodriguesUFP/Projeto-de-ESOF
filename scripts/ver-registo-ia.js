// US-06: mostra as últimas perguntas feitas ao assistente. Uso: npm run ia:registo [-- 50]
import { join } from 'node:path';
import { RegistoPerguntasFicheiro } from '../src/infra/RegistoPerguntasIA.js';

const caminho = process.env.IA_REGISTO || join(process.cwd(), 'logs', 'assistente-ia.log');
const quantas = Number(process.argv[2]) || 20;

const entradas = await new RegistoPerguntasFicheiro(caminho).ler();
if (entradas.length === 0) {
  console.log(`Ainda não há perguntas registadas em ${caminho}.`);
} else {
  console.log(`${entradas.length} pergunta(s) em ${caminho}. Últimas ${Math.min(quantas, entradas.length)}:`);
  console.table(
    entradas.slice(-quantas).map((e) => ({
      data: e.data?.replace('T', ' ').slice(0, 19),
      visitante: e.visitante,
      pergunta: e.pergunta?.slice(0, 60),
      modo: e.modo,
      noMuseu: e.dentroDoDominio,
      obras: (e.obrasCitadas ?? []).join(','),
      ms: e.duracaoMs,
      erroIA: e.erroIA ? e.erroIA.slice(0, 40) : '',
    })),
  );
  const comIA = entradas.filter((e) => e.modo === 'IA').length;
  const recusadas = entradas.filter((e) => e.dentroDoDominio === false).length;
  const falhas = entradas.filter((e) => e.erroIA).length;
  console.log(`Resumo: ${comIA} com IA, ${entradas.length - comIA} pelo catálogo, ${recusadas} fora do museu, ${falhas} falhas da IA.`);
}
