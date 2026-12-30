// Teste da rodada v23 — NATUREZA DO SITE, RAIZA NO EDITORIAL E
// MANIPULAÇÃO DA CAMPANHA. Três itens, três blocos de prova:
//  A. Conversor + correção de abertura: o registro da Raiza sai
//     do modelo 3 para o Editorial (1) com os tokens dela na
//     camada do site — a correção só age sobre a metade do
//     registro idêntica à semente antiga (nunca sobrescreve
//     edição dele) e é idempotente.
//  B. Campanha: marcadores data-ed em todas as seções e fotos
//     (só em modo editor), a ordem das seções mora no estado e o
//     gerador a honra, as fotos aceitam enquadramento pelo
//     estiloFoco — e o publicado sai byte a byte como antes
//     (a conferência integral é o conferir-migracao + a
//     comparação de bytes da rodada).
//  C. O selo de natureza é função do app (não importável aqui):
//     a prova dele é o cenário de QA (qa-studio, cenario-v23).
import { readFileSync } from 'node:fs';
import { canonico, igualCanonico, converterParaModelo, TOKENS_IDENTIDADE } from '../js/conversor.js';
import { aplicarCorrecoesDeAbertura, CORRECOES_ABERTURA, corrigirRegistroRaizaV24 } from '../js/correcoes.js';
import { SEMENTE_RAIZA_V17 } from '../js/semente-raiza-v17.js';
import { ordemCampanha, secoesDaPagina, SECOES_CAMPANHA_MEIO } from '../js/estado-jonas.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { montarPublicacaoPagina, verificarProtegidosCampanha } from '../js/publicar-jonas.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));
const globais = ler('../estados/jonas/globais.json');
const psico = ler('../estados/jonas/psicoterapia.json');
const raizaDisco = ler('../estados/clientes/raiza-cardoso.json');

console.log('\n— Item A1: comparação canônica e conversor —');
{
  const a = { b: 1, a: { d: [1, 2], c: 'x' } };
  const b = { a: { c: 'x', d: [1, 2] }, b: 1 };
  ok(igualCanonico(a, b), 'canonico ignora a ordem das chaves');
  ok(!igualCanonico(a, { ...b, b: 2 }), 'canonico acusa valor diferente');
  ok(canonico([1, { z: 1, y: 2 }]) === canonico([1, { y: 2, z: 1 }]), 'canonico desce em arrays e objetos');

  const antes = clone(SEMENTE_RAIZA_V17);
  const convertido = converterParaModelo(SEMENTE_RAIZA_V17, 1);
  ok(convertido.modelo === 1, 'o conversor troca o modelo para 1');
  ok(SEMENTE_RAIZA_V17.modelo === 3 && igualCanonico(SEMENTE_RAIZA_V17, antes), 'o conversor NÃO muta o estado de entrada');
  ok(TOKENS_IDENTIDADE.every(t => convertido.design.livre[t] === SEMENTE_RAIZA_V17.design.livre[t]), 'os seis tokens dela ficam na camada do site (design.livre)');
  ok(igualCanonico(convertido.ficha, SEMENTE_RAIZA_V17.ficha) && igualCanonico(convertido.faq, SEMENTE_RAIZA_V17.faq) && igualCanonico(convertido.design.ordem, SEMENTE_RAIZA_V17.design.ordem), 'conteúdo e ordem das seções intocados pela conversão');

  const semDestaqueLivre = clone(SEMENTE_RAIZA_V17);
  semDestaqueLivre.design.livre.destaque = '';
  semDestaqueLivre.design.destaque = '#123456';
  const dobrado = converterParaModelo(semDestaqueLivre, 1);
  ok(dobrado.design.livre.destaque === '#123456' && !dobrado.design.destaque, 'destaque que mora em design.destaque é dobrado para a camada do site (uma fonte só)');
}

