// Testes da rodada v18 do Studio — as três frentes pedidas pelo
// Jonas sobre os prints da v17 + a varredura de usabilidade:
//  1. Painel em blocos-acordeão que nascem FECHADOS a cada
//     abertura (estado só na memória) + contêiner largo no
//     desktop (respiro de 24–40px, grade ganhando colunas, textos
//     corridos com medida própria);
//  2. Sites de cliente subdivididos por situação (Abertos ·
//     Publicados · Arquivados) e a reconciliação que acha o repo
//     pelos CANDIDATOS (o caso da Beatriz: publicada por fora do
//     app, registro sem vínculo — o nome acha o repo);
//  3. Caso nomeado da Início: blocos identificáveis na prévia
//     (etiqueta com nome + onde se edita), cobertura de data-ed
//     completa, grupo Animações honesto (parallax real do céu do
//     Contato; o túnel sem porta é dito, não fingido) e nomes das
//     seções espelhando os blocos da página;
//  4. Defeitos da varredura corrigidos: pinça do enquadramento
//     (a dica prometia e o gesto não existia), foco de teclado
//     (--foco não era definido em tema nenhum), × do público
//     livre com área de toque de 40px, deslize-para-fechar das
//     folhas (com o touch-action que o gesto precisa).
// Rode: node scripts/teste-v18.mjs
import { readFileSync } from 'node:fs';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { gerarSiteHTML } from '../js/gerador.js';
import { reposCandidatos } from '../js/intermediario.js';
import { secoesDaPagina } from '../js/estado-jonas.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = ler('../js/app.js');
const html = ler('../index.html');
const css = ler('../css/editor.css');
const sw = ler('../sw.js');
const inter = ler('../js/intermediario.js');
const gerJ = ler('../js/gerador-jonas.js');
const ger = ler('../js/gerador.js');
const estJ = ler('../js/estado-jonas.js');
const globais = JSON.parse(ler('../estados/jonas/globais.json'));
const inicio = JSON.parse(ler('../estados/jonas/inicio.json'));

// ——— Bloco 1: a navegação do Painel ———
// v35 SUPEROU o desenho deste bloco: o acordeão da v18 (blocos
// que nascem fechados) virou PASTAS com abas (diretriz dele de
// 2026-12-30) — o Painel abre na grade de pastas, uma vista por
// vez, com volta; o estado segue só na memória da sessão, como
// ele pediu na v17. Os asserts abaixo são os da navegação nova,
// com o mesmo rigor; a cobertura comportamental mora no
// cenario-v35 e no teste-v35.
console.log('Bloco 1 — Painel em pastas (Frente 1; desenho novo na v35):');
ok(html.includes('id="pastas-grade"') && html.includes('id="painel-casa"'), 'a página inicial do Painel é a grade de pastas');
ok(html.includes('id="pasta-vista" hidden') && html.includes('id="btn-pasta-voltar"'), 'a vista da pasta nasce escondida e tem volta');
ok(html.includes('id="pasta-abas"') && html.includes('role="tablist"'), 'dentro da pasta, as divisões são abas');
for (const id of ['lista-sites', 'lista-pedidos', 'lista-jonas', 'lista-modelos', 'lista-arquivados-clientes', 'lista-lixeira-clientes', 'lista-arquivados-paginas', 'lista-lixeira-paginas'])
  ok(html.includes(`id="${id}"`), `o contêiner ${id} existe (um por pasta×aba)`);
ok(app.includes('let pastaAbertaPainel = null'), 'o estado da navegação vive numa variável da sessão');
ok(!app.includes("localStorage.setItem('editor-sites:pastas"), 'o estado da navegação NÃO persiste entre aberturas');
ok(app.includes('function pintarNavegacaoPainel('), 'a pintura da navegação é função própria');
ok(app.includes('function entrarNaPasta(') && app.includes('function voltarDasPastas('), 'entrar e voltar são funções próprias');
ok(css.includes('.pasta-cartao{') && css.includes('min-height:104px'), 'o cartão da pasta tem alvo generoso (104px)');
ok(css.includes('.aba-painel{') && css.includes('min-height:44px'), 'as abas têm alvo ≥44px');
ok(/editor-sites-v\d+/.test(sw), 'cache do service worker versionado');
ok(/Studio v\d+/.test(app), 'o rodapé do Painel traz a versão do Studio');

