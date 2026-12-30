// Teste da rodada v26 — Organização do Painel.
// O que esta suíte prova, sem navegador:
//  A. O módulo puro de grupos (js/grupos.js): semente, reparo,
//     reserva, árvore, renomear/criar/excluir/mover — sem mutar
//     a entrada.
//  B. A fiação no app.js/html/css/sw: ciclo de vida em três
//     seções (lixeira), menu ⋯, cartões enxutos, barra fina,
//     "Precisa de você" como lista, globais em Minhas páginas,
//     Novo site invertido, vista de Fluxos na casca.
//  C. O conteúdo dos fluxos (js/fluxos.js): as duas frentes do
//     Dash, com selos válidos e o retrato datado — e a URL
//     pessoal dele FORA da cópia.
// Uso: node scripts/teste-v26.mjs
import { readFileSync } from 'node:fs';
import {
  gruposPadrao, normalizarGrupos, grupoPorId, grupoDoSite, arvoreDoUniverso,
  descendentesDe, renomearGrupo, renomearSecao, criarGrupo, excluirGrupo, moverSite, SECOES_PADRAO
} from '../js/grupos.js';
import { FLUXOS, FLUXOS_RETRATO } from '../js/fluxos.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = ler('../js/app.js');
const html = ler('../index.html');
const css = ler('../css/editor.css');
const sw = ler('../sw.js');

// ——— A. O módulo de grupos ———
console.log('A. Grupos como dados (módulo puro):');
{
  const d0 = gruposPadrao('2026-12-26T00:00:00.000Z');
  ok(d0.grupos.length === 7 && d0.secoes.clientes === 'Sites de cliente' && d0.secoes.modelos === 'Modelos', 'a semente nasce com os 7 grupos atuais e os títulos das seções (Modelos já curto)');
  ok(grupoDoSite(d0, 'site-x', 'g-cli-publicados') === 'g-cli-publicados', 'sem atribuição, vale a reserva');
  ok(grupoDoSite(d0, 'site-x', 'g-inexistente') === null, 'reserva para grupo excluído devolve null (Sem grupo)');
  const d1 = moverSite(d0, 'site-x', 'g-cli-edicao', '2026-12-26T01:00:00.000Z');
  ok(grupoDoSite(d1, 'site-x', 'g-cli-publicados') === 'g-cli-edicao', 'a atribuição explícita vence a reserva');
  ok(grupoDoSite(d0, 'site-x', 'g-cli-publicados') === 'g-cli-publicados' && d0.atribuicoes['site-x'] === undefined, 'moverSite NÃO muta o documento de entrada');
  const d2 = moverSite(d1, 'site-x', null);
  ok(grupoDoSite(d2, 'site-x', 'g-cli-publicados') === 'g-cli-publicados', 'mover para null devolve o site à reserva');
  const d3 = criarGrupo(d2, { id: 'g-novo', universo: 'clientes', nome: 'Parcerias' });
  ok(grupoPorId(d3, 'g-novo') && grupoPorId(d3, 'g-novo').pai === null, 'criar grupo na raiz');
  const d4 = criarGrupo(d3, { id: 'g-sub', universo: 'clientes', nome: 'Indicações', pai: 'g-novo' });
  const arv = arvoreDoUniverso(d4, 'clientes');
  const idxNovo = arv.findIndex(x => x.grupo.id === 'g-novo');
  ok(arv[idxNovo + 1] && arv[idxNovo + 1].grupo.id === 'g-sub' && arv[idxNovo + 1].nivel === 1, 'a árvore põe o subgrupo logo após o pai, com nível 1');
  ok(arvoreDoUniverso(d4, 'paginas').every(x => x.grupo.universo === 'paginas'), 'a árvore separa os universos');
  const d5 = criarGrupo(d4, { id: 'g-cruzado', universo: 'paginas', nome: 'X', pai: 'g-novo' });
  ok(grupoPorId(d5, 'g-cruzado').pai === null, 'subgrupo com pai de OUTRO universo nasce na raiz (sem cruzamento)');
  const d6 = excluirGrupo(d4, 'g-novo');
  ok(!grupoPorId(d6, 'g-novo') && grupoPorId(d6, 'g-sub').pai === null, 'excluir o pai promove os filhos à raiz');
  const d7 = moverSite(d4, 'site-y', 'g-sub');
  const d8 = excluirGrupo(d7, 'g-sub');
  ok(d8.atribuicoes['site-y'] === undefined, 'excluir o grupo apaga as atribuições dele (o site volta à reserva)');
  ok(descendentesDe(d4, 'g-novo').join() === 'g-sub', 'descendentesDe lista o galho');
  const d9 = renomearGrupo(d4, 'g-novo', '  Parcerias e indicações  ');
  ok(grupoPorId(d9, 'g-novo').nome === 'Parcerias e indicações', 'renomear apara as pontas');
  const d10 = renomearSecao(d4, 'modelos', 'Modelos do serviço');
  ok(d10.secoes.modelos === 'Modelos do serviço' && SECOES_PADRAO.modelos === 'Modelos', 'renomear a seção muda o documento, não o padrão');
  const quebrado = normalizarGrupos({ grupos: [{ id: 'g-a', universo: 'clientes', nome: 'A', pai: 'g-b' }, { id: 'g-b', universo: 'clientes', nome: 'B', pai: 'g-a' }, { id: 'g-c', universo: 'zzz', nome: 'C' }], atribuicoes: { s1: 'g-c', s2: 'g-a' }, secoes: { clientes: '' } });
  ok(grupoPorId(quebrado, 'g-c') === null && quebrado.atribuicoes.s1 === undefined && quebrado.atribuicoes.s2 === 'g-a', 'normalizar descarta universo desconhecido e atribuição pendurada');
  ok(quebrado.grupos.every(g => { const v = new Set([g.id]); let p = g.pai; while (p) { if (v.has(p)) return false; v.add(p); p = (grupoPorId(quebrado, p) || {}).pai; } return true; }), 'normalizar quebra ciclo de pais');
  ok(quebrado.secoes.clientes === 'Sites de cliente', 'título de seção vazio volta ao padrão');
  ok(normalizarGrupos(null).grupos.length === 7, 'documento ausente nasce a semente');
}

