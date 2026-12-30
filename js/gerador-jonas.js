// Gerador das páginas do jonasaraujo.com — Fase 2 do Studio.
// As páginas dele NÃO usam a espinha de conversão dos modelos de
// cliente: cada frente tem um formato próprio (galeria, linha do
// tempo, capítulos, dois atos, tríptico, botões, início, campanha).
// Este gerador monta cada página a partir do seu arquivo de estado
// (editor/estados/jonas/*.json) + os elementos GLOBAIS (cabeçalho,
// menu e rodapé compartilhados, e o parâmetro de transições).
// Fidelidade de migração: gerar a partir do estado reproduz a página
// que está no ar (mesmos textos, imagens, links e classes — o CSS e
// os pacotes JS são os do próprio site, referenciados no estado).
// Publicar continua gated: nada aqui publica sozinho.
import { dividirEmFileiras, fileirasDaJusta } from './estrutura.js';
import { ordemCampanha, ordemInicio } from './estado-jonas.js';
import { htmlDe, textoRicoHTML } from './texto-rico.js';
import { estudioHTMLDe, cabecalhoIndiceHTMLDe, citacaoContatoHTMLDe, scriptConfigCampo } from './secoes-inicio.js';
import { linhaRodapeHTML } from './rodape-campanha.js';
import { cssFormasCampanha } from './forma-campanha.js';
import { PROPORCAO_SLOT_ABERTURA, COLUNAS_HERO, BARRA_WA_FONTE, BARRA_WA_LINHA, respiroBarraWA } from './geometria.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
// Quebra de linha manual (v33): o Enter nos campos de título vira
// <br> na página. Sem '\n' no texto, a saída é byte a byte a do esc.
const nl2br = s => esc(s).replace(/\n/g, '<br>');

export const MARCA_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 214" role="img" aria-label="Jonas Araújo"><text x="0" y="168" font-family="\'Bricolage Grotesque Variable\', sans-serif" font-weight="600" font-size="167" letter-spacing="-0.012em" textLength="1000" lengthAdjust="spacing" fill="currentColor">Jonas Araújo</text></svg>';

// Scripts comuns do head das páginas dele, idênticos em todas as
// páginas vivas (conferidos na migração): o tema da primeira pintura
// e o "abrir sempre no topo". Variantes: completa (a maioria),
// simples (Links) e a da Lente (fundo próprio + topo simples).
const SCRIPT_TEMA = "<script>\n    (function () {\n      var d = document.documentElement;\n      var temas = { padrao: '#f8f4ef', amarelo: '#ecd9b9' };\n      var t = new URLSearchParams(location.search).get('tema');\n      if (!temas[t]) t = 'padrao';\n      if (t !== 'padrao') d.dataset.tema = t;\n      d.style.backgroundColor = temas[t];\n      document.querySelector('meta[name=\"theme-color\"]').content = temas[t];\n    })();\n  </script>";
const SCRIPT_TOPO = "<script>\n    // a p\u00e1gina sempre abre no topo: a restaura\u00e7\u00e3o da rolagem do navegador \u00e9 desligada aqui, antes\n    // da primeira pintura \u2014 carregar ou recarregar nunca traz de volta a posi\u00e7\u00e3o em que a p\u00e1gina\n    // foi deixada. Quem chega por uma \u00e2ncora de se\u00e7\u00e3o (ex.: index.html#estudio) continua indo\n    // para a \u00e2ncora: a navega\u00e7\u00e3o por \u00e2ncora n\u00e3o \u00e9 restaura\u00e7\u00e3o e n\u00e3o muda.\n    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';\n    (function () {\n      var recarregou = false;\n      try { var n = performance.getEntriesByType('navigation')[0]; if (n) recarregou = (n.type === 'reload'); } catch (e) {}\n      if (!recarregou && window.performance && performance.navigation) recarregou = (performance.navigation.type === 1);\n      if (!recarregou && location.hash) return;\n      function topo() { window.scrollTo(0, 0); }\n      topo();\n      window.addEventListener('pageshow', function () { topo(); setTimeout(topo, 50); setTimeout(topo, 250); });\n      window.addEventListener('load', function () { topo(); setTimeout(topo, 50); setTimeout(topo, 250); setTimeout(topo, 500); });\n      window.addEventListener('beforeunload', topo);\n    })();\n  </script>";
const SCRIPT_TOPO_SIMPLES = "<script>\n    // a p\u00e1gina sempre abre no topo, como as outras: a restaura\u00e7\u00e3o da rolagem do navegador \u00e9\n    // desligada aqui, antes da primeira pintura.\n    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';\n    (function () {\n      var recarregou = false;\n      try { var n = performance.getEntriesByType('navigation')[0]; if (n) recarregou = (n.type === 'reload'); } catch (e) {}\n      if (!recarregou && window.performance && performance.navigation) recarregou = (performance.navigation.type === 1);\n      if (!recarregou && location.hash) return;\n      function topo() { window.scrollTo(0, 0); }\n      topo();\n      window.addEventListener('pageshow', function () { topo(); setTimeout(topo, 50); setTimeout(topo, 250); });\n      window.addEventListener('load', function () { topo(); setTimeout(topo, 50); setTimeout(topo, 250); setTimeout(topo, 500); });\n      window.addEventListener('beforeunload', topo);\n    })();\n  </script>";
const SCRIPT_FUNDO_LENTE = "<script>\n    (function () {\n      var d = document.documentElement;\n      d.style.backgroundColor = '#f8f4ef';\n    })();\n  </script>";

export function prefixoPagina(estado) {
  return estado.pagina.profundidade > 0 ? '../' : './';
}

// Diretório da página NO AR — usado SÓ como <base> da prévia.
// A prévia é um iframe srcdoc: a base de um documento srcdoc é o
// endereço de quem o embute (o Studio), não o da página. Sem <base>,
// os caminhos relativos da página (./assets/…, ../assets/…, fotos)
// resolviam para o domínio do Studio, davam 404, e o CSS/JS do site
// nunca carregava — a prévia saía sem estilo nenhum (menu de links
// azuis sublinhados e empilhados), diferente da página real (defeito
// visto pelo Jonas em print, 2026-12-25). Com o <base> apontando
// para o diretório da página no jonasaraujo.com, tudo resolve como
// no ar. O HTML de publicação NÃO ganha <base>: lá os relativos já
// resolvem certo, porque a página mora no endereço dela.
export function basePrevia(estado) {
  const url = String((estado.pagina && estado.pagina.url) || 'https://jonasaraujo.com/');
  const m = url.match(/^https?:\/\/[^/]+/);
  const origem = m ? m[0] : 'https://jonasaraujo.com';
  const dir = String(estado.pagina.caminho || '').replace(/[^/]*$/, '');
  return origem + '/' + dir;
}
function hrefAncora(estado, ancora) {
  // Na página inicial as âncoras são locais (#topo); nas outras, voltam
  // para a inicial (./#topo, ../#topo) — como nas páginas vivas.
  return estado.pagina.caminho === 'index.html' ? '#' + ancora : prefixoPagina(estado) + '#' + ancora;
}
function hrefCaminho(estado, caminho) {
  return prefixoPagina(estado) + caminho;
}

// ————————————————— Elementos globais —————————————————
export function cabecalhoGlobalHTML(globais, estado, editor) {
  const g = globais.menu;
  const ed = editor ? ' data-ed="secao:globais"' : '';
  const linkAncora = a => `<a class="pilula" href="${hrefAncora(estado, a.ancora)}">${esc(a.rotulo)}</a>`;
  const linkFrente = f => `<a href="${hrefCaminho(estado, f.caminho)}">${esc(f.rotulo)}</a>`;
  const ancoraM = a => `<a href="${hrefAncora(estado, a.ancora)}">${esc(a.rotulo)}</a>`;
  return `<header class="nav"${ed}>
    <a class="nav__marca" href="${hrefAncora(estado, 'topo')}" aria-label="Jonas Araújo, início">${MARCA_SVG}
</a>
    <button class="pilula nav__menubtn" type="button" aria-expanded="false" aria-controls="nav-painelm">${esc(g.rotuloBotao)}</button>
    <nav class="nav__links" aria-label="Principal">
      ${g.antes.map(linkAncora).join('\n      ')}
      <div class="nav__grupo">
        <button class="pilula nav__portfolio" type="button" aria-haspopup="true" aria-expanded="false">${esc(g.rotuloPortfolio)}</button>
        <div class="nav__painel">
        ${g.frentes.map(linkFrente).join('\n        ')}
      </div>
      </div>
      ${g.depois.map(linkAncora).join('\n      ')}
    </nav>
    <div class="nav__painelm" id="nav-painelm">
    ${g.antes.map(ancoraM).join('\n    ')}
    <p class="nav__painelm-rotulo">${esc(g.rotuloPortfolio)}</p>
    ${g.frentes.map(linkFrente).join('\n    ')}
    ${g.depois.map(ancoraM).join('\n    ')}
  </div>
  </header>`;
}