// ——— Bloco 1b: contêiner largo ———
console.log('Bloco 1b — contêiner do Painel (Frente 1, item do print):');
ok(css.includes('#view-painel{max-width:2560px'), 'o contêiner não é mais a coluna de 1060px');
ok(css.includes('padding:1.25rem clamp(1rem,2.2vw,2.5rem) 3rem'), 'respiro lateral por clamp (24–40px em telas ≥1440px); o respiro do topo encolheu na v26, com a barra fina');
ok(css.includes('.sub{color:var(--suave); max-width:520px'), 'a medida de leitura dos textos corridos segue própria (520px)');
// (v26: o rodapé técnico do Painel saiu do corpo — o estado do
// intermediário virou o ponto na barra e o texto mora nas
// Configurações.)
ok(!html.includes('id="modo-intermediario"') && app.includes('function textoIntermediario('), 'o rodapé técnico saiu do Painel; o detalhe mora nas Configurações');

// ——— Bloco 2: subgrupos por situação + Beatriz ———
console.log('Bloco 2 — subgrupos e reconciliação (Frente 2):');
// (v26: os subgrupos por situação viraram GRUPOS DE DADOS — os
// grupos-semente de js/grupos.js — e a situação é a RESERVA:
// publicado → Publicados, o resto → Em edição. Arquivados virou
// seção própria do Painel, única para clientes e páginas dele.)
ok(app.includes("'g-cli-publicados'") && app.includes("'g-cli-edicao'"), 'os grupos-semente de cliente existem (Publicados · Em edição)');
ok(app.includes("reg.publicado ? 'g-cli-publicados' : 'g-cli-edicao'"), 'publicado tem precedência na reserva (a situação classifica)');
ok(app.includes('function pintarGruposUniverso('), 'a pintura dos grupos é função própria, compartilhada pelos dois universos');
ok(app.includes('function enderecoPublicoDoRegistro('), 'o cartão usa o endereço público real (domínio conectado ou urlPublicada)');
ok(inter.includes('export function reposCandidatos('), 'o intermediário expõe os repos candidatos');
ok(inter.includes('export async function buscarEstadoPublicadoCandidatos('), 'a busca tenta os candidatos em ordem');
ok(app.includes("reg.urlPublicada = 'https://clientes-jonasaraujo.github.io/' + achado.repo + '/'"), 'a reconciliação grava o endereço público real');
ok(app.includes('reconciliacaoEmCurso'), 'a reconciliação só se marca feita ao TERMINAR (erro de rede não a queima)');
// O caso da Beatriz, como função pura: registro sem repo, domínio
// vazio, endereço que deriva errado, código vazio — só o NOME acha.
const beatriz = {
  id: 'demo-beatriz-lemos',
  ficha: { dominio: '', nomeCompleto: 'Beatriz Lemos' },
  publicacao: { endereco: 'www.beatrizlemos.com.br' },
  aprovacao: { codigo: '' }
};
const cand = reposCandidatos(beatriz);
ok(cand[cand.length - 1] === 'beatrizlemos' || cand.includes('beatrizlemos'), 'os candidatos incluem o repo derivado do nome (beatrizlemos)');
ok(cand[0] === 'wwwbeatrizlemos', 'o candidato do endereço vem antes (e erra — por isso a lista existe)');
const raiza = { id: 'raiza-cardoso', ficha: { dominio: 'raizacardoso.com.br' }, publicacao: { repo: 'raiza-cardoso', endereco: 'raizacardoso.com.br' }, aprovacao: { codigo: 'raizacardoso' } };
ok(reposCandidatos(raiza)[0] === 'raiza-cardoso', 'com o repo gravado, ele é o primeiro candidato (o caso normal não muda)');

