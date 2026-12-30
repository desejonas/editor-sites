// Teste da rodada v28 — Conversão de Editabilidade das páginas
// do Jonas (programa "Ajuste tudo isso", fila da auditoria de
// editabilidade). O que esta suíte prova, sem navegador:
//  A. O texto rico (js/texto-rico.js): analisar e emitir devolve
//     a string idêntica em TODOS os campos reais convertidos; o
//     que o analisador não conhece vira segmento 'cru' intacto.
//  B. As decomposições (js/secoes-inicio.js): Estúdio, cabeçalho
//     do Índice e citação do Contato decompõem e remontam byte a
//     byte; entrada divergente do esqueleto é recusada (null).
//  C. Os conversores (js/conversao-v28.js): a semente antiga
//     convertida rende a página de antes; idempotentes; não
//     mutam a entrada; o campo do túnel nasce com os padrões.
//  D. As correções de abertura: as cinco da v28 convertem as
//     duas metades intactas, pulam a metade editada, ignoram o
//     carimbo e são idempotentes.
//  E. A PROVA BYTE A BYTE: as 17 páginas, dos estados novos,
//     idênticas às renderizações "antes" da rodada (capturadas
//     do sync 35 em qa-studio/relatorios/2026-12-26/rodada-v28/
//     antes/, selo normalizado) — na Início, a única diferença
//     admitida é o script da configuração do campo, cujo
//     conteúdo é conferido contra os padrões. E os estados
//     ANTIGOS rendem idênticos pelo leitor tolerante.
//  F. A ordem da Início: secoesDaPagina segue o estado;
//     reordenar muda a ordem das seções no HTML gerado.
//  G. A Psicologia ganha a seção do destino; a Fotografia-índice
//     e as galerias ganham marcadores por bloco e por foto só na
//     prévia (o publicado não tem data-ed nenhum).
//  H. As cores da campanha (js/cores-campanha.js): as 9
//     variáveis do :root, a troca de um valor sem tocar no
//     resto da folha, e a ida-e-volta.
//  I. A fiação no app/sw: componentes do painel, gestos,
//     versão v28 e os módulos novos na casca do SW.
// Uso: node scripts/teste-v28.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { analisarTextoRico, textoRicoHTML, segmentosDe } from '../js/texto-rico.js';
import { decomporEstudio, decomporCabecalhoIndice, decomporCitacaoContato, estudioHTMLDe, scriptConfigCampo } from '../js/secoes-inicio.js';
import { converterInicioV28, converterTextosV28, CAMPO_FOTOS_PADRAO } from '../js/conversao-v28.js';
import { aplicarCorrecoesDeAbertura, CORRECOES_ABERTURA } from '../js/correcoes.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { secoesDaPagina, ordemInicio } from '../js/estado-jonas.js';
import { variaveisDoCSS, aplicarVariavelCSS } from '../js/cores-campanha.js';
import {
  SEMENTE_JONAS_INICIO_V27, SEMENTE_JONAS_MUSICA_V27,
  SEMENTE_JONAS_ARTES_CENICAS_V27, SEMENTE_JONAS_ARTES_VISUAIS_V27,
  SEMENTE_JONAS_ESCRITA_V27
} from '../js/sementes-v28.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const app = ler('../js/app.js');
const sw = ler('../sw.js');
const DIR = new URL('../estados/jonas/', import.meta.url).pathname;
const ANTES = new URL('../../qa-studio/relatorios/2026-12-26/rodada-v28/antes/', import.meta.url).pathname;
const globais = JSON.parse(readFileSync(DIR + 'globais.json', 'utf8'));
const norm = h => h.replace(/(estado v\d+ · )[^·]+( · NÃO editar)/, '$1CARIMBO$2');
const renderAntes = caminho => readFileSync(ANTES + caminho, 'utf8');

