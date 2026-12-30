// Teste da rodada v31 — PARIDADE DE EDIÇÃO DA PÁGINA DE
// CAMPANHA. A Psicoterapia fica em Minhas páginas e fora de
// modelo; o que muda é o regime de edição dela, que passa a ser
// o das páginas de modelo. Quatro blocos de prova:
//  A. O rodapé decomposto (js/rodape-campanha.js): o ida-e-volta
//     é byte a byte sobre as 6 linhas reais e sobre sintéticos
//     (link externo, marcação fora do vocabulário vira 'cru',
//     linha fora do esqueleto não converte); o leitor tolerante
//     rende string antiga e objeto novo do mesmo jeito.
//  B. A correção de abertura nº 8: converte o registro idêntico
//     à semente v30 (rascunho e publicado), NÃO toca a metade
//     editada, é idempotente — e a renderização publicada é
//     byte a byte a mesma antes e depois.
//  C. Marcadores e gestos no gerador: no modo editor, as 10
//     seções do meio têm data-ed-ordem e os itens das listas,
//     data-ed/data-ed-itemcamp; no publicado, nenhum dos dois
//     existe. O liga/desliga da animação emite a folha de
//     anulação só quando desligado.
//  D. Fiação: as superfícies novas do app (spec/gestos da
//     campanha, interceptação antes do ramo de cliente, grupo
//     Estrutura, seletor de estilo da linha, tipo 'forte', a
//     ponte com o motor de arrasto) e a casca na v31.
// Uso: node scripts/teste-v31.mjs
import { readFileSync } from 'node:fs';
import { analisarLinhaRodape, emitirLinhaRodape, linhaRodapeHTML, converterRodapeCampanha } from '../js/rodape-campanha.js';
import { aplicarCorrecoesDeAbertura, CORRECOES_ABERTURA } from '../js/correcoes.js';
import { SEMENTE_PSICOTERAPIA_V30 } from '../js/semente-psicoterapia-v30.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { igualCanonico } from '../js/conversor.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const lerTxt = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const globais = ler('../estados/jonas/globais.json');
const psicoDisco = ler('../estados/jonas/psicoterapia.json');
// O carimbo do rodapé da página gerada é o instante da geração:
// comparar renders pede normalizá-lo (a mesma régua das capturas
// da rodada em qa-studio).
const norm = h => h.replace(/estado v\d+ · [^·]+ ·/, 'estado vN · INSTANTE ·');

console.log('\n— A. O rodapé decomposto —');
{
  const linhas = SEMENTE_PSICOTERAPIA_V30.conteudo.rodapeLinhasHTML;
  ok(linhas.length === 6 && linhas.every(l => typeof l === 'string'), 'a semente v30 guarda as 6 linhas em string (o formato antigo)');
  for (const [i, l] of linhas.entries()) {
    const a = analisarLinhaRodape(l);
    ok(a && emitirLinhaRodape(a) === l, 'ida-e-volta byte a byte: linha ' + (i + 1));
  }
  const nome = analisarLinhaRodape(linhas[0]);
  ok(nome.classe === 'f-nome' && nome.segmentos.length === 1 && nome.segmentos[0].tipo === 'forte' && nome.segmentos[0].texto === 'Jonas Araújo', 'a linha do nome: classe f-nome + segmento forte');
  const endereco = analisarLinhaRodape(linhas[3]);
  ok(endereco.segmentos.map(s => s.tipo).join(',') === 'texto,quebra,texto', 'a linha do endereço: texto, quebra, texto');
  const link = analisarLinhaRodape(linhas[5]);
  ok(link.segmentos[0].tipo === 'link' && link.segmentos[0].href === './' && link.segmentos[0].externo === false, 'a linha do portfólio: link interno');

  const ext = analisarLinhaRodape('<p><a href="https://exemplo.com" target="_blank" rel="noopener">Fora</a></p>');
  ok(ext && ext.segmentos[0].externo === true && emitirLinhaRodape(ext) === '<p><a href="https://exemplo.com" target="_blank" rel="noopener">Fora</a></p>', 'link externo: ida-e-volta com target/rel');
  const comCru = analisarLinhaRodape('<p>Texto <em>itálico solto</em> fim</p>');
  ok(comCru && comCru.segmentos.some(s => s.tipo === 'cru') && emitirLinhaRodape(comCru) === '<p>Texto <em>itálico solto</em> fim</p>', 'marcação fora do vocabulário vira cru e volta verbatim');
  ok(analisarLinhaRodape('<div>sem p</div>') === null, 'linha fora do esqueleto <p>: não converte (null)');
  ok(analisarLinhaRodape('') === null, 'linha vazia: não converte');

  ok(linhaRodapeHTML('<p>x</p>') === '<p>x</p>', 'leitor tolerante: string rende verbatim');
  ok(linhaRodapeHTML({ classe: '', segmentos: [{ tipo: 'texto', texto: 'x' }] }) === '<p>x</p>', 'leitor tolerante: objeto rende decomposto');
  ok(linhaRodapeHTML(null) === '' && linhaRodapeHTML(42) === '', 'leitor tolerante: lixo rende vazio, sem quebrar');

  const convertido = converterRodapeCampanha(SEMENTE_PSICOTERAPIA_V30);
  ok(convertido.conteudo.rodapeLinhasHTML.every(l => typeof l === 'object'), 'o conversor decompõe as 6 linhas');
  ok(SEMENTE_PSICOTERAPIA_V30.conteudo.rodapeLinhasHTML.every(l => typeof l === 'string'), 'o conversor NÃO muta a semente');
  ok(igualCanonico(converterRodapeCampanha(convertido), convertido), 'o conversor é idempotente');
}

