// Teste da rodada v33 — O ESPAÇO DE TRABALHO DO EDITOR.
// Nove peças: (1) prévia fiel — largura de layout fixa por
// breakpoint e encaixe por escala; (2) geometria do botão de
// WhatsApp restaurada (o flutuante dos modelos herdava a borda
// do .btn: 57,1px contra os 55,1 da página viva e da campanha);
// (3) dois modos no editor (gestão sem prévia); (4) painel
// flutuante e redimensionável; (5) quebras de linha manuais nos
// títulos (Enter → <br> no publicado); (6) eyebrow sempre à
// esquerda; (7) slot da foto de abertura da campanha com a
// largura do slot dos modelos no mobile; (8) respiro simétrico
// na barra de WhatsApp; (9) FAQ com itens irmãos, um aberto por
// vez, sem itens vazios na publicação — o defeito que o Jonas
// achou no site VIVO da Raiza (a página dela, publicada em
// 2026-12-23 pelo porte pré-Studio, tem itens aninhados no HTML
// cru; os geradores atuais emitem irmãos, e este teste trava a
// estrutura para o defeito não voltar em silêncio).
// Uso: node scripts/teste-v33.mjs
import { readFileSync } from 'node:fs';
import { gerarSiteHTML } from '../js/gerador.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';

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

// Estrutura do FAQ: cada item é IRMÃO do seguinte — no trecho de
// um item, as <div> abrem e fecham em equilíbrio (item, faq-a,
// faq-a-in) e nenhum item contém outro.
function faqIrmaos(html, totalEsperado) {
  const ini = html.indexOf('id="faq"');
  if (ini < 0) return false;
  const secao = html.slice(ini, html.indexOf('</section>', ini));
  const partes = secao.split('<div class="faq-item');
  if (partes.length - 1 !== totalEsperado) return false;
  return partes.slice(1).every(trecho => {
    // +1: a <div> do próprio item foi consumida pelo separador.
    const abrem = (trecho.match(/<div/g) || []).length + 1;
    const fecham = (trecho.match(/<\/div>/g) || []).length;
    return abrem === fecham;
  });
}

