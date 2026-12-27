// Teste da rodada v29 — o menu genérico de conversão
// ("Transformar em modelo" / "Desvincular do modelo"), o último
// item da independência total (programa "Ajuste tudo isso").
// O que esta suíte prova, sem navegador:
//  A. Livre → modelo sobre um corpus REAL: a árvore montada dos
//     textos verdadeiros da página de campanha dele (cópia
//     derivada de estados/jonas/psicoterapia.json — o registro
//     vivo nunca é tocado) converte para o modelo 1 com o
//     conteúdo nos campos certos e o relatório nomeando o que
//     não tem correspondência.
//  B. Livre → modelo, os casos de borda sintéticos: espaçador,
//     contêiner, legenda, foto a mais, destino personalizado de
//     botão, texto solto na seção de perguntas, título órfão —
//     cada um NOMEADO no relatório, nenhum silencioso.
//  C. Desvincular: o HTML congelado é byte a byte o que o
//     gerador produz do estado; o gerador livre devolve o
//     congelado verbatim; a espinha fica guardada.
//  D. Ida e volta: livre → modelo → desvincular congela o HTML
//     do convertido; congelado → modelo restaura a espinha
//     idêntica (igualCanonico) e o relatório vem sem "fora".
//  E. A troca de rascunho (registroComRascunhoNovo): o publicado
//     não se toca, o rascunho anterior entra na pilha e a
//     entrada não é mutada.
//  F. Modelo novo a partir do site: o preset nasce dos valores
//     resolvidos, o registro de personalizados alimenta
//     modeloPorId/todosOsModelos e o gerador gera com ele.
//  G. Fiação: as telas e os textos da rodada no app/index/sw,
//     versão v29.
// Uso: node scripts/teste-v29.mjs
import { readFileSync } from 'node:fs';
import {
  converterLivreParaModelo, converterCongeladoParaModelo, desvincularDoModelo,
  modeloAPartirDoSite, registroComRascunhoNovo, temHtmlCongelado, igualCanonico
} from '../js/conversor.js';
import { estadoNovo, estadoLivreNovo, estadoDemoBeatriz } from '../js/estado.js';
import { gerarSiteHTML } from '../js/gerador.js';
import { gerarPaginaLivreHTML } from '../js/gerador-livre.js';
import { registrarModelosPersonalizados, modeloPorId, todosOsModelos, MODELOS } from '../js/presets.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const foto = src => ({ src, foco: { x: 50, y: 20 }, focoMobile: null, zoom: 1, pb: false });