console.log('\n— B. A correção de abertura nº 8 —');
{
  ok(CORRECOES_ABERTURA.length === 8 && CORRECOES_ABERTURA[7].id === 'jonas-psicoterapia-rodape-v31' && CORRECOES_ABERTURA[7].siteId === 'jonas-psicoterapia', 'a correção está registrada por último, com id versionado');
  const memoria = new Map();
  const lerReg = id => memoria.get(id) || null;
  const gravarReg = (id, reg) => memoria.set(id, reg);

  memoria.set('jonas-psicoterapia', { rascunho: clone(SEMENTE_PSICOTERAPIA_V30), publicado: clone(SEMENTE_PSICOTERAPIA_V30), historico: [], histIdx: -1 });
  const feitas = aplicarCorrecoesDeAbertura(lerReg, gravarReg).filter(f => f.correcao === 'jonas-psicoterapia-rodape-v31');
  const reg = memoria.get('jonas-psicoterapia');
  ok(feitas.length === 1 && feitas[0].partes.join(',') === 'rascunho,publicado', 'registro intacto: as duas metades convertidas');
  ok(reg.rascunho.conteudo.rodapeLinhasHTML.every(l => typeof l === 'object'), 'o rodapé convertido é dado, não string');
  const rendDepois = norm(gerarPaginaJonasHTML(reg.rascunho, globais, {}));
  const rendAntes = norm(gerarPaginaJonasHTML(SEMENTE_PSICOTERAPIA_V30, globais, {}));
  ok(rendDepois === rendAntes, 'a página publicada é byte a byte a mesma antes e depois da conversão (carimbo normalizado)');
  ok(aplicarCorrecoesDeAbertura(lerReg, gravarReg).filter(f => f.correcao === 'jonas-psicoterapia-rodape-v31').length === 0, 'segunda abertura: nada a corrigir (idempotente)');

  memoria.clear();
  const editado = clone(SEMENTE_PSICOTERAPIA_V30);
  editado.conteudo.hero.titulo = 'Título que o Jonas editou';
  memoria.set('jonas-psicoterapia', { rascunho: editado, publicado: clone(SEMENTE_PSICOTERAPIA_V30), historico: [], histIdx: -1 });
  const feitas2 = aplicarCorrecoesDeAbertura(lerReg, gravarReg).filter(f => f.correcao === 'jonas-psicoterapia-rodape-v31');
  const reg2 = memoria.get('jonas-psicoterapia');
  ok(feitas2.length === 1 && feitas2[0].partes.join(',') === 'publicado', 'metade editada: só o publicado intacto é convertido');
  ok(reg2.rascunho.conteudo.rodapeLinhasHTML.every(l => typeof l === 'string') && reg2.rascunho.conteudo.hero.titulo === 'Título que o Jonas editou', 'a edição dele NÃO é sobrescrita — o rascunho fica como ele deixou');

  ok(psicoDisco.conteudo.rodapeLinhasHTML.every(l => typeof l === 'object'), 'o arquivo em disco já nasce convertido (a semente da rodada)');
  ok(norm(gerarPaginaJonasHTML(psicoDisco, globais, {})) === rendAntes, 'o estado em disco rende o mesmo publicado da semente v30');
}

