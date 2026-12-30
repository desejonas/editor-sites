/* Service worker do Studio — cacheia a casca do programa para
   abrir instalado (PWA) e funcionar com conexão fraca. Os RASCUNHOS moram
   no localStorage; o service worker só cuida dos arquivos do programa. */
const CACHE = 'editor-sites-v35';
const CASCA = [
  './', './index.html', './manifest.webmanifest', './favicon.svg',
  './css/editor.css',
  './js/gate.js', './js/app.js', './js/gerador.js', './js/presets.js', './js/pedidos.js',
  './js/estado.js', './js/intermediario.js', './js/mensagens.js',
  './js/gerador-jonas.js', './js/estado-jonas.js',
  './js/estrutura.js', './js/publicar-jonas.js',
  './js/documentos.js', './js/documentos-semente.js', './js/midia.js',
  './js/conversor.js', './js/correcoes.js', './js/semente-raiza-v17.js', './js/semente-raiza-v23.js',
  './js/redefinir.js', './js/grupos.js', './js/fluxos.js',
  './js/checklist.js', './js/validacao.js', './js/limites.js', './js/otimizar.js',
  './js/texto-rico.js', './js/secoes-inicio.js', './js/conversao-v28.js', './js/cores-campanha.js', './js/sementes-v28.js',
  './js/rodape-campanha.js', './js/semente-psicoterapia-v30.js', './js/forma-campanha.js',
  './js/gestao.js', './js/geometria.js', './js/datas-criacao.js'
];

// Instalação SEM skipWaiting (v17): a versão nova fica ESPERANDO e a
// página mostra o aviso "Nova versão do Studio — toque para
// atualizar"; é o toque dele que aplica (mensagem abaixo) e
// recarrega. Antes o skipWaiting trocava a casca no meio do uso — e,
// combinado ao cache do iPhone, ele acabou auditando versão velha
// sem saber (prints da v15 com a v16 no ar, 2026-12-25).
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA)));
});
self.addEventListener('message', e => {
  if (e.data && e.data.tipo === 'aplicar-atualizacao') self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(chaves =>
    Promise.all(chaves.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
// Rede PRIMEIRO: a versão nova do programa chega na abertura seguinte
// (a estratégia anterior, cache primeiro, deixava o aparelho preso na
// versão velha por várias aberturas — defeito visto pelo Jonas em
// 2026-12-24). O cache só entra quando a rede falha (modo offline).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(resp => {
      const copia = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia));
      return resp;
    }).catch(() => caches.match(e.request))
  );
});