// ——— A. Texto rico ———
console.log('A. Texto rico — ida-e-volta sobre o corpus real:');
{
  const ini = SEMENTE_JONAS_INICIO_V27.conteudo;
  const campos = [ini.tunel.fraseHTML, ini.indice.cabecalhoHTML && '', ...ini.indice.itens.map(it => it.descricaoHTML)];
  const corpus = [ini.tunel.fraseHTML, ...ini.indice.itens.map(it => it.descricaoHTML),
    ...SEMENTE_JONAS_MUSICA_V27.conteudo.marcos.map(m => m.textoHTML),
    ...SEMENTE_JONAS_ARTES_CENICAS_V27.conteudo.atos.flatMap(a => a.textosHTML),
    ...SEMENTE_JONAS_ARTES_VISUAIS_V27.conteudo.paineis.map(p => p.textoHTML),
    ...SEMENTE_JONAS_ESCRITA_V27.conteudo.capitulos.map(cp => cp.textoHTML)].filter(x => typeof x === 'string');
  ok(corpus.length >= 50, `o corpus tem ${corpus.length} campos reais`);
  ok(corpus.every(h => textoRicoHTML(analisarTextoRico(h)) === h), 'analisar → emitir devolve a string idêntica em todos');
  const sintetico = 'Texto com <a href="https://exemplo.com/x" target="_blank" rel="noopener">link externo</a>, <a href="./fotografia">interno</a>,<br />quebra, <em>itálico</em>, <span data-ancora="4">âncora</span> e <span class="citacao__destaque">destaque</span>.';
  ok(textoRicoHTML(analisarTextoRico(sintetico)) === sintetico, 'o sintético com os seis tipos também volta idêntico');
  const desconhecido = 'Antes <strong>forte</strong> depois';
  const segsDesc = analisarTextoRico(desconhecido);
  ok(textoRicoHTML(segsDesc) === desconhecido, 'marcação desconhecida atravessa intacta (segmentos crus de texto)');
  const aninhado = '<a href="./x">rótulo <em>com</em> marca</a>';
  ok(textoRicoHTML(analisarTextoRico(aninhado)) === aninhado, 'link com marcação dentro vira cru e volta idêntico');
  ok(segmentosDe({ textoHTML: 'a<br />b' }, 'texto', 'textoHTML').length === 3, 'o leitor tolerante analisa o campo antigo');
  ok(segmentosDe({ texto: [{ tipo: 'texto', texto: 'x' }] }, 'texto', 'textoHTML')[0].texto === 'x', 'o leitor tolerante prefere o campo novo');
}

// ——— B. Decomposições ———
console.log('B. Decomposições da Início — remontagem byte a byte:');
{
  const c = SEMENTE_JONAS_INICIO_V27.conteudo;
  const est = decomporEstudio(c.estudioHTML);
  ok(!!est, 'o Estúdio decompõe');
  ok(est && est.paragrafos.length === 9 && est.equipe.length === 5 && est.notas.length === 10, 'Estúdio: 9 parágrafos, 5 frentes, 10 notas');
  ok(est && estudioHTMLDe(est) === c.estudioHTML, 'o Estúdio remontado é a string idêntica');
  const cab = decomporCabecalhoIndice(c.indice.cabecalhoHTML);
  ok(!!cab && cab.filtros.length === 7 && cab.filtros[0].ativo === true, 'o cabeçalho do Índice decompõe: título + 7 filtros, o primeiro ativo');
  const cit = decomporCitacaoContato(c.contato.citacaoHTML);
  ok(!!cit && cit.linhas.length === 2 && cit.linhas[1].filter(s => s.tipo === 'destaque').length === 2, 'a citação decompõe: 2 linhas, 2 destaques na segunda');
  ok(decomporEstudio('<section class="estudio">outra coisa</section>') === null, 'HTML fora do esqueleto é recusado (null) — o campo cru fica');
  ok(decomporCitacaoContato('<figure class="citacao"><blockquote>sem linhas</blockquote></figure>') === null, 'citação fora do esqueleto é recusada');
}

