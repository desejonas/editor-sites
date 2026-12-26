// Teste da rodada v24 — RAIZA CARDOSO IDÊNTICA AO SITE NO AR.
//  A. O conversor da correção: aplicado à semente congelada da
//     v23, produz EXATAMENTE o arquivo de estado novo em disco.
//  B. A correção de abertura nas populações reais de aparelhos:
//     registro da v17 (a cadeia inteira aplica), registro já
//     corrigido pela v23 com o carimbo daquela correção (a v24
//     casa IGNORANDO o carimbo — sem isto ela nunca alcançaria
//     quem a v23 já corrigiu), metade editada por ele (pula),
//     idempotência e aparelho sem registro.
//  C. Os slots novos do gerador: a foto própria do Como funciona,
//     o Sobre com foto e botão, o preço do convite desligável e a
//     linha "Para" condicional — ligados só no estado dela;
//     desligados/ausentes, o comportamento é o de sempre (a
//     regressão byte a byte dos 8 modelos + Beatriz foi provada
//     na rodada com o gerador de antes × depois; aqui ficam as
//     asserções estruturais permanentes).
// A igualdade completa contra a página viva é a
// scripts/prova-raiza-editorial.mjs (§3).
import { readFileSync } from 'node:fs';
import { igualCanonico, converterParaModelo } from '../js/conversor.js';
import { aplicarCorrecoesDeAbertura, CORRECOES_ABERTURA, corrigirRegistroRaizaV24 } from '../js/correcoes.js';
import { SEMENTE_RAIZA_V17 } from '../js/semente-raiza-v17.js';
import { SEMENTE_RAIZA_V23 } from '../js/semente-raiza-v23.js';
import { gerarSiteHTML } from '../js/gerador.js';
import { estadoNovo, estadoDemoBeatriz } from '../js/estado.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));
const semCarimbo = e => { const c = clone(e); delete c.atualizadoEm; return c; };
const raizaDisco = ler('../estados/clientes/raiza-cardoso.json');
const secao = (html, id) => {
  const i = html.indexOf(`id="${id}"`);
  if (i < 0) return '';
  const fins = [html.indexOf('<section', i + 1), html.indexOf('</main>', i + 1)].filter(x => x > 0);
  return html.slice(i, Math.min(...fins));
};

console.log('\n— A. O conversor da v24 reproduz o arquivo novo —');
{
  const antes = clone(SEMENTE_RAIZA_V23);
  const convertido = corrigirRegistroRaizaV24(SEMENTE_RAIZA_V23);
  ok(igualCanonico(convertido, raizaDisco), 'conversor(semente v23 congelada) ≡ estado em disco, campo a campo');
  ok(igualCanonico(SEMENTE_RAIZA_V23, antes), 'o conversor NÃO muta a semente de entrada');
  ok(convertido.abertura.valor === '180' && convertido.abertura.publicos.length === 0 && convertido.abertura.publicosLivres.length === 0, 'preço puro ("180") e públicos do hero vazios');
  ok(convertido.comoFunciona.botaoMeio === 'Tirar uma dúvida pelo WhatsApp', 'o botão do meio do Como funciona tem o texto do ar');
  ok(convertido.comoFunciona.foto && convertido.comoFunciona.foto.src.endsWith('fotos/raiza-consultorio.jpg') && convertido.comoFunciona.foto.foco.x === 50 && convertido.comoFunciona.foto.foco.y === 20, 'a foto própria do Como funciona é a do consultório, foco 50/20 (o object-position do ar)');
  ok(convertido.sobre.mostrarFoto === true && convertido.sobre.botao === 'Fale comigo', 'o Sobre mostra a foto e ganha o botão "Fale comigo"');
  ok(convertido.convite.botaoFinal === 'Agendar uma primeira conversa' && !('botao' in convertido.convite) && convertido.convite.mostrarPreco === false, 'o convite usa botaoFinal (o campo que o gerador lê), sem o campo morto e sem a linha de preço');
  ok(convertido.ficha.endereco === "Galeria Joana d'Arc\nAv. Herculano Bandeira, 513, Pina, Recife", 'o endereço do rodapé: apóstrofo reto, duas linhas, sem ponto final — como no ar');
  ok(convertido.espaco.enderecoLinha.endsWith('Recife.') && convertido.espaco.texto.endsWith('não se diz em palavras.'), 'o Espaço: endereço com ponto final e o texto completo do ar');
  ok(convertido.faq.every(q => !q.r.includes('d’Arc')), 'nenhum apóstrofo curvo restou nas respostas do FAQ');
  ok(igualCanonico(SEMENTE_RAIZA_V23, converterParaModelo(SEMENTE_RAIZA_V17, 1)), 'a semente congelada da v23 é exatamente a conversão da v17 (a cadeia fecha)');
}

