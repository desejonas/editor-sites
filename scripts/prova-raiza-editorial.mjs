// Prova do Item A da v23 — Raiza Cardoso no modelo Editorial.
// Três conferências, na técnica do conferir-migracao:
//  1. BASE — o mesmo estado renderizado como modelo 1 (convertido)
//     e como modelo 3 (a base errada da v17) só pode diferir nas
//     linhas da BASE do modelo: fontes, forma da foto principal e
//     o carimbo do gerador. Conteúdo byte a byte igual nos dois.
//  2. IDENTIDADE × VIVO — contra https://raizacardoso.com.br: as
//     variáveis de cor geradas são as dela, as fontes são as do
//     Editorial (as mesmas que a página viva carrega) e a foto
//     principal sai em arco, como no ar.
//  3. CONTEÚDO × VIVO — texto/imagens/links do convertido × vivo:
//     as divergências têm de ser EXATAMENTE as mesmas do
//     renderizado em modelo 3 (a conversão não cria divergência
//     nova). As que existem são anteriores à v23 — nasceram da
//     semente da v17 × a página construída à mão — e estão
//     nomeadas no relatório da rodada; não se força correspondência
//     onde o modelo não tem campo para ela.
// Uso: node scripts/prova-raiza-editorial.mjs [--verbose]
import { readFileSync } from 'node:fs';
import { gerarSiteHTML } from '../js/gerador.js';

const verbose = process.argv.includes('--verbose');
const estado = JSON.parse(readFileSync(new URL('../estados/clientes/raiza-cardoso.json', import.meta.url), 'utf8'));
const gerado = gerarSiteHTML(estado, {});
const estadoM3 = JSON.parse(JSON.stringify(estado)); estadoM3.modelo = 3;
const geradoM3 = gerarSiteHTML(estadoM3, {});

const resp = await fetch('https://raizacardoso.com.br/');
if (!resp.ok) { console.error('A página viva respondeu HTTP ' + resp.status + ' — prova impossível nesta rodada.'); process.exit(2); }
const vivo = await resp.text();

let falhas = 0;
const ok = (cond, nome, detalhe) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome + (detalhe ? ' — ' + detalhe : '')); if (!cond) falhas++; };

console.log('\n— 1. Base: modelo 1 × modelo 3, mesmo estado —');
ok(estado.modelo === 1, 'o estado convertido está no modelo 1 (Editorial)');
{
  const l1 = gerado.split('\n'), l3 = geradoM3.split('\n');
  const ehBase = (a, b) =>
    /Gerado pelo Studio/.test(a) ||
    /fonts\.googleapis\.com/.test(a) ||
    /--raio-foto:/.test(a) ||
    (/font-family:/.test(a) && /font-family:/.test(b));
  let foraDaBase = 0;
  for (let i = 0; i < Math.max(l1.length, l3.length); i++) {
    if (l1[i] !== l3[i] && !ehBase(l1[i] || '', l3[i] || '')) { foraDaBase++; if (verbose) console.log('    fora da base, linha ' + (i + 1) + ':', (l3[i] || '').slice(0, 120), '→', (l1[i] || '').slice(0, 120)); }
  }
  ok(l1.length === l3.length && foraDaBase === 0, 'a conversão só muda a base do modelo (fontes, forma da foto, carimbo) — conteúdo idêntico');
}

console.log('\n— 2. Identidade × página viva —');
const root = (gerado.match(/:root\{[^}]*\}/) || [''])[0];
for (const [nome, valor] of [['--papel', '#faefd6'], ['--tinta', '#1f3017'], ['--suave', '#5d6c54'], ['--linha', '#e9dcbb'], ['--destaque', '#9a4a21'], ['--cartao', '#f3e7cb']]) {
  ok(root.includes(`${nome}:${valor}`), `variável ${nome} é a dela (${valor})`);
}
ok(gerado.includes('Bricolage+Grotesque') && gerado.includes('DM+Sans'), 'fontes do Editorial (Bricolage Grotesque + DM Sans)');
ok(!gerado.includes('Quicksand') && !gerado.includes('Nunito'), 'nenhum resto das fontes do modelo 3');
ok(/--raio-foto:999px 999px/.test(gerado), 'foto principal em arco, como no site no ar');
ok(gerado.includes('--raio:24px'), 'cantos curvados (raio de 24px), como no site no ar');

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
function resolver(url) {
  if (!url) return url;
  const semOrigem = url.replace(/^https?:\/\/raizacardoso\.com\.br\//, '');
  if (/^(https?:|mailto:|tel:|data:)/.test(semOrigem)) return semOrigem;
  if (semOrigem.startsWith('#')) return '@' + semOrigem;
  const pilha = [];
  for (const p of semOrigem.split('/')) {
    if (p === '.' || p === '') continue;
    if (p === '..') pilha.pop(); else pilha.push(p);
  }
  return pilha.join('/');
}
function lista(html, re) {
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push(resolver(decodificar(m[1])));
  return out;
}
function divergencias(ger, ref) {
  const tG = textoVisivel(ger), tR = textoVisivel(ref);
  let i = 0;
  while (i < Math.min(tG.length, tR.length) && tG[i] === tR[i]) i++;
  const texto = tG === tR ? '' : `texto@${i}: «${tG.slice(Math.max(0, i - 30), i + 50)}» × «${tR.slice(Math.max(0, i - 30), i + 50)}»`;
  const conta = arr => arr.reduce((m, x) => (m.set(x, (m.get(x) || 0) + 1), m), new Map());
  const dif = (a, b) => {
    const ca = conta(a), cb = conta(b);
    const out = [];
    for (const [k, v] of cb) { const d = v - (ca.get(k) || 0); if (d > 0) out.push(`falta ${k} ×${d}`); }
    for (const [k, v] of ca) { const d = v - (cb.get(k) || 0); if (d > 0) out.push(`sobra ${k} ×${d}`); }
    return out;
  };
  return [
    ...(texto ? [texto] : []),
    ...dif(lista(ger, /<img[^>]+src="([^"]+)"/g), lista(ref, /<img[^>]+src="([^"]+)"/g)),
    ...dif(lista(ger, /<a[^>]+href="([^"]+)"/g), lista(ref, /<a[^>]+href="([^"]+)"/g))
  ].sort();
}

console.log('\n— 3. Conteúdo × página viva (divergências novas = falha) —');
const divNovo = divergencias(gerado, vivo);
const divAntes = divergencias(geradoM3, vivo);
ok(JSON.stringify(divNovo) === JSON.stringify(divAntes), 'as divergências do convertido são as mesmas de antes da conversão (nenhuma nova)');
divNovo.forEach(d => console.log('    conhecida: ' + d.slice(0, 190)));
console.log(falhas ? `\n${falhas} falha(s) na prova.` : '\nProva completa: base trocada sem tocar no conteúdo; identidade dela sobre o Editorial.');
process.exit(falhas ? 1 : 0);