// ——— Bloco 3: caso nomeado da Início ———
console.log('Bloco 3 — descoberta na Início (Frente 3, caso nomeado):');
const secoesInicio = secoesDaPagina(inicio);
ok(secoesInicio.find(s => s.id === 'tunel').nome === 'Abertura — Túnel e frentes', 'a seção do túnel se chama como o bloco da página');
ok(secoesInicio.find(s => s.id === 'contato').nome === 'Contato e rodapé', 'a seção do contato espelha o bloco (Contato e rodapé)');
const previaInicio = gerarPaginaJonasHTML(inicio, globais, { editor: true, rotulosPrevia: { 'secao:tunel': 'Abertura — Túnel e frentes · Conteúdo' } });
for (const alvo of ['canvas class="tunel__cena"', 'tunel__dica', 'tunel__local', 'contato__ceu', 'class="contato"']) {
  ok(previaInicio.includes(alvo), `a prévia emite o bloco ${alvo}`);
}
ok(previaInicio.includes('data-ed="secao:tunel"'), 'o túnel inteiro é clicável na prévia (section + canvas)');
ok(previaInicio.includes('data-ed="secao:contato"'), 'o contato e o céu de fotos são clicáveis na prévia');
ok(previaInicio.includes('data-ed="secao:estudio"'), 'o HTML cru do estúdio ganhou o marcador (só no editor)');
ok(previaInicio.includes("edTag.className = 'ed-tag'") && previaInicio.includes('ED_ROTULOS'), 'a ponte da prévia mostra a etiqueta com o nome do bloco');
ok(previaInicio.includes('Abertura — Túnel e frentes · Conteúdo'), 'a etiqueta usa o nome que o painel usa');
const publicadaInicio = gerarPaginaJonasHTML(inicio, globais, {});
ok(!publicadaInicio.includes('data-ed') && !publicadaInicio.includes('ed-tag'), 'a página PUBLICADA não carrega marcador nem etiqueta (só a prévia)');
// Parallax: sem o campo, a saída é a de hoje; com 0.5, o --p escala.
ok(!('parallax' in (inicio.conteudo.contato || {})), 'o estado da Início segue sem parallax (migração intacta)');
const inicioPar = JSON.parse(JSON.stringify(inicio));
inicioPar.conteudo.contato.parallax = 0.5;
const previaPar = gerarPaginaJonasHTML(inicioPar, globais, {});
const p0 = inicio.conteudo.contato.fotosFlutuantes[0].p;
ok(publicadaInicio.includes(`--p: ${p0}`), 'sem parallax, o --p sai como está no estado');
ok(previaPar.includes(`--p: ${Math.round(p0 * 0.5 * 1000) / 1000}`), 'com parallax 0.5, o --p da prévia/publicação escala de verdade');
// Grupo Animações no Design das páginas dele
ok(app.includes("grupo('Animações'") || app.includes('grupoAnimacoesJonas'), 'o Design das páginas dele tem o grupo Animações');
ok(app.includes('motion/campo.js'), 'o grupo diz onde a animação do túnel mora (motion/campo.js)');
// ATUALIZADO NA V28: fotos e velocidade do campo viraram estado
// (a porta de configuração existe); o que o painel NÃO alcança
// agora é o resto da coreografia — e o grupo segue dizendo.
ok(app.includes('segue cravado no código do site'), 'o grupo diz honestamente o que o painel NÃO alcança');
ok(app.includes('data-campo="conteudo.contato.parallax"'), 'o parallax do céu é campo de verdade do estado');
// Etiqueta também no editor de cliente
const previaCliente = gerarSiteHTML(JSON.parse(ler('../estados/clientes/raiza-cardoso.json')), { editor: true });
ok(previaCliente.includes("edTag.className = 'ed-tag'") && previaCliente.includes('ED_SECOES'), 'a prévia de cliente também mostra a etiqueta do bloco');
ok(!gerarSiteHTML(JSON.parse(ler('../estados/clientes/raiza-cardoso.json')), {}).includes('ed-tag'), 'o site de cliente publicado não carrega a etiqueta');

// ——— Bloco 4: defeitos da varredura corrigidos ———
console.log('Bloco 4 — varredura (Frente 3):');
ok(app.includes('pincaBase') && app.includes('ponteiros'), 'a pinça do enquadramento existe (dois ponteiros → zoom)');
ok(gerJ.includes('marcarCru'), 'a injeção de marcadores nos HTML crus é só no modo editor');
ok(css.includes('--foco:#e8834f') && css.includes('--foco:#b34a15'), 'a variável --foco existe nos dois temas');
ok(css.includes(':focus-visible{outline:2px solid var(--foco)'), 'o foco de teclado tem anel no programa inteiro');
ok(css.includes('min-width:2.5rem; min-height:2.5rem'), 'o × do público livre tem área de toque de 40px');
ok(css.includes('min-height:52px; touch-action:none'), 'a faixa da folha não deixa o navegador roubar o gesto');
ok(app.includes('dy > 80'), 'o deslize-para-fechar das folhas existe (limiar de 80px)');
ok(app.includes("catch (err) { /* ponteiro sem captura disponível"), 'a captura do ponteiro da folha é protegida (não derruba o gesto)');

console.log(falhas ? `\n✗ ${falhas} asserção(ões) falharam.` : '\n✓ v18: tudo certo');
process.exit(falhas ? 1 : 0);