console.log('\n— B. A correção nas populações de aparelhos —');
{
  const memoria = new Map();
  const lerReg = id => memoria.get(id) || null;
  const gravarReg = (id, reg) => memoria.set(id, reg);

  // B1: aparelho parado desde a v17 — a cadeia inteira numa abertura.
  memoria.set('raiza-cardoso', { rascunho: clone(SEMENTE_RAIZA_V17), publicado: clone(SEMENTE_RAIZA_V17), historico: [], histIdx: -1 });
  const f1 = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  const r1 = memoria.get('raiza-cardoso');
  ok(f1.length === 2 && f1[0].correcao === 'raiza-cardoso-editorial-v23' && f1[1].correcao === 'raiza-cardoso-identico-v24', 'registro da v17: as duas correções aplicam em cadeia');
  ok(igualCanonico(semCarimbo(r1.rascunho), semCarimbo(raizaDisco)) && igualCanonico(semCarimbo(r1.publicado), semCarimbo(raizaDisco)), 'as duas metades terminam idênticas ao estado novo (módulo o carimbo)');
  ok(aplicarCorrecoesDeAbertura(lerReg, gravarReg).length === 0, 'idempotente: a abertura seguinte é um não-ato');

  // B2: aparelho já corrigido pela v23 — o carimbo é o daquela
  // correção (arbitrário), e mesmo assim a v24 tem de casar.
  const posV23 = converterParaModelo(SEMENTE_RAIZA_V17, 1);
  posV23.atualizadoEm = '2026-12-26T13:45:00.000Z';
  memoria.set('raiza-cardoso', { rascunho: clone(posV23), publicado: clone(posV23), historico: [], histIdx: -1 });
  const f2 = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  const r2 = memoria.get('raiza-cardoso');
  ok(f2.length === 1 && f2[0].correcao === 'raiza-cardoso-identico-v24' && f2[0].partes.length === 2, 'registro pós-v23 com carimbo da correção: a v24 aplica nas duas metades (ignora o carimbo)');
  ok(igualCanonico(semCarimbo(r2.rascunho), semCarimbo(raizaDisco)), 'o resultado é o estado novo');

  // B3: metade editada por ele depois da v23 — a v24 pula a
  // editada e corrige a intacta.
  const editada = clone(posV23);
  editada.sobre.texto = 'texto que o Jonas reescreveu';
  memoria.set('raiza-cardoso', { rascunho: editada, publicado: clone(posV23), historico: [], histIdx: -1 });
  const f3 = aplicarCorrecoesDeAbertura(lerReg, gravarReg);
  const r3 = memoria.get('raiza-cardoso');
  ok(f3.length === 1 && f3[0].partes.join() === 'publicado', 'metade editada: a v24 corrige só a metade intacta');
  ok(r3.rascunho.sobre.texto === 'texto que o Jonas reescreveu' && r3.rascunho.sobre.mostrarFoto === undefined, 'a edição dele NÃO é sobrescrita');

  // B4: aparelho sem o registro — nada a fazer.
  memoria.clear();
  ok(aplicarCorrecoesDeAbertura(lerReg, gravarReg).length === 0, 'sem registro no aparelho: nada a corrigir');
  ok(CORRECOES_ABERTURA[1].ignorarCarimbo === true && !CORRECOES_ABERTURA[0].ignorarCarimbo, 'só a correção da v24 ignora o carimbo (a da v23 segue exata)');
}