// ——— A. O corpus real: a campanha dele como árvore livre ———
console.log('\n— A. Conversão de um site livre de verdade (corpus da campanha, em cópia) —');
const campanha = JSON.parse(ler('../estados/jonas/psicoterapia.json'));
const C = campanha.conteudo;
const corpus = estadoLivreNovo(3);
corpus.id = 'qa-corpus-campanha';
corpus.ficha.nomeCompleto = 'Jonas Araújo';
corpus.ficha.nomeProfissional = 'Jonas Araújo';
corpus.ficha.crp = '02/22025';
corpus.secoesLivre = [
  { respiro: 1, blocos: [
    { tipo: 'titulo', texto: C.hero.titulo, tamanho: 1.45 },
    { tipo: 'texto', texto: C.hero.linhaAbordagem },
    { tipo: 'imagem', foto: foto(C.hero.foto.src), altura: 'padrao', legenda: '' },
    { tipo: 'botao', texto: 'Fale comigo', href: '' }
  ]},
  { respiro: 1, blocos: [
    { tipo: 'titulo', texto: C.paraQuem.titulo, tamanho: 1.2 },
    { tipo: 'texto', texto: C.paraQuem.intro },
    ...C.paraQuem.cartoes.flatMap(c => [{ tipo: 'titulo', texto: c.titulo, tamanho: 1 }, { tipo: 'texto', texto: c.texto }])
  ]},
  { respiro: 1, blocos: [
    { tipo: 'citacao', frase: C.citacao.linhas.join(' '), autoria: C.citacao.autoria, tamanho: 1 }
  ]},
  { respiro: 1, blocos: [
    { tipo: 'titulo', texto: C.comoFunciona.titulo, tamanho: 1.2 },
    ...C.comoFunciona.passos.flatMap(p => [{ tipo: 'titulo', texto: p.titulo, tamanho: 1 }, { tipo: 'texto', texto: p.texto }])
  ]},
  { respiro: 1, blocos: [
    { tipo: 'titulo', texto: C.espaco.titulo, tamanho: 1.2 },
    { tipo: 'texto', texto: C.espaco.texto }
  ]},
  { respiro: 1, blocos: [
    { tipo: 'titulo', texto: C.sobre.titulo, tamanho: 1.2 },
    { tipo: 'texto', texto: C.sobre.paragrafos.join('\n\n') },
    { tipo: 'imagem', foto: foto(C.sobre.foto.src), altura: 'padrao', legenda: '' }
  ]},
  { respiro: 1, blocos: [
    { tipo: 'titulo', texto: C.convite.titulo, tamanho: 1.2 },
    { tipo: 'botao', texto: C.convite.botao, href: '' }
  ]}
];
const corpusAntes = JSON.stringify(corpus);
const convA = converterLivreParaModelo(corpus, 1);
const a = convA.estado;
ok(JSON.stringify(corpus) === corpusAntes, 'a conversão não muta o estado de entrada');
ok(a.id === 'qa-corpus-campanha' && a.modelo === 1 && a.formato !== 'livre' && !a.secoesLivre, 'o convertido é o mesmo site, de modelo 1, sem a árvore');
ok(a.abertura.titulo === C.hero.titulo, 'o título principal é o da página real');
ok(a.abertura.abordagem === C.hero.linhaAbordagem, 'a abordagem é a linha real da página');
ok(a.fotos.hero.src === C.hero.foto.src, 'a foto do hero entrou no slot principal');
ok(a.abertura.botaoHero === 'Fale comigo', 'o botão da abertura entrou');
ok(a.paraQuem.tituloSecao === C.paraQuem.titulo && a.paraQuem.intro === C.paraQuem.intro, 'Para quem é: título e introdução reais');
ok(a.paraQuem.cartoes.length === C.paraQuem.cartoes.length
  && a.paraQuem.cartoes.every((c, i) => c.titulo === C.paraQuem.cartoes[i].titulo && c.texto === C.paraQuem.cartoes[i].texto),
  'os cartões de Para quem é entraram como pares (título, texto)');
ok(a.citacao.frase.includes('Depois do medo') && a.citacao.autoria === C.citacao.autoria, 'a citação real entrou (Clarice Lispector)');
ok(a.comoFunciona.passos.length === C.comoFunciona.passos.length
  && a.comoFunciona.passos.every((p, i) => p.titulo === C.comoFunciona.passos[i].titulo && p.texto === C.comoFunciona.passos[i].texto),
  'os passos de Como funciona entraram como pares');
ok(a.espaco.texto === C.espaco.texto, 'o texto do Espaço entrou inteiro');
ok(a.sobre.texto === C.sobre.paragrafos.join('\n\n'), 'o texto do Sobre entrou inteiro');
ok(a.ficha.crp === '02/22025', 'a ficha viajou intacta');
ok(convA.relatorio.entrou.length >= 10, `o relatório lista o que entrou (${convA.relatorio.entrou.length} itens)`);
ok(convA.relatorio.fora.some(t => t.includes(C.convite.titulo.slice(0, 20))),
  'o relatório NOMEIA o título do convite (não nomeia seção conhecida) como sem correspondência');
ok(convA.relatorio.fora.some(t => t.includes('Fale comigo') && t.includes('outra seção')),
  'o relatório NOMEIA o botão do convite (fora dos três lugares de botão) como sem correspondência');
const htmlA = gerarSiteHTML(a);
ok(htmlA.includes('Um lugar para dar vazão') && htmlA.includes('Clarice Lispector'), 'o HTML gerado do convertido carrega o conteúdo real');

