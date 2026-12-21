// US-02 / RNF01 (ADR-0001): Service Worker — guarda a aplicação no dispositivo para abrir sem rede.
// Estratégia "cache primeiro, atualiza em segundo plano": resposta local rápida (< 1 s) e
// conteúdo renovado na visita seguinte quando há rede. A API (/api/) vai sempre à rede.

const VERSAO = 'mnsr-v2'; // mudar quando a lista de ficheiros mudar, para limpar a cache antiga

// tudo o que a app precisa para funcionar sem rede (o teste tests/PWA.test.js confirma esta lista)
const ESSENCIAIS = [
  '/',
  '/public/index.html',
  '/public/style.css',
  '/public/app.js',
  '/public/manifest.webmanifest',
  '/public/img/icone.svg',
  '/public/img/obras/sem-imagem.svg',
  '/public/img/obras/O01.jpg',
  '/public/img/obras/O02.jpg',
  '/public/img/obras/O03.jpg',
  '/public/img/obras/O04.jpg',
  '/public/img/obras/O05.jpg',
  '/public/img/obras/O06.jpg',
  '/public/img/obras/O07.jpg',
  '/public/img/obras/O08.jpg',
  '/public/img/obras/O09.jpg',
  '/public/img/obras/O10.jpg',
  '/public/img/obras/O11.jpg',
  '/data/catalogo-exemplo.json',
  '/src/dados/ArmazenamentoMemoria.js',
  '/src/dados/ObraRepositoryMemoria.js',
  '/src/dados/ProgressoRepositoryLocal.js',
  '/src/dados/RoteiroRepositoryLocal.js',
  '/src/dominio/Obra.js',
  '/src/dominio/ProgressoCaca.js',
  '/src/dominio/Roteiro.js',
  '/src/dominio/Sala.js',
  '/src/dominio/Visitante.js',
  '/src/dominio/erros.js',
  '/src/infra/Logger.js',
  '/src/servico/CacaTesouroService.js',
  '/src/servico/RoteiroService.js',
  '/src/servico/estrategias/EstrategiasRoteiro.js',
  '/src/servico/SincronizacaoService.js',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSAO).then((cache) => cache.addAll(ESSENCIAIS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (evento) => {
  // apaga caches de versões antigas
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url);
  // só pedidos GET do próprio site; a API e as fontes externas seguem sempre pela rede
  if (evento.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  evento.respondWith(
    caches.open(VERSAO).then(async (cache) => {
      const guardada = await cache.match(evento.request, { ignoreSearch: true });
      const daRede = fetch(evento.request)
        .then((resposta) => {
          if (resposta.ok) cache.put(evento.request, resposta.clone());
          return resposta;
        })
        .catch(() => null); // sem rede: fica a versão guardada
      if (guardada) {
        evento.waitUntil(daRede); // atualiza em segundo plano
        return guardada;
      }
      return (await daRede) ?? new Response('Sem ligação e sem cópia guardada deste recurso.', {
        status: 503,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }),
  );
});