// ——— B. A fiação ———
console.log('B. Fiação (app.js, index.html, css, sw):');
{
  ok(app.includes("from './grupos.js'") && app.includes("from './fluxos.js'"), 'o app importa os dois módulos novos');
  ok(app.includes('rascunhosDoc.organizacao = gruposDoc') && app.includes('doc.organizacao'), 'os grupos sincronizam como chave-irmã do documento de rascunhos (sem tocar no intermediário)');
  ok(app.includes("const CHAVE_GRUPOS = 'editor-sites:grupos'"), 'o documento de grupos mora no aparelho');
  ok(app.includes('function moverParaLixeira(') && app.includes('function restaurarDaLixeira(') && app.includes('function abrirEsvaziarLixeira(') && app.includes('function abrirExcluirPermanente('), 'o ciclo de vida tem lixeira, restauração dela, esvaziar e exclusão permanente');
  ok(app.includes("reg.lixeiraOrigem = regArquivado(reg) ? 'arquivado' : 'ativo'"), 'a lixeira lembra de onde o item veio (restaurar devolve ao lugar certo)');
  ok(!/data-acao="apagar"/.test(app), 'o cartão ativo não tem mais Apagar — excluir de vez é só da Lixeira');
  ok(app.includes('function abrirMenuAncora(') && app.includes('function montarCartao('), 'menu ancorado e fábrica de cartões existem');
  ok(app.includes('function abrirMoverPara(') && app.includes('Mover para…'), 'o menu ⋯ tem Mover para…');
  ok(app.includes('function criarSiteDoPedido(') && app.includes('Mover para Sites de clientes — criar o site'), 'o pedido aprova pelo menu ⋯ com a MESMA função do modal');
  ok(app.includes('function pintarGruposUniverso('), 'os dois universos pintam pela mesma função de grupos');
  ok(!app.includes('function pintarSubgruposClientes(') && !app.includes('function pintarGruposJonas('), 'as pinturas fixas antigas saíram');
  ok(app.includes("montarSeletorNascimento('livre')") && app.includes("id: 'novo-criar', rotulo: 'Criar página livre'"), 'o Novo site abre no modo livre, com Começar de um modelo como opção');
  ok(app.includes("function montarSeletorNascimento(inicial = 'modelo')"), 'o seletor da v25 aceita o modo inicial (componente reaproveitado)');
  ok(app.includes('function abrirFluxos(') && app.includes('function pintarFluxos('), 'a vista de Fluxos existe');
  ok(app.includes("id=\"btn-globais\"") && app.includes('globais-item'), 'Elementos globais é item fixo pintado dentro de Minhas páginas');
  ok(app.includes('function textoIntermediario(') && app.includes("cfg-intermediario"), 'o detalhe do intermediário mora nas Configurações');
  ok(app.includes('Studio v35'), 'o programa diz a versão corrente');
  ok(html.includes('class="barra-painel"') && html.includes('id="ponto-intermediario"'), 'a barra fina com o ponto de estado está no HTML');
  ok(html.includes('id="btn-novo-site"') && html.includes('class="btn-laranja btn-novo-site"'), 'o "+ Novo site" é linha própria de destaque');
  ok(!html.includes('id="btn-globais"') && !html.includes('id="modo-intermediario"') && !html.includes('faixa-texto'), 'saíram do HTML: o botão de globais do cabeçalho, o rodapé técnico e a faixa corrida');
  ok(html.includes('id="precisa-lista"') && html.includes('id="view-fluxos"') && html.includes('id="btn-fluxos"'), 'a lista Precisa de você, a vista de Fluxos e o atalho estão no HTML');
  // v35: a Lixeira é ABA dentro das pastas (contêineres por
  // universo, cada um com o seu botão de esvaziar) e o ⋯ da seção
  // mora no cabeçalho da vista da pasta, recebendo o universo por
  // data-secao-menu na pintura — os títulos das pastas seguem
  // vindo dos dados (gruposDoc.secoes).
  ok(html.includes('id="lista-lixeira-clientes"') && html.includes('id="lista-lixeira-paginas"') && html.includes('id="btn-esvaziar-lixeira"') && html.includes('id="btn-esvaziar-lixeira-paginas"') && html.includes('Esvaziar lixeira'), 'as lixeiras por universo, com os botões de esvaziar, estão no HTML (v35)');
  ok(html.includes('id="pasta-menu-btn"') && app.includes("setAttribute('data-secao-menu', pastaAbertaPainel)") && app.includes('gruposDoc.secoes.clientes') && app.includes('gruposDoc.secoes.modelos'), 'o menu da seção mora na vista da pasta e os títulos vêm dos dados (v35)');
  ok(css.includes('.painel-grade{') && css.includes('grid-template-areas:"secoes precisa"'), 'a grade de duas colunas do desktop está no CSS');
  ok(css.includes('.faixa-precisa[hidden]{display:none}'), 'a faixa Precisa de você some de verdade quando vazia (o [hidden] vence o display)');
  ok(css.includes('.menu-flutuante{') && css.includes('.btn-icone-acao{') && css.includes('.estado-linha{'), 'menu ⋯, botões de ícone e a linha única de estado estão no CSS');
  ok(css.includes('.barra-painel{') && !css.includes('.topo-painel'), 'a barra fina substituiu o cabeçalho de duas zonas');
  ok(/editor-sites-v35/.test(sw) && sw.includes("'./js/grupos.js'") && sw.includes("'./js/fluxos.js'"), 'cache do service worker na v31, ainda com os módulos da v26 na casca (pino atualizado na v31)');
}

