// Testes da rodada v17 do Studio — a auditoria completa pedida pelo
// Jonas (prévia fiel, cobertura de parâmetros, mobile sem overflow,
// Painel reorganizado, modelos e site do serviço no Painel):
//  0. aviso de nova versão (PWA): SW novo ESPERA; a faixa aplica;
//  1. fidelidade da prévia: classe do <main> por formato, shim de
//     URL do srcdoc, --r natural das galerias, assets ao vivo —
//     tudo SÓ na prévia (a publicação não muda um byte por isto);
//  3. cobertura: o editor da campanha/Início/galerias/marcos fala
//     dos campos REAIS dos estados (os fantasmas saíram);
//  4. Painel: grupos, Raiza registrada, reconciliação, rascunhos
//     sincronizados (intermediário v5), faixa de sessão;
//  5. modelos no Painel e páginas do serviço migradas fiéis.
// Rode: node scripts/teste-v17.mjs
import { readFileSync, existsSync } from 'node:fs';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { repoDoSite } from '../js/intermediario.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = ler('../js/app.js');
const html = ler('../index.html');
const css = ler('../css/editor.css');
const sw = ler('../sw.js');
const gs = ler('../intermediario/apps-script-editor.gs');
const inter = ler('../js/intermediario.js');
const globais = JSON.parse(ler('../estados/jonas/globais.json'));
const estadoJonas = nome => JSON.parse(ler('../estados/jonas/' + nome + '.json'));

// ——— Bloco 0: aviso de nova versão ———
console.log('Bloco 0 — aviso de nova versão:');
ok(/editor-sites-v\d+/.test(sw), 'cache do service worker versionado');
ok(sw.includes("aplicar-atualizacao"), 'o SW aplica a atualização quando a faixa manda');
ok((sw.match(/self\.skipWaiting\(\)/g) || []).length === 1, 'a chamada skipWaiting() só existe no caminho da mensagem (a versão nova ESPERA)');
ok(html.includes('id="aviso-versao"') && html.includes('Nova versão do Studio'), 'a faixa de nova versão está no HTML');
ok(html.includes('registration.waiting') || html.includes('reg.waiting'), 'o registro observa o SW esperando');
ok(/Studio v\d+/.test(app), 'o rodapé do Painel diz a versão');

// ——— Bloco 1: fidelidade da prévia (só editor:true) ———
console.log('Bloco 1 — prévia fiel, publicação intocada:');
const ensaio = estadoJonas('fotografia-ensaio');
const prevEnsaio = gerarPaginaJonasHTML(ensaio, globais, { editor: true });
const pubEnsaio = gerarPaginaJonasHTML(ensaio, globais, {});
ok(prevEnsaio.includes('<main class="foto">'), 'galeria: a prévia põe class="foto" no <main> (o respiro sob o cabeçalho)');
// v21 SUPEROU: com a publicação das páginas dele ligada, a
// classe do <main> foi promovida ao gerador (prévia = publicação).
ok(pubEnsaio.includes('<main class="foto">'), 'v21: a publicação sai com a classe do <main>, como no ar');
ok(prevEnsaio.includes('URLPrevia'), 'a prévia traz o shim de URL (location about:srcdoc não mata o nav.js)');
ok(!pubEnsaio.includes('URLPrevia'), 'a publicação NÃO traz o shim');
ok(prevEnsaio.includes('edRazaoNatural'), 'a prévia traz o preenchimento do --r natural das galerias');
ok(!pubEnsaio.includes('edRazaoNatural'), 'a publicação NÃO traz o preenchimento de --r');
const musica = estadoJonas('musica');
ok(gerarPaginaJonasHTML(musica, globais, { editor: true }).includes('<main class="foto frente">'), 'frentes: <main class="foto frente"> na prévia');
const links = estadoJonas('links');
ok(gerarPaginaJonasHTML(links, globais, { editor: true }).includes('<main class="links">'), 'Links: <main class="links"> na prévia');
const lente = estadoJonas('lente');
ok(gerarPaginaJonasHTML(lente, globais, { editor: true }).includes('<main class="lente">'), 'Lente: <main class="lente"> na prévia');
const psico = estadoJonas('psicoterapia');
ok(gerarPaginaJonasHTML(psico, globais, { editor: true }).includes('<main class="wrap">'), 'campanha: <main class="wrap"> na prévia');
ok(gerarPaginaJonasHTML(psico, globais, {}).includes('<main class="wrap">'), 'v21: a campanha publica com <main class="wrap">, como no ar');
const comAssetsVivos = gerarPaginaJonasHTML(musica, globais, { editor: true, assetsHTML: '<link rel="stylesheet" href="./assets/frente-TESTE.css">' });
ok(comAssetsVivos.includes('frente-TESTE.css'), 'assets ao vivo entram na prévia quando o app os passa');
ok(!gerarPaginaJonasHTML(musica, globais, {}).includes('frente-TESTE.css'), 'assets ao vivo NUNCA entram na publicação');
ok(app.includes('garantirAssetsVivos'), 'o app busca os assets da página no ar ao abrir a página');
const rua = estadoJonas('fotografia-rua');
ok(gerarPaginaJonasHTML(rua, globais, { editor: true }).includes('foto-item--hero'), 'Rua: a prévia repõe a classe foto-item--hero da foto de abertura');
ok(gerarPaginaJonasHTML(rua, globais, {}).includes('foto-item--hero'), 'v21: a Rua publica com a classe da foto de abertura, como no ar');