console.log('\n— C. Marcadores, gestos e o liga/desliga da animação —');
{
  const ed = gerarPaginaJonasHTML(psicoDisco, globais, { editor: true, rotulosPrevia: {} });
  const pub = gerarPaginaJonasHTML(psicoDisco, globais, {});
  ok((ed.match(/data-ed-ordem=/g) || []).length === 10, 'modo editor: as 10 seções do meio têm a marca da ordem');
  ok((ed.match(/data-ed-itemcamp=/g) || []).length === 28, 'modo editor: os 28 itens das listas têm o marcador de item');
  ok((ed.match(/data-ed="camp:/g) || []).length === 28, 'modo editor: os 28 itens são clicáveis (camp:)');
  ok(!/data-ed-ordem|data-ed-itemcamp|data-ed="camp:/.test(pub), 'publicado: nenhum marcador da v31 existe');
  for (const chave of ['camp:paraQuem:0', 'camp:comoFunciona:0', 'camp:pilares:0', 'camp:ajuda:0', 'camp:faq:0', 'camp:pacotes:0', 'camp:citacao:0', 'camp:sobre:0']) {
    ok(ed.includes('data-ed="' + chave + '"'), 'prévia endereça: ' + chave);
  }
  ok(ed.includes('edCampComecar') && ed.includes("alvo: 'campanha-secao'") && ed.includes("alvo: 'campanha-item'"), 'a ponte da prévia traz o motor de arrasto da campanha');
  ok(!pub.includes('edCampComecar'), 'publicado: a ponte (e o motor) não existe');

  const desligado = clone(psicoDisco);
  desligado.conteudo.animacaoEntrada = false;
  const pubOff = gerarPaginaJonasHTML(desligado, globais, {});
  ok(pubOff.includes('.revelar,.revelar-foto{opacity:1 !important;transform:none !important;transition:none !important}'), 'animação desligada: a folha de anulação é emitida');
  ok(!pub.includes('Animação de entrada desligada no Studio'), 'animação ligada (o padrão): nenhuma folha extra — o publicado não muda');
  const ligado = clone(psicoDisco);
  ligado.conteudo.animacaoEntrada = true;
  ok(norm(gerarPaginaJonasHTML(ligado, globais, {})) === norm(pub), 'animação ligada explícita rende o mesmo que o padrão');
}

console.log('\n— D. Fiação do programa —');
{
  const app = lerTxt('../js/app.js');
  const sw = lerTxt('../sw.js');
  ok(app.includes('function specItemCampanha') && app.includes('const ITENS_CAMPANHA'), 'o app traduz o marcador camp: em caminho, seção e nome');
  ok(app.includes('function tratarGestosCampanha') && app.includes("d.alvo === 'campanha-secao'"), 'o app confirma os gestos da campanha');
  ok(app.indexOf('tratarGestosCampanha(d); return;') < app.indexOf('tratarGestosCliente(d); return;'), 'a interceptação da campanha vem ANTES do ramo genérico de cliente');
  ok(app.includes('tratarCliqueItemCampanha(String(ev.data.campo'), 'o clique camp: tem tratamento no ramo das páginas dele');
  ok(app.includes('function grupoEstruturaCampanha'), 'a aba Design ganhou o grupo Estrutura');
  ok(app.includes('data-campanha-animacao') && app.includes("mudou('conteudo.animacaoEntrada', el.checked)"), 'o liga/desliga da animação está fiado');
  ok(app.includes('data-rodape-classe') && app.includes('function opcoesClasseRodape'), 'o estilo da linha do rodapé é um seletor fiado');
  ok(app.includes("forte: 'Negrito'") && app.includes("forte: () => ({ tipo: 'forte', texto: '' })"), "o editor de segmentos conhece o tipo 'forte'");
  ok(app.includes("'linha-rodape': () => ({ classe: '', segmentos:"), 'a fábrica de linha nova do rodapé nasce decomposta');
  ok(app.includes("ancora: 'camp-sobre'") && app.includes("ancora: 'camp-faq'") && app.includes("ancora: 'camp-pacotes'"), 'os cartões da campanha têm âncora de painel (o clique na prévia rola até eles)');
  ok(sw.includes("'./js/rodape-campanha.js'") && sw.includes("'./js/semente-psicoterapia-v30.js'"), 'a casca do SW carrega os dois módulos novos');
  ok(sw.includes('editor-sites-v32') && app.includes('Studio v32'), 'versão v31 no cache e no rodapé');
}

console.log(falhas ? `\n✗ teste-v31: ${falhas} falha(s)` : '\n✓ teste-v31 verde');
process.exit(falhas ? 1 : 0);
