// Teste da rodada v34 — IGUALDADE REAL CAMPANHA × MODELOS +
// EYEBROW DE LINHA ÚNICA.
// Origem: o veredito do Jonas sobre a v33 no ar (2026-12-30,
// 17:00): "tá bem diferente ainda — alturas das fotos, dos
// botões; e a primeira linha de texto de Raiza não é pra ter
// quebra". A v33 igualou no papel; ele mede na página. A v34:
//  1. Eyebrow de linha única nos dois geradores: tamanho e
//     espaçamento ajustados por faixa, medidos com os textos
//     reais (a prova renderizada mora no cenario-v34).
//  2. Um ÚNICO módulo de tokens de geometria (js/geometria.js)
//     consumido pelos dois geradores — nada de valores gêmeos
//     digitados em dois lugares (foi assim que o respiro da
//     barra divergiu: .95rem × 1rem).
//  3. O bloco de diretrizes da campanha vira v34, emitido dos
//     tokens: patch e gerador nunca divergem.
// Uso: node scripts/teste-v34.mjs
import { readFileSync } from 'node:fs';
import { gerarSiteHTML } from '../js/gerador.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { ALTURAS_FOTO } from '../js/presets.js';
import {
  PROPORCAO_SLOT_ABERTURA, COLUNAS_HERO,
  BARRA_WA_RESPIRO, BARRA_WA_FONTE, BARRA_WA_LINHA, respiroBarraWA
} from '../js/geometria.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const lerTxt = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const norm = h => h.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, 'INSTANTE');

const beatriz = ler('../estados/exemplo-beatriz.json');
const raiza = ler('../estados/clientes/raiza-cardoso.json');
const globais = ler('../estados/jonas/globais.json');
const psico = ler('../estados/jonas/psicoterapia.json');

console.log('\n— A. O módulo de tokens: fonte única —');
{
  ok(PROPORCAO_SLOT_ABERTURA === '4/4', 'a proporção do slot de abertura é 4/4');
  ok(ALTURAS_FOTO.padrao === PROPORCAO_SLOT_ABERTURA, 'o degrau "padrao" dos modelos É o token (presets importa de geometria.js)');
  ok(COLUNAS_HERO === 'minmax(0, 1.15fr) minmax(0, 0.85fr)', 'as colunas do hero carregam o minmax(0, …) que protege a coluna da foto');
  ok(respiroBarraWA() === 'max(1rem, env(safe-area-inset-bottom))', 'o respiro da barra é max(base, área segura) — simétrico por construção');
  const gjs = lerTxt('../js/gerador.js');
  const gj = lerTxt('../js/gerador-jonas.js');
  const pr = lerTxt('../js/presets.js');
  ok(gjs.includes("from './geometria.js'") && gj.includes("from './geometria.js'") && pr.includes("from './geometria.js'"), 'os dois geradores e os presets consomem o módulo (nenhum valor gêmeo digitado)');
  ok(!gjs.includes('max(.95rem, env(safe-area-inset-bottom))'), 'o respiro divergente dos modelos (.95rem) saiu do gerador');
}

console.log('\n— B. Modelos: eyebrow de linha única e geometria dos tokens —');
{
  const pub = norm(gerarSiteHTML(clone(raiza)));
  ok(pub.includes(`grid-template-columns:${COLUNAS_HERO}`), 'a grade de abertura dos modelos sai com as colunas do token');
  ok(pub.includes('.rotulo{font-size:.76rem; letter-spacing:.15em}'), 'eyebrow: o degrau do tablet (≤1024) está na folha — cabe na coluna de ~390px');
  ok(pub.includes('.rotulo{font-size:clamp(.62rem, 2.95vw, .72rem); letter-spacing:.12em}'), 'eyebrow: o degrau do mobile (≤760) está na folha, com o clamp que segue encolhendo nas telas estreitas');
  ok(pub.includes(`padding:${respiroBarraWA()} 1rem; font-size:${BARRA_WA_FONTE}; line-height:${BARRA_WA_LINHA}`), 'a barra mobile dos modelos sai com respiro e métricas dos tokens');
  ok(/\.foto-hero\{border-radius:var\(--raio-foto\); aspect-ratio:4 \/ 4\}/.test(pub), 'o slot da foto da Raiza (degrau padrão) sai na proporção do token');
  const pubB = norm(gerarSiteHTML(clone(beatriz)));
  ok(pubB.includes(`padding:${respiroBarraWA()} 1rem; font-size:${BARRA_WA_FONTE}; line-height:${BARRA_WA_LINHA}`), 'a barra da Beatriz sai com os mesmos tokens (a regra é do gerador, não do site)');
}

console.log('\n— C. Campanha: o bloco de diretrizes v34, emitido dos tokens —');
{
  const pub = norm(gerarPaginaJonasHTML(clone(psico), globais));
  ok(pub.includes('Diretrizes do Jonas (v34)'), 'o bloco de diretrizes é o da v34');
  ok(!pub.includes('Diretrizes do Jonas (v33)'), 'o bloco v33 saiu (um bloco só, sempre)');
  ok(pub.includes(`.hero-grade{grid-template-columns:${COLUNAS_HERO}}`), 'o bloco põe as colunas do token na grade da campanha');
  ok(pub.includes(`.hero-grade>img{width:100%;max-width:none;aspect-ratio:${PROPORCAO_SLOT_ABERTURA}}`), 'o bloco tira o teto da foto e reafirma a proporção do token');
  ok(pub.includes('.rotulo{font-size:.78rem;letter-spacing:.14em}'), 'eyebrow da campanha: o degrau do tablet (≤1024) cabe na coluna de 390px');
  ok(pub.includes('.rotulo{justify-content:flex-start;gap:.5em;text-align:left;font-size:3.05vw;letter-spacing:.06em}'), 'eyebrow da campanha: no mobile, à esquerda, sem espalhar, em vw — uma linha em qualquer largura');
  ok(pub.includes(`.fixo{padding:${respiroBarraWA()} 1rem;font-size:${BARRA_WA_FONTE};line-height:${BARRA_WA_LINHA}}`), 'a barra da campanha sai com respiro e métricas dos tokens');
  const BLOCO = /\n<style>\/\* Diretrizes do Jonas \(v34\)[^<]*<\/style>/;
  ok(BLOCO.test(pub) && (pub.match(/Diretrizes do Jonas/g) || []).length === 1, 'o bloco é um <style> próprio e único (a troca cirúrgica na página viva depende disso)');
  const pubPrevia = norm(gerarPaginaJonasHTML(clone(psico), globais, { editor: true }));
  ok(pubPrevia.includes('Diretrizes do Jonas (v34)'), 'a prévia da campanha carrega o mesmo bloco v34 (prévia = publicado)');
}

console.log('\n— D. A casca: versão e o módulo novo —');
{
  const app = lerTxt('../js/app.js');
  const sw = lerTxt('../sw.js');
  ok(app.includes('Studio v35'), 'o programa diz a versão corrente (v34)');
  ok(/editor-sites-v35/.test(sw) && sw.includes("'./js/geometria.js'"), 'o SW está na v34 com o módulo de geometria na casca');
}

console.log(falhas ? `\n✗ teste-v34: ${falhas} falha(s)` : '\n✓ teste-v34 verde');
process.exit(falhas ? 1 : 0);