// ——— C. Conversores ———
console.log('C. Conversores — a página convertida é a página de antes:');
{
  const pares = [
    [SEMENTE_JONAS_INICIO_V27, converterInicioV28],
    [SEMENTE_JONAS_MUSICA_V27, converterTextosV28],
    [SEMENTE_JONAS_ARTES_CENICAS_V27, converterTextosV28],
    [SEMENTE_JONAS_ARTES_VISUAIS_V27, converterTextosV28],
    [SEMENTE_JONAS_ESCRITA_V27, converterTextosV28]
  ];
  for (const [semente, converter] of pares) {
    const antes = renderAntes(semente.pagina.caminho);
    let depois = norm(gerarPaginaJonasHTML(converter(clone(semente)), globais));
    if (semente.pagina.caminho === 'index.html') depois = depois.replace(/\n  <script>window\.__campoConfig = [^\n]*<\/script>/, '');
    ok(depois === antes, `${semente.pagina.caminho}: semente convertida rende byte a byte a página de antes`);
    const copia = clone(semente);
    converter(copia);
    ok(JSON.stringify(copia) === JSON.stringify(semente), `${semente.pagina.caminho}: o conversor não muta a entrada`);
    const uma = converter(clone(semente));
    ok(JSON.stringify(converter(uma)) === JSON.stringify(uma), `${semente.pagina.caminho}: o conversor é idempotente`);
  }
  const iniConv = converterInicioV28(clone(SEMENTE_JONAS_INICIO_V27));
  ok(iniConv.conteudo.tunel.campo.fotos.length === 133 && iniConv.conteudo.tunel.campo.velocidade === 1, 'o campo do túnel nasce com as 133 fotos de hoje e velocidade 1');
  ok(JSON.stringify(iniConv.conteudo.tunel.campo.fotos) === JSON.stringify(CAMPO_FOTOS_PADRAO), 'a lista padrão é a congelada do banco (fluxo + trabalhos)');
  ok(iniConv.conteudo.ordemSecoes.join() === 'estudio,metodo,indice', 'a ordem das seções nasce na canônica');
  ok(!('estudioHTML' in iniConv.conteudo) && !('cabecalhoHTML' in iniConv.conteudo.indice) && !('citacaoHTML' in iniConv.conteudo.contato) && !('fraseHTML' in iniConv.conteudo.tunel), 'os campos crus convertidos saem do estado');
}

// ——— D. Correções de abertura ———
console.log('D. Correções de abertura v28 — por metade, idempotentes:');
{
  const memoria = new Map();
  const lerReg = id => memoria.get(id) || null;
  const gravarReg = (id, reg) => memoria.set(id, reg);
  const sementes = {
    'jonas-inicio': SEMENTE_JONAS_INICIO_V27, 'jonas-musica': SEMENTE_JONAS_MUSICA_V27,
    'jonas-artes-cenicas': SEMENTE_JONAS_ARTES_CENICAS_V27, 'jonas-artes-visuais': SEMENTE_JONAS_ARTES_VISUAIS_V27,
    'jonas-escrita': SEMENTE_JONAS_ESCRITA_V27
  };
  for (const [id, s] of Object.entries(sementes)) {
    // carimbo diferente do da semente: a correção tem de casar
    // pelo conteúdo (ignorarCarimbo), como a v24 ensinou.
    const comCarimbo = { ...clone(s), atualizadoEm: '2026-12-26T10:00:00.000Z' };
    memoria.set(id, { rascunho: clone(comCarimbo), publicado: clone(comCarimbo), historico: [], histIdx: -1 });
  }
  const feitas = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  const dasV28 = feitas.filter(f => f.correcao.endsWith('-v28'));
  ok(dasV28.length === 5 && dasV28.every(f => f.partes.length === 2), 'as cinco correções convertem as duas metades de cada registro');
  ok(memoria.get('jonas-inicio').rascunho.conteudo.estudio && memoria.get('jonas-musica').rascunho.conteudo.marcos[0].texto, 'o conteúdo convertido está no formato novo');
  ok(aplicarCorrecoesDeAbertura(lerReg, gravarReg).filter(f => f.correcao.endsWith('-v28')).length === 0, 'segunda abertura: não-ato (idempotente)');
  const editado = clone(SEMENTE_JONAS_MUSICA_V27);
  editado.conteudo.titulo = 'Título que o Jonas editou';
  memoria.set('jonas-musica', { rascunho: editado, publicado: clone(SEMENTE_JONAS_MUSICA_V27), historico: [], histIdx: -1 });
  const feitas2 = aplicarCorrecoesDeAbertura(lerReg, gravarReg).filter(f => f.correcao.endsWith('-v28'));
  ok(feitas2.length === 1 && feitas2[0].partes.join() === 'publicado', 'metade editada além da semente: só a intacta converte');
  ok(memoria.get('jonas-musica').rascunho.conteudo.titulo === 'Título que o Jonas editou' && memoria.get('jonas-musica').rascunho.conteudo.marcos[0].textoHTML, 'a edição dele fica como ele deixou (formato antigo, lido pelo leitor tolerante)');
  ok(CORRECOES_ABERTURA.filter(c => c.id.endsWith('-v28')).every(c => c.ignorarCarimbo), 'as cinco correções ignoram o carimbo, como a v24');
}