// ——— B. Casos de borda sintéticos ———
console.log('\n— B. O que não tem correspondência é nomeado, um a um —');
const b = estadoLivreNovo(3);
b.id = 'qa-bordas';
b.secoesLivre = [
  { respiro: 2, blocos: [
    { tipo: 'titulo', texto: 'Título qualquer', tamanho: 1 },
    { tipo: 'espacador', altura: 6 },
    { tipo: 'conteiner', colunas: 2, direcao: 'horizontal', lacuna: 16, empilhaMobile: true, blocos: [
      { tipo: 'texto', texto: 'Texto dentro do contêiner.' }
    ]},
    { tipo: 'botao', texto: 'Ver a página', href: 'https://exemplo.com/pagina' },
    { tipo: 'imagem', foto: foto('f1.jpg'), altura: 'alta', legenda: 'Legenda da foto' },
    { tipo: 'imagem', foto: foto('f2.jpg'), altura: 'padrao', legenda: '' },
    { tipo: 'imagem', foto: foto('f3.jpg'), altura: 'padrao', legenda: '' },
    { tipo: 'imagem', foto: foto('f4.jpg'), altura: 'padrao', legenda: '' },
    { tipo: 'imagem', foto: foto('f5.jpg'), altura: 'padrao', legenda: '' }
  ]},
  { respiro: 0, blocos: [
    { tipo: 'titulo', texto: 'Perguntas frequentes', tamanho: 1.2 },
    { tipo: 'texto', texto: 'Um texto solto na seção de perguntas.' },
    { tipo: 'titulo', texto: 'Título órfão de seção desconhecida', tamanho: 1 }
  ]}
];
const convB = converterLivreParaModelo(b, 2);
const foraB = convB.relatorio.fora.join('\n');
ok(convB.estado.modelo === 2, 'o convertido usa o modelo escolhido');
ok(foraB.includes('espaçador'), 'o espaçador é nomeado');
ok(foraB.includes('contêiner'), 'o contêiner é nomeado (e o conteúdo dele entrou em sequência)');
ok(convB.estado.abertura.abordagem === 'Texto dentro do contêiner.', 'o texto de dentro do contêiner entrou na abertura');
ok(foraB.includes('destino personalizado') && foraB.includes('https://exemplo.com/pagina'), 'o destino personalizado do botão é nomeado, com a URL');
ok(convB.estado.abertura.botaoHero === 'Ver a página', 'o texto do botão entrou mesmo com o destino de fora');
ok(foraB.includes('legenda'), 'a legenda da foto é nomeada');
ok(foraB.includes('altura escolhida'), 'a altura não-padrão da foto é nomeada');
ok(foraB.includes('quatro lugares de foto'), 'a quinta foto é nomeada');
ok(foraB.includes('não vira uma pergunta'), 'o texto solto na seção de perguntas é nomeado');
ok(foraB.includes('respiros diferentes'), 'os respiros mistos das seções são nomeados');
ok(convB.estado.faq.length === 0, 'nenhuma pergunta foi inventada para o FAQ');

// ——— C. Desvincular ———
console.log('\n— C. Desvincular congela o HTML, byte a byte —');
const beatriz = estadoDemoBeatriz();
const htmlBeatriz = gerarSiteHTML(beatriz);
const desv = desvincularDoModelo(beatriz, htmlBeatriz, '2026-12-27T00:00:00.000Z');
ok(desv.formato === 'livre' && temHtmlCongelado(desv), 'o desvinculado é livre e congelado');
ok(desv.htmlCongelado === htmlBeatriz, 'o HTML congelado é exatamente o gerado do estado');
ok(!('secoesLivre' in desv), 'o congelado não tem árvore');
ok(desv.abertura.titulo === beatriz.abertura.titulo && desv.congeladoDe.modelo === 3, 'a espinha fica guardada e a origem é registrada');
ok(gerarPaginaLivreHTML(desv) === htmlBeatriz, 'o gerador livre devolve o congelado verbatim (prévia e publicação fiéis)');
ok(!temHtmlCongelado(beatriz) && beatriz.formato !== 'livre', 'a desvinculação não muta o estado de entrada');

// ——— D. Ida e volta ———
console.log('\n— D. Ida e volta sem perda do publicado —');
const htmlConvA = gerarSiteHTML(a);
const congeladoA = desvincularDoModelo(a, htmlConvA, '2026-12-27T00:00:00.000Z');
ok(congeladoA.htmlCongelado === htmlConvA, 'livre → modelo → desvincular congela o HTML do convertido');
const volta = converterCongeladoParaModelo(congeladoA, 4);
ok(volta.relatorio.fora.length === 0, 'a volta do congelado não tem nada fora do relatório');
ok(volta.estado.modelo === 4 && !temHtmlCongelado(volta.estado) && volta.estado.formato !== 'livre', 'a volta é de modelo, sem congelamento');
const campos = e => ({ abertura: e.abertura, paraQuem: e.paraQuem, citacao: e.citacao, comoFunciona: e.comoFunciona, espaco: e.espaco, sobre: e.sobre, faq: e.faq, faqTitulo: e.faqTitulo, convite: e.convite, fotos: e.fotos });
ok(igualCanonico(campos(volta.estado), campos(a)), 'a espinha restaurada é idêntica à do convertido (igualCanonico)');