console.log('\n— C. Os slots novos do gerador —');
{
  const html = gerarSiteHTML(raizaDisco, {});
  ok(secao(html, 'como-funciona').includes('raiza-consultorio.jpg'), 'Raiza: o consultório sai no Como funciona');
  ok(secao(html, 'sobre').includes('raiza-retrato-2.jpg') && secao(html, 'sobre').includes('>Fale comigo</a>'), 'Raiza: o retrato e o botão "Fale comigo" saem no Sobre');
  ok(!secao(html, 'como-funciona').includes('raiza-retrato-2.jpg'), 'Raiza: o retrato NÃO se repete no Como funciona');
  ok(!html.includes('class="para '), 'Raiza: nenhuma linha "Para" no hero');
  ok(html.includes('R$ 180') && !html.includes('R$ R$'), 'Raiza: o preço sai "R$ 180", nunca dobrado');
  ok(!html.includes('<p class="preco-final">'), 'Raiza: o convite não tem a linha de preço (o elemento; a regra de CSS é do gerador)');
  ok(html.includes('>Agendar uma primeira conversa</a>') && html.includes('>Tirar uma dúvida pelo WhatsApp</a>'), 'Raiza: os botões do convite e do meio têm texto');
  ok(html.includes("Galeria Joana d'Arc<br>Av. Herculano Bandeira"), 'Raiza: o endereço do rodapé quebra em duas linhas');

  const fab = estadoNovo(1);
  // Registro v27 (F2): seção sem conteúdo não renderiza mais na
  // publicação — a fixture ganha UM passo para a seção existir e as
  // asserções desta suíte (o lugar da foto) valerem como antes.
  fab.comoFunciona.passos = [{ titulo: 'Primeiro contato', texto: 'Uma conversa inicial, sem compromisso.' }];
  const htmlFab = gerarSiteHTML(fab, {});
  ok(secao(htmlFab, 'como-funciona').includes('colunas quadro') && secao(htmlFab, 'sobre').includes('class="texto revelar a1"'), 'fábrica (sem os campos novos): o desenho de sempre — foto do Sobre no Como funciona, Sobre só texto');
  ok(htmlFab.includes('<p class="preco-final">') && htmlFab.includes('class="para '), 'fábrica: a linha de preço do convite e a linha "Para" continuam saindo');

  const comFotoSobre = clone(fab); comFotoSobre.sobre.mostrarFoto = true;
  const htmlFS = gerarSiteHTML(comFotoSobre, {});
  ok(secao(htmlFS, 'sobre').includes('foto-lado') && !secao(htmlFS, 'como-funciona').includes('foto-lado'), 'mostrarFoto: a foto vai para o Sobre e o Como funciona fica sem foto lateral');

  const comFotoCF = clone(fab);
  comFotoCF.fotos.sobre.src = 'https://exemplo.com/sobre.jpg';
  comFotoCF.comoFunciona.foto = { src: 'https://exemplo.com/cf.jpg', foco: { x: 50, y: 20 }, focoMobile: null, zoom: 1, pb: false, alt: '' };
  const htmlCF = gerarSiteHTML(comFotoCF, {});
  ok(secao(htmlCF, 'como-funciona').includes('https://exemplo.com/cf.jpg') && !secao(htmlCF, 'como-funciona').includes('https://exemplo.com/sobre.jpg'), 'foto própria do Como funciona: é ela que sai, não a do Sobre');

  const semPreco = clone(fab); semPreco.convite.mostrarPreco = false;
  ok(!gerarSiteHTML(semPreco, {}).includes('<p class="preco-final">'), 'mostrarPreco=false: a linha de preço do convite some');
  const comBotaoSobre = clone(fab); comBotaoSobre.sobre.botao = 'Fale comigo';
  ok(secao(gerarSiteHTML(comBotaoSobre, {}), 'sobre').includes('>Fale comigo</a>'), 'sobre.botao: o botão sai no fim do Sobre mesmo sem foto');

  const beatriz = gerarSiteHTML(estadoDemoBeatriz(), {});
  ok(beatriz.includes('>Tirar uma dúvida pelo WhatsApp</a>'), 'a demo Beatriz segue com o botão do meio com texto (o campo sempre existiu nela)');
}

console.log(falhas ? `\n${falhas} FALHA(S) na v24.` : '\nSuíte v24 verde.');
process.exit(falhas ? 1 : 0);
