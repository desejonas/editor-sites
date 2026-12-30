// Testes da rodada v16 do Studio — três achados dos prints do Jonas
// na v15 + a disposição nova do cabeçalho do Painel:
//  1. modais sem botão de fechar redundante (× + "Fechar"/"Entendi");
//  2. pendências da faixa "Precisa de você" agrupadas por item;
//  3. prévia das páginas do Jonas com <base> (o CSS do site carrega);
//  4. cabeçalho do Painel em duas zonas, Bloquear quieto.
// Os itens 1, 2 e 4 vivem na interface (app.js/index.html/CSS) —
// aqui valem asserções sobre a fonte, que é onde o defeito morava;
// o item 3 é função pura do gerador e é testado gerando de verdade.
// Rode: node scripts/teste-v16.mjs
import { readFileSync } from 'node:fs';
import { gerarPaginaJonasHTML, basePrevia } from '../js/gerador-jonas.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/editor.css', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

// ——— Item 1: uma ação, uma via nos modais ———
console.log('Modais sem fechar redundante:');
ok(!app.includes("rotulo: 'Fechar'"), 'nenhum modal passa botão "Fechar" no rodapé');
ok(!app.includes("rotulo: 'Entendi'"), 'nenhum modal passa botão "Entendi" (fechar com outro nome)');
ok(app.includes("abrirModal('Elementos globais — todas as suas páginas'"), 'o modal Elementos globais continua existindo');
ok(app.includes("abrirModal('Ajustes do modelo — '"), 'o modal Ajustes do modelo continua existindo');
ok(app.includes("abrirModal('Histórico do modelo — '"), 'o modal Histórico do modelo continua existindo');
// v21 SUPEROU este desenho: publicar as páginas dele foi ligado
// (decisão dele de 2026-12-25) — o confirmar nasce desabilitado e
// acende com a cópia de segurança guardada (ver teste-v21).
ok(app.includes("id: 'pubjonas-confirmar', desabilitado: true"), 'v21: o confirmar da publicação dele nasce desabilitado e acende com a cópia de segurança');
for (const acao of ['Confirmar publicação', 'Excluir deste aparelho', 'Apagar site publicado', 'Usar foto', 'Cancelar'])
  ok(app.includes(`rotulo: '${acao}'`), `ação real preservada nos modais: ${acao}`);
// v35: o "Criar rascunho" era o primário do modal "Nova página do
// zero" que morava em Minhas páginas — a criação mudou para o
// cabeçalho ("+ Novo site"), onde o primário ganha o rótulo por
// modo na pintura do seletor ('Criar rascunho' no modo Com um
// modelo). A ação é a mesma; a via é a do cabeçalho.
ok(app.includes("id: 'novo-criar'") && app.includes(": 'Criar rascunho';"), 'ação real preservada nos modais: Criar rascunho (v35: rótulo do primário do "+ Novo site")');
// v30: o modal de campos faltantes passou a ser compartilhado com o
// envio por e-mail — o rótulo do botão primário virou parâmetro de
// prepararDocumentoCliente, e o fluxo de ver/gerar segue passando
// 'Gerar documento' (o botão na tela é o mesmo de sempre).
ok(app.includes("prepararDocumentoCliente(docId, 'Gerar documento'"), 'ação real preservada nos modais: Gerar documento (v30: rótulo passado ao preparo compartilhado)');
ok(css.includes('#modal-rodape:empty{display:none}'), 'rodapé de modal vazio some (sem faixa fantasma onde o Fechar saiu)');