// ——— E. A troca de rascunho ———
console.log('\n— E. registroComRascunhoNovo: publicado intacto, anterior na pilha —');
const regAntes = { rascunho: { id: 'x', v: 1 }, publicado: { id: 'x', v: 0 }, historico: ['{"id":"x","v":1}'], histIdx: 0, publicadoEm: '2026-12-20T00:00:00.000Z' };
const regNovo = registroComRascunhoNovo(regAntes, { id: 'x', v: 2 }, '2026-12-27T00:00:00.000Z');
ok(regNovo.rascunho.v === 2 && regNovo.rascunho.atualizadoEm === '2026-12-27T00:00:00.000Z', 'o rascunho novo entra com o carimbo da troca');
ok(regNovo.publicado === regAntes.publicado && regNovo.publicadoEm === regAntes.publicadoEm, 'o publicado (e o seu carimbo) não são tocados');
ok(regNovo.historico[regNovo.histIdx] === '{"id":"x","v":1}', 'o rascunho anterior é o topo da pilha de Desfazer');
ok(regAntes.rascunho.v === 1 && regAntes.historico.length === 1, 'o registro de entrada não é mutado');

// ——— F. Modelo novo a partir do site ———
console.log('\n— F. Modelo personalizado: nasce do resolvido e o gerador o usa —');
const resolvido = {
  papel: '#f3ead9', tinta: '#2a2118', suave: '#6f6152', linha: '#e3d5bd',
  destaque: '#9a4a21', cartao: '#efe3cb',
  fonteTitulo: '"Fraunces", serif', fonteTexto: '"Inter", sans-serif',
  fontesUrl: 'https://fonts.googleapis.com/css2?family=Fraunces&family=Inter&display=swap',
  cantos: 'curvado', fotoHero: 'arco'
};
const novoModelo = modeloAPartirDoSite(resolvido, 'Terracota de teste', 'p1');
ok(novoModelo.personalizado === true && novoModelo.nome === 'Terracota de teste' && novoModelo.papel === '#f3ead9', 'o preset nasce com a identidade resolvida');
registrarModelosPersonalizados([novoModelo]);
ok(modeloPorId('p1').nome === 'Terracota de teste', 'modeloPorId acha o personalizado pelo id textual');
ok(modeloPorId(3).nome === MODELOS[2].nome && todosOsModelos().length === MODELOS.length + 1, 'os de fábrica seguem e a biblioteca soma os dois mundos');
const siteP1 = estadoNovo('p1');
ok(gerarSiteHTML(siteP1).includes('#f3ead9'), 'o gerador gera com o modelo personalizado (o papel dele está na página)');
registrarModelosPersonalizados([]);
ok(modeloPorId('p1').id === 1 && todosOsModelos().length === MODELOS.length, 'sem registro, a biblioteca volta aos 8 (degradação silenciosa)');

// ——— G. Fiação ———
console.log('\n— G. Fiação no app, no index e no sw —');
const app = ler('../js/app.js');
const index = ler('../index.html');
const sw = ler('../sw.js');
ok(app.includes('abrirConversaoNatureza') && app.includes('abrirDesvincular') && app.includes('abrirCriarModeloDoSite'), 'as três telas da natureza existem no app');
ok(app.includes('Transformar em modelo…') && app.includes('Desvincular do modelo…'), 'as entradas têm os nomes do desenho (cartão ⋯ e faixa)');
ok(index.includes('id="btn-natureza"'), 'o botão da natureza mora na faixa do editor');
ok(app.includes('htmlCongelado') && app.includes('temHtmlCongelado'), 'o congelado é tratado no publicar, na visualização e nos painéis');
ok(app.includes('registrarModelosPersonalizados') && app.includes('todosOsModelos()'), 'a biblioteca viva (fábrica + personalizados) alimenta as escolhas');
ok(app.includes('Studio v30') && /editor-sites-v30/.test(sw), 'versão v30 no rodapé e no cache (pino atualizado na v30)');

console.log(falhas ? `\n✗ ${falhas} falha(s)` : '\n✓ teste-v29 verde');
process.exit(falhas ? 1 : 0);