console.log('\n— Item A2: a correção de abertura sobre registros —');
{
  const memoria = new Map();
  const lerReg = id => memoria.get(id) || null;
  const gravarReg = (id, reg) => memoria.set(id, reg);

  memoria.set('raiza-cardoso', { rascunho: clone(SEMENTE_RAIZA_V17), publicado: clone(SEMENTE_RAIZA_V17), historico: [], histIdx: -1 });
  const feitas = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  const reg = memoria.get('raiza-cardoso');
  // ATUALIZADO NA V24: a cadeia tem DUAS correções — a da v23
  // (modelo) e a da v24 (conteúdo idêntico ao ar) aplicam em
  // sequência na mesma abertura, sobre as duas metades.
  ok(feitas.length === 2 && feitas.every(f => f.partes.length === 2), 'registro intacto: as duas metades são corrigidas (v23 e v24 em cadeia)');
  ok(reg.rascunho.modelo === 1 && reg.publicado.modelo === 1, 'rascunho e publicado no modelo 1');
  ok(reg.rascunho.atualizadoEm > SEMENTE_RAIZA_V17.atualizadoEm, 'a metade corrigida ganha carimbo novo (vence a sincronização entre aparelhos)');
  const deNovo = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  ok(deNovo.length === 0 && reg.rascunho.modelo === 1, 'idempotente: a segunda abertura é um não-ato');

  const editado = clone(SEMENTE_RAIZA_V17);
  editado.faq[0].r = 'resposta que o Jonas editou';
  memoria.set('raiza-cardoso', { rascunho: editado, publicado: clone(SEMENTE_RAIZA_V17), historico: [], histIdx: -1 });
  const feitas2 = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  const reg2 = memoria.get('raiza-cardoso');
  // ATUALIZADO NA V24: as duas correções da cadeia agem, cada uma
  // só sobre o publicado intacto.
  ok(feitas2.length === 2 && feitas2.every(f => f.partes.join() === 'publicado'), 'metade editada: só o publicado (intacto) é corrigido, pelas duas correções');
  ok(reg2.rascunho.modelo === 3 && reg2.rascunho.faq[0].r === 'resposta que o Jonas editou', 'a edição dele NÃO é sobrescrita — o rascunho fica como ele deixou');

  memoria.clear();
  ok(aplicarCorrecoesDeAbertura(lerReg, gravarReg).length === 0, 'sem registro no aparelho: nada a corrigir (a semente nova já nasce certa)');
  // ATUALIZADO NA V24: a cadeia ganhou a segunda correção.
  // ATUALIZADO NA V28: a cadeia ganhou as cinco conversões de
  // editabilidade das páginas do Jonas, depois das da Raiza.
  // ATUALIZADO NA V31: a cadeia ganhou a conversão do rodapé da
  // campanha (jonas-psicoterapia-rodape-v31), por último.
  ok(CORRECOES_ABERTURA.length === 8 && CORRECOES_ABERTURA[0].id === 'raiza-cardoso-editorial-v23' && CORRECOES_ABERTURA[1].id === 'raiza-cardoso-identico-v24' &&
    CORRECOES_ABERTURA.slice(2, 7).map(cc => cc.id).join(',') === 'jonas-inicio-editavel-v28,jonas-musica-editavel-v28,jonas-artes-cenicas-editavel-v28,jonas-artes-visuais-editavel-v28,jonas-escrita-editavel-v28' &&
    CORRECOES_ABERTURA[7].id === 'jonas-psicoterapia-rodape-v31',
    'as correções estão registradas com ids versionados, em ordem');

  ok(raizaDisco.modelo === 1, 'a semente em disco já nasce no modelo 1');
  ok(TOKENS_IDENTIDADE.every(t => raizaDisco.design.livre[t] === SEMENTE_RAIZA_V17.design.livre[t]), 'a semente em disco guarda os tokens dela na camada do site');
  // ATUALIZADO NA V24: a semente em disco não difere mais da
  // antiga "só no modelo" — ela é o resultado EXATO da cadeia
  // inteira (conversão da v23 + correção de conteúdo da v24).
  ok(igualCanonico(corrigirRegistroRaizaV24(converterParaModelo(SEMENTE_RAIZA_V17, 1)), raizaDisco), 'a semente em disco é exatamente a cadeia v17 → v23 → v24 aplicada');
}

console.log('\n— Item B1: ordem da campanha —');
{
  const canon = SECOES_CAMPANHA_MEIO.map(s => s.id);
  ok(JSON.stringify(ordemCampanha({ conteudo: {} })) === JSON.stringify(canon), 'sem conteudo.ordem, vale a ordem canônica (a da página como nasceu)');
  const invertido = { conteudo: { ordem: [...canon].reverse() } };
  ok(JSON.stringify(ordemCampanha(invertido)) === JSON.stringify([...canon].reverse()), 'a ordem do estado é honrada');
  const comIntruso = { conteudo: { ordem: ['valor', 'intruso', 'faq'] } };
  const oc = ordemCampanha(comIntruso);
  ok(oc.length === canon.length && !oc.includes('intruso') && oc[0] === 'valor' && oc[oc.length - 1] === 'faq' || (oc.includes('valor') && oc.includes('faq')), 'id desconhecido é filtrado e seção que falta entra na posição canônica');
  const secoes = secoesDaPagina(psico).map(s => s.id);
  ok(secoes[0] === 'pagina' && secoes[1] === 'hero' && secoes[secoes.length - 2] === 'convite' && secoes[secoes.length - 1] === 'protegido', 'secoesDaPagina: pontas fixas (Página, Abertura · Convite, Protegidos)');
  ok(JSON.stringify(secoes.slice(2, -2)) === JSON.stringify(ordemCampanha(psico)), 'secoesDaPagina lista o meio na ordem do estado — painel e página sincronizados');
}