// ——— Bloco 3: cobertura de parâmetros ———
console.log('Bloco 3 — controles sobre os campos reais:');
ok(app.includes('data-palavras'), 'campanha: as palavras do rótulo do herói são editáveis');
ok(app.includes("editorLista('conteudo.faq.itens'"), 'campanha: o FAQ edita faq.itens (o campo real)');
ok(app.includes("'pacote': () => ({ qtd: '', total: '', porSessao: '' })"), 'campanha: pacotes do valor têm fábrica própria');
ok(app.includes("editorLista('conteudo.citacao.linhas'"), 'campanha: a citação edita as linhas reais');
ok(app.includes("editorLista('conteudo.rodapeLinhasHTML'"), 'campanha: o rodapé edita rodapeLinhasHTML');
ok(app.includes('conteudo.scriptsFinaisHTML'), 'campanha: os scripts finais ganharam campo (Bastidores)');
ok(!app.includes("campo('conteudo.faqTitulo'"), 'fantasma fora: conteudo.faqTitulo não é mais campo');
ok(!app.includes("campo('conteudo.rodapeHTML'"), 'fantasma fora: conteudo.rodapeHTML não é mais campo');
ok(!app.includes("lista('conteudo.faq'"), 'fantasma fora: conteudo.faq não é mais tratado como lista solta');
ok(app.includes('data-botao-caso'), 'Início: o botão de cada caso do túnel é editável (rótulo + destino)');
ok(app.includes("campo('conteudo.indice.cabecalhoHTML'"), 'Início: o cabeçalho do índice ganhou campo');
ok(app.includes("campo('conteudo.parametros.ordem'"), 'linha do tempo: a ordem dos marcos é editável');
ok(app.includes('conteudo.contato.fotosFlutuantes') && app.includes("'Posição horizontal no céu — x (%)', 'numero'"), 'Início: fotos flutuantes do contato têm posição/tamanho editáveis');
ok(app.includes("J_NOVOS['faq-item']") || app.includes("'faq-item': () => ({ p: '', r: '', r2: '' })"), 'modelos: item de FAQ nasce com o campo r2');

// ——— Bloco 4: Painel reorganizado ———
console.log('Bloco 4 — Painel:');
// (v26: os títulos dos grupos viraram DADOS — moram na semente
// de js/grupos.js, não mais em constante do app.)
const gruposJs = ler('../js/grupos.js');
for (const g of ['Páginas de jonasaraujo.com', 'Fotografia', 'Links', 'Meu serviço — sites.jonasaraujo.com', 'Endereço antigo e testes'])
  ok(gruposJs.includes(`'${g}'`) || gruposJs.includes(g), 'grupo no Painel: ' + g);
ok(app.includes('gruposFechados') && app.includes('editor-sites:grupos-fechados'), 'grupos recolhíveis com estado guardado');
ok(html.includes('id="faixa-sessao"'), 'a faixa de sessão existe no HTML');
ok(app.includes("faixaSessao.hidden = !!lerSessao()"), 'a faixa aparece só sem sessão');
ok(app.includes('btn-entrar-sessao'), 'a faixa tem o botão Entrar ligado');
ok(app.includes('reconciliarComIntermediario'), 'a reconciliação de status roda ao abrir o Painel');
ok(app.includes('buscarEstadoPublicado'), 'a reconciliação confirma a publicação pelo intermediário');
ok(app.includes('agendarSyncRascunho') && app.includes('enviarRascunhos'), 'rascunhos de cliente sincronizam pelo intermediário');
ok(inter.includes('VERSAO_INTERMEDIARIO_ESPERADA = 6'), 'o Studio espera o intermediário v6 (v20)');
ok(inter.includes("post('ler-rascunhos'") && inter.includes("post('gravar-rascunhos'"), 'o cliente fala os tipos de rascunho');
ok(gs.includes('var VERSAO_INTERMEDIARIO = 7'), 'o .gs está na versão 7 (fonte da v30; a implantação é o passo seguinte)');
ok(gs.includes("'ler-rascunhos'") && gs.includes("'gravar-rascunhos'") && gs.includes('ARQ_RASCUNHOS'), 'o .gs traz os tipos de rascunho');
ok(gs.includes("'rascunhos'"), 'o recurso rascunhos é anunciado no ping');
ok(app.includes('Abrir no navegador'), 'cartões têm "Abrir no navegador"');
// (v26: a explicação Arquivar × Apagar SAIU do corpo dos cartões
// por decisão dele — vive nas confirmações e na introdução da
// seção Arquivados; a exclusão definitiva só existe na Lixeira.)
ok(app.includes('arquivar não apaga nada'), 'a diferença Arquivar × Excluir está escrita na aba Arquivados (v35: o texto mora na pintura da aba, em app.js)');
ok(app.includes('function abrirExcluirPermanente(') && app.includes('Excluir permanentemente…'), 'o caminho de excluir de vez parte do cartão da Lixeira');