// ——— E. Prova byte a byte ———
console.log('E. Prova byte a byte — as 17 páginas contra o "antes" do sync 35:');
{
  const arquivos = readdirSync(DIR).filter(x => x.endsWith('.json') && x !== 'globais.json');
  ok(arquivos.length === 17, 'são 17 páginas');
  for (const f of arquivos) {
    const e = JSON.parse(readFileSync(DIR + f, 'utf8'));
    let depois = norm(gerarPaginaJonasHTML(e, globais));
    if (e.pagina.caminho === 'index.html') {
      const m = /\n  <script>window\.__campoConfig = (\{.*?\});<\/script>/.exec(depois);
      ok(!!m, 'index.html: o script da configuração do campo está no head');
      const cfg = m ? JSON.parse(m[1]) : null;
      ok(cfg && JSON.stringify(cfg.fotos) === JSON.stringify(CAMPO_FOTOS_PADRAO) && cfg.velocidade === 1, 'index.html: a configuração emitida é a padrão (133 fotos, velocidade 1)');
      depois = depois.replace(/\n  <script>window\.__campoConfig = [^\n]*<\/script>/, '');
    }
    if (e.pagina.caminho === 'psicoterapia.html') {
      // v33/v34 (mudança intencional registrada): a campanha ganhou
      // o bloco de diretrizes do Jonas no <head> (eyebrow de linha
      // única, geometria compartilhada do slot da foto e da barra
      // de WhatsApp, dos tokens de js/geometria.js). Fora o bloco,
      // a página segue byte a byte a de antes — é o que se
      // compara aqui.
      depois = depois.replace(/\n<style>\/\* Diretrizes do Jonas \(v34\)[^<]*<\/style>/, '');
    }
    ok(depois === renderAntes(e.pagina.caminho), `${e.pagina.caminho}: byte-idêntica à de antes`);
    const previa = gerarPaginaJonasHTML(e, globais, { editor: true, rotulosPrevia: {} });
    ok(!gerarPaginaJonasHTML(e, globais).includes('data-ed'), `${e.pagina.caminho}: o publicado não carrega data-ed nenhum`);
    void previa;
  }
  // Os estados ANTIGOS (sementes) pelo leitor tolerante:
  for (const semente of [SEMENTE_JONAS_INICIO_V27, SEMENTE_JONAS_MUSICA_V27, SEMENTE_JONAS_ARTES_CENICAS_V27, SEMENTE_JONAS_ARTES_VISUAIS_V27, SEMENTE_JONAS_ESCRITA_V27]) {
    ok(norm(gerarPaginaJonasHTML(clone(semente), globais)) === renderAntes(semente.pagina.caminho), `${semente.pagina.caminho}: a semente ANTIGA rende idêntica (registro não convertido não quebra)`);
  }
  // Sem campo no estado, nenhum script de configuração:
  const semCampo = clone(SEMENTE_JONAS_INICIO_V27);
  ok(!gerarPaginaJonasHTML(semCampo, globais).includes('__campoConfig'), 'estado pré-v28 não emite configuração do campo');
  ok(scriptConfigCampo(null) === '' && scriptConfigCampo({ fotos: ['./a.jpg'], velocidade: 2 }).includes('"velocidade":2'), 'scriptConfigCampo: vazio sem campo; com campo, emite os valores');
}

