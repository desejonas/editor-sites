// Prova da Raiza Cardoso — v23 (base Editorial) + v24 (igualdade
// completa com o site no ar). Três conferências, na técnica do
// conferir-migracao:
//  1. BASE — o mesmo estado renderizado como modelo 1 (convertido)
//     e como modelo 3 (a base errada da v17) só pode diferir nas
//     linhas da BASE do modelo: fontes, forma da foto principal e
//     o carimbo do gerador. Conteúdo byte a byte igual nos dois.
//  2. IDENTIDADE × VIVO — contra https://raizacardoso.com.br: as
//     variáveis de cor geradas são as dela, as fontes são as do
//     Editorial (as mesmas que a página viva carrega) e a foto
//     principal sai em arco, como no ar.
//  3. IGUALDADE COMPLETA × VIVO (v24) — o texto visível inteiro, o
//     conjunto de imagens e o conjunto de links do gerado são
//     IGUAIS aos da página viva: zero divergências. A igualdade é
//     do REGISTRO (a correção da v24), não do modelo: o mesmo
//     estado forçado ao modelo 3 também empata em conteúdo.
//     A extração normaliza UM artefato de leitura, documentado em
//     textoVisivel: fronteira de tag não cria espaço antes de
//     pontuação no texto renderizado.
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
  // Normalização de renderização (v24): trocar tag por espaço cria
  // um espaço FALSO antes da pontuação quando a página viva fecha
  // uma tag colada nela ("autoficcional</em>," ou "</strong>.") —
  // no texto renderizado não há espaço ali, e o português não usa
  // espaço antes de pontuação. Sem isto, a comparação cobraria do
  // gerador um defeito que a página não tem.
  return decodificar(h).replace(/\s+/g, ' ').trim().replace(/\s+([,.;:!?])/g, '$1');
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
function contaMultiset(arr) { return arr.reduce((m, x) => (m.set(x, (m.get(x) || 0) + 1), m), new Map()); }
function difMultiset(a, b) {
  const ca = contaMultiset(a), cb = contaMultiset(b);
  const out = [];
  for (const [k, v] of cb) { const d = v - (ca.get(k) || 0); if (d > 0) out.push(`falta ${k} ×${d}`); }
  for (const [k, v] of ca) { const d = v - (cb.get(k) || 0); if (d > 0) out.push(`sobra ${k} ×${d}`); }
  return out;
}
// TODAS as regiões divergentes do texto (diff por palavras, LCS) —
// a v23 mostrava só a primeira, e foi assim que sete divergências
// passaram nomeadas como "três". Lista vazia = textos iguais.
function regioesDivergentes(tG, tR) {
  if (tG === tR) return [];
  const A = tG.split(' '), B = tR.split(' ');
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const regioes = [];
  let i = 0, j = 0, atual = null;
  const fechar = () => { if (atual) { regioes.push(atual); atual = null; } };
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { fechar(); i++; j++; continue; }
    if (!atual) atual = { ctx: A.slice(Math.max(0, i - 6), i).join(' '), ger: [], viv: [] };
    if (j >= m || (i < n && dp[i + 1][j] >= dp[i][j + 1])) atual.ger.push(A[i++]);
    else atual.viv.push(B[j++]);
  }
  fechar();
  return regioes.map(r => `…${r.ctx} ⟦GERADO: ${r.ger.join(' ') || '∅'} ⟷ VIVO: ${r.viv.join(' ') || '∅'}⟧`);
}
function divergencias(ger, ref) {
  return [
    ...regioesDivergentes(textoVisivel(ger), textoVisivel(ref)).map(r => 'texto ' + r),
    ...difMultiset(lista(ger, /<img[^>]+src="([^"]+)"/g), lista(ref, /<img[^>]+src="([^"]+)"/g)).map(d => 'img ' + d),
    ...difMultiset(lista(ger, /<a[^>]+href="([^"]+)"/g), lista(ref, /<a[^>]+href="([^"]+)"/g)).map(d => 'link ' + d)
  ].sort();
}

console.log('\n— 3. Igualdade completa × página viva (v24) —');
const divGerado = divergencias(gerado, vivo);
ok(divGerado.length === 0, 'texto, imagens e links do gerado são IGUAIS aos da página viva (zero divergências)', divGerado.length + ' divergência(s)');
divGerado.forEach(d => console.log('    ✗ ' + d.slice(0, 220)));
const divM3 = divergencias(geradoM3, vivo);
ok(divM3.length === 0, 'a igualdade é do registro, não do modelo: o mesmo estado em modelo 3 também empata em conteúdo');
{
  // Lugar de cada foto nova: o consultório dentro do Como funciona
  // e o retrato dentro do Sobre — conjunto igual no lugar errado
  // não é a mesma página.
  const secao = (html, id) => { const i = html.indexOf(`id="${id}"`); const f = html.indexOf('<section', i + 1); const f2 = html.indexOf('<footer', i + 1); return html.slice(i, Math.min(f < 0 ? 1e12 : f, f2 < 0 ? 1e12 : f2)); };
  const cfGer = secao(gerado, 'como-funciona'), soGer = secao(gerado, 'sobre');
  const cfViv = secao(vivo, 'como-funciona'), soViv = secao(vivo, 'sobre');
  ok(cfGer.includes('raiza-consultorio.jpg') && cfViv.includes('raiza-consultorio.jpg'), 'a foto do consultório está na seção Como funciona, como no ar');
  ok(soGer.includes('raiza-retrato-2.jpg') && soViv.includes('raiza-retrato-2.jpg'), 'o retrato está na seção Sobre, como no ar');
  const linksWhats = lista(gerado, /<a[^>]+href="([^"]+)"/g).filter(h => h.includes('wa.me'));
  ok(linksWhats.length === 5 && new Set(linksWhats).size === 1, 'os 5 links de WhatsApp do gerado são o mesmo link (a mensagem do ar)', linksWhats.length + ' links');
}
console.log(falhas ? `\n${falhas} falha(s) na prova.` : '\nProva completa: base Editorial, identidade dela e conteúdo IGUAL ao site no ar.');
process.exit(falhas ? 1 : 0);