export function rodapeGlobalHTML(globais, estado, opcoes = {}) {
  const r = globais.rodape;
  const ed = opcoes.editor ? ' data-ed="secao:globais"' : '';
  const curriculo = prefixoPagina(estado) + String(r.curriculoHref || '').replace(/^\.\.\//, '').replace(/^\.\//, '');
  return `<footer class="rodape"${ed}>
    <div class="rodape__colunas">
      <div class="rodape__convite">
        <h2${opcoes.idContato ? ' id="contato-titulo"' : ''}>${esc(r.conviteTitulo)}</h2>
        <a class="pilula pilula--tinta" href="${esc(r.whatsHref)}">${esc(r.whatsRotulo)}</a>
      </div>
      <address class="rodape__endereco">
        <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>
        <span>${esc(r.endereco)}</span>
        <a href="${esc(curriculo)}" download="Currículo Jonas Araújo.pdf">${esc(r.curriculoRotulo)}</a>
      </address>
      <ul class="rodape__redes">
        ${r.redes.map(x => `<li><a href="${esc(x.href)}">${esc(x.rotulo)}</a></li>`).join('\n        ')}
      </ul>
    </div>
    <div class="rodape__marca" aria-hidden="true">${MARCA_SVG}
</div>
  </footer>`;
}

// Variante do cabeçalho para a família Fotografia (índice + 7
// categorias): duas barras que se alternam — a de CATEGORIAS (com a
// categoria atual marcada) e a PRINCIPAL (a global), mais o painel
// mobile com a seção extra "Categorias". É o cabeçalho real dessas
// páginas, não uma invenção da migração.
export function cabecalhoFotoHTML(globais, estado, editor) {
  const g = globais.menu;
  const ed = editor ? ' data-ed="secao:globais"' : '';
  const p = prefixoPagina(estado);
  const slugAtual = estado.pagina.caminho.replace('fotografia/', '').replace('.html', '');
  const linkAncora = a => `<a class="pilula" href="${hrefAncora(estado, a.ancora)}">${esc(a.rotulo)}</a>`;
  const linkFrente = f => `<a href="${hrefCaminho(estado, f.caminho)}">${esc(f.rotulo)}</a>`;
  const ancoraM = a => `<a href="${hrefAncora(estado, a.ancora)}">${esc(a.rotulo)}</a>`;
  const hrefCat = slug => estado.pagina.profundidade > 0 ? `./${slug}` : `./fotografia/${slug}`;
  const catPilula = cat => {
    const atual = slugAtual === cat.slug;
    return `<a class="pilula${atual ? ' pilula--tinta' : ''}" href="${hrefCat(cat.slug)}"${atual ? ' aria-current="page"' : ''}>${esc(cat.rotulo)}</a>`;
  };
  const catPainel = cat => `<a href="${hrefCat(cat.slug)}">${esc(cat.rotulo)}</a>`;
  return `<header class="nav"${ed}>
    <a class="nav__marca" href="${hrefAncora(estado, 'topo')}" aria-label="Jonas Araújo, início">${MARCA_SVG}
</a>
    <button class="pilula nav__menubtn" type="button" aria-expanded="false" aria-controls="nav-painelm">${esc(g.rotuloBotao)}</button>
    <nav class="nav__links nav__links--cats" aria-label="Categorias de fotografia">
      <a class="pilula" href="${p}fotografia">Fotografia</a>
      ${globais.categoriasFoto.map(catPilula).join('\n      ')}
      <button class="pilula nav__alterna" type="button">Menu</button>
    </nav>
    <nav class="nav__links" aria-label="Principal" hidden>
      ${g.antes.map(linkAncora).join('\n      ')}
      <div class="nav__grupo">
        <button class="pilula nav__portfolio" type="button" aria-haspopup="true" aria-expanded="false">${esc(g.rotuloPortfolio)}</button>
        <div class="nav__painel">
        ${g.frentes.map(linkFrente).join('\n        ')}
      </div>
      </div>
      ${g.depois.map(linkAncora).join('\n      ')}
      <button class="pilula nav__alterna" type="button">Categorias</button>
    </nav>
    <div class="nav__painelm" id="nav-painelm">
    <p class="nav__painelm-rotulo">Menu</p>
    ${g.antes.map(ancoraM).join('\n    ')}
    <p class="nav__painelm-rotulo">${esc(g.rotuloPortfolio)}</p>
    ${g.frentes.map(linkFrente).join('\n    ')}
    ${g.depois.map(ancoraM).join('\n    ')}
    <p class="nav__painelm-rotulo">Categorias</p>
    <a href="${p}fotografia">Fotografia</a>
    ${globais.categoriasFoto.map(catPainel).join('\n    ')}
  </div>
  </header>`;
}

// ————————————————— Head —————————————————
function scriptsHead(estado) {
  const v = estado.cabeca.varianteScripts || 'completa';
  // 'nenhum': as páginas do serviço (sites.jonasaraujo.com) não têm
  // os scripts de tema/topo do jonasaraujo.com — os delas vivem no
  // próprio corpo preservado (v17).
  if (v === 'nenhum') return '';
  if (v === 'lente') return SCRIPT_FUNDO_LENTE + '\n  ' + SCRIPT_TOPO_SIMPLES;
  if (v === 'simples') return SCRIPT_TEMA + '\n  ' + SCRIPT_TOPO_SIMPLES;
  return SCRIPT_TEMA + '\n  ' + SCRIPT_TOPO;
}

function headPadraoHTML(estado, editor, assetsAoVivo) {
  const c = estado.cabeca, p = prefixoPagina(estado);
  const ogTitulo = c.ogTitulo || c.tituloAba;
  // Prévia fiel (v17): os nomes dos pacotes em assets/ levam um hash
  // que MUDA a cada republicação do site — os guardados no estado
  // envelhecem e a prévia ficava sem CSS nenhum (Música, Escrita e
  // Links na auditoria de 2026-12-25). Com editor:true, o app lê os
  // assets da página NO AR e os passa aqui (opcoes.assetsHTML); a
  // publicação segue com os do estado, intocada.
  const assets = editor && assetsAoVivo ? assetsAoVivo : c.assetsHTML;
  // O campo de fotos do túnel (v28): a Início entrega a
  // configuração do estado (fotos + velocidade) ao motion/
  // campo.js do site, num script ANTES dos pacotes. Sem campo no
  // estado (página pré-v28), nada é emitido e o campo do site
  // segue nos padrões dele — os mesmos valores.
  const cfgCampo = estado.pagina.formato === 'inicio' && estado.conteudo && estado.conteudo.tunel
    ? scriptConfigCampo(estado.conteudo.tunel.campo) : '';
  return `<head>${editor ? `\n  <base href="${basePrevia(estado)}">${shimURLPrevia()}` : ''}
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${esc(c.tituloAba)}</title>
  <meta name="description" content="${esc(c.descricao)}" />
  <meta property="og:title" content="${esc(ogTitulo)}" />
  <meta property="og:description" content="${esc(c.descricao)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${esc(c.ogUrl)}" />
  <meta property="og:image" content="${esc(c.ogImagem)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(ogTitulo)}" />
  <meta name="twitter:description" content="${esc(c.descricao)}" />
  <meta name="twitter:image" content="${esc(c.ogImagem)}" />
  <meta name="theme-color" content="${esc(c.temaCor || '#f8f4ef')}" />
  <link rel="icon" sizes="192x192" href="${p}favicon-wix-192.jpg" type="image/jpeg" />
  <link rel="shortcut icon" sizes="32x32" href="${p}favicon-wix-32.jpg" type="image/jpeg" />
  <link rel="apple-touch-icon" sizes="180x180" href="${p}favicon-wix-180.jpg" type="image/jpeg" />
  ${scriptsHead(estado)}${c.headExtraHTML ? '\n  ' + c.headExtraHTML : ''}${cfgCampo ? '\n  ' + cfgCampo : ''}${assets ? '\n  ' + assets : ''}
</head>`;
}

// ————————————————— Fotos (galerias) —————————————————
function figureFoto(f, grupoPadrao, edAttr) {
  const grupo = f.grupo || grupoPadrao || '';
  const estilo = f.razao != null ? ` style="--r:${f.razao}"` : '';
  const cls = 'foto-item' + (f.classeFigura ? ' ' + f.classeFigura : '');
  const wh = (f.largura ? ` width="${f.largura}"` : '') + (f.altura ? ` height="${f.altura}"` : '');
  const lazy = f.preguicosa ? ' loading="lazy"' : '';
  // Enquadramento fino por foto (Fase 3): se a foto tiver foco/zoom/
  // P&B definidos no editor, eles viram o estilo inline da imagem —
  // o mesmo estiloFoco das fotos da página de Links. Sem esses
  // campos, a saída é idêntica à de antes da Fase 3 (fidelidade da
  // migração preservada: estiloFoco devolve '' no padrão).
  return `<figure class="${cls}"${grupo ? ` data-grupo="${esc(grupo)}"` : ''}${estilo}${edAttr || ''}><img src="${esc(f.src)}" alt="${esc(f.alt)}"${wh} draggable="false"${lazy} decoding="async"${estiloFoco(f, 50)} /></figure>`;
}

function blocoFotosHTML(b, i, editor) {
  const ed = editor ? ` data-ed="bloco:${i}"` : '';
  // Marcador por foto (v28): clicar numa foto da prévia endereça
  // a foto (bloco:foto) — o painel navega até ela e a barra
  // flutuante ganha mover/duplicar/remover. Só no modo editor,
  // como todos os data-ed: o publicado não muda um byte.
  const edFoto = j => editor ? ` data-ed="foto:${i}:${j}"` : '';
  const fotos = b.fotos || [];
  if (b.tipo === 'grade') {
    // Recorte das células (v21): a Moda tem no ar grade--moda E
    // grade--c23 — a migração guardou a proporção e perdeu o
    // recorte. Campo próprio do estado (`recorte`), emitido depois
    // da proporção, como no ar. Sem o campo, a saída é a de antes.
    const cls = 'grade' + (b.colunas ? ` grade--${b.colunas}` : '') + (b.proporcao ? ` grade--${b.proporcao}` : '') + (b.recorte ? ` grade--${b.recorte}` : '');
    return `<section class="${cls}"${b.rotulo ? ` aria-label="${esc(b.rotulo)}"` : ''}${ed}>
    ${fotos.map((f, j) => figureFoto(f, b.grupo, edFoto(j))).join('\n    ')}
  </section>`;
  }
  if (b.tipo === 'galeria') {
    if (!fotos.length) return '';
    const grande = { ...fotos[0], classeFigura: ((fotos[0].classeFigura || '') + ' galeria__grande').trim() };
    return `<section class="galeria"${b.rotulo ? ` aria-label="${esc(b.rotulo)}"` : ''}${ed}>
    ${figureFoto(grande, b.grupo, edFoto(0))}
    <div class="galeria__minis">
      ${fotos.map((f, j) => `<button class="galeria__mini${j === 0 ? ' galeria__mini--ativa' : ''}" type="button"${f.razao != null ? ` style="--r:${f.razao}"` : ''} aria-label="Foto ${j + 1} de ${fotos.length}"${edFoto(j)}><img src="${esc(f.src)}" alt="${esc(f.alt)}"${f.largura ? ` width="${f.largura}"` : ''}${f.altura ? ` height="${f.altura}"` : ''} draggable="false" loading="lazy" decoding="async"${estiloFoco(f, 50)} /></button>`).join('\n      ')}
    </div>
  </section>`;
  }
  if (b.tipo === 'justa') {
    // Fileiras (v21): no ar, o par justo quebra em duas fileiras
    // (3 + 5) — a migração guardou as 8 fotos numa lista só e o
    // gerador emitia uma fileira única. O estado agora guarda os
    // tamanhos em `fileiras`; sem o campo, uma fileira só (a saída
    // de antes). A divisão nunca perde foto (estrutura.js).
    // (v28: a divisão carrega o índice da foto junto — o marcador
    // da prévia endereça a foto na lista, não na fileira.)
    const fileiras = dividirEmFileiras(fotos.map((f, j) => ({ f, j })), fileirasDaJusta(b));
    return `<section class="justa"${b.rotulo ? ` aria-label="${esc(b.rotulo)}"` : ''}${ed}>
    ${fileiras.map(linha => `<div class="justa__fileira">
    ${linha.map(x => figureFoto(x.f, b.grupo, edFoto(x.j))).join('\n    ')}
    </div>`).join('\n    ')}
  </section>`;
  }
  if (b.tipo === 'carrossel') {
    const grupo = fotos.map((f, j) => figureFoto(f, b.grupo, edFoto(j))).join('\n      ');
    return `<section class="foto__carrossel"${b.rotulo ? ` aria-label="${esc(b.rotulo)}"` : ''}${ed}>
    <div class="foto__trilha">
      <div class="foto__grupo">
      ${grupo}
      </div>
      <div class="foto__grupo" aria-hidden="true">
      ${grupo}
      </div>
    </div>
  </section>`;
  }
  if (b.tipo === 'mergulhe') {
    return `<section class="foto__mergulhe"${b.rotulo ? ` aria-label="${esc(b.rotulo)}"` : ''}${ed}>
    <p class="foto__mergulhe-convite">${esc(b.convite)}</p>
    <h2>${esc(b.titulo)}</h2>
    ${fotos.map((f, j) => figureFoto(f, b.grupo, edFoto(j))).join('\n    ')}
  </section>`;
  }
  if (b.tipo === 'manifesto') {
    return `<section class="foto__manifesto"${ed}>
    <h1>${esc(b.titulo)}</h1>
    <p>${esc(b.texto)}</p>
  </section>`;
  }
  if (b.tipo === 'fecho') {
    return `<section class="foto__fecho"${ed}>
    <h2>${esc(b.titulo)}</h2>
    <p>${esc(b.texto)}</p>
  </section>`;
  }
  if (b.tipo === 'hero') {
    // No ar, a foto de abertura leva a classe foto-item--hero (é
    // dela a altura da dobra); a migração não a capturou no estado
    // (classeFigura veio vazia). A v17 a repunha só na prévia; a
    // v21 a promove ao gerador — com a publicação das páginas dele
    // ligada, o publicado tem de sair como o ar, não como a
    // migração capturou.
    return fotos.map(f => figureFoto({ ...f, classeFigura: ((f.classeFigura || '') + ' foto-item--hero').trim() }, b.grupo, ed)).join('\n  ');
  }
  if (b.tipo === 'citacaoFoto') {
    return `<figure class="${esc(b.classe)}"${ed}>
    <blockquote>${esc(b.frase)}</blockquote>
    <figcaption>${esc(b.autoria)}</figcaption>
  </figure>`;
  }
  if (b.tipo === 'html') return b.html || '';
  return '';
}

// ————————————————— Corpos por formato —————————————————
function corpoGaleria(e, editor) {
  const c = e.conteudo;
  return `${c.titulo ? `<h1 class="foto__titulo"${editor ? ' data-ed="secao:conteudo"' : ''}>${esc(c.titulo)}</h1>` : ''}
  ${c.blocos.map((b, i) => blocoFotosHTML(b, i, editor)).join('\n  ')}`;
}

function corpoLinhaDoTempo(e, editor) {
  const c = e.conteudo;
  // O marcador da prévia endereça o marco no ESTADO — com a ordem
  // decrescente, a posição na página inverte, o índice não.
  const lista = c.marcos.map((m, i) => ({ m, i }));
  const marcos = c.parametros && c.parametros.ordem === 'decrescente' ? lista.reverse() : lista;
  return `<h1 class="foto__titulo"${editor ? ' data-ed="secao:conteudo"' : ''}>${esc(c.titulo)}</h1>
  <div class="frente__intro">
    <p${editor ? ' data-ed="secao:conteudo"' : ''}>${esc(c.intro)}</p>
  </div>
  <div class="tempo">
    ${marcos.map(({ m, i }) => `<article class="tempo__item"${editor ? ` data-ed="marco:${i}"` : ''}>
      <p class="tempo__ano">${esc(m.ano)}</p>
      <div>
        <h2>${esc(m.titulo)}</h2>
        <p>${htmlDe(m, 'texto', 'textoHTML')}</p>
      </div>
      ${m.foto ? figureFoto(m.foto, 'musica') : ''}
    </article>`).join('\n    ')}
  </div>
  <section class="frente__apoio"${editor ? ' data-ed="secao:apoio"' : ''}>
    <h2>${esc(c.apoio.titulo)}</h2>
    <ul>
      ${c.apoio.itens.map(it => `<li><span class="apoio__periodo">${esc(it.periodo)}</span><span>${esc(it.texto)}</span></li>`).join('\n      ')}
    </ul>
  </section>`;
}

function corpoDoisAtos(e, editor) {
  const c = e.conteudo;
  const textosDe = a => Array.isArray(a.textos) ? a.textos.map(textoRicoHTML) : (a.textosHTML || []);
  return `<h1 class="foto__titulo"${editor ? ' data-ed="secao:conteudo"' : ''}>${esc(c.titulo)}</h1>
  ${c.atos.map((a, i) => `<article class="ato${i % 2 ? ' ato--invertido' : ''}"${editor ? ` data-ed="ato:${i}"` : ''}>
    ${a.foto ? figureFoto(a.foto, 'cenicas') : ''}
    <div>
      <p class="ato__rotulo">${esc(a.rotulo)}</p>
      <h2>${esc(a.titulo)}</h2>
      ${textosDe(a).map(t => `<p class="ato__texto">${t}</p>`).join('\n      ')}
    </div>
  </article>`).join('\n  ')}`;
}

function corpoTriptico(e, editor) {
  const c = e.conteudo;
  return `<h1 class="foto__titulo"${editor ? ' data-ed="secao:conteudo"' : ''}>${esc(c.titulo)}</h1>
  <div class="frente__intro">
    <p>${esc(c.intro)}</p>
  </div>
  <div class="tri">
    ${c.paineis.map((pn, i) => `<article class="tri__item"${editor ? ` data-ed="painel:${i}"` : ''}>
      ${pn.foto ? figureFoto(pn.foto, 'visuais') : ''}
      <p class="tri__periodo">${esc(pn.periodo)}</p>
      <h2>${esc(pn.titulo)}</h2>
      <p class="tri__texto">${htmlDe(pn, 'texto', 'textoHTML')}</p>
      ${pn.botao ? `<a class="pilula" href="${esc(pn.botao.href)}">${esc(pn.botao.rotulo)}</a>` : ''}
    </article>`).join('\n    ')}
  </div>`;
}

function corpoCapitulos(e, editor) {
  const c = e.conteudo;
  return `<h1 class="foto__titulo"${editor ? ' data-ed="secao:conteudo"' : ''}>${esc(c.titulo)}</h1>
  <div class="frente__intro">
    <p>${esc(c.intro)}</p>
  </div>
  ${c.capitulos.map((cp, i) => `<article class="capitulo"${editor ? ` data-ed="capitulo:${i}"` : ''}>
    <p class="capitulo__num">${String(i + 1).padStart(2, '0')}</p>
    <div>
      <p class="capitulo__periodo">${esc(cp.periodo)}</p>
      <h2>${esc(cp.titulo)}</h2>
      <p class="capitulo__texto">${htmlDe(cp, 'texto', 'textoHTML')}</p>
    </div>
    ${cp.foto ? figureFoto(cp.foto, 'escrita') : ''}
  </article>`).join('\n  ')}`;
}

function estiloFoco(foto, padraoY) {
  if (!foto) return '';
  const foco = foto.foco || { x: 50, y: padraoY };
  const partes = [];
  if (foto.zoom && foto.zoom !== 1) partes.push(`transform:scale(${foto.zoom})`, `transform-origin:${foco.x}% ${foco.y}%`);
  if (foco.x !== 50 || foco.y !== padraoY) partes.push(`object-position:${foco.x}% ${foco.y}%`);
  if (foto.pb) partes.push('filter:grayscale(1)');
  return partes.length ? ` style="${partes.join(';')}"` : '';
}

function corpoBotoes(e, editor) {
  const c = e.conteudo;
  const fCapa = e.fotos.capa, fRet = e.fotos.retrato;
  const img = (f, padraoY, edAttr) => `<img src="${esc(f.src)}" alt="${esc(f.alt)}"${f.largura ? ` width="${f.largura}"` : ''}${f.altura ? ` height="${f.altura}"` : ''} draggable="false" decoding="async"${estiloFoco(f, padraoY)}${edAttr || ''} />`;
  return `<figure class="links__capa">${img(fCapa, 50, editor ? ' data-ed="foto:capa"' : '')}</figure>
  <div class="links__coluna">
    <figure class="links__retrato">${img(fRet, 20, editor ? ' data-ed="foto:retrato"' : '')}</figure>
    <h1 class="links__nome"${editor ? ' data-ed="secao:perfil"' : ''}>${esc(c.nome)}</h1>
    <p class="links__sub">${esc(c.sub)}</p>
    <p class="links__cred">${esc(c.cred)}</p>
    <nav class="links__lista" aria-label="Links de Jonas Araújo">
      ${c.botoes.map((b, i) => {
        const ext = /^https?:/.test(b.href);
        return `<a class="pilula${b.destaque ? ' pilula--tinta' : ''} links__botao" href="${esc(b.href)}"${ext ? ' target="_blank" rel="noopener"' : ''}${editor ? ` data-ed="botao:${i}"` : ''}>${b.iconeSVG || ''}<span>${esc(b.rotulo)}</span>${b.via ? `<span class="links__sep" aria-hidden="true">·</span><span class="links__via">${esc(b.via)}</span>` : ''}</a>`;
      }).join('\n      ')}
    </nav>
    <a class="links__volta" href="${hrefAncora(e, 'topo')}" aria-label="Jonas Araújo — página inicial">${MARCA_SVG}
</a>
  </div>`;
}

function corpoInicio(e, globais, editor) {
  const c = e.conteudo, t = c.tunel;
  const ed = s => editor ? ` data-ed="secao:${s}"` : '';
  const casos = t.casos.map((cs, i) => `<article class="caso"${editor ? ` data-ed="caso:${i}"` : ''}>
        <img class="caso__foto" src="${esc(cs.foto)}" alt="${esc(cs.alt)}" hidden />
        <p class="caso__num">${String(i + 1).padStart(2, '0')} / ${String(t.casos.length).padStart(2, '0')}</p>
        <div class="caso__texto">
          <p class="caso__meta">${cs.meta.map(m => `<span>${esc(m)}</span>`).join('')}</p>
          <h2 class="caso__cliente">${esc(cs.cliente)}</h2>
          <p class="caso__resumo">${esc(cs.resumo)}</p>
        </div>
        ${cs.botao ? `<a class="pilula pilula--tinta caso__abrir" href="${esc(cs.botao.href)}">${esc(cs.botao.rotulo)}</a>` : ''}
      </article>`).join('\n      ');
  const metodo = `<section class="metodo" id="metodo" aria-labelledby="metodo-titulo"${ed('metodo')}>
    <div class="metodo__palco">
      <h2 class="metodo__titulo" id="metodo-titulo"${ed('metodo')}>${esc(c.metodo.titulo)}</h2>
      <div class="metodo__janela">
        <ol class="metodo__tira"${ed('metodo')}>
          ${c.metodo.quadros.map(q => `<li class="quadro"><a href="${esc(q.href)}" target="_blank" rel="noopener"><img src="${esc(q.foto)}" alt="${esc(q.alt)}" loading="lazy" /></a></li>`).join('\n          ')}
        </ol>
      </div>
      <ol class="metodo__etapas"${ed('metodo')}>
        ${c.metodo.etapas.map(et => `<li class="etapa"><span class="etapa__nome">${esc(et.nome)}</span><span class="etapa__frase">${esc(et.frase)}</span></li>`).join('\n        ')}
      </ol>
    </div>
  </section>`;
  // Os HTML crus preservados (cabeçalho do índice, citação do
  // contato, seção do estúdio) ganham o marcador data-ed SÓ no modo
  // editor, por injeção na primeira tag — o publicado segue
  // byte-idêntico (a conferência de migração prova). Sem o
  // marcador, esses blocos eram invisíveis para o clique na prévia
  // (achado do Jonas na v18: "não consigo saber onde mexo nos
  // blocos").
  const marcarCru = (html, secao, tag) => editor
    ? String(html || '').replace('<' + tag, '<' + tag + ' data-ed="secao:' + secao + '"')
    : html;
  // Cabeçalho do Índice (v28): com os dados (título + filtros no
  // estado), o esqueleto sai de secoes-inicio.js; sem eles (estado
  // pré-v28), vale o HTML cru guardado — os dois caminhos emitem
  // os mesmos bytes.
  const cabecalhoIndice = Array.isArray(c.indice.filtros) ? cabecalhoIndiceHTMLDe(c.indice) : c.indice.cabecalhoHTML;
  const indice = `${marcarCru(cabecalhoIndice, 'indice', 'section')}
    <ul class="indice__lista"${ed('indice')}>
      ${c.indice.itens.map((it, i) => `<li class="linha" data-cat="${esc(it.cat)}" tabindex="0"${editor ? ` data-ed="indice:${i}"` : ''}>
        <span class="linha__ano">${esc(it.ano).replace(/–/g, '–<wbr />')}</span>
        <span class="linha__cliente">${esc(it.nome)}</span>
        <span class="linha__disciplina">${esc(it.frente)}</span>
        <span class="linha__cidade">${esc(it.cidade)}</span>
        ${it.foto ? `<img class="linha__mini" src="${esc(it.foto)}" alt="" loading="lazy" />` : ''}
        <span class="linha__desc"><span>${htmlDe(it, 'descricao', 'descricaoHTML')}</span></span>
      </li>`).join('\n      ')}
    </ul>
    <p class="indice__conta"${ed('indice')}><span data-conta>${c.indice.conta ? c.indice.conta.visiveis : c.indice.itens.length}</span> de ${c.indice.conta ? c.indice.conta.total : c.indice.itens.length} itens</p>
    <figure class="indice__foto" aria-hidden="true"><img alt="" /></figure>
  </section>`;
  // Parallax do céu de fotos do Contato (v18, grupo Animações): o
  // multiplicador do estado escala o --p de cada foto. Sem o campo
  // (ou = 1), a saída é IDÊNTICA à de hoje — a migração segue
  // provada; o parâmetro só existe quando ele mexe.
  const par = (typeof c.contato.parallax === 'number' && c.contato.parallax !== 1) ? c.contato.parallax : null;
  // Citação do Contato (v28): estruturada (linhas de texto rico)
  // quando o estado a tem; o HTML cru guardado, quando não.
  const citacaoContato = c.contato.citacao ? citacaoContatoHTMLDe(c.contato.citacao) : c.contato.citacaoHTML;
  const contato = `<section class="contato" id="contato" aria-labelledby="contato-titulo"${ed('contato')}>
    <div class="contato__ceu" aria-hidden="true"${ed('contato')}>
      ${c.contato.fotosFlutuantes.map((f, i) => `<img class="flutua" src="${esc(f.src)}" alt="" loading="lazy" style="--x: ${f.x}%; --y: ${f.y}%; --w: ${f.w}; --p: ${par === null ? f.p : Math.round(f.p * par * 1000) / 1000}"${editor ? ` data-ed="flutuante:${i}"` : ''} />`).join('\n      ')}
    </div>
    ${marcarCru(citacaoContato, 'contato', 'figure')}
    ${rodapeGlobalHTML(globais, e, { idContato: true, editor })}
  </section>`;
  const tunel = `<section class="tunel" id="trajetoria" aria-label="Trabalhos de Jonas Araújo"${ed('tunel')}>
    <canvas class="tunel__cena" aria-hidden="true"${ed('tunel')}></canvas>
    <div class="tunel__hero">
      <h1 class="tunel__frase"${ed('tunel')}>${htmlDe(t, 'frase', 'fraseHTML')}</h1>
      <div class="tunel__marca" aria-hidden="true"${ed('tunel')}>${MARCA_SVG}
</div>
      <p class="tunel__dica"${ed('tunel')}>${esc(t.dica)}</p>
      <p class="tunel__local"${ed('tunel')}>${esc(t.local)}</p>
    </div>
    <div class="tunel__casos" id="projetos">
      ${casos}
    </div>
    <div class="tunel__fundo">
      <p class="tunel__fundo-frase"${ed('tunel')}>${esc(t.fundoFrase)}</p>
    </div>
    <div class="tunel__progresso" aria-hidden="true"><i></i></div>
  </section>`;
  // Estúdio (v28): decomposto em campos (secoes-inicio.js) quando
  // o estado o tem; o HTML cru guardado, quando não — os dois
  // caminhos emitem os mesmos bytes.
  const estudio = marcarCru(c.estudio ? estudioHTMLDe(c.estudio) : c.estudioHTML, 'estudio', 'section');
  // A ordem das seções do meio é DO ESTADO (v28, a receita
  // ordemCampanha da v23): Abertura e Contato são as pontas
  // fixas; Estúdio, Método e Índice entram na ordem gravada —
  // na canônica, a página sai byte a byte como nasceu.
  const partes = { tunel, estudio, metodo, indice, contato };
  return ['tunel', ...ordemInicio(e), 'contato'].map(id => partes[id]).join('\n  ');
}

// ————————————————— Campanha (Psicoterapia) —————————————————
function linkWhatsCampanha(c) {
  const p = c.protegido;
  return 'https://api.whatsapp.com/send/?phone=' + String(p.whatsapp || '').replace(/\D/g, '') +
    '&text=' + encodeURIComponent(p.mensagemWhats || '');
}
function cartaoCampanha(item, i, edKey, edCaminho, editor) {
  const atraso = i % 3 === 1 ? ' a1' : i % 3 === 2 ? ' a2' : '';
  // Itens endereçáveis (v31): no modo editor, o cartão ganha o
  // marcador do item (camp:<seção>:<i>, o clique que seleciona) e
  // o do arrasto (data-ed-itemcamp com o caminho da lista) — a
  // paridade com os itens das páginas de modelo. Fora do editor,
  // nenhum dos dois existe e o publicado não muda um byte.
  const edItem = edKey && editor ? ` data-ed="camp:${edKey}:${i}" data-ed-itemcamp="${edCaminho}:${i}"` : '';
  return `<article class="cartao revelar${atraso}"${edItem}>
        ${item.frase ? `<p class="frase">${esc(item.frase)}</p>` : ''}
        <h3>${item.num ? `<span class="pilar-num">${esc(item.num)}</span> ` : ''}${esc(item.titulo)}</h3>
        <p>${esc(item.texto)}</p>
      </article>`;
}
function corpoCampanha(e, editor) {
  const c = e.conteudo, p = c.protegido;
  const whats = esc(linkWhatsCampanha(c));
  const ed = s => editor ? ` data-ed="secao:${s}"` : '';
  // Fotos da campanha (v23): marcador próprio por foto — clicar
  // seleciona, clique duplo enquadra. O enquadramento mora no
  // objeto da foto (foco/zoom/P&B) e sai pelo estiloFoco, a mesma
  // régua das galerias dele: sem enquadramento definido, o estilo
  // é '' e o publicado não muda um byte.
  const edFoto = nome => editor ? ` data-ed="foto:${nome}"` : '';
  // Paridade de gestos (v31): as seções do meio ganham a marca da
  // ordem (a alça de arrastar da prévia mora nela) e os itens das
  // listas, o marcador de item — como nas páginas de modelo.
  const edOrdem = s => editor ? ` data-ed-ordem="${s}"` : '';
  const edItem = (chave, caminho, i) => editor ? ` data-ed="camp:${chave}:${i}" data-ed-itemcamp="${caminho}:${i}"` : '';
  const atraso = i => i % 3 === 1 ? ' a1' : i % 3 === 2 ? ' a2' : '';
  const hero = `<div class="hero"${ed('hero')}>
    <div class="hero-grade">
      <p class="rotulo">${c.hero.rotuloPalavras.map(w => `<span>${esc(w)}</span>`).join(' ')}</p>
      <h1 class="revelar">${nl2br(c.hero.titulo)}</h1>
      <img class="revelar-foto" src="${esc(c.hero.foto.src)}" alt="${esc(c.hero.foto.alt)}"${estiloFoco(c.hero.foto, 50)}${edFoto('hero')}>
      <p class="quem revelar a1"><strong>${esc(c.hero.nome)}</strong> · ${esc(c.hero.profissaoCrp)}</p>
      <p class="publicos revelar a2"><span class="linha">${esc(c.hero.linhaAbordagem)}</span><span class="linha">Para: <strong>${esc(c.hero.linhaPara)}</strong>.</span></p>
      <div class="preco-linha revelar a3">
        <div class="preco-cedo">
          <span style="font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:1.45rem; line-height:1">${esc(c.hero.valorExibido)} <span style="font-weight:600; font-size:.95rem; color:var(--suave)">/ sessão</span></span>
          <span style="color:var(--suave); font-size:.95rem; line-height:1">${esc(c.hero.duracaoTexto)}</span>
        </div>
        <a class="btn" href="${whats}" target="_blank" rel="noopener">${esc(c.hero.botaoHero)}</a>
      </div>
    </div>
  </div>`;
  // Seções do meio, uma função por seção: quem monta a página é a
  // ORDEM DO ESTADO (ordemCampanha) — reordenou no painel, a
  // página sai na ordem nova; a ordem canônica reproduz a página
  // como ela nasceu, byte a byte.
  const secoes = {
    'paraQuem': () => `
  <section class="para-quem"${ed('paraQuem')}${edOrdem('paraQuem')}>
    <h2 class="revelar">${nl2br(c.paraQuem.titulo)}</h2>
    <p class="intro revelar a1">${esc(c.paraQuem.intro)}</p>
    <div class="grade">
      ${c.paraQuem.cartoes.map((it, i) => cartaoCampanha(it, i, 'paraQuem', 'conteudo.paraQuem.cartoes', editor)).join('\n      ')}
    </div>
    ${c.paraQuem.notaFinal ? `<p class="intro revelar" style="margin-top:1.25rem">${esc(c.paraQuem.notaFinal)}</p>` : ''}
  </section>`,
    'citacao': () => `
  <section${ed('citacao')}${edOrdem('citacao')}>
    <blockquote class="citacao revelar">
      <p>${c.citacao.linhas.map((l, i) => `<span class="cit-linha"${edItem('citacao', 'conteudo.citacao.linhas', i)}>${esc(l)}</span>`).join(' ')}</p>
      <cite>${esc(c.citacao.autoria)}</cite>
    </blockquote>
  </section>`,
    'comoFunciona': () => `
  <section${ed('comoFunciona')}${edOrdem('comoFunciona')}>
    <h2 class="revelar">${nl2br(c.comoFunciona.titulo)}</h2>
    <div class="grade">
      ${c.comoFunciona.passos.map((it, i) => cartaoCampanha(it, i, 'comoFunciona', 'conteudo.comoFunciona.passos', editor)).join('\n      ')}
    </div>
    <p class="revelar" style="margin-top:1.6rem"><a class="btn" href="${whats}" target="_blank" rel="noopener">${esc(c.comoFunciona.botaoMeio)}</a></p>
  </section>`,
    'psicanalise': () => `
  <section${ed('psicanalise')}${edOrdem('psicanalise')}>
    <h2 class="revelar">${nl2br(c.psicanalise.titulo)}</h2>
    <div class="texto texto-cartao revelar a1">
      <p>${esc(c.psicanalise.texto)}</p>
    </div>
  </section>`,
    'pilares': () => `
  <section${ed('pilares')}${edOrdem('pilares')}>
    <h2 class="revelar">${nl2br(c.pilares.titulo)}</h2>
    <div class="grade">
      ${c.pilares.itens.map((it, i) => cartaoCampanha(it, i, 'pilares', 'conteudo.pilares.itens', editor)).join('\n      ')}
    </div>
  </section>`,
    'espaco': () => `
  <section${ed('espaco')}${edOrdem('espaco')}>
    <h2 class="revelar">${nl2br(c.espaco.titulo)}</h2>
    <p class="revelar a1">${esc(c.espaco.texto)}</p>
    <div class="espaco-fotos">
      ${c.espaco.fotos.map((f, i) => `<img class="revelar-foto${i % 3 === 1 ? ' a1' : i % 3 === 2 ? ' a2' : ''}" src="${esc(f.src)}" alt="${esc(f.alt)}"${estiloFoco(f, 50)}${edFoto('espaco:' + i)}>`).join('\n      ')}
    </div>
    ${c.espaco.endereco ? `<p class="revelar endereco" style="margin-top:1.2rem; color:var(--suave)">${esc(c.espaco.endereco)}</p>` : ''}
  </section>`,
    'sobre': () => `
  <section${ed('sobre')}${edOrdem('sobre')}>
    <h2 class="revelar">${nl2br(c.sobre.titulo)}</h2>
    <div class="colunas inv estica">
      <img class="foto-lado revelar-foto" src="${esc(c.sobre.foto.src)}" alt="${esc(c.sobre.foto.alt)}"${estiloFoco(c.sobre.foto, 50)}${edFoto('sobre')}>
      <div class="miolo texto revelar a1">
        ${c.sobre.paragrafos.map((t, i) => `<p${edItem('sobre', 'conteudo.sobre.paragrafos', i)}>${esc(t)}</p>`).join('\n        ')}
        <p><a class="btn" href="${whats}" target="_blank" rel="noopener">${esc(c.sobre.botao)}</a></p>
      </div>
    </div>
  </section>`,
    'ajuda': () => `
  <section${ed('ajuda')}${edOrdem('ajuda')}>
    <h2 class="revelar">${nl2br(c.ajuda.titulo)}</h2>
    <div class="grade">
      ${c.ajuda.cartoes.map((it, i) => cartaoCampanha(it, i, 'ajuda', 'conteudo.ajuda.cartoes', editor)).join('\n      ')}
    </div>
  </section>`,
    'faq': () => {
      // Publicação (v33): item totalmente vazio (sem pergunta nem
      // resposta) não publica; na prévia todos aparecem, editáveis.
      // A resposta de preço (campos protegidos) entra no PRIMEIRO
      // item publicado. Itens sempre irmãos, nunca aninhados — o
      // acordeão de um-aberto-por-vez depende dessa estrutura.
      const itensFaq = (c.faq.itens || []).map((it, i) => ({ it, i }))
        .filter(({ it }) => editor || String((it && it.p) || '').trim() || String((it && it.r) || '').trim());
      return `
  <section${ed('faq')}${edOrdem('faq')}>
    <h2 class="revelar">${nl2br(c.faq.titulo)}</h2>
    ${itensFaq.map(({ it, i }, j) => {
      const r = j === 0 && p ? p.valorFaq : it.r;
      const r2 = j === 0 && p ? p.valorFaqComplemento : it.r2;
      return `<div class="faq-item revelar${atraso(j)}"${edItem('faq', 'conteudo.faq.itens', i)}><button class="faq-q" aria-expanded="false">${esc(it.p)}<span class="faq-icone" aria-hidden="true">+</span></button><div class="faq-a"><div class="faq-a-in"><p><span class="f-maior">${esc(r)}</span>${r2 ? `<span class="f-menor">${esc(r2)}</span>` : ''}</p></div></div></div>`;
    }).join('\n    ')}
  </section>`;
    },
    'valor': () => `
  <section${ed('valor')}${edOrdem('valor')}>
    <p class="valor-nota revelar">${esc(c.valor.nota)}</p>
    <h2 class="revelar">${nl2br(c.valor.titulo)}</h2>
    <p class="valor-numero revelar">${esc(c.valor.numero)}</p>
    <p class="intro revelar a1">${esc(c.valor.intro)}</p>
    <ul class="pacotes revelar a2">
      ${c.valor.pacotes.map((pc, i) => `<li${edItem('pacotes', 'conteudo.valor.pacotes', i)}><strong>${esc(pc.qtd)}</strong><span class="p-total">${esc(pc.total)}</span><span class="p-un">${esc(pc.porSessao)}</span></li>`).join('\n      ')}
    </ul>
    <p class="pacotes-nota revelar a2">${esc(c.valor.notaFinal)}</p>
  </section>`
  };
  const convite = `
  <section id="agendar"${ed('convite')}>
    <div class="final revelar">
      <h2 class="revelar">${nl2br(c.convite.titulo)}</h2>
      <a class="btn" href="${whats}" target="_blank" rel="noopener">${esc(c.convite.botao)}</a>
    </div>
  </section>`;
  return hero + ordemCampanha(e).map(id => secoes[id] ? secoes[id]() : '').join('') + convite;
}

function headCampanhaHTML(e, editor) {
  const c = e.cabeca;
  // Forma das fotos (v32): '' no padrão — o bloco de sobreposição
  // só entra no <head> quando alguma forma foi escolhida.
  const formas = cssFormasCampanha(e.conteudo);
  return `<head>${editor ? `\n<base href="${basePrevia(e)}">` : ''}
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<title>${esc(c.tituloAba)}</title>
<meta name="description" content="${esc(c.descricao)}">
<meta property="og:title" content="${esc(c.ogTitulo || c.tituloAba)}">
<meta property="og:description" content="${esc(c.descricao)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(c.ogUrl)}">
${c.headExtraHTML || ''}
<meta property="og:image" content="${esc(c.ogImagem)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(c.ogTitulo || c.tituloAba)}">
<meta name="twitter:description" content="${esc(c.descricao)}">
<meta name="twitter:image" content="${esc(c.ogImagem)}">
<meta name="theme-color" content="${esc(c.temaCor || '#faefd6')}">
<link rel="icon" sizes="192x192" href="./favicon-wix-192.jpg" type="image/jpeg">
<link rel="shortcut icon" sizes="32x32" href="./favicon-wix-32.jpg" type="image/jpeg">
<link rel="apple-touch-icon" sizes="180x180" href="./favicon-wix-180.jpg" type="image/jpeg">
<style>${e.conteudo.cssInline || ''}</style>
<style>/* Diretrizes do Jonas (v34), por cima da folha da página: a geometria que esta página compartilha com as páginas de modelo vem dos tokens de js/geometria.js. As colunas da grade de abertura são as dos modelos — com minmax(0, …), para o conteúdo que não quebra não roubar largura da coluna da foto — e a foto ocupa a coluna inteira, sem o teto de 350/367px que a folha cravou: o slot mede o mesmo que o dos modelos em qualquer largura. O eyebrow é LINHA ÚNICA sempre: à esquerda, sem espalhar as palavras (a regra mobile da folha usava space-between), com tamanho e espaçamento ajustados por faixa para a linha caber inteira sem imprensar — a 768px, .78rem/.14em mede 383px na coluna de 390px; a 390px, 3.05vw mede ~334px nos 350px da página. E a barra de WhatsApp usa o respiro e as métricas dos tokens: a distância de cima igual à de baixo, com a área segura do aparelho contada dos dois lados. */
.hero-grade{grid-template-columns:${COLUNAS_HERO}}
.hero-grade>img{width:100%;max-width:none;aspect-ratio:${PROPORCAO_SLOT_ABERTURA}}
@media (max-width:1024px){
.rotulo{font-size:.78rem;letter-spacing:.14em}
}
@media (max-width:760px){
.rotulo{justify-content:flex-start;gap:.5em;text-align:left;font-size:3.05vw;letter-spacing:.06em}
.fixo{padding:${respiroBarraWA()} 1rem;font-size:${BARRA_WA_FONTE};line-height:${BARRA_WA_LINHA}}
}</style>${formas ? `
<style>/* Forma das fotos escolhida no Studio (v32): sobrepõe o raio cravado na folha da página. Sem escolha, este bloco não é emitido e a página sai byte a byte como sempre saiu. */
${formas}</style>` : ''}${e.conteudo.animacaoEntrada === false ? `
<style>/* Animação de entrada desligada no Studio (v31): a folha de anulação que o próprio CSS da página usa para quem pede menos movimento no aparelho. */
.revelar,.revelar-foto{opacity:1 !important;transform:none !important;transition:none !important}</style>` : ''}
${(e.conteudo.adsHTML || '').replace(/\{\{ADS_ID\}\}/g, esc(e.conteudo.protegido.adsId)).replace(/\{\{ROTULO_CONVERSAO\}\}/g, esc(e.conteudo.protegido.adsRotulo))}
</head>`;
}

// Classe do <main> por formato, como nas páginas no ar: o CSS do
// site chaveia nela (.foto dá o respiro sob o cabeçalho fixo,
// .frente a tipografia das frentes, .links a coluna, .wrap a
// largura da campanha, .lente o palco). Até a v20 ela só entrava
// na PRÉVIA (v17: sem ela, o título das galerias nascia sob o
// cabeçalho e a campanha estourava a largura) e a publicação saía
// sem classe — divergência herdada da migração. A v21, que liga a
// publicação das páginas dele, a promove ao gerador: prévia e
// publicação emitem a mesma classe, a do ar.
const CLASSE_MAIN = {
  'galeria': 'foto',
  'linha-do-tempo': 'foto frente',
  'dois-atos': 'foto frente',
  'triptico': 'foto frente',
  'capitulos': 'foto frente',
  'botoes': 'links',
  'preservada': 'lente'
};

// ————————————————— Montagem —————————————————
const RENDER_CORPO = {
  'galeria': (e, g, ed) => corpoGaleria(e, ed),
  'linha-do-tempo': (e, g, ed) => corpoLinhaDoTempo(e, ed),
  'dois-atos': (e, g, ed) => corpoDoisAtos(e, ed),
  'triptico': (e, g, ed) => corpoTriptico(e, ed),
  'capitulos': (e, g, ed) => corpoCapitulos(e, ed),
  'botoes': (e, g, ed) => corpoBotoes(e, ed),
  'preservada': (e, g, ed) => e.conteudo.corpoHTML || ''
};

export function gerarPaginaJonasHTML(estado, globais, opcoes = {}) {
  const editor = !!opcoes.editor;
  const formato = estado.pagina.formato;
  const trans = (globais && globais.transicoes) || { ativa: true, duracaoMs: 600 };
  const selo = `<!-- Gerado pelo Studio — página do jonasaraujo.com · estado v${estado.versaoEstado} · ${new Date().toISOString()} · NÃO editar à mão: a fonte da verdade é o arquivo de estado. -->\n<!-- Studio · transições entre frentes: ${trans.ativa ? 'ativas' : 'desligadas'} · ${trans.duracaoMs}ms (parâmetro global) -->`;

  if (formato === 'redirecionamento') {
    const c = estado.conteudo;
    return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="${esc(estado.cabeca.temaCor || '#f8f4ef')}" />
  <style>html{background:#f8f4ef}</style>
  <title>${esc(c.tituloAba || estado.cabeca.tituloAba)}</title>
  <meta name="robots" content="noindex" />
  <link rel="canonical" href="${esc(c.canonico)}" />
  <meta http-equiv="refresh" content="0; url=${esc(c.destino)}" />
</head>
<body>
  <p>Esta página mudou de endereço: <a href="${esc(c.destino)}">${esc(c.textoLink)}</a>.</p>
</body>
</html>`;
  }

  if (formato === 'campanha') {
    const c = estado.conteudo;
    const scripts = (c.scriptsFinaisHTML || '')
      .replace(/\{\{WHATSAPP\}\}/g, esc(c.protegido.whatsapp))
      .replace(/\{\{ROTULO_CONVERSAO\}\}/g, esc(c.protegido.adsRotulo));
    return `<!DOCTYPE html>
${selo}
<html lang="pt-BR">
${headCampanhaHTML(estado, editor)}
<body>
<main class="wrap">
  ${corpoCampanha(estado, editor)}
</main>
<a class="btn fixo" href="${esc(linkWhatsCampanha(c))}" target="_blank" rel="noopener">${esc(c.botaoFixo)}</a>
<footer>
  <div class="wrap">
    ${c.rodapeLinhasHTML.map(linhaRodapeHTML).join('\n    ')}
  </div>
</footer>
${scripts}${editor ? ponteEditor(opcoes.rotulosPrevia) : ''}
</body>
</html>`;
  }

  const corpo = formato === 'inicio'
    ? corpoInicio(estado, globais, editor)
    : (RENDER_CORPO[formato] || (() => ''))(estado, globais, editor);
  const usaG = !!estado.pagina.usaGlobais;
  const cabecalho = !usaG ? ''
    : estado.pagina.familia === 'fotografia'
      ? cabecalhoFotoHTML(globais, estado, editor)
      : cabecalhoGlobalHTML(globais, estado, editor);
  return `<!doctype html>
${selo}
<html lang="pt-BR">
${headPadraoHTML(estado, editor, opcoes.assetsHTML)}
<body>
  ${cabecalho}
  <main${CLASSE_MAIN[formato] ? ` class="${CLASSE_MAIN[formato]}"` : ''}>
  ${corpo}
  </main>
  ${usaG && formato !== 'inicio' ? rodapeGlobalHTML(globais, estado, { editor }) : ''}${editor ? ponteEditor(opcoes.rotulosPrevia) : ''}
</body>
</html>`;
}

// Shim da prévia (v17): dentro do iframe srcdoc, location.href vale
// 'about:srcdoc' — e o nav.js do site faz new URL(x, location.href),
// que lança TypeError e MATA o script (auditoria de 2026-12-25: o
// erro aparecia em todas as páginas com nav.js; a prévia perdia o
// comportamento da navegação e ajustes de layout das galerias).
// O shim troca a base inválida pela base real (a tag <base> acima).
// Só existe na prévia — nunca no publicado.
function shimURLPrevia() {
  return `<script>
(function () {
  var Nativa = window.URL;
  if (!Nativa) return;
  function URLPrevia(url, base) {
    if (base !== undefined) {
      try { return new Nativa(url, base); }
      catch (e) { return new Nativa(url, document.baseURI); }
    }
    return new Nativa(url);
  }
  URLPrevia.prototype = Nativa.prototype;
  ['createObjectURL', 'revokeObjectURL', 'canParse', 'parse'].forEach(function (k) {
    if (typeof Nativa[k] === 'function') URLPrevia[k] = Nativa[k].bind(Nativa);
  });
  window.URL = URLPrevia;
})();
</script>`;
}

function ponteEditor(rotulos) {
  return `<script>
/* Ponte do editor (só na prévia — NUNCA no publicado): cliques viram mensagens. */
/* Proporção natural das fotos da galeria (v17): no site no ar, a
   foto grande e as miniaturas de cada bloco "galeria" carregam
   --r com a proporção natural da foto; a migração não capturou
   esse valor para esse tipo de bloco (nos blocos "grade" ele veio).
   Sem --r, a prévia esticava a foto grande. A ponte preenche --r
   com a proporção natural da imagem ao carregar — o mesmo número
   que o ar traz no HTML. Só na prévia, só onde --r falta. */
function edRazaoNatural(img){
  var f = img.closest('figure.foto-item, .galeria__mini');
  if(!f || f.style.getPropertyValue('--r')) return;
  if(img.naturalWidth && img.naturalHeight) f.style.setProperty('--r', String(Math.round(img.naturalWidth / img.naturalHeight * 1000) / 1000));
}
document.querySelectorAll('section.galeria figure.foto-item img, section.galeria .galeria__mini img').forEach(function(img){
  if(img.complete) edRazaoNatural(img);
  else img.addEventListener('load', function(){ edRazaoNatural(img); });
});
/* Etiqueta do bloco (v18 — achado do Jonas: "não consigo saber
   onde mexo nos blocos"): ao passar o mouse ou tocar, o bloco
   editável mostra o NOME dele e o grupo do painel onde se edita —
   o mapa prévia↔painel fica visível, não decorado. Os rótulos vêm
   do app (secoesDaPagina); sem rótulo conhecido, mostra o próprio
   marcador. A etiqueta não recebe eventos: o clique continua
   sendo do bloco. */
var ED_ROTULOS = ${JSON.stringify(rotulos || {})};
var edTag = document.createElement('div');
edTag.className = 'ed-tag';
edTag.setAttribute('aria-hidden', 'true');
document.body.appendChild(edTag);
function edRotuloDe(alvo){
  var campo = alvo.getAttribute('data-ed');
  if (ED_ROTULOS[campo]) return ED_ROTULOS[campo];
  // Prefixos de item (v28): 'bloco:2', 'foto:2:5', 'marco:3'… —
  // qualquer chave do mapa terminada em ':' é um prefixo, e os
  // números do marcador entram no rótulo já humanos ({n} é o
  // primeiro, {m} o segundo, os dois contados de 1).
  var chaves = Object.keys(ED_ROTULOS);
  for (var k = 0; k < chaves.length; k++) {
    var chave = chaves[k];
    if (chave.charAt(chave.length - 1) !== ':' || campo.indexOf(chave) !== 0) continue;
    var nums = campo.slice(chave.length).split(':');
    return ED_ROTULOS[chave]
      .replace('{n}', String(parseInt(nums[0], 10) + 1))
      .replace('{m}', String(parseInt(nums[1] || '0', 10) + 1));
  }
  return campo;
}
function edMostrarTag(alvo){
  var r = alvo.getBoundingClientRect();
  edTag.textContent = edRotuloDe(alvo);
  edTag.style.display = 'block';
  var w = edTag.offsetWidth, h = edTag.offsetHeight;
  var x = Math.min(Math.max(r.left, 4), Math.max(window.innerWidth - w - 4, 4));
  var y = r.top - h - 6;
  if (y < 4) y = r.bottom + 6;
  edTag.style.left = x + 'px';
  edTag.style.top = y + 'px';
}
function edEsconderTag(){ edTag.style.display = 'none'; }
document.addEventListener('mouseover', function(e){
  var alvo = e.target.closest('[data-ed]');
  if (alvo) edMostrarTag(alvo); else edEsconderTag();
});
document.addEventListener('scroll', edEsconderTag, true);
document.addEventListener('click',function(e){
  if(window.__edCampSuprimir){window.__edCampSuprimir=false;e.preventDefault();e.stopPropagation();return;}
  var alvo=e.target.closest('[data-ed]');
  document.querySelectorAll('.ed-sel').forEach(function(el){el.classList.remove('ed-sel')});
  if(alvo){alvo.classList.add('ed-sel');edMostrarTag(alvo);parent.postMessage({tipo:'ed-clique',campo:alvo.getAttribute('data-ed')},'*');parent.postMessage({tipo:'ed-selecao',campo:alvo.getAttribute('data-ed'),migalhas:[edRotuloDe(alvo).split(' · ')[0]]},'*');}
  else parent.postMessage({tipo:'ed-selecao',campo:'',migalhas:[]},'*');
  e.preventDefault();
},true);
document.addEventListener('dblclick',function(e){
  var alvo=e.target.closest('[data-ed^="foto:"]');
  if(alvo){parent.postMessage({tipo:'ed-duplo-foto',campo:alvo.getAttribute('data-ed'),vazio:false},'*');e.preventDefault();}
},true);
/* Arrastar na campanha (v31 — paridade com as páginas de modelo):
   as seções do meio ganham a alça com o nome (⠿ Nome) e os itens
   das listas, a alça ⠿. Arrastar mostra o fantasma e a linha de
   inserção; soltar posta ed-reordenar (alvo campanha-secao ou
   campanha-item) e o app move no estado — a prévia se redesenha
   do estado, como no regime de modelo. Página sem esses
   marcadores não ganha gesto nenhum: o motor fica inerte. */
var edCampSecoes = document.querySelectorAll('[data-ed-ordem]');
var edCampItens = document.querySelectorAll('[data-ed-itemcamp]');
if (edCampSecoes.length || edCampItens.length) {
  var edCampEstilo = document.createElement('style');
  edCampEstilo.textContent = '[data-ed-ordem],[data-ed-itemcamp]{position:relative}'
    + '.ed-rotulo-arrastar{position:absolute;top:6px;left:6px;z-index:60;display:flex;align-items:center;gap:5px;background:#1c1a17;color:#f5efe6;font:600 11.5px/1 system-ui,-apple-system,sans-serif;padding:5px 9px;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0;pointer-events:none;transition:opacity .15s}'
    + '.ed-item-alca{position:absolute;top:4px;right:4px;z-index:60;width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:#1c1a17;color:#f5efe6;font-size:13px;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0;pointer-events:none;transition:opacity .15s}'
    + '[data-ed-ordem]:hover>.ed-rotulo-arrastar,[data-ed-itemcamp]:hover>.ed-item-alca{opacity:1;pointer-events:auto}'
    + '.edc-fantasma{position:fixed;z-index:9998;pointer-events:none;opacity:.92;max-height:130px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);outline:2px dashed #b4552d;outline-offset:-2px;margin:0}'
    + '.edc-linha{position:fixed;z-index:9998;height:4px;border-radius:2px;background:#b4552d;pointer-events:none;display:none}'
    + '.edc-origem{opacity:.35}';
  document.head.appendChild(edCampEstilo);
  var edCampGesto = null;
  function edCampPares(alvo, item){
    if (!item) return Array.prototype.slice.call(document.querySelectorAll('[data-ed-ordem]'));
    var caminho = alvo.getAttribute('data-ed-itemcamp').split(':').slice(0, -1).join(':');
    return Array.prototype.slice.call(document.querySelectorAll('[data-ed-itemcamp]')).filter(function(el){
      return el.getAttribute('data-ed-itemcamp').split(':').slice(0, -1).join(':') === caminho;
    });
  }
  function edCampComecar(e, alvo, item){
    var pares = edCampPares(alvo, item);
    var indice = pares.indexOf(alvo);
    if (indice < 0 || pares.length < 2) return;
    e.preventDefault(); e.stopPropagation();
    var caixa = alvo.getBoundingClientRect();
    var fantasma = alvo.cloneNode(true);
    fantasma.classList.add('edc-fantasma');
    fantasma.querySelectorAll('.ed-rotulo-arrastar,.ed-item-alca').forEach(function(h){ h.remove(); });
    fantasma.style.width = caixa.width + 'px';
    document.body.appendChild(fantasma);
    var linha = document.createElement('div'); linha.className = 'edc-linha'; document.body.appendChild(linha);
    alvo.classList.add('edc-origem');
    edCampGesto = { alvo: alvo, item: item, pares: pares, de: indice, para: indice, fantasma: fantasma, linha: linha, y0: e.clientY, caixa: caixa };
    document.addEventListener('pointermove', edCampMover, true);
    document.addEventListener('pointerup', edCampSoltar, true);
    document.addEventListener('pointercancel', edCampCancelar, true);
    document.addEventListener('keydown', edCampTecla, true);
    edCampMover(e);
  }
  function edCampMover(e){
    var g = edCampGesto; if (!g) return;
    var dy = e.clientY - g.y0;
    g.fantasma.style.left = g.caixa.left + 'px';
    g.fantasma.style.top = (g.caixa.top + dy) + 'px';
    var alvoY = g.caixa.top + dy + g.caixa.height / 2;
    var para = g.de;
    // Em grade (itens lado a lado), a varredura por Y erra:
    // itens da mesma linha têm o mesmo meio, e arrastar para o
    // vizinho do lado virava "passou de todos". Se o ponteiro
    // está SOBRE um item, o destino é a posição dele.
    var sob = -1;
    g.pares.forEach(function(el, i){
      if (el === g.alvo) return;
      var r = el.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) sob = i;
    });
    if (sob >= 0) para = sob;
    else g.pares.forEach(function(el, i){
      if (el === g.alvo) return;
      var r = el.getBoundingClientRect();
      if (alvoY > r.top + r.height / 2) para = i;
    });
    g.para = para;
    var mostra = para !== g.de;
    g.linha.style.display = mostra ? 'block' : 'none';
    if (mostra) {
      var rr = g.pares[para].getBoundingClientRect();
      g.linha.style.left = rr.left + 'px';
      g.linha.style.width = rr.width + 'px';
      g.linha.style.top = ((para > g.de ? rr.bottom : rr.top) - 2) + 'px';
    }
  }
  function edCampLimpar(){
    var g = edCampGesto; if (!g) return;
    g.fantasma.remove(); g.linha.remove(); g.alvo.classList.remove('edc-origem');
    document.removeEventListener('pointermove', edCampMover, true);
    document.removeEventListener('pointerup', edCampSoltar, true);
    document.removeEventListener('pointercancel', edCampCancelar, true);
    document.removeEventListener('keydown', edCampTecla, true);
    edCampGesto = null;
  }
  function edCampSoltar(){
    var g = edCampGesto; if (!g) return;
    var de = g.de, para = g.para, item = g.item, alvo = g.alvo;
    edCampLimpar();
    window.__edCampSuprimir = true;
    setTimeout(function(){ window.__edCampSuprimir = false; }, 350);
    if (para === de) return;
    if (item) {
      var caminho = alvo.getAttribute('data-ed-itemcamp').split(':').slice(0, -1).join(':');
      parent.postMessage({ tipo: 'ed-reordenar', alvo: 'campanha-item', caminho: caminho, de: de, para: para }, '*');
    } else {
      parent.postMessage({ tipo: 'ed-reordenar', alvo: 'campanha-secao', de: de, para: para }, '*');
    }
  }
  function edCampCancelar(){ edCampLimpar(); }
  function edCampTecla(e){ if (e.key === 'Escape') edCampLimpar(); }
  edCampSecoes.forEach(function(sec){
    var rotulo = (ED_ROTULOS['secao:' + sec.getAttribute('data-ed-ordem')] || sec.getAttribute('data-ed-ordem')).split(' · ')[0];
    var alca = document.createElement('div');
    alca.className = 'ed-rotulo-arrastar'; alca.setAttribute('aria-hidden', 'true');
    var pontos = document.createElement('span'); pontos.style.fontSize = '13px'; pontos.style.lineHeight = '1'; pontos.textContent = '⠿';
    var nome = document.createElement('span'); nome.textContent = rotulo;
    alca.appendChild(pontos); alca.appendChild(nome);
    alca.addEventListener('pointerdown', function(e){ edCampComecar(e, sec, false); });
    sec.appendChild(alca);
  });
  edCampItens.forEach(function(it){
    var alca = document.createElement('div');
    alca.className = 'ed-item-alca'; alca.setAttribute('aria-hidden', 'true'); alca.textContent = '⠿';
    alca.addEventListener('pointerdown', function(e){ edCampComecar(e, it, true); });
    it.appendChild(alca);
  });
}
</script><style>[data-ed]{cursor:pointer}[data-ed]:hover{outline:2px dashed #b4552d;outline-offset:2px}.ed-sel{outline:2px solid #b4552d !important;outline-offset:2px}.ed-tag{position:fixed;z-index:9999;display:none;background:#1c1a17;color:#f5efe6;font:600 12px/1.35 system-ui,-apple-system,sans-serif;padding:5px 9px;border-radius:6px;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.35);max-width:82vw}</style>`;
}