// ——— C. Os fluxos ———
console.log('C. A cópia dos fluxos do Dash:');
{
  ok(FLUXOS.length === 2 && FLUXOS[0].titulo === 'Sites para Psicólogos' && FLUXOS[1].titulo === 'Studio — Sites para Psicólogos', 'as duas frentes do Dash estão na cópia');
  ok(FLUXOS[0].etapas.length === 9 && FLUXOS[0].subfluxos.length === 7 && FLUXOS[0].copias.length === 10, 'a frente do serviço tem as 9 etapas, os 7 subfluxos e os 10 textos para copiar');
  ok(FLUXOS[1].etapas.length === 5 && FLUXOS[1].subfluxos.length === 1 && FLUXOS[1].copias.length === 0, 'a frente do Studio tem as 5 etapas e o subfluxo de fases, sem textos para copiar');
  const selos = new Set(['AUTOMÁTICO', 'TILDA FAZ', 'VOCÊ FAZ']);
  const todas = [...FLUXOS[0].etapas, ...FLUXOS[0].subfluxos.flatMap(s => s.etapas), ...FLUXOS[1].etapas, ...FLUXOS[1].subfluxos.flatMap(s => s.etapas)];
  ok(todas.every(e => selos.has(e.selo) && e.titulo && e.titulo.length > 3), 'toda etapa tem selo válido e título');
  ok(FLUXOS_RETRATO.data === '26/12/2026' && /Dash/.test(FLUXOS_RETRATO.fonte), 'o retrato é datado e nomeia a fonte');
  const tudoTexto = JSON.stringify(FLUXOS);
  ok(!/getOwnerProofLink/.test(tudoTexto) && tudoTexto.includes('o endereço é pessoal e mora no Dash'), 'a URL pessoal dele NÃO entra na cópia — o item registra onde ela vive');
}

console.log(falhas ? `\n${falhas} FALHA(S) na v26.` : '\nSuíte v26 verde.');
process.exit(falhas ? 1 : 0);
