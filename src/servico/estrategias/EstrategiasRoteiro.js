// Padrão Strategy (ADR-0004): cada estratégia decide só a PRIORIDADE das obras.
// O RoteiroService faz o resto (tempo, 5 a 7 obras, ordem por piso), por isso uma
// estratégia nova não obriga a mexer no serviço (princípio aberto/fechado).

// obras mais curtas primeiro: cabem mais paragens no tempo disponível
const porDuracao = (a, b) => a.minutosVisita - b.minutosVisita || a.id.localeCompare(b.id);

/** "Mais obras": o máximo de paragens no tempo escolhido (comportamento original da US-01). */
export const estrategiaMaisObras = {
  id: 'mais-obras',
  nome: 'Mais obras',
  ordenar: (obras) => [...obras].sort(porDuracao),
};

/** "Destaques": primeiro as obras marcadas como destaque (Tesouros Nacionais, O Desterrado), depois as restantes. */
export const estrategiaDestaques = {
  id: 'destaques',
  nome: 'Destaques do museu',
  ordenar: (obras) => [...obras].sort((a, b) => Number(Boolean(b.destaque)) - Number(Boolean(a.destaque)) || porDuracao(a, b)),
};

export const ESTRATEGIAS_PADRAO = [estrategiaMaisObras, estrategiaDestaques];