// ——— Item 2: pendências agrupadas ———
console.log('Pendências agrupadas por item:');
ok(app.includes('const pendentes = new Map()'), 'pendências viram mapa por item');
ok(!app.includes('pendentes.push('), 'nenhum push solto na lista plana antiga');
ok((app.match(/anotarPendencia\(/g) || []).length >= 5, 'os 5 pontos de coleta usam anotarPendencia');
ok(app.includes('pendentes.size'), 'a faixa lê o mapa (size), não a lista');
ok(app.includes('— ${escHTML(frasePendencias(entrada.textos))}'), 'a frase sai como "Nome — pendências juntas" (v26: na linha tocável da lista Precisa de você)');
ok(app.includes("partes.slice(0, -1).join(', ') + ' e '"), 'a junção das pendências do mesmo item usa vírgula + "e"');

// ——— Item 3: <base> só na prévia ———
console.log('Prévia das páginas do Jonas com a base do site:');
const DIR = new URL('../estados/jonas/', import.meta.url).pathname;
const globais = JSON.parse(readFileSync(DIR + 'globais.json', 'utf8'));
const carregar = nome => JSON.parse(readFileSync(DIR + nome, 'utf8'));
const inicio = carregar('inicio.json'), ensaio = carregar('fotografia-ensaio.json'),
  psico = carregar('psicoterapia.json'), links = carregar('links.json');
ok(basePrevia(inicio) === 'https://jonasaraujo.com/', 'basePrevia da Início = raiz do site');
ok(basePrevia(ensaio) === 'https://jonasaraujo.com/fotografia/', 'basePrevia de página em subpasta = diretório dela');
ok(basePrevia(links) === 'https://jonasaraujo.com/', 'basePrevia da Links = raiz do site');
const prevInicio = gerarPaginaJonasHTML(inicio, globais, { editor: true });
ok(prevInicio.includes('<base href="https://jonasaraujo.com/">'), 'prévia da Início ganha <base> para o site');
ok(prevInicio.indexOf('<base ') < prevInicio.indexOf('rel="stylesheet"'), '<base> vem antes da folha de estilo no head da prévia');
ok(gerarPaginaJonasHTML(ensaio, globais, { editor: true }).includes('<base href="https://jonasaraujo.com/fotografia/">'), 'prévia do Ensaio ganha <base> para /fotografia/');
ok(gerarPaginaJonasHTML(psico, globais, { editor: true }).includes('<base href="https://jonasaraujo.com/">'), 'prévia da Psicoterapia (campanha) ganha <base>');
for (const [nome, est] of [['Início', inicio], ['Ensaio', ensaio], ['Psicoterapia', psico], ['Links', links]]) {
  const pub = gerarPaginaJonasHTML(est, globais);
  ok(!pub.includes('<base'), `publicação da ${nome} NÃO ganha <base> (o publicado não muda)`);
}

// ——— Item 4: cabeçalho do Painel ———
// (v26: o cabeçalho de duas zonas virou a BARRA FINA — marca +
// ponto de estado + ícones numa fileira só, e o "+ Novo site"
// desceu para uma linha própria de destaque. Os pinos abaixo
// guardam a invariante da v16 — uma fileira só, sem quebra, com
// o Bloquear quieto — na forma nova.)
console.log('Barra do Painel (v16 na forma da v26):');
ok(/id="btn-bloquear"/.test(html) && /class="btn-icone" id="btn-bloquear"/.test(html), 'Bloquear é botão de ícone quieto na barra (btn-icone)');
ok(!/class="btn-neutro" id="btn-bloquear"/.test(html), 'Bloquear não é mais um neutro igual aos outros');
ok(/btn-bloquear"[^>]*aria-label="Bloquear"/.test(html), 'Bloquear tem rótulo acessível');
ok(/\.barra-painel\{[^}]*align-items:center/.test(css), 'a barra alinha marca e ações ao centro');
ok(!/\.barra-painel\{[^}]*flex-wrap:wrap/.test(css), 'a barra não quebra para uma segunda fileira');
ok(/\.barra-painel-acoes\{[^}]*display:flex/.test(css), 'o grupo de ações da barra é uma fileira flex');
ok(!css.includes('.topo-painel'), 'o cabeçalho antigo de duas zonas saiu do CSS');
ok(css.includes('.btn-novo-site{width:100%'), 'no mobile, "+ Novo site" ganha a largura cheia');
ok(/editor-sites-v\d+/.test(sw), 'service worker com cache versionado'); // a versão exata é da suíte da rodada atual (v17)

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);