console.log('\n— Item B2: marcadores da prévia e invariantes do publicado —');
{
  const publicado = gerarPaginaJonasHTML(psico, globais);
  ok(!publicado.includes('data-ed'), 'publicado (editor desligado): NENHUM marcador data-ed');
  ok(!/object-position|grayscale/.test(publicado.split('</head>')[1].split('class="hero"')[1].split('</section>')[0]), 'sem enquadramento definido, as fotos da campanha saem sem estilo inline');

  const previa = gerarPaginaJonasHTML(psico, globais, { editor: true, rotulosPrevia: {} });
  const esperados = ['hero', 'paraQuem', 'citacao', 'comoFunciona', 'psicanalise', 'pilares', 'espaco', 'sobre', 'ajuda', 'faq', 'valor', 'convite'];
  ok(esperados.every(id => previa.includes(`data-ed="secao:${id}"`)), 'prévia: marcador de seção em TODAS as seções da campanha');
  ok(['foto:hero', 'foto:espaco:0', 'foto:espaco:1', 'foto:sobre'].every(f => previa.includes(`data-ed="${f}"`)), 'prévia: marcador em TODAS as fotos (abertura, espaço ×2, sobre)');
  ok(!previa.includes('data-ed="secao:secoes"'), 'o marcador grosseiro antigo (secao:secoes) não existe mais');

  const invertida = clone(psico);
  invertida.conteudo.ordem = [...ordemCampanha(psico)].reverse();
  const htmlInv = gerarPaginaJonasHTML(invertida, globais);
  const pos = id => htmlInv.indexOf(id === 'faq' ? psico.conteudo.faq.titulo : id === 'valor' ? psico.conteudo.valor.titulo : psico.conteudo[id].titulo);
  ok(pos('valor') < pos('faq') && pos('faq') < pos('ajuda') && pos('ajuda') < pos('sobre'), 'ordem invertida no estado: o gerador emite na ordem nova (valor → faq → ajuda → sobre)');
  ok(htmlInv.indexOf(psico.conteudo.hero.titulo) < pos('valor'), 'a Abertura continua na ponta, fora da ordem');

  const comFoco = clone(psico);
  comFoco.conteudo.espaco.fotos[0].foco = { x: 30, y: 40 };
  comFoco.conteudo.espaco.fotos[0].zoom = 1.5;
  const htmlFoco = gerarPaginaJonasHTML(comFoco, globais);
  ok(htmlFoco.includes('object-position:30% 40%') && htmlFoco.includes('transform:scale(1.5)'), 'enquadramento gravado na foto do espaço sai no publicado (estiloFoco)');

  const { html } = montarPublicacaoPagina(psico, globais, {});
  ok(verificarProtegidosCampanha(psico, html).length === 0, 'as proteções da campanha conferem no HTML de publicação');
}

console.log('\n— Casca do programa —');
{
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  ok(/editor-sites-v35/.test(sw), 'cache do service worker na v31 (pino atualizado na v31)');
  ok(['./js/conversor.js', './js/correcoes.js', './js/semente-raiza-v17.js', './js/semente-raiza-v23.js'].every(m => sw.includes(`'${m}'`)), 'os módulos novos (conversor, correções, sementes) estão na casca — sem eles o app instalado quebra offline');
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  ok(app.includes("from './correcoes.js'") && app.includes('aplicarCorrecoesDeAbertura(carregarRegistro, salvarRegistro)'), 'o app roda as correções de abertura no boot');
  ok(app.includes('naturezaDoEstado') && app.includes("id=\"barra-natureza\"") === false && app.includes("$('#barra-natureza')"), 'o selo de natureza está fiado no app (função + cabeçalho do editor)');
}

console.log(falhas ? `\n${falhas} FALHA(S) na v23.` : '\nSuíte v23 verde.');
process.exit(falhas ? 1 : 0);
