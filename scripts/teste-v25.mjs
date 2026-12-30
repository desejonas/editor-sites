// Teste da rodada v25 — os quatro defeitos dos prints do Jonas
// (2026-12-26, 17:28–17:34) + "Redefinir para a última publicação".
//  A. O módulo puro da redefinição (js/redefinir.js): base,
//     datas, origem e o cálculo do registro redefinido —
//     incluindo a entrada na pilha de Desfazer e a não-mutação.
//  B. A fiação no app.js e no index.html: o botão junto do
//     Publicar, a visibilidade por temPublicado em renderBarra,
//     publicadoEm nos dois fluxos de publicação (e o
//     salvarRegistro com argumentos no fluxo das páginas dele),
//     o seletor desenhado do Novo site (sem <select> nativo) e a
//     recolhida da barra flutuante com folha aberta.
//  C. O CSS: a barra de nova versão no topo com compensação, o
//     anel de foco interno (a classe do defeito das bordas
//     cortadas) e a barra flutuante contida no canvas.
//  D. A casca: SW na v25 com o módulo novo; rodapé v25.
import { readFileSync } from 'node:fs';
import { temPublicado, dataPublicacao, origemDaBase, registroRedefinido } from '../js/redefinir.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const app = ler('../js/app.js');
const html = ler('../index.html');
const css = ler('../css/editor.css');
const sw = ler('../sw.js');

console.log('\n— A. Redefinir: o módulo puro —');
{
  const pub = { id: 'x', ficha: { nomeCompleto: 'Fulana' }, atualizadoEm: '2026-12-20T10:00:00.000Z', saude: { ultimaPublicacao: '2026-12-24T20:04:06-03:00' } };
  const ras = { ...clone(pub), atualizadoEm: '2026-12-26T10:00:00.000Z', ficha: { nomeCompleto: 'Fulana Editada' } };

  ok(!temPublicado(null) && !temPublicado({ publicado: null }) && !temPublicado({}), 'sem retrato publicado: não tem base (a ação não aparece)');
  ok(temPublicado({ publicado: pub }), 'com retrato: tem base');

  ok(dataPublicacao({ publicado: pub, publicadoEm: '2026-12-25T00:00:00.000Z' }) === '2026-12-25T00:00:00.000Z', 'a data prefere o publicadoEm do registro (v25)');
  ok(dataPublicacao({ publicado: pub }) === '2026-12-24T20:04:06-03:00', 'sem publicadoEm: vale o saude.ultimaPublicacao do retrato');
  const pubSemSaude = { id: 'y', atualizadoEm: '2026-12-21T09:00:00.000Z' };
  ok(dataPublicacao({ publicado: pubSemSaude }) === '2026-12-21T09:00:00.000Z', 'sem os dois: vale o atualizadoEm do retrato (páginas dele)');
  ok(dataPublicacao({ publicado: null }) === null, 'sem retrato: data nula');

  ok(origemDaBase({ publicado: pub }) === 'publicacao', 'com carimbo de publicação: a base se chama publicação');
  ok(origemDaBase({ publicado: pubSemSaude }) === 'migrado', 'sem carimbo: a base é o estado migrado');
  ok(origemDaBase({ publicado: null }) === null, 'sem retrato: origem nula');

  const reg = { rascunho: ras, publicado: pub, historico: [JSON.stringify(pub)], histIdx: 0, arquivado: false };
  const copia = clone(reg);
  const novo = registroRedefinido(reg, '2026-12-26T20:00:00.000Z');
  ok(JSON.stringify(reg) === JSON.stringify(copia), 'o cálculo NÃO muta o registro de entrada');
  ok(novo !== null && JSON.stringify(novo.rascunho) === JSON.stringify({ ...pub, atualizadoEm: '2026-12-26T20:00:00.000Z' }), 'o rascunho redefinido é o publicado, com o carimbo de agora');
  ok(novo.publicado === reg.publicado || JSON.stringify(novo.publicado) === JSON.stringify(pub), 'o publicado não se toca');
  ok(novo.historico.length === 2 && novo.histIdx === 1 && JSON.parse(novo.historico[1]).ficha.nomeCompleto === 'Fulana Editada', 'o rascunho descartado entra na pilha como retrato (o Desfazer o traz de volta)');
  ok(novo.arquivado === false, 'os demais campos do registro se preservam');
  ok(registroRedefinido({ rascunho: ras, publicado: null, historico: [], histIdx: -1 }, '2026-12-26T20:00:00.000Z') === null, 'sem publicado: a redefinição não se calcula');
  // Pilha com refazer pendente: o ramo refeito é podado, como no commit().
  const regRamo = { rascunho: ras, publicado: pub, historico: ['{"a":1}', '{"a":2}', '{"a":3}'], histIdx: 0 };
  const novoRamo = registroRedefinido(regRamo, '2026-12-26T20:00:00.000Z');
  ok(novoRamo.historico.length === 2 && novoRamo.histIdx === 1, 'com refazer pendente: a pilha é podada no histIdx antes de empilhar');
}