// ——— F. Ordem da Início ———
console.log('F. Ordem das seções da Início — do estado para a página:');
{
  const iniNovo = JSON.parse(readFileSync(DIR + 'inicio.json', 'utf8'));
  ok(secoesDaPagina(iniNovo).map(s => s.id).join() === 'pagina,tunel,estudio,metodo,indice,contato,globais', 'a lista de seções nasce na ordem canônica');
  const virado = clone(iniNovo);
  virado.conteudo.ordemSecoes = ['indice', 'estudio', 'metodo'];
  ok(secoesDaPagina(virado).map(s => s.id).join() === 'pagina,tunel,indice,estudio,metodo,contato,globais', 'a lista de seções segue a ordem do estado');
  const htmlVirado = gerarPaginaJonasHTML(virado, globais);
  ok(htmlVirado.indexOf('class="indice"') < htmlVirado.indexOf('class="estudio"') && htmlVirado.indexOf('class="estudio"') < htmlVirado.indexOf('class="metodo"'), 'o HTML gerado sai na ordem nova (Índice, Estúdio, Método)');
  ok(ordemInicio(clone(SEMENTE_JONAS_INICIO_V27)).join() === 'estudio,metodo,indice', 'estado sem ordemSecoes (pré-v28) vale a canônica');
  const parcial = clone(iniNovo);
  parcial.conteudo.ordemSecoes = ['indice'];
  ok(ordemInicio(parcial).join() === 'estudio,metodo,indice', 'ordem parcial se completa na canônica (a receita da v23: quem falta entra na posição canônica)');
}

// ——— G. Psicologia e marcadores ———
console.log('G. Psicologia exposta e marcadores da prévia:');
{
  const psi = JSON.parse(readFileSync(DIR + 'psicologia.json', 'utf8'));
  ok(secoesDaPagina(psi).some(s => s.id === 'destino'), 'a Psicologia tem a seção Destino do redirecionamento');
  const fot = JSON.parse(readFileSync(DIR + 'fotografia.json', 'utf8'));
  const previaFot = gerarPaginaJonasHTML(fot, globais, { editor: true, rotulosPrevia: {} });
  ok(previaFot.includes('data-ed="bloco:0"') && previaFot.includes('data-ed="foto:0:0"'), 'a prévia da Fotografia endereça bloco e foto');
  const previaIni = gerarPaginaJonasHTML(JSON.parse(readFileSync(DIR + 'inicio.json', 'utf8')), globais, { editor: true, rotulosPrevia: {} });
  ok(previaIni.includes('data-ed="caso:0"') && previaIni.includes('data-ed="indice:0"') && previaIni.includes('data-ed="flutuante:0"'), 'a prévia da Início endereça caso, item do Índice e foto flutuante');
  const previaMus = gerarPaginaJonasHTML(JSON.parse(readFileSync(DIR + 'musica.json', 'utf8')), globais, { editor: true, rotulosPrevia: {} });
  ok(previaMus.includes('data-ed="marco:0"'), 'a prévia da Música endereça o marco');
}

