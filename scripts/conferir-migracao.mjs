// Conferência de fidelidade da migração (Fase 2): para cada estado em
// estados/jonas/, gera a página e compara com a página VIVA de
// referência (testes/migracao-referencia/<caminho>, cópia do que está
// no ar). A barra de fidelidade é de CONTEÚDO: texto visível idêntico,
// mesmo conjunto de imagens e mesmo conjunto de links (resolvidos
// para a raiz do site). Diferenças de atributo/estrutura fina são
// listadas à parte no relatório da rodada, não aqui.
// Uso: node scripts/conferir-migracao.mjs [--verbose]
import { readFileSync, readdirSync } from 'node:fs';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';

const DIR = new URL('../estados/jonas/', import.meta.url).pathname;
const REF = new URL('../testes/migracao-referencia/', import.meta.url).pathname;
const globais = JSON.parse(readFileSync(DIR + 'globais.json', 'utf8'));
const verbose = process.argv.includes('--verbose');

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', ccedil: 'ç', atilde: 'ã', otilde: 'õ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', acirc: 'â', ecirc: 'ê', ocirc: 'ô', agrave: 'à' };
function decodificar(s) {
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/g, (m, n) => ENT[n] ?? m);
}
function textoVisivel(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ');
  h = h.replace(/<[^>]+>/g, ' ');
  return decodificar(h).replace(/\s+/g, ' ').trim();
}
function resolver(url, caminho) {
  if (!url) return url;
  if (/^(https?:|mailto:|tel:|data:)/.test(url)) return url;
  if (url.startsWith('#')) return '@' + url;
  const dir = caminho.includes('/') ? caminho.slice(0, caminho.lastIndexOf('/')) : '';
  const partes = (dir ? dir.split('/') : []).concat(url.split('/'));
  const pilha = [];
  for (const p of partes) {
    if (p === '.' || p === '') continue;
    if (p === '..') pilha.pop(); else pilha.push(p);
  }
  return pilha.join('/');
}
function lista(html, re, caminho) {
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push(resolver(decodificar(m[1]), caminho));
  return out;
}
function multisetDiff(a, b) {
  const conta = arr => arr.reduce((m, x) => (m.set(x, (m.get(x) || 0) + 1), m), new Map());
  const ca = conta(a); const cb = conta(b);
  const faltam = [], sobram = [];
  for (const [k, v] of cb) { const d = v - (ca.get(k) || 0); if (d > 0) faltam.push(`${k} ×${d}`); }
  for (const [k, v] of ca) { const d = v - (cb.get(k) || 0); if (d > 0) sobram.push(`${k} ×${d}`); }
  return { faltam, sobram };
}
function primeiraDivergencia(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) return { i, a: a.slice(Math.max(0, i - 60), i + 60), b: b.slice(Math.max(0, i - 60), i + 60) };
  }
  return { i: n, a: a.slice(Math.max(0, n - 60), n + 60), b: b.slice(Math.max(0, n - 60), n + 60) };
}

let falhas = 0;
for (const arq of readdirSync(DIR).filter(f => f.endsWith('.json') && f !== 'globais.json').sort()) {
  const estado = JSON.parse(readFileSync(DIR + arq, 'utf8'));
  const caminho = estado.pagina.caminho;
  const ref = readFileSync(REF + caminho, 'utf8');
  const gerado = gerarPaginaJonasHTML(estado, globais);
  const problemas = [];
  const tRef = textoVisivel(ref), tGer = textoVisivel(gerado);
  if (tRef !== tGer) {
    const d = primeiraDivergencia(tGer, tRef);
    problemas.push(`TEXTO difere @${d.i}:\n    gerado: …${d.a}…\n    no ar:  …${d.b}…`);
  }
  const imgD = multisetDiff(lista(gerado, /<img[^>]+src="([^"]+)"/g, caminho), lista(ref, /<img[^>]+src="([^"]+)"/g, caminho));
  if (imgD.faltam.length || imgD.sobram.length) problemas.push(`IMAGENS faltam=[${imgD.faltam.join('; ')}] sobram=[${imgD.sobram.join('; ')}]`);
  const aD = multisetDiff(lista(gerado, /<a[^>]+href="([^"]+)"/g, caminho), lista(ref, /<a[^>]+href="([^"]+)"/g, caminho));
  if (aD.faltam.length || aD.sobram.length) problemas.push(`LINKS faltam=[${aD.faltam.join('; ')}] sobram=[${aD.sobram.join('; ')}]`);
  const ok = !problemas.length;
  if (!ok) falhas++;
  console.log(`${ok ? 'OK  ' : 'FALHA'} ${caminho} (${estado.pagina.formato}) — gerado ${gerado.length}B × no ar ${ref.length}B`);
  if (verbose || !ok) problemas.forEach(p => console.log('    ' + p));
}
console.log(falhas ? `\n${falhas} página(s) com divergência de conteúdo.` : '\nTodas as páginas: texto, imagens e links idênticos ao que está no ar.');
process.exit(falhas ? 1 : 0);