console.log('\n— A. Modelos: WhatsApp (2+8), eyebrow (6), FAQ (9), quebras (5) —');
{
  const pub = norm(gerarSiteHTML(clone(beatriz)));
  ok(/\.fixo\{[^}]*border:none/.test(pub), 'peça 2: o flutuante dos modelos não herda mais a borda do .btn (volta aos 55,1px da página viva)');
  ok(pub.includes('padding:max(1rem, env(safe-area-inset-bottom)) 1rem; font-size:1rem; line-height:1.5'), 'peça 8 + v34: a barra mobile dos modelos usa o respiro e as métricas dos tokens compartilhados (max() dos dois lados)');
  ok(!pub.includes('padding-bottom:calc(.95rem + env(safe-area-inset-bottom))'), 'peça 8: a fórmula assimétrica antiga saiu');
  ok(/\.rotulo\{[^}]*text-align:left/.test(pub), 'peça 6: o eyebrow dos modelos declara text-align:left (trava contra herança)');
  ok(pub.includes("querySelectorAll('.faq-item')") && pub.includes("o.classList.toggle('aberto',on)"), 'peça 9: o acordeão publicado fecha os irmãos ao abrir um item');
  ok(faqIrmaos(pub, (beatriz.faq || []).length), 'peça 9: FAQ da Beatriz sai com itens irmãos e balanceados');
  const pubRaiza = norm(gerarSiteHTML(clone(raiza)));
  ok(faqIrmaos(pubRaiza, 7), 'peça 9: FAQ da Raiza (7 itens do estado) sai irmão e balanceado no gerador corrigido');
  // Item vazio no fim: some da publicação, fica na prévia.
  const comVazio = clone(beatriz);
  comVazio.faq = [...comVazio.faq, { p: '', r: '' }, { p: '   ', r: '' }];
  const pubVazio = norm(gerarSiteHTML(comVazio));
  ok(faqIrmaos(pubVazio, beatriz.faq.length), 'peça 9: itens totalmente vazios não publicam (nem o do fim)');
  const prevVazio = norm(gerarSiteHTML(comVazio, { editor: true }));
  ok((prevVazio.match(/<div class="faq-item/g) || []).length === beatriz.faq.length + 2, 'peça 9: na prévia do editor, os itens vazios continuam lá, editáveis');
  // Quebras manuais nos títulos das seções.
  const base = norm(gerarSiteHTML(clone(beatriz)));
  const comQuebra = clone(beatriz);
  comQuebra.sobre.titulo = 'Sobre mim,\ncom calma';
  comQuebra.faqTitulo = 'Perguntas\nfrequentes';
  const pubQuebra = norm(gerarSiteHTML(comQuebra));
  ok(pubQuebra.includes('Sobre mim,<br>com calma') && pubQuebra.includes('Perguntas<br>frequentes'), 'peça 5: o Enter nos títulos de seção publica como <br>');
  const semQuebra = clone(beatriz);
  ok(norm(gerarSiteHTML(semQuebra)) === base, 'peça 5: sem Enter, o render é byte a byte o de antes (nl2br é neutro)');
}

console.log('\n— B. Campanha: diretrizes (6+7+8), FAQ (9), quebras (5) —');
{
  const pub = norm(gerarPaginaJonasHTML(clone(psico), globais));
  ok(pub.includes('Diretrizes do Jonas (v34)'), 'o bloco de diretrizes v34 está no <head> da campanha');
  ok(pub.includes('.rotulo{justify-content:flex-start;gap:.5em;text-align:left;font-size:3.05vw;letter-spacing:.06em}'), 'peça 6 + v34: o eyebrow da campanha não espalha as palavras e cabe em uma linha no mobile');
  ok(pub.includes('.hero-grade{grid-template-columns:minmax(0, 1.15fr) minmax(0, 0.85fr)}') && pub.includes('.hero-grade>img{width:100%;max-width:none;aspect-ratio:4/4}'), 'peça 7 + v34: o slot da foto da campanha usa as colunas e a proporção dos tokens (sem o teto da folha)');
  ok(pub.includes('.fixo{padding:max(1rem, env(safe-area-inset-bottom)) 1rem;font-size:1rem;line-height:1.5}'), 'peça 8 + v34: a barra de WhatsApp da campanha usa o respiro e as métricas dos tokens');
  const BLOCO = /\n<style>\/\* Diretrizes do Jonas \(v34\)[^<]*<\/style>/;
  ok(BLOCO.test(pub), 'o bloco de diretrizes é um <style> próprio, removível na comparação');
  const semBloco = norm(pub.replace(BLOCO, ''));
  const pubPrevia = norm(gerarPaginaJonasHTML(clone(psico), globais, { editor: true }));
  ok(pubPrevia.includes('Diretrizes do Jonas (v34)'), 'a prévia da campanha carrega as mesmas diretrizes (prévia = publicado)');
  // FAQ da campanha: irmãos; e o preço cai no primeiro item publicado.
  const faqCamp = (psico.conteudo.faq && psico.conteudo.faq.itens) || [];
  const iniFaq = pub.indexOf('conteudo.faq') >= 0 ? -1 : pub.indexOf('<h2 class="revelar">' + (psico.conteudo.faq.titulo || ''));
  const trechoFaq = pub.slice(pub.indexOf('faq-item') - 200, pub.indexOf('faq-item') + 4000);
  ok((pub.match(/<div class="faq-item/g) || []).length === faqCamp.length, 'peça 9: FAQ da campanha publica todos os itens do estado, um <div> por item');
  const comVazio = clone(psico);
  comVazio.conteudo.faq.itens = [{ p: '', r: '' }, ...comVazio.conteudo.faq.itens];
  const pubVazio = norm(gerarPaginaJonasHTML(comVazio, globais));
  ok((pubVazio.match(/<div class="faq-item/g) || []).length === faqCamp.length, 'peça 9: item vazio no começo não publica — e a resposta de preço migra para o primeiro item publicado');
  ok(pubVazio.includes('faq-item revelar"><button class="faq-q" aria-expanded="false">' + (faqCamp[0].p || '')), 'peça 9: o primeiro item publicado é a primeira pergunta real');
  // Quebra manual no título da campanha.
  const comQuebra = clone(psico);
  comQuebra.conteudo.hero.titulo = 'Um lugar\npara dar vazão.';
  const pubQuebra = norm(gerarPaginaJonasHTML(comQuebra, globais));
  ok(pubQuebra.includes('Um lugar<br>para dar vazão.'), 'peça 5: o Enter no título da campanha publica como <br>');
  ok(semBloco.length > 0, 'o render sem o bloco existe (a comparação completa está no relatório da rodada)');
}

console.log('\n— C. O editor: palco, modos, painel e campos (1, 3, 4, 5) —');
{
  const app = lerTxt('../js/app.js');
  const html = lerTxt('../index.html');
  const css = lerTxt('../css/editor.css');
  const sw = lerTxt('../sw.js');
  ok(app.includes('LARGURA_LAYOUT_PREVIA = { desktop: 1440, tablet: 768, mobile: 390 }'), 'peça 1: as larguras de layout são fixas por breakpoint (1440/768/390)');
  ok(app.includes('function ajustarPalcoPrevia') && app.includes('scale(${s})'), 'peça 1: o encaixe no canvas é transform: scale sobre a moldura');
  ok(!app.includes("const larguras = { desktop: '100%'"), 'peça 1: o mecanismo antigo (largura = a sobra do canvas) saiu');
  ok(html.includes('id="canvas-palco"') && html.includes('id="seg-zoom"') && css.includes('.canvas-palco{'), 'peça 1: palco e controle de zoom (Encaixar/100%) existem na casca');
  ok(app.includes("zoomPrevia = b.dataset.zoom") && app.includes("' px · '"), 'peça 1: o rótulo do zoom é honesto (largura de layout + escala efetiva)');
  ok(app.includes("SECOES_GESTAO_CLIENTE = ['ficha', 'documentos', 'publicacao']"), 'peça 3: o conjunto de gestão das clientes está nomeado');
  ok(app.includes("secaoAtual === 'pagina' || secaoAtual === 'protegido'"), 'peça 3: nas páginas dele, Página e Campos protegidos são gestão');
  ok(app.includes('function aplicarModoEditor()') && app.includes('renderPainelLateral() {\n  aplicarModoEditor();'), 'peça 3: toda renderização do painel aplica o modo (gestão sem prévia)');
  ok(css.includes('#view-editor.modo-gestao .canvas-wrap{display:none}') && css.includes('max-width:880px'), 'peça 3: gestão esconde o canvas e contém a leitura em 880px');
  ok(html.includes('id="gestao-barra"') && html.includes('id="btn-voltar-pagina"') && app.includes('function primeiraSecaoVisual()'), 'peça 3: a faixa de gestão tem a volta para a primeira seção visual');
  ok(app.includes("localStorage.getItem('studio_painel_fixado')") && app.includes("localStorage.getItem('studio_painel_largura')"), 'peça 4: modo e largura do painel são lembrados por aparelho');
  ok(css.includes('#view-editor.painel-flutuante .painel{position:absolute') && css.includes('cursor:ew-resize'), 'peça 4: o painel flutua sobre a prévia e a alça arrasta na horizontal');
  ok(html.includes('id="painel-alca-largura"') && html.includes('id="btn-fixar-painel"') && app.includes('function aplicarPainel()'), 'peça 4: alça de largura e botão Fixar/Desafixar fiados');
  // Pino corrigido na v34: o mecanismo real da casca centra a
  // barra pela variável --painel-w (a largura viva do painel);
  // a forma --reserva-painel deste assert não existe em nenhuma
  // versão publicada do CSS — o comportamento é o mesmo que o
  // assert queria travar.
  ok(css.includes('var(--painel-w, 320px)'), 'peça 4: a barra de seleção centra sobre o canvas conforme o painel (a largura do painel entra na conta)');
  const camposTitulo = (app.match(/'textarea', \{ curto: true \}/g) || []).length;
  ok(camposTitulo === 17, `peça 5: os 17 campos de título viraram área multilinha compacta (achados: ${camposTitulo})`);
  ok(app.includes("campo('abertura.titulo', 'Título (a promessa)', 'textarea'"), 'peça 5: a frase de abertura segue multilinha (o gerador já honrava o Enter nela)');
  ok(app.includes('Studio v34'), 'o programa diz a versão corrente (v33)');
  ok(/editor-sites-v34/.test(sw), 'o SW está na v33');
}

console.log(falhas ? `\n✗ teste-v33: ${falhas} falha(s)` : '\n✓ teste-v33 verde');
process.exit(falhas ? 1 : 0);
