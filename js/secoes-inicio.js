// Seções decompostas da página inicial — v28 (conversão de
// editabilidade). Três blocos da Início moravam como HTML cru
// preservado em campos únicos (a seção Estúdio inteira, o
// cabeçalho do Índice e a citação do Contato): aqui eles viram
// DADOS — campos nomeados que o painel edita — com o esqueleto
// fixo (a marcação e os comentários editoriais do site) morando
// neste módulo, como código.
//
// A régua é a mesma do texto rico: decompor e remontar devolve a
// string idêntica, byte a byte (provado na suíte da rodada sobre
// os dados reais). Se um dia o HTML guardado divergir do esqueleto
// (edição à mão fora do Studio), a decomposição devolve null e
// quem chama mantém o campo cru — nunca se perde um byte.
import { analisarTextoRico, textoRicoHTML } from './texto-rico.js';

const escTexto = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const escAttr = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const desescapar = s => String(s ?? '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&amp;/g, '&');

// ————————————————— Estúdio (sobre) —————————————————
// Esqueleto: rótulo, manifesto (texto rico com âncoras), retrato,
// parágrafos da bio (texto rico), frentes da equipe (rótulos) e
// notas da margem (textos). Os cinco comentários editoriais são
// parte fixa do esqueleto — texto do site, não dado.
const COM_MANIFIESTO = `<!-- O manifesto. As palavras com data-ancora="0", "1", "2" são as que recebem o fio da nota de mesmo número, na
         margem. Texto é texto: nenhuma imagem dentro da linha (a pedido do Jonas, 2026-12-21 — as palavras
         "fotografia" e "música" voltaram a ser palavras). -->`;
const COM_BIO = `<!-- A bio completa, no mesmo sistema tipográfico da seção. Cada parágrafo que fecha com uma palavra
         data-ancora="N" (3 a 9) recebe o fio da nota N da margem — a âncora é sempre a última palavra do
         parágrafo, para o fio sair do fim da linha, como no manifesto. -->`;
const COM_RETRATO = `<!-- O retrato dele ao lado da bio: a foto em P&B que era o bloco da bio da página Fotografia
         (pedido do Jonas, 2026-12-21 — o bloco saiu de lá e a foto veio para cá). A foto fica à
         esquerda, alinhada à margem da seção, e a bio corre à direita dela; no celular, ela empilha
         acima do texto. É só a foto: nenhuma palavra da bio muda. -->`;
const COM_EQUIPE = `<!-- uma bolinha por frente de trabalho; as cores vêm de --cor-equipe-1 a 6 (tokens.css) -->`;
const COM_NOTAS = `<!-- as notas da margem: a nota data-nota="N" se liga por um fio à palavra data-ancora="N" do texto -->`;

export function estudioHTMLDe(est) {
  const retrato = est.retrato || {};
  const bio = (est.paragrafos || []).map(p => `<p>${textoRicoHTML(p)}</p>`).join('\n      ');
  const equipe = (est.equipe || []).map(r => `<li aria-label="${escAttr(r)}"></li>`).join('\n      ');
  const notas = (est.notas || []).map((t, i) => `<p class="nota" data-nota="${i}">${escTexto(t)}</p>`).join('\n    ');
  return `<section class="estudio" id="estudio" aria-labelledby="estudio-titulo">
  <div class="estudio__texto">
    <p class="rotulo" id="estudio-titulo">${escTexto(est.rotulo)}</p>
    ${COM_MANIFIESTO}
    <p class="estudio__manifesto">${textoRicoHTML(est.manifesto)}</p>
    ${COM_BIO}
    ${COM_RETRATO}
    <div class="estudio__bio-bloco">
      <figure class="estudio__retrato"><img src="${escAttr(retrato.src)}" alt="${escAttr(retrato.alt)}" width="${escAttr(retrato.largura)}" height="${escAttr(retrato.altura)}" draggable="false" loading="lazy" decoding="async" /></figure>
      <div class="estudio__bio">
      ${bio}
      </div>
    </div>
    ${COM_EQUIPE}
    <ul class="estudio__equipe" aria-label="As frentes de trabalho">
      ${equipe}
    </ul>
  </div>
  ${COM_NOTAS}
  <aside class="estudio__margem" aria-label="Notas">
    ${notas}
  </aside>
  <svg class="estudio__fios" aria-hidden="true"></svg>
</section>`;
}

export function decomporEstudio(html) {
  const fonte = String(html ?? '');
  const rotulo = /<p class="rotulo" id="estudio-titulo">([\s\S]*?)<\/p>/.exec(fonte);
  const manifesto = /<p class="estudio__manifesto">([\s\S]*?)<\/p>/.exec(fonte);
  const retrato = /<figure class="estudio__retrato"><img src="([^"]*)" alt="([^"]*)" width="([^"]*)" height="([^"]*)"/.exec(fonte);
  const bioBloco = /<div class="estudio__bio">\n([\s\S]*?)\n      <\/div>/.exec(fonte);
  const equipeBloco = /<ul class="estudio__equipe" aria-label="As frentes de trabalho">\n([\s\S]*?)\n    <\/ul>/.exec(fonte);
  const notasBloco = /<aside class="estudio__margem" aria-label="Notas">\n([\s\S]*?)\n  <\/aside>/.exec(fonte);
  if (!rotulo || !manifesto || !retrato || !bioBloco || !equipeBloco || !notasBloco) return null;
  const paragrafos = [...bioBloco[1].matchAll(/^ {6}<p>([\s\S]*?)<\/p>$/gm)]
    .map(m => analisarTextoRico(m[1]));
  const equipe = [...equipeBloco[1].matchAll(/^ {6}<li aria-label="([^"]*)"><\/li>$/gm)]
    .map(m => desescapar(m[1]));
  const notas = [...notasBloco[1].matchAll(/^ {4}<p class="nota" data-nota="\d+">([\s\S]*?)<\/p>$/gm)]
    .map(m => desescapar(m[1]));
  const est = {
    rotulo: desescapar(rotulo[1]),
    manifesto: analisarTextoRico(manifesto[1]),
    retrato: { src: desescapar(retrato[1]), alt: desescapar(retrato[2]), largura: retrato[3], altura: retrato[4] },
    paragrafos, equipe, notas
  };
  // A decomposição só vale se a remontagem for a string idêntica.
  return estudioHTMLDe(est) === fonte ? est : null;
}

// ————————————————— Cabeçalho do Índice —————————————————
// Título + botões de filtro; os dois comentários editoriais são
// esqueleto. O filtro ativo é o que nasce com a pílula cheia
// (pilula--tinta) e aria-pressed="true".
const COM_FILTROS = `<!-- Os filtros: data-filtro="todos" mostra tudo; os outros mostram as linhas com o mesmo data-cat -->`;
const COM_LINHAS = `<!-- Uma linha por item da trajetória (trabalhos e currículo), em ordem cronológica crescente: período (no formato
       rico — "desde AAAA" para o que segue, "AAAA–AAAA" para o encerrado, "AAAA" para o marco pontual), nome, frente,
       cidade, o filtro em data-cat, a foto e a descrição. Os itens sem ano confirmado ficam no fim, com "—".
       A descrição nasce recolhida e se revela embaixo da linha: no hover com o mouse, e no toque pelo primeiro
       toque na linha (a classe .aberta, via indice.js). A foto aparece pequena na linha no celular e grande,
       seguindo o cursor, no computador — nos dois casos, um círculo cortado no meio da foto. -->`;

export function cabecalhoIndiceHTMLDe(cab) {
  const filtros = (cab.filtros || []).map(f =>
    `<button class="pilula${f.ativo ? ' pilula--tinta' : ''}" data-filtro="${escAttr(f.valor)}" aria-pressed="${f.ativo ? 'true' : 'false'}">${escTexto(f.rotulo)}</button>`
  ).join('\n      ');
  return `<section class="indice" id="indice" aria-labelledby="indice-titulo">
  <header class="indice__topo">
    <h2 class="indice__titulo" id="indice-titulo">${escTexto(cab.titulo)}</h2>
    ${COM_FILTROS}
    <div class="indice__filtros" role="group" aria-label="Filtrar por frente">
      ${filtros}
    </div>
  </header>
  ${COM_LINHAS}
  `;
}

export function decomporCabecalhoIndice(html) {
  const fonte = String(html ?? '');
  const titulo = /<h2 class="indice__titulo" id="indice-titulo">([\s\S]*?)<\/h2>/.exec(fonte);
  const bloco = /<div class="indice__filtros" role="group" aria-label="Filtrar por frente">\n([\s\S]*?)\n    <\/div>/.exec(fonte);
  if (!titulo || !bloco) return null;
  const filtros = [...bloco[1].matchAll(/^ {6}<button class="pilula( pilula--tinta)?" data-filtro="([^"]*)" aria-pressed="(true|false)">([\s\S]*?)<\/button>$/gm)]
    .map(m => ({ valor: desescapar(m[2]), rotulo: desescapar(m[4]), ativo: m[3] === 'true' }));
  const cab = { titulo: desescapar(titulo[1]), filtros };
  return cabecalhoIndiceHTMLDe(cab) === fonte ? cab : null;
}

// ————————————————— Citação do Contato —————————————————
// Linhas de texto rico (com trechos em destaque); a figura é
// esqueleto. Sem autoria: a figura viva não tem figcaption e a
// conversão não inventa uma.
export function citacaoContatoHTMLDe(cit) {
  const linhas = (cit.linhas || []).map(l =>
    `<span class="citacao__linha">${textoRicoHTML(l)}</span>`).join(' ');
  return `<figure class="citacao">
    <blockquote>${linhas}</blockquote>
  </figure>`;
}

export function decomporCitacaoContato(html) {
  const fonte = String(html ?? '');
  const bloco = /<blockquote>([\s\S]*?)<\/blockquote>/.exec(fonte);
  if (!bloco) return null;
  // O fecho de uma linha é o </span> seguido da próxima linha ou
  // do fim do bloco — dentro da linha há spans de destaque com o
  // seu próprio fecho, daí a âncora no que vem depois.
  const linhas = [...bloco[1].matchAll(/<span class="citacao__linha">([\s\S]*?)<\/span>(?= <span class="citacao__linha">|$)/g)]
    .map(m => analisarTextoRico(m[1]));
  if (!linhas.length) return null;
  const cit = { linhas };
  return citacaoContatoHTMLDe(cit) === fonte ? cit : null;
}

// ————————————————— O campo de fotos do túnel —————————————————
// A configuração que a página entrega ao motion/campo.js do site:
// as fotos do campo e o multiplicador de velocidade. O módulo do
// site lê window.__campoConfig quando ele existe e cai nos
// padrões dele (o banco das pastas, velocidade 1) quando não —
// com os valores padrão, o comportamento é o de hoje.
export function scriptConfigCampo(campo) {
  if (!campo || !Array.isArray(campo.fotos)) return '';
  const cfg = { fotos: campo.fotos, velocidade: typeof campo.velocidade === 'number' ? campo.velocidade : 1 };
  return `<script>window.__campoConfig = ${JSON.stringify(cfg)};</script>`;
}