console.log('\n— B. A fiação no programa —');
{
  ok(html.includes('id="btn-redefinir"') && html.includes('Redefinir para a última publicação'), 'o botão da redefinição está na barra do editor, junto do Publicar');
  ok(app.includes("from './redefinir.js'") && app.includes('btnRedef.hidden = !temPublicado(atual.reg)'), 'renderBarra mostra o botão só para quem tem estado publicado');
  ok(app.includes('function abrirRedefinicao()') && app.includes('registroRedefinido(atual.reg'), 'a ação abre a confirmação e aplica o cálculo puro');
  ok(app.includes('atual.reg.publicadoEm = new Date().toISOString();'), 'os fluxos de publicação gravam o publicadoEm');
  ok(!app.includes('salvarRegistro();'), 'o salvarRegistro() sem argumentos (erro pós-publicação das páginas dele) saiu');
  ok(app.includes('salvarRegistro(atual.id, atual.reg);'), 'o fluxo das páginas dele grava o registro de verdade');

  ok(!app.includes('id="novo-modelo"') && !app.includes('<select id="novo-modelo">'), 'o <select> nativo do Novo site saiu');
  ok(app.includes('function montarSeletorNascimento(inicial') && app.includes('function ligarSeletorNascimento()') && app.includes('function lerSeletorNascimento()'), 'o seletor é um componente (montar/ligar/ler) reaproveitável — a v26 parametrizou o modo inicial');
  ok(app.includes('data-novo-modo="modelo"') && app.includes('data-novo-modo="livre"') && app.includes('data-novo-modelo="${m.id}"'), 'dois cartões de modo + as linhas dos 8 modelos');
  ok(app.includes("escolha.modo === 'livre' ? estadoLivreNovo(3) : estadoNovo(escolha.modelo)"), 'a criação lê a escolha do componente');

  ok(app.includes('function folhaInferiorAberta()') && app.includes('!folhaInferiorAberta()'), 'a barra flutuante se recolhe com folha inferior aberta');
  ok(app.includes('new MutationObserver(() => pintarBarraSelecao())'), 'a barra repinta quando as folhas abrem/fecham');
  ok(app.includes("if (!d.campo && !(d.migalhas && d.migalhas.length)) definirSelecaoPrevia(null);"), 'o ed-selecao do item (campo null + migalhas) não apaga mais a seleção que o ed-clique criou');

  ok(html.includes('id="aviso-versao-depois"') && html.includes('mostrarAvisoVersaoStudio'), 'o banner tem dispensa e o gancho de QA');
  ok(html.includes('aviso-visivel') && html.includes('--aviso-h'), 'a compensação de respiro do banner está fiação no script da casca');
}

console.log('\n— C. O CSS da rodada —');
{
  ok(css.includes('#aviso-versao{position:fixed; top:0; left:0; right:0;'), 'o aviso de nova versão é barra no topo, largura cheia');
  ok(!css.includes('#aviso-versao span{white-space:normal'), 'a regra que quebrava o rótulo em coluna (≤480px) saiu');
  ok(css.includes('#aviso-versao .aviso-rotulo{font-weight:700; white-space:nowrap}'), 'o rótulo do banner é uma linha só, sempre');
  ok(css.includes('body.aviso-visivel{padding-top:var(--aviso-h'), 'o conteúdo ganha o respiro da barra (nada fica coberto)');
  ok(css.includes(':focus-visible{outline:2px solid var(--foco); outline-offset:-2px}'), 'o anel de foco é INTERNO — nenhum contêiner o corta');
  ok(css.includes('.doced-texto:focus{outline:2px solid var(--foco); outline-offset:-2px}'), 'o foco do editor de documentos também é interno');
  ok(!/outline-offset:\s*[1-9]/.test(css) && !css.includes('outline-offset:2px}'), 'não restou nenhum outline-offset positivo no CSS do programa');
  ok(css.includes('.barra-selecao{left:calc(212px + (100vw - 212px - var(--painel-w, 320px))/2)'), 'no desktop a barra flutuante se centra no canvas visível, não na janela (v33: desconta a largura do painel sempre — fixado ou flutuante, a barra não escorrega para baixo dele)');
  ok(css.includes('.novo-modo.sel{') && css.includes('.novo-modelo-linha.sel{') && css.includes('box-shadow:inset 0 0 0 1px var(--destaque)'), 'a seleção do Novo site é borda + sombra interna + marca');
  ok(css.includes('.novo-modelo-linha{') && css.includes('min-height:3.25rem'), 'as linhas de modelo têm alvo ≥44px');
}

console.log('\n— D. Casca e versão —');
{
  ok(/editor-sites-v35/.test(sw), 'cache do service worker na v31 (pino atualizado na v31)');
  ok(sw.includes("'./js/redefinir.js'"), 'o módulo da redefinição está na casca (offline)');
  ok(app.includes('Studio v35'), 'o programa diz a versão corrente (Configurações)');
}

console.log(falhas ? `\n${falhas} FALHA(S) na v25.` : '\nSuíte v25 verde.');
process.exit(falhas ? 1 : 0);