// Raiza registrada (uso interno do Painel — nunca vitrine)
const raizaPath = new URL('../estados/clientes/raiza-cardoso.json', import.meta.url);
ok(existsSync(raizaPath), 'o estado da Raiza existe em estados/clientes/');
const raiza = JSON.parse(readFileSync(raizaPath, 'utf8'));
ok(raiza.ficha.nomeCompleto === 'Raiza Cardoso' && raiza.ficha.crp === '02/20053', 'Raiza com os dados reais dela');
ok(raiza.ficha.dominio === 'raizacardoso.com.br', 'domínio da Raiza certo');
ok(raiza.publicacao.repo === 'raiza-cardoso', 'o repositório real dela está gravado no estado');
ok(repoDoSite(raiza) === 'raiza-cardoso', 'repoDoSite respeita o repositório gravado (não deriva errado do domínio)');
ok(raiza.saude.dominioConectado && raiza.saude.https, 'Raiza consta entregue (domínio + HTTPS)');
ok(app.includes('semearClientes'), 'a semeadura de clientes entregues existe');

// ——— Bloco 5: modelos e serviço no Painel ———
console.log('Bloco 5 — modelos e serviço:');
ok(html.includes('id="lista-modelos"'), 'a seção de Modelos existe no Painel');
ok(app.includes('pintarModelos') && app.includes('abrirDemoModelo'), 'os modelos abrem demonstração e Ajustes do modelo');
ok(app.includes('DEMO_SLUG_MODELO'), 'cada modelo tem o endereço da demonstração no ar');
ok(app.includes('semearServico'), 'a semeadura das páginas do serviço existe');
for (const nome of ['inicio', 'obrigado', 'prova']) {
  const p = new URL('../estados/servico/' + nome + '.json', import.meta.url);
  ok(existsSync(p), 'estado do serviço: ' + nome);
  const est = JSON.parse(readFileSync(p, 'utf8'));
  ok(est.tipo === 'servico' && est.pagina.formato === 'preservada' && est.pagina.usaGlobais === false, nome + ': tipo servico, preservada, sem os globais do jonasaraujo.com');
  const gerado = gerarPaginaJonasHTML(est, globais, {});
  ok(!gerado.includes('<header class="nav"'), nome + ': a geração NÃO injeta o cabeçalho global do jonasaraujo.com');
  ok(gerado.includes(est.conteudo.corpoHTML.slice(0, 80)), nome + ': o corpo preservado sai inteiro na geração');
  ok(!gerado.includes('SCRIPT_TEMA') && est.cabeca.varianteScripts === 'nenhum', nome + ': sem os scripts de tema do site pessoal');
}

// ——— Bloco 2: mobile do editor ———
console.log('Bloco 2 — mobile sem overflow:');
ok(css.includes('.folha-cab{display:flex'), 'as folhas inferiores têm cabeçalho próprio no mobile');
ok(css.includes('.folha-fechar{'), 'o botão Fechar da folha existe no CSS');
ok(html.includes('data-fechar-folha'), 'o painel de abas tem o Fechar da folha');
ok(app.includes('data-fechar-folha'), 'o trilho de seções tem o Fechar da folha');
ok(css.includes('.selo-rascunho{max-width:9rem'), 'o selo da barra trunca com reticências (não vaza)');
ok(css.includes('.barra-centro{order:5'), 'o seletor de aparelho desce para a segunda linha da barra');
ok(css.includes('.barra-acoes{flex-wrap:wrap'), 'as ações da barra quebram dentro da barra (Publicar inteiro)');

console.log(falhas ? `\n${falhas} FALHA(S)` : '\n✓ v17: tudo certo');
process.exit(falhas ? 1 : 0);
