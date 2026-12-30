// Gerador das páginas do zero (formato 'livre', v19): a árvore de
// seções → blocos vira uma página de verdade, com o mesmo esqueleto
// dos sites do Studio (cabeçalho simples com o nome, conteúdo,
// rodapé com crédito editável, título da aba no padrão). Serve aos
// DOIS donos: site de cliente (estado com ficha/publicação — publica
// pelo intermediário como os sites de modelo) e página do Jonas
// (estado tipo 'jonas' com pagina.formato 'livre').
// A árvore é seção → blocos, preparada para receber contêineres na
// v21 sem migração. NADA de posicionamento livre: cada bloco tem os
// parâmetros que este gerador emite, e os gestos da prévia escrevem
// nesses parâmetros.
import { MODELOS, RESPIROS, ALTURAS_FOTO, modeloPorId } from './presets.js';
import { PARADAS_TAMANHO_LIVRE } from './estado.js';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
function paragrafos(s) {
  return String(s || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
    .map(p => `<p>${nl2br(p)}</p>`).join('\n      ');
}

const ROTULOS_BLOCO = { titulo: 'Título', texto: 'Texto', imagem: 'Imagem', botao: 'Botão', citacao: 'Citação', espacador: 'Espaçador', conteiner: 'Contêiner' };

export function gerarPaginaLivreHTML(estado, opcoes = {}) {
  // Site livre CONGELADO (v29, desvinculação): a fonte da verdade
  // é o HTML guardado no estado — a prévia o mostra como ele é e a
  // publicação o envia como ele é. Gerar qualquer outra coisa
  // seria regenerar por cima do congelamento.
  if (typeof estado.htmlCongelado === 'string' && estado.htmlCongelado) return estado.htmlCongelado;
  const editor = !!opcoes.editor;
  const ehJonas = estado.tipo === 'jonas';
  // Modelo-base de cores/tipografia: cliente usa a cascata de sempre
  // (preset → ajustes do modelo → design → livre); página dele usa o
  // modeloBase escolhido, com os ajustes do modelo por cima.
  const idModelo = ehJonas ? (estado.pagina.modeloBase || 3) : estado.modelo;
  const M = { ...modeloPorId(idModelo) };
  const ajM = (opcoes.ajustesModelos && opcoes.ajustesModelos[M.id]) || {};
  ['papel', 'tinta', 'suave', 'linha', 'destaque', 'cartao', 'cantos'].forEach(k => { if (ajM[k]) M[k] = ajM[k]; });
  let papel = M.papel, tinta = M.tinta, suave = M.suave, linha = M.linha, cartao = M.cartao, destaque = M.destaque;
  let botaoFator = ajM.botaoFator != null ? ajM.botaoFator : 1;
  if (!ehJonas) {
    const livre = (estado.design && estado.design.livre) || {};
    papel = livre.papel || papel; tinta = livre.tinta || tinta; suave = livre.suave || suave;
    linha = livre.linha || linha; cartao = livre.cartao || cartao;
    destaque = livre.destaque || (estado.design && estado.design.destaque) || destaque;
    if (livre.botaoFator != null) botaoFator = livre.botaoFator;
  }
  const raio = (M.cantos === 'reto') ? '0px' : '24px';
  const nome = ehJonas ? (estado.pagina.nome || '') : (estado.ficha.nomeProfissional || estado.ficha.nomeCompleto || '');
  // Nome LEGAL no rodapé (v27, F4): a mesma regra do gerador de
  // modelos — a identificação do rodapé usa o nome COMPLETO da
  // cliente; o nome profissional fica nos títulos/exibição.
  const nomeLegal = ehJonas ? nome : (estado.ficha.nomeCompleto || nome);
  const tituloAba = ehJonas
    ? (estado.pagina.tituloAba || (nome ? nome + ' | Jonas Araújo' : 'Jonas Araújo'))
    : (estado.publicacao.tituloAba || `${estado.ficha.genero === 'o' ? 'Psicólogo' : 'Psicóloga'} | ${nome}`);
  const credito = ehJonas
    ? (estado.pagina.credito || '')
    : (estado.publicacao.credito ? (estado.publicacao.creditoTexto || 'Site criado por Sites para Psicólogos') : '');
  const favicon = ehJonas
    ? '<link rel="icon" sizes="192x192" href="./favicon-wix-192.jpg" type="image/jpeg">'
    : '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 64 64\'%3E%3Crect width=\'64\' height=\'64\' rx=\'14\' fill=\'%23d9622b\'/%3E%3C/svg%3E" type="image/svg+xml">';
  const secoes = estado.secoesLivre || [];

  const edSecao = i => editor ? ` data-ed-secao="livre:${i}" data-ed-ordem-livre="${i}"` : '';
  // Endereço do bloco: 'i:j' no topo da seção; 'i:j:k' para o
  // filho k do contêiner j (modo estrutura, v21).
  const edBloco = (i, j, k) => editor ? ` data-ed="livre:${i}:${j}${k === undefined ? '' : ':' + k}" data-ed-item-livre="${i}:${j}${k === undefined ? '' : ':' + k}"` : '';

  const blocoHTML = (b, i, j, k) => {
    const ed = edBloco(i, j, k);
    switch (b.tipo) {
      case 'conteiner': {
        // Contêiner (v21): direção, colunas, lacuna e o empilhar
        // no celular são parâmetros DESTE gerador — as classes e
        // as variáveis abaixo são a emissão deles. Os filhos são
        // blocos comuns, cada um embrulhado na célula dele
        // (.lv-cb), que carrega o comportamento de tamanho do
        // bloco (fixo / proporcional / preencher).
        const colunas = [2, 3].includes(b.colunas) ? b.colunas : 2;
        const direcao = b.direcao === 'vertical' ? 'vertical' : 'horizontal';
        const lacuna = [0, 8, 16, 24, 32].includes(b.lacuna) ? b.lacuna : 16;
        const filhos = (b.blocos || []).map((f, fk) => {
          const comp = ['fixo', 'proporcional', 'preencher'].includes(f.comportamento) ? f.comportamento : 'proporcional';
          return `<div class="lv-cb lv-cb--${comp}">${blocoHTML(f, i, j, fk)}</div>`;
        }).join('\n      ');
        return `<div class="lv-cont lv-cont--${direcao}${b.empilhaMobile === false ? '' : ' lv-cont--pilha'}"${ed} style="--lv-col:${colunas};--lv-lacuna:${lacuna}px">${filhos || (editor ? '<p class="lv-vazia">Contêiner vazio — adicione blocos dentro dele no painel.</p>' : '')}</div>`;
      }
      case 'titulo':
        return `<h2 class="lv-titulo"${ed} data-lv-tamanho="${b.tamanho || 1}" style="font-size:calc(2rem * ${b.tamanho || 1})">${nl2br(b.texto || '')}</h2>`;
      case 'texto':
        return `<div class="lv-texto"${ed}>${paragrafos(b.texto || '')}</div>`;
      case 'imagem': {
        const f = b.foto || {};
        const foco = f.foco || { x: 50, y: 20 };
        const estilo = `object-position:${foco.x}% ${foco.y}%;transform:scale(${f.zoom || 1});transform-origin:${foco.x}% ${foco.y}%${f.pb ? ';filter:grayscale(1)' : ''}`;
        const razao = ALTURAS_FOTO[b.altura] || ALTURAS_FOTO.padrao;
        const img = f.src
          ? `<img src="${esc(f.src)}" alt="${esc(b.legenda || '')}" style="${estilo}" draggable="false">`
          : `<span class="lv-sem-foto">Sem foto</span>`;
        return `<figure class="lv-imagem"${ed} style="aspect-ratio:${razao}">${img}${b.legenda ? `<figcaption>${esc(b.legenda)}</figcaption>` : ''}</figure>`;
      }
      case 'botao': {
        let href = b.href || '';
        if (!href && !ehJonas && estado.ficha.whatsapp) {
          const num = String(estado.ficha.whatsapp).replace(/\D/g, '');
          const txt = estado.publicacao.mensagemWhats || 'Olá! Vim pelo seu site e gostaria de saber mais sobre a psicoterapia.';
          href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(txt);
        }
        return `<p class="lv-botao"${ed}><a class="btn" href="${esc(href || '#')}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(b.texto || 'Fale comigo')}</a></p>`;
      }
      case 'citacao':
        return `<blockquote class="lv-citacao"${ed} data-lv-tamanho="${b.tamanho || 1}" style="font-size:calc(1.3rem * ${b.tamanho || 1})">${nl2br(b.frase || '')}${b.autoria ? `<cite>${esc(b.autoria)}</cite>` : ''}</blockquote>`;
      case 'espacador':
        return `<div class="lv-espacador"${ed} style="height:${(b.altura || 0) * 8}px" aria-hidden="true"></div>`;
      default:
        return '';
    }
  };

  const corpo = secoes.map((s, i) => `
  <section class="lv-secao"${edSecao(i)} style="--resp:${RESPIROS[s.respiro] ?? 1}">
    <div class="wrap">
      ${s.blocos.map((b, j) => blocoHTML(b, i, j)).join('\n      ')}
      ${editor && !s.blocos.length ? `<p class="lv-vazia">Seção vazia — use “Adicionar bloco” no painel para compor esta seção.</p>` : ''}
    </div>
  </section>`).join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="${papel}">
<title>${esc(tituloAba)}</title>
${favicon}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${M.fontesUrl}" rel="stylesheet">
<style>
  :root{--papel:${papel}; --tinta:${tinta}; --suave:${suave}; --linha:${linha}; --destaque:${destaque}; --cartao:${cartao}; --raio:${raio}}
  *{box-sizing:border-box; margin:0; padding:0}
  body{background:var(--papel); color:var(--tinta); font-family:${M.fonteTexto}; line-height:1.55; font-size:17px}
  h1,h2,h3{font-family:${M.fonteTitulo}; line-height:1.12}
  .wrap{max-width:1320px; margin:0 auto; padding:0 2rem}
  .lv-topo{border-bottom:1px solid var(--linha); padding:1.1rem 0}
  .lv-marca{font-family:${M.fonteTitulo}; font-weight:700; font-size:1.15rem}
  .lv-secao{padding:calc(3.4rem * var(--resp, 1)) 0}
  .lv-secao + .lv-secao{border-top:1px solid var(--linha)}
  .lv-titulo{margin:0 0 1rem}
  .lv-texto p{margin:0 0 1rem; max-width:65ch}
  .lv-texto p:last-child{margin-bottom:0}
  .lv-imagem{margin:0 0 1rem; border-radius:var(--raio); overflow:hidden; background:var(--cartao); position:relative}
  .lv-imagem img{width:100%; height:100%; object-fit:cover; display:block}
  .lv-imagem figcaption{position:absolute; left:0; right:0; bottom:0; padding:.5rem .9rem; font-size:.85rem; color:var(--suave); background:linear-gradient(transparent, rgba(0,0,0,.28))}
  .lv-sem-foto{display:flex; align-items:center; justify-content:center; height:100%; min-height:120px; color:var(--suave); font-size:.9rem}
  .lv-botao{margin:0 0 1rem}
  .btn{display:inline-block; background:var(--destaque); color:#fff; text-decoration:none; font-weight:700; border-radius:999px; padding:calc(.95rem * ${botaoFator}) calc(1.7rem * ${botaoFator}); font-size:calc(1rem * ${botaoFator})}
  .lv-cont{display:flex; gap:var(--lv-lacuna, 16px); margin:0 0 1rem}
  .lv-cont--horizontal{flex-direction:row; flex-wrap:wrap}
  .lv-cont--vertical{flex-direction:column}
  .lv-cont--horizontal > .lv-cb{flex:1 1 calc((100% - (var(--lv-col, 2) - 1) * var(--lv-lacuna, 16px)) / var(--lv-col, 2)); min-width:0}
  .lv-cont--horizontal > .lv-cb--fixo{flex:0 0 auto}
  .lv-cont--horizontal > .lv-cb--preencher{flex:1 1 auto}
  .lv-cb > *{margin-top:0; margin-bottom:0}
  @media (max-width:700px){ .lv-cont--horizontal.lv-cont--pilha{flex-direction:column} .lv-cont--horizontal.lv-cont--pilha > .lv-cb{flex:none} }
  .lv-citacao{margin:0 0 1rem; font-family:${M.fonteTitulo}; line-height:1.3; border-left:3px solid var(--destaque); padding-left:1.1rem}
  .lv-citacao cite{display:block; margin-top:.6rem; font-size:.95rem; font-family:${M.fonteTexto}; color:var(--suave); font-style:normal}
  .lv-rodape{border-top:1px solid var(--linha); padding:1.6rem 0 2.2rem; color:var(--suave); font-size:.92rem}
  .lv-rodape .credito{margin-top:.35rem}
  @media (max-width:700px){ .wrap{padding:0 1.25rem} }
</style>
</head>
<body>
<header class="lv-topo"><div class="wrap"><span class="lv-marca">${esc(nome)}</span></div></header>
<main>
${corpo}
</main>
<footer class="lv-rodape"><div class="wrap"><p><strong>${esc(nomeLegal)}</strong></p>${credito ? `<p class="credito">${esc(credito)}</p>` : ''}</div></footer>
<script>
document.addEventListener('contextmenu',function(e){if(e.target.closest('img'))e.preventDefault();});
document.addEventListener('dragstart',function(e){if(e.target.closest('img'))e.preventDefault();});
</script>
${editor ? ponteLivre() : ''}
</body>
</html>`;
}

// Ponte do editor das páginas livres (só na prévia): seleção com
// etiqueta e migalhas + os gestos da árvore (reordenar seções e
// blocos, respiro por seção, altura da imagem, altura do espaçador,
// tamanho de título/citação). Mesmo protocolo de mensagens do
// gerador de cliente; cada gesto só escreve ao soltar; Esc cancela.
function ponteLivre() {
  return `<script>
var LV_ROTULOS = ${JSON.stringify(ROTULOS_BLOCO)};
var LV_ALTURAS = ${JSON.stringify(ALTURAS_FOTO)};
var LV_ALTURA_ORDEM = ${JSON.stringify(Object.keys(ALTURAS_FOTO))};
var LV_RESPIROS = ${JSON.stringify(RESPIROS)};
var LV_RESPIRO_NOMES = ['Justo', 'Padrão', 'Solto', 'Amplo'];
var LV_TAMANHOS = ${JSON.stringify(PARADAS_TAMANHO_LIVRE)};
var lvTag = document.createElement('div');
lvTag.className = 'ed-tag';
lvTag.setAttribute('aria-hidden', 'true');
document.body.appendChild(lvTag);
function lvMostrarTag(texto, x, y){
  lvTag.textContent = texto;
  lvTag.style.display = 'block';
  var w = lvTag.offsetWidth, h = lvTag.offsetHeight;
  lvTag.style.left = Math.min(Math.max(x, 4), Math.max(window.innerWidth - w - 4, 4)) + 'px';
  lvTag.style.top = Math.max(y, 4) + 'px';
}
function lvTagDoElemento(alvo){
  var r = alvo.getBoundingClientRect();
  var rot = alvo.getAttribute('data-ed-item-livre') ? lvRotuloBloco(alvo) : lvRotuloSecao(alvo);
  lvMostrarTag(rot + ' · Conteúdo', r.left, r.top - 30 < 4 ? r.bottom + 6 : r.top - 30);
}
function lvEsconderTag(){ lvTag.style.display = 'none'; }
function lvPartes(alvo){ return (alvo.getAttribute('data-ed-item-livre') || '').split(':').map(Number); }
function lvRotuloSecao(sec){ return 'Seção ' + (Number(sec.getAttribute('data-ed-ordem-livre')) + 1); }
function lvRotuloBloco(alvo){
  var p = lvPartes(alvo);
  var tipo = alvo.className.indexOf('lv-cont') >= 0 ? 'conteiner' : alvo.className.indexOf('lv-titulo') >= 0 ? 'titulo' : alvo.className.indexOf('lv-texto') >= 0 ? 'texto' : alvo.className.indexOf('lv-imagem') >= 0 ? 'imagem' : alvo.className.indexOf('lv-botao') >= 0 ? 'botao' : alvo.className.indexOf('lv-citacao') >= 0 ? 'citacao' : 'espacador';
  return (LV_ROTULOS[tipo] || 'Bloco') + ' ' + (p[p.length - 1] + 1);
}
document.addEventListener('mouseover', function(e){
  if (lvGesto) return;
  var alvo = e.target.closest('[data-ed-item-livre],[data-ed-secao]');
  if (alvo) lvTagDoElemento(alvo); else lvEsconderTag();
});
document.addEventListener('scroll', function(){ if (!lvGesto) lvEsconderTag(); }, true);
document.addEventListener('click', function(e){
  if (lvSuprimirClique) { lvSuprimirClique = false; e.preventDefault(); e.stopPropagation(); return; }
  var bloco = e.target.closest('[data-ed-item-livre]');
  document.querySelectorAll('.ed-sel').forEach(function(el){ el.classList.remove('ed-sel'); });
  document.querySelectorAll('.ed-secao-sel').forEach(function(el){ el.classList.remove('ed-secao-sel'); });
  lvLimparAlcas();
  if (bloco && !e.target.closest('.ed-item-alca')) {
    bloco.classList.add('ed-sel');
    var sec = bloco.closest('[data-ed-secao]'); if (sec) sec.classList.add('ed-secao-sel');
    lvPrepararResize(bloco);
    var p = lvPartes(bloco);
    var campoLv = 'livre:' + p.join(':');
    var mig = p.length === 3
      ? ['Seção ' + (p[0] + 1), 'Contêiner ' + (p[1] + 1), lvRotuloBloco(bloco)]
      : ['Seção ' + (p[0] + 1), lvRotuloBloco(bloco)];
    parent.postMessage({ tipo: 'ed-clique', campo: campoLv }, '*');
    parent.postMessage({ tipo: 'ed-selecao', campo: campoLv, migalhas: mig }, '*');
    e.preventDefault();
    return;
  }
  var secao = e.target.closest('[data-ed-secao]');
  if (secao) {
    secao.classList.add('ed-secao-sel');
    var i = Number(secao.getAttribute('data-ed-ordem-livre'));
    parent.postMessage({ tipo: 'ed-clique', campo: 'livre-secao:' + i }, '*');
    parent.postMessage({ tipo: 'ed-selecao', campo: 'livre-secao:' + i, migalhas: ['Seção ' + (i + 1)] }, '*');
  } else {
    parent.postMessage({ tipo: 'ed-selecao', campo: '', migalhas: [] }, '*');
  }
  e.preventDefault();
}, true);
/* Alças de redimensionar do bloco selecionado */
function lvLimparAlcas(){ document.querySelectorAll('.ed-alca').forEach(function(a){ a.remove(); }); }
function lvPrepararResize(bloco){
  var tipo = bloco.className.indexOf('lv-imagem') >= 0 ? 'imagem' : bloco.className.indexOf('lv-espacador') >= 0 ? 'espacador' : (bloco.className.indexOf('lv-titulo') >= 0 || bloco.className.indexOf('lv-citacao') >= 0) ? 'tamanho' : null;
  if (!tipo) return;
  if (getComputedStyle(bloco).position === 'static') bloco.style.position = 'relative';
  var a = document.createElement('div');
  a.className = 'ed-alca';
  a.setAttribute('data-resize-livre', tipo);
  a.textContent = tipo === 'tamanho' ? '↔' : '↕';
  bloco.appendChild(a);
}
/* Alças estruturais injetadas */
function lvInjetar(){
  document.querySelectorAll('[data-ed-ordem-livre]').forEach(function(sec){
    if (!sec.querySelector(':scope > .ed-rotulo-arrastar')) {
      var h = document.createElement('div');
      h.className = 'ed-rotulo-arrastar';
      h.textContent = '⠿ ' + lvRotuloSecao(sec);
      h.title = 'Arrastar para reordenar a seção';
      sec.appendChild(h);
    }
    if (!sec.querySelector(':scope > .ed-respiro')) {
      var r = document.createElement('div');
      r.className = 'ed-respiro';
      r.textContent = '↕ respiro da seção';
      r.title = 'Arrastar para ajustar o respiro desta seção';
      sec.appendChild(r);
    }
  });
  document.querySelectorAll('[data-ed-item-livre]').forEach(function(it){
    if (!it.querySelector(':scope > .ed-item-alca')) {
      var a = document.createElement('div');
      a.className = 'ed-item-alca';
      a.textContent = '⠿';
      a.title = 'Arrastar para reordenar o bloco';
      it.appendChild(a);
    }
  });
}
lvInjetar();
/* Motor dos gestos */
var lvGesto = null;
var lvSuprimirClique = false;
function lvLimparGesto(){
  if (!lvGesto) return;
  if (lvGesto.fantasma) lvGesto.fantasma.remove();
  if (lvGesto.linha) lvGesto.linha.remove();
  if (lvGesto.fonte) lvGesto.fonte.classList.remove('ed-arrastando');
  if (lvGesto.restaurar) lvGesto.restaurar();
  lvGesto = null;
  lvEsconderTag();
}
function lvCancelar(){ if (!lvGesto) return; lvLimparGesto(); lvSuprimirClique = true; }
function lvComecarReordenar(fonte, kind, e){
  var pares, secao = null;
  if (kind === 'secao') pares = [].slice.call(document.querySelectorAll('[data-ed-ordem-livre]'));
  else {
    // Irmãos = mesmo endereço-mãe (v21: um bloco dentro de um
    // contêiner reordena entre os irmãos DELE, não entre os do topo).
    var pf = lvPartes(fonte);
    secao = pf[0];
    var prefixo = pf.slice(0, -1).join(':');
    pares = [].slice.call(document.querySelectorAll('[data-ed-item-livre]')).filter(function(el){
      var q = lvPartes(el);
      return q.length === pf.length && q.slice(0, -1).join(':') === prefixo;
    });
  }
  var de = pares.indexOf(fonte);
  if (de < 0 || pares.length < 2) return;
  var r = fonte.getBoundingClientRect();
  var fantasma = fonte.cloneNode(true);
  fantasma.querySelectorAll('.ed-rotulo-arrastar,.ed-respiro,.ed-item-alca,.ed-alca').forEach(function(a){ a.remove(); });
  fantasma.classList.add('ed-fantasma');
  fantasma.style.width = r.width + 'px';
  fantasma.style.left = r.left + 'px';
  fantasma.style.top = r.top + 'px';
  document.body.appendChild(fantasma);
  var linha = document.createElement('div');
  linha.className = 'ed-linha';
  document.body.appendChild(linha);
  fonte.classList.add('ed-arrastando');
  var partesFonte = kind === 'bloco' ? lvPartes(fonte) : [];
  lvGesto = { tipo: 'reordenar', kind: kind, secao: secao, conteiner: partesFonte.length === 3 ? partesFonte[1] : null, fonte: fonte, pares: pares, de: de, para: de, fantasma: fantasma, linha: linha, dy: e.clientY - r.top, rotulo: kind === 'secao' ? lvRotuloSecao(fonte) : lvRotuloBloco(fonte) };
  lvMoverReordenar(e);
}
function lvMoverReordenar(e){
  var g = lvGesto; if (!g || g.tipo !== 'reordenar') return;
  g.fantasma.style.top = (e.clientY - g.dy) + 'px';
  var outros = g.pares.filter(function(el){ return el !== g.fonte; });
  var p = outros.length;
  // Em grade (itens lado a lado), a varredura por Y erra: itens
  // da mesma linha têm o mesmo meio. Se o ponteiro está SOBRE um
  // item, a posição é a dele (metade de cima: antes; de baixo:
  // depois) — é onde a mão está apontando.
  var sob = -1;
  for (var i = 0; i < outros.length; i++) {
    var rs = outros[i].getBoundingClientRect();
    if (e.clientX >= rs.left && e.clientX <= rs.right && e.clientY >= rs.top && e.clientY <= rs.bottom) { sob = i; break; }
  }
  if (sob >= 0) {
    var rsob = outros[sob].getBoundingClientRect();
    p = e.clientY < rsob.top + rsob.height / 2 ? sob : sob + 1;
  } else {
    for (var i = 0; i < outros.length; i++) {
      var r = outros[i].getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) { p = i; break; }
    }
  }
  g.para = p;
  var yL, xL, wL;
  if (p < outros.length) { var ra = outros[p].getBoundingClientRect(); yL = ra.top - 2; xL = ra.left; wL = ra.width; }
  else { var ru = outros[outros.length - 1].getBoundingClientRect(); yL = ru.bottom - 2; xL = ru.left; wL = ru.width; }
  g.linha.style.left = xL + 'px'; g.linha.style.top = yL + 'px'; g.linha.style.width = wL + 'px';
  lvMostrarTag(g.rotulo + ' → posição ' + (p + 1) + ' de ' + g.pares.length, e.clientX - 40, e.clientY - 34);
}
function lvComecarRespiro(sec, e){
  var i = Number(sec.getAttribute('data-ed-ordem-livre'));
  var atual = Math.round((parseFloat(getComputedStyle(sec).getPropertyValue('--resp')) || 1) * 100) / 100;
  var base = 0, bd = 1e9;
  LV_RESPIROS.forEach(function(v, k){ var d = Math.abs(v - atual); if (d < bd) { bd = d; base = k; } });
  var antResp = sec.style.getPropertyValue('--resp');
  lvGesto = { tipo: 'respiro', secao: i, y0: e.clientY, base: base, atual: base, el: sec,
    restaurar: function(){ if (antResp) sec.style.setProperty('--resp', antResp); else sec.style.removeProperty('--resp'); } };
  lvMostrarTag('Respiro da seção ' + (i + 1) + ': ' + LV_RESPIRO_NOMES[base], e.clientX - 40, e.clientY - 34);
}
function lvComecarResize(alca, e){
  var tipo = alca.getAttribute('data-resize-livre');
  var el = alca.parentElement;
  var p = lvPartes(el);
  var g = { tipo: 'resize', subtipo: tipo, el: el, secao: p[0], conteiner: p.length === 3 ? p[1] : null, bloco: p[p.length - 1], x0: e.clientX, y0: e.clientY, restaurar: null };
  if (tipo === 'imagem') {
    var razaoAtual = el.style.aspectRatio || '';
    var chaveAtual = LV_ALTURA_ORDEM.find(function(k){ return LV_ALTURAS[k] === razaoAtual; }) || 'padrao';
    g.ordem = LV_ALTURA_ORDEM; g.base = Math.max(0, LV_ALTURA_ORDEM.indexOf(chaveAtual)); g.atual = g.base;
    var ant = el.style.aspectRatio;
    g.restaurar = function(){ el.style.aspectRatio = ant; };
    lvMostrarTag('Altura da imagem: ' + chaveAtual, e.clientX - 40, e.clientY - 34);
  } else if (tipo === 'espacador') {
    g.base = Math.round((el.getBoundingClientRect().height) / 8); g.atual = g.base;
    var antH = el.style.height;
    g.restaurar = function(){ el.style.height = antH; };
    lvMostrarTag('Espaçador: ' + g.base * 8 + 'px', e.clientX - 40, e.clientY - 34);
  } else if (tipo === 'tamanho') {
    var fs = parseFloat(getComputedStyle(el).fontSize) || 16;
    g.fonteBase = fs;
    g.base = parseFloat(el.getAttribute('data-lv-tamanho')) || 1; g.atual = g.base;
    var antF = el.style.fontSize;
    g.restaurar = function(){ el.style.fontSize = antF; };
    lvMostrarTag('Tamanho: ' + String(g.base).replace('.', ',') + '×', e.clientX - 40, e.clientY - 34);
  }
  lvGesto = g;
}
function lvMoverResize(e){
  var g = lvGesto; if (!g || g.tipo !== 'resize') return;
  if (g.subtipo === 'imagem') {
    var idx = Math.min(g.ordem.length - 1, Math.max(0, g.base + Math.round((e.clientY - g.y0) / 30)));
    g.atual = idx;
    g.el.style.aspectRatio = LV_ALTURAS[g.ordem[idx]];
    lvMostrarTag('Altura da imagem: ' + g.ordem[idx] + ' · ' + LV_ALTURAS[g.ordem[idx]], e.clientX - 40, e.clientY - 34);
  } else if (g.subtipo === 'espacador') {
    var u = Math.min(12, Math.max(1, g.base + Math.round((e.clientY - g.y0) / 12)));
    g.atual = u;
    g.el.style.height = (u * 8) + 'px';
    lvMostrarTag('Espaçador: ' + u * 8 + 'px', e.clientX - 40, e.clientY - 34);
  } else if (g.subtipo === 'tamanho') {
    var fator = Math.min(1.6, Math.max(0.7, Math.round((g.base + (e.clientX - g.x0) / 220) * 20) / 20));
    g.atual = fator;
    g.el.style.fontSize = (g.fonteBase * fator / g.base) + 'px';
    lvMostrarTag('Tamanho: ' + String(fator).replace('.', ',') + '×', e.clientX - 40, e.clientY - 34);
  }
}
function lvSoltar(){
  var g = lvGesto; if (!g) return;
  if (g.tipo === 'reordenar') {
    if (g.para !== g.de) {
      if (g.kind === 'secao') parent.postMessage({ tipo: 'ed-reordenar', alvo: 'livre-secoes', de: g.de, para: g.para }, '*');
      else parent.postMessage({ tipo: 'ed-reordenar', alvo: 'livre-blocos', secao: g.secao, conteiner: g.conteiner, de: g.de, para: g.para }, '*');
    }
  } else if (g.tipo === 'respiro') {
    if (g.atual !== g.base) parent.postMessage({ tipo: 'ed-respiro-secao', secao: g.secao, indice: g.atual }, '*');
  } else if (g.tipo === 'resize') {
    if (g.subtipo === 'imagem' && g.atual !== g.base) parent.postMessage({ tipo: 'ed-imagem-altura', secao: g.secao, conteiner: g.conteiner, bloco: g.bloco, valor: g.ordem[g.atual] }, '*');
    if (g.subtipo === 'espacador' && g.atual !== g.base) parent.postMessage({ tipo: 'ed-espacador-altura', secao: g.secao, conteiner: g.conteiner, bloco: g.bloco, valor: g.atual }, '*');
    if (g.subtipo === 'tamanho') {
      var alvo = LV_TAMANHOS[0], bd = 1e9;
      LV_TAMANHOS.forEach(function(v){ var d = Math.abs(v - g.atual); if (d < bd) { bd = d; alvo = v; } });
      if (alvo !== g.base) parent.postMessage({ tipo: 'ed-bloco-tamanho', secao: g.secao, conteiner: g.conteiner, bloco: g.bloco, valor: alvo }, '*');
    }
  }
  if (g.restaurar) { var r = g.restaurar; g.restaurar = null; r(); }
  lvLimparGesto();
  lvSuprimirClique = true;
}
document.addEventListener('pointerdown', function(e){
  var alca = e.target.closest('.ed-alca');
  if (alca) { lvComecarResize(alca, e); e.preventDefault(); return; }
  var resp = e.target.closest('.ed-respiro');
  if (resp) { var sec = resp.closest('[data-ed-ordem-livre]'); if (sec) lvComecarRespiro(sec, e); e.preventDefault(); return; }
  var rot = e.target.closest('.ed-rotulo-arrastar');
  if (rot) { var s2 = rot.closest('[data-ed-ordem-livre]'); if (s2) { lvComecarReordenar(s2, 'secao', e); e.preventDefault(); } return; }
  var ia = e.target.closest('.ed-item-alca');
  if (ia) { var it = ia.closest('[data-ed-item-livre]'); if (it) { lvComecarReordenar(it, 'bloco', e); e.preventDefault(); } return; }
}, true);
window.addEventListener('pointermove', function(e){
  if (!lvGesto) return;
  if (lvGesto.tipo === 'reordenar') lvMoverReordenar(e);
  else if (lvGesto.tipo === 'resize') lvMoverResize(e);
  else if (lvGesto.tipo === 'respiro') {
    var g = lvGesto;
    var idx = Math.min(3, Math.max(0, g.base + Math.round((e.clientY - g.y0) / 26)));
    g.atual = idx;
    g.el.style.setProperty('--resp', LV_RESPIROS[idx]);
    lvMostrarTag('Respiro da seção ' + (g.secao + 1) + ': ' + LV_RESPIRO_NOMES[idx] + ' · ' + String(LV_RESPIROS[idx]).replace('.', ',') + '×', e.clientX - 40, e.clientY - 34);
  }
  e.preventDefault();
}, { passive: false });
window.addEventListener('pointerup', function(){ if (lvGesto) lvSoltar(); });
window.addEventListener('pointercancel', function(){ if (lvGesto) lvCancelar(); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && lvGesto) lvCancelar(); });
</script><style>[data-ed]{cursor:pointer}[data-ed]:hover{outline:2px dashed #b4552d;outline-offset:2px}.ed-sel{outline:2px solid #b4552d !important;outline-offset:2px}.ed-tag{position:fixed;z-index:9999;display:none;background:#1c1a17;color:#f5efe6;font:600 12px/1.35 system-ui,-apple-system,sans-serif;padding:5px 9px;border-radius:6px;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.35);max-width:82vw}
.lv-secao{position:relative}
.ed-rotulo-arrastar{position:absolute;top:.45rem;left:.45rem;z-index:60;background:#1c1a17;color:#f5efe6;font:600 11.5px/1 system-ui,-apple-system,sans-serif;padding:.42rem .6rem;border-radius:999px;cursor:grab;opacity:0;transition:opacity .15s;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:none;user-select:none;-webkit-user-select:none}
.lv-secao:hover>.ed-rotulo-arrastar,.ed-secao-sel>.ed-rotulo-arrastar{opacity:1}
.ed-respiro{position:absolute;top:-.55rem;left:50%;transform:translateX(-50%);z-index:60;background:#1c1a17;color:#f5efe6;font:600 11px/1 system-ui,-apple-system,sans-serif;padding:.34rem .55rem;border-radius:999px;cursor:ns-resize;opacity:0;transition:opacity .15s;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:none;user-select:none;-webkit-user-select:none}
.lv-secao:hover>.ed-respiro,.ed-secao-sel>.ed-respiro{opacity:1}
.ed-item-alca{position:absolute;top:.35rem;right:.35rem;z-index:60;background:#1c1a17;color:#f5efe6;font:600 12px/1 system-ui,-apple-system,sans-serif;width:26px;height:26px;display:flex;align-items:center;justify-content:center;border-radius:8px;cursor:grab;opacity:0;transition:opacity .15s;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:none;user-select:none;-webkit-user-select:none}
[data-ed-item-livre]{position:relative}
[data-ed-item-livre]:hover>.ed-item-alca,.ed-sel>.ed-item-alca{opacity:1}
.ed-alca{position:absolute;bottom:-.55rem;left:50%;transform:translateX(-50%);z-index:61;background:#b4552d;color:#fff;font:700 12px/1 system-ui,-apple-system,sans-serif;padding:.34rem .6rem;border-radius:999px;cursor:ns-resize;box-shadow:0 2px 8px rgba(0,0,0,.35);touch-action:none;user-select:none;-webkit-user-select:none}
.ed-fantasma{position:fixed;z-index:9998;pointer-events:none;opacity:.88;max-height:130px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);border-radius:10px}
.ed-linha{position:fixed;z-index:9997;height:3px;background:#b4552d;border-radius:2px;pointer-events:none;box-shadow:0 0 0 1px rgba(180,85,45,.35)}
.ed-arrastando{opacity:.4}
.lv-vazia{color:var(--suave);border:1.5px dashed var(--linha);border-radius:12px;padding:1.2rem;text-align:center}</style>`;
}