// ——— H. Cores da campanha ———
console.log('H. Cores da campanha — variáveis do :root como dados:');
{
  const psi = JSON.parse(readFileSync(DIR + 'psicoterapia.json', 'utf8'));
  const css = psi.conteudo.cssInline;
  const vars = variaveisDoCSS(css);
  ok(vars.length === 9 && vars[0].nome === '--papel' && vars[0].valor === '#faefd6', 'as 9 variáveis do :root são lidas, na ordem da folha');
  const trocado = aplicarVariavelCSS(css, '--destaque', '#123456');
  ok(trocado.includes('--destaque:#123456') && trocado.length === css.length, 'trocar uma cor muda só o valor dela (mesmo tamanho de folha)');
  ok(aplicarVariavelCSS(trocado, '--destaque', '#a39b46') === css, 'a ida-e-volta devolve a folha idêntica');
  ok(aplicarVariavelCSS(css, '--inexistente', '#000000') === css, 'variável ausente: a folha fica como está');
  const htmlAntes = renderAntes('psicoterapia.html');
  const psiTrocado = clone(psi);
  psiTrocado.conteudo.cssInline = trocado;
  ok(norm(gerarPaginaJonasHTML(psiTrocado, globais)).includes('--destaque:#123456'), 'a cor nova chega à página gerada');
  void htmlAntes;
}

// ——— I. Fiação ———
console.log('I. Fiação no app e no service worker:');
{
  ok(app.includes('Studio v35'), 'o programa diz v31');
  ok(/editor-sites-v35/.test(sw) && ["'./js/texto-rico.js'", "'./js/secoes-inicio.js'", "'./js/conversao-v28.js'", "'./js/cores-campanha.js'", "'./js/sementes-v28.js'"].every(m => sw.includes(m)), 'o SW está na v31 com os cinco módulos da v28 na casca');
  ok(app.includes('function editorTextoRico') && app.includes('data-rico-op') && app.includes('data-rico-add'), 'o editor de texto rico está no painel, com operações e acréscimos');
  ok(app.includes('function selecaoItemJonas') && app.includes('function specItemJonas') && app.includes('function selecaoSecaoJonas'), 'a seleção com gestos das páginas dele existe');
  ok(app.includes('tratarCliqueItemJonas') && app.includes('selecaoDaPreviaJonas(d.campo, d.migalhas)'), 'o clique da prévia navega ao item e a ed-selecao usa a seleção rica');
  ok(app.includes('data-jadd-tipo') && app.includes("'bloco-citacaoFoto'") && app.includes("'bloco-mergulhe'"), 'a galeria cria blocos de todos os tipos');
  ok(app.includes('function campoClasseCSS') && app.includes('campoClasseCSS(`${cam}.colunas`'), 'colunas/proporção/recorte viraram seletores de classes reais');
  ok(app.includes('function grupoCoresCampanha') && app.includes('data-cor-campo'), 'as cores da campanha estão na aba Design');
  ok(app.includes("case 'destino':") && app.includes("campo('conteudo.destino'"), 'a Psicologia tem os quatro campos no painel');
  ok(app.includes('function editorCampoFotos') && app.includes('data-jlote-campo'), 'o campo de fotos do túnel tem editor (linhas + lote)');
  ok(app.includes('function posicaoInicioHTML') && app.includes('ligarArrastoTrilhoInicio') && app.includes('data-pos-inicio'), 'a Início reordena por botões no painel e por arrasto no trilho');
  const metodo = app.slice(app.indexOf("case 'metodo':"), app.indexOf("case 'indice':"));
  ok(!metodo.includes('semAdicionar'), 'o Método não tem mais semAdicionar (quadros e etapas ganharam o + Adicionar)');
  ok(!app.slice(app.indexOf("case 'paraQuem':"), app.indexOf("case 'citacao':")).includes('semAdicionar'), 'Para quem é ganhou o + Adicionar');
}

console.log(falhas ? `\n✗ v28: ${falhas} asserção(ões) falharam` : '\n✓ v28: tudo certo');
process.exit(falhas ? 1 : 0);
