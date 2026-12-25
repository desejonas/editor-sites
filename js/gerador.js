// Gerador de sites — produz o HTML final de um site de cliente a partir do
// ESTADO (js/estado.js) + PRESET do modelo (js/presets.js). É o mesmo código
// no editor (prévia ao vivo e publicação) e no teste por linha de comando
// (scripts/gerar-site.mjs): a prévia é, por construção, igual ao publicado.
// Template canônico derivado da espinha real dos modelos (../modelo/*.html):
// Abertura → seções na ordem do estado → Convite final → Rodapé + WhatsApp fixo.

import { modeloPorId, FORMAS_FOTO, ESCALA_FONTE, RESPIROS, ALTURAS_FOTO } from './presets.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const paras = s => String(s ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

const MENSAGEM_WHATS_PADRAO = 'Olá! Vim pelo seu site e gostaria de saber mais sobre a psicoterapia.';
const CREDITO_PADRAO = 'Site criado por Sites para Psicólogos';

function linkWhats(estado, mensagem) {
  const num = String(estado.ficha.whatsapp || '').replace(/\D/g, '');
  const txt = mensagem || (estado.publicacao && estado.publicacao.mensagemWhats) || MENSAGEM_WHATS_PADRAO;
  return 'https://wa.me/' + num + '?text=' + encodeURIComponent(txt);
}

// Crédito do rodapé: o texto vem do estado (publicacao.creditoTexto);
// enquanto ele contém o nome do serviço, esse trecho continua sendo o
// link para sites.jonasaraujo.com — o comportamento de hoje. Texto
// editado sem o nome sai como texto puro.
function creditoHTML(estado) {
  const texto = (estado.publicacao && estado.publicacao.creditoTexto) || CREDITO_PADRAO;
  const marca = 'Sites para Psicólogos';
  if (!texto.includes(marca)) return esc(texto);
  return texto.split(marca).map(t => esc(t)).join('<a href="https://sites.jonasaraujo.com" target="_blank" rel="noopener">Sites para Psicólogos</a>');
}

function fotoHTML(slot, foto, classeMasc, edAttr) {
  const foco = foto.foco || { x: 50, y: 20 };
  const estilo = `object-position:${foco.x}% ${foco.y}%;transform:scale(${foto.zoom || 1});transform-origin:${foco.x}% ${foco.y}%${foto.pb ? ';filter:grayscale(1)' : ''}`;
  if (foto.src) {
    return `<div class="foto-masc ${classeMasc}"${edAttr}><img src="${esc(foto.src)}" alt="" style="${estilo}" draggable="false"></div>`;
  }
  return `<div class="foto-masc ${classeMasc} foto-ph" aria-hidden="true"${edAttr}><svg viewBox="0 0 200 200" style="stroke:var(--tinta);fill:none;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round"><circle cx="100" cy="78" r="26"/><path d="M52 168 C52 128 74 112 100 112 C126 112 148 128 148 168"/></svg></div>`;
}

export function gerarSiteHTML(estado, opcoes = {}) {
  const editor = !!opcoes.editor;
  // Cascata de parâmetros (v13): preset do modelo → AJUSTES DO MODELO
  // (opcoes.ajustesModelos[id], a camada editável do Studio) → Design
  // do site (design.*) → Seus ajustes (design.livre.*). O preset puro
  // continua valendo para quem nunca abriu os Ajustes do modelo — e a
  // CLI de teste, que não recebe ajustes, gera o preset puro.
  const M = { ...modeloPorId(estado.modelo) };
  const ajM = (opcoes.ajustesModelos && opcoes.ajustesModelos[M.id]) || {};
  ['papel', 'tinta', 'suave', 'linha', 'destaque', 'cartao', 'cantos'].forEach(k => { if (ajM[k]) M[k] = ajM[k]; });
  if (ajM.formaFoto) M.fotoHero = ajM.formaFoto;
  const d = estado.design;
  const livre = d.livre || {};
  const papel = livre.papel || M.papel;
  const tinta = livre.tinta || M.tinta;
  const suave = livre.suave || M.suave;
  const linha = livre.linha || M.linha;
  const cartao = livre.cartao || M.cartao;
  const destaque = livre.destaque || d.destaque || M.destaque;
  const par = livre.parTipografico ? modeloPorId(livre.parTipografico) : M;
  const cantos = livre.cantos || M.cantos;
  const raio = cantos === 'reto' ? '0px' : '24px';
  const formaFoto = livre.formaFoto || M.fotoHero;
  const escala = ESCALA_FONTE[d.escalaFonte] ?? 1;
  const respiro = RESPIROS[d.respiros] ?? 1;
  const mob = (estado.aparelho && estado.aparelho.mobile) || {};
  const escalaM = mob.escalaFonte != null ? ESCALA_FONTE[mob.escalaFonte] : null;
  const respiroM = mob.respiros != null ? RESPIROS[mob.respiros] : null;
  const alturaFoto = ALTURAS_FOTO[d.alturaFoto] || ALTURAS_FOTO.padrao;
  const alturaFotoM = mob.alturaFoto ? (ALTURAS_FOTO[mob.alturaFoto] || alturaFoto) : alturaFoto;
  const f = estado.ficha;
  const precoFator = d.precoFator != null ? d.precoFator : (d.precoDestaque === false ? 0.85 : 1);
  const citFator = d.citacaoTamanho != null ? d.citacaoTamanho : (estado.citacao.tamanho || 1);
  const nome = f.nomeProfissional || f.nomeCompleto;
  const profissao = f.profissao || (f.genero === 'o' ? 'Psicólogo clínico' : 'Psicóloga clínica');
  // Tamanho do botão: fator do modelo (Ajustes do modelo; preset = 1),
  // com a opção especial de Seus ajustes por cima, só deste site.
  const botaoFator = livre.botaoFator != null ? livre.botaoFator : (ajM.botaoFator != null ? ajM.botaoFator : 1);
  const tituloAba = estado.publicacao.tituloAba || `${f.genero === 'o' ? 'Psicólogo' : 'Psicóloga'} | ${nome}`;
  const temEspaco = f.modalidade !== 'online';
  const ed = campo => editor ? ` data-ed="${campo}"` : '';

  // ——— Seções do meio, na ordem definida no estado ———
  const secoes = {
    'para-quem': () => `
  <section id="para-quem">
    <h2 class="revelar"${ed('paraQuem.tituloSecao')}>${esc(estado.paraQuem.tituloSecao || 'Para quem é')}</h2>
    ${estado.paraQuem.intro ? `<p class="intro revelar a1"${ed('paraQuem.intro')}>${nl2br(estado.paraQuem.intro)}</p>` : ''}
    <div class="grade ${estado.paraQuem.disposicao === 'lista' ? 'grade-lista' : ''}">
      ${estado.paraQuem.cartoes.map((c, i) => `
      <article class="cartao revelar ${i === 1 ? 'a1' : i === 2 ? 'a2' : ''}">
        ${c.frase ? `<p class="frase"${ed('paraQuem.cartoes.' + i + '.frase')}>${esc(c.frase)}</p>` : ''}
        <h3${ed('paraQuem.cartoes.' + i + '.titulo')}>${esc(c.titulo)}</h3>
        <p${ed('paraQuem.cartoes.' + i + '.texto')}>${nl2br(c.texto)}</p>
      </article>`).join('')}
    </div>
  </section>`,
    'citacao': () => estado.citacao.frase ? `
  <section id="citacao">
    <blockquote class="citacao revelar" style="--cit:${citFator}">
      <p${ed('citacao.frase')}>${nl2br(estado.citacao.frase)}</p>
      ${estado.citacao.autoria ? `<cite${ed('citacao.autoria')}>— ${esc(estado.citacao.autoria)}</cite>` : ''}
    </blockquote>
  </section>` : '',
    'como-funciona': () => `
  <section id="como-funciona">
    <h2 class="revelar"${ed('comoFunciona.tituloSecao')}>${esc(estado.comoFunciona.tituloSecao || 'Como funciona')}</h2>
    <div class="colunas quadro">
      ${fotoHTML('sobre', estado.fotos.sobre, 'foto-lado', ed('foto:sobre'))}
      <div class="miolo grade grade-1">
        ${estado.comoFunciona.passos.map((p, i) => `
        <article class="cartao revelar ${i === 1 ? 'a1' : i === 2 ? 'a2' : ''}">
          <h3${ed('comoFunciona.passos.' + i + '.titulo')}>${esc(p.titulo)}</h3>
          <p${ed('comoFunciona.passos.' + i + '.texto')}>${nl2br(p.texto)}</p>
        </article>`).join('')}
        <a class="btn btn-secao revelar a3" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('comoFunciona.botaoMeio')}>${esc(estado.comoFunciona.botaoMeio)}</a>
      </div>
    </div>
  </section>`,
    'espaco': () => !temEspaco ? '' : `
  <section id="espaco">
    <h2 class="revelar"${ed('espaco.titulo')}>${esc(estado.espaco.titulo)}</h2>
    <p class="revelar a1"${ed('espaco.texto')}>${nl2br(estado.espaco.texto)}</p>
    <div class="espaco-fotos">
      ${fotoHTML('espaco1', estado.fotos.espaco1, '', ed('foto:espaco1'))}
      ${fotoHTML('espaco2', estado.fotos.espaco2, '', ed('foto:espaco2'))}
    </div>
    ${estado.espaco.enderecoLinha ? `<p class="revelar endereco" style="margin-top:1.2rem; color:var(--suave)"${ed('espaco.enderecoLinha')}>${esc(estado.espaco.enderecoLinha)}</p>` : ''}
  </section>`,
    'sobre': () => `
  <section id="sobre">
    <h2 class="revelar"${ed('sobre.titulo')}>${esc(estado.sobre.titulo)}</h2>
    <div class="texto revelar a1">
      ${paras(estado.sobre.texto).map(p => `<p${ed('sobre.texto')}>${nl2br(p)}</p>`).join('')}
    </div>
  </section>`,
    'faq': () => `
  <section id="faq">
    <h2 class="revelar"${ed('faqTitulo')}>${esc(estado.faqTitulo || 'Perguntas frequentes')}</h2>
    ${estado.faq.map((item, i) => `
    <div class="faq-item revelar ${i % 3 === 1 ? 'a1' : i % 3 === 2 ? 'a2' : ''}">
      <button class="faq-q" aria-expanded="false"><span${ed('faq.' + i + '.p')}>${esc(item.p)}</span><span class="faq-icone" aria-hidden="true">+</span></button>
      <div class="faq-a"><div class="faq-a-in"><p><span class="f-maior"${ed('faq.' + i + '.r')}>${esc(item.r)}</span>${item.r2 ? `<span class="f-menor"${ed('faq.' + i + '.r2')}>${esc(item.r2)}</span>` : ''}</p></div></div>
    </div>`).join('')}
  </section>`
  };
  const meio = (d.ordem || Object.keys(secoes)).map(id => secoes[id] ? secoes[id]() : '').join('');

  const precoLinha = `Sessões de ${estado.abertura.duracao} min · R$ ${esc(estado.abertura.valor)}`;
  const ads = (estado.publicacao.adsId && estado.publicacao.adsRotulo)
    ? `\n<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(estado.publicacao.adsId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(estado.publicacao.adsId)}');/* conversao: ${esc(estado.publicacao.adsRotulo)} */</script>` : '';

  const cssMobileAparelho = `
  @media (max-width:760px){
    :root{${escalaM != null ? `--fonte:${escalaM};` : ''}${respiroM != null ? `--resp:${respiroM};` : ''}}
    .foto-hero{aspect-ratio:${alturaFotoM.replace('/', ' / ')}}
    ${['hero', 'sobre', 'espaco1', 'espaco2'].map(slot => {
      const fm = estado.fotos[slot] && estado.fotos[slot].focoMobile;
      return fm ? `.foto-${slot} img{object-position:${fm.x}% ${fm.y}%;transform-origin:${fm.x}% ${fm.y}%}` : '';
    }).join('\n    ')}
  }`;

  return `<!DOCTYPE html>
<!-- Gerado pelo Studio — Sites para Psicólogos · estado v${estado.versaoEstado} · modelo ${M.id} (${esc(M.nome)}) · ${new Date().toISOString()} · NÃO editar à mão: a fonte da verdade é o arquivo de estado. -->
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="${papel}">
<title>${esc(tituloAba)}</title>
<meta name="description" content="${esc(estado.publicacao.descricao)}">
${estado.fotos.og.src ? `<meta property="og:image" content="${esc(estado.fotos.og.src)}">` : ''}
<meta property="og:title" content="${esc(tituloAba)}">
<meta property="og:description" content="${esc(estado.publicacao.descricao)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${par.fontesUrl}" rel="stylesheet">
<style>
  :root{--papel:${papel}; --tinta:${tinta}; --suave:${suave}; --linha:${linha}; --destaque:${destaque}; --cartao:${cartao}; --raio:${raio}; --resp:${respiro}; --fonte:${escala}; --raio-foto:${FORMAS_FOTO[formaFoto] || FORMAS_FOTO.arco}}
  *{box-sizing:border-box; margin:0; padding:0}
  body{background:var(--papel); color:var(--tinta); font-family:${par.fonteTexto}; line-height:1.55; font-size:calc(17px * var(--fonte))}
  h1,h2,h3{font-family:${par.fonteTitulo}; line-height:1.1}
  .wrap{max-width:1320px; margin:0 auto; padding:0 2rem}
  .hero{padding:calc(3.6rem * var(--resp)) 0 calc(3rem * var(--resp))}
  .hero-grade{display:grid; grid-template-columns:1.15fr .85fr; column-gap:2.2rem; align-items:start}
  .hero-grade>.foto-hero{grid-column:2; grid-row:1 / span 7}
  .rotulo{font-size:.8rem; letter-spacing:.18em; text-transform:uppercase; color:var(--destaque); font-weight:700; margin-bottom:.9rem}
  .hero h1{font-size:calc(clamp(2.2rem,5.4vw,3.6rem) * var(--fonte)); font-weight:800}
  .quem{margin-top:1.1rem; font-size:1.05rem; color:var(--suave)}
  .quem strong{color:var(--tinta)}
  .publicos{margin-top:.55rem; font-size:1.05rem; color:var(--suave)}
  .para{margin-top:.35rem; font-size:1.05rem; color:var(--suave)} .para strong{color:var(--tinta)}
  .foto-masc{overflow:hidden; display:block}
  .foto-masc img{width:100%; height:100%; display:block; object-fit:cover}
  .foto-hero{border-radius:var(--raio-foto); aspect-ratio:${alturaFoto.replace('/', ' / ')}}
  .foto-ph{display:flex; align-items:center; justify-content:center; background:var(--cartao); color:var(--suave)}
  .foto-ph svg{width:56%; height:auto}
  .preco-linha{margin-top:1.4rem; display:flex; flex-wrap:wrap; gap:.4rem 1.4rem; align-items:baseline}
  .preco-valor{font-family:${par.fonteTitulo}; font-weight:800; font-size:calc(1.45rem * ${precoFator}); line-height:1}
  .preco-valor small{font-weight:600; font-size:.95rem; color:var(--suave)}
  .preco-dur{color:var(--suave); font-size:.95rem}
  .pacotes{width:100%; color:var(--suave); font-size:.95rem}
  .hero-acao{margin-top:1.1rem}
  .btn{display:inline-block; padding:calc(.9rem * ${botaoFator}) calc(1.55rem * ${botaoFator}); font-size:calc(1em * ${botaoFator}); border-radius:999px; text-decoration:none; font-weight:700; background:var(--destaque); color:var(--papel); border:1.5px solid var(--destaque); cursor:pointer}
  .btn:hover{background:var(--tinta); border-color:var(--tinta)}
  .fixo{position:fixed; right:max(2rem, calc((100vw - 1320px)/2 + 2rem)); bottom:1rem; background:var(--tinta); color:var(--papel); z-index:20; box-shadow:0 8px 24px rgba(0,0,0,.25)}
  section{padding:calc(3.6rem * var(--resp)) 0; border-top:1px solid var(--linha)}
  section h2{font-size:calc(clamp(1.6rem,3.4vw,2.3rem) * var(--fonte)); font-weight:800; margin-bottom:1.5rem; position:relative; padding-bottom:.6rem}
  section h2::after{content:""; position:absolute; left:0; bottom:0; width:52px; height:3px; border-radius:2px; background:var(--destaque)}
  section .intro{color:var(--suave); max-width:700px; margin:-.7rem 0 1.8rem}
  .grade{display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:1.1rem}
  .grade-lista{grid-template-columns:1fr}
  .grade-1{grid-template-columns:1fr}
  .cartao{background:var(--cartao); border:${M.id === 7 ? '1px solid var(--linha)' : 'none'}; border-radius:var(--raio); padding:calc(1.6rem * var(--resp))}
  .cartao h3{font-size:1.15rem; margin-bottom:.45rem}
  .cartao p{font-size:.96rem; color:var(--suave)}
  .cartao .frase{font-family:${par.fonteTitulo}; font-weight:600; color:var(--destaque); margin-bottom:.5rem}
  .colunas{display:grid; grid-template-columns:.8fr 1.5fr; gap:2.2rem; align-items:stretch}
  .colunas .foto-lado{border-radius:var(--raio); aspect-ratio:4/5}
  .colunas .miolo{display:flex; flex-direction:column; gap:1.2rem}
  .colunas .btn-secao{margin-top:auto; align-self:flex-start}
  .espaco-fotos{display:grid; grid-template-columns:1fr 1fr; gap:1.2rem; margin-top:1.6rem}
  .espaco-fotos .foto-masc{aspect-ratio:4/3; border-radius:var(--raio)}
  .texto{max-width:760px; display:flex; flex-direction:column; gap:1rem; color:var(--tinta)}
  .citacao{text-align:center; max-width:700px; margin:0 auto}
  .citacao p{font-family:${par.fonteTitulo}; font-size:calc(clamp(1.9rem,4.6vw,3.2rem) * var(--cit,1)); font-weight:600; line-height:1.22}
  .citacao cite{display:block; margin-top:1rem; font-style:normal; color:var(--suave)}
  .faq-item{border-bottom:1px solid var(--linha); padding:1rem 0}
  .faq-q{all:unset; box-sizing:border-box; cursor:pointer; display:flex; justify-content:space-between; align-items:baseline; gap:1rem; width:100%; font-weight:700; font-family:${par.fonteTitulo}; font-size:calc(1.05rem * var(--fonte)); padding:1.05rem 1rem; border-radius:14px; transition:background .3s, color .25s}
  .faq-item:hover .faq-q, .faq-item.aberto .faq-q{background:var(--destaque); color:var(--papel)}
  .faq-icone{color:var(--destaque); font-weight:400; transition:transform .35s}
  .faq-item.aberto .faq-icone{transform:rotate(45deg); color:var(--papel)}
  .faq-item:hover .faq-icone{color:var(--papel)}
  .faq-a{display:grid; grid-template-rows:0fr; transition:grid-template-rows .6s cubic-bezier(.25,.6,.25,1)}
  .faq-item.aberto .faq-a{grid-template-rows:1fr}
  .faq-a-in{overflow:hidden; min-height:0; padding:0 1rem}
  .faq-a p{margin-top:.6rem; color:var(--suave)}
  .faq-a .f-maior{font-size:1.1rem; font-weight:600; color:var(--tinta); line-height:1.45}
  .faq-a .f-menor{display:block; margin-top:.35rem; color:var(--suave); font-size:.97rem}
  .final{text-align:center; max-width:700px; margin:0 auto}
  .final h2::after{left:50%; transform:translateX(-50%)}
  .final .preco-final{font-size:1.05rem; font-weight:700; margin:1.1rem 0 0}
  .final .btn{margin-top:1.1rem}
  footer{border-top:1px solid var(--linha); padding:2rem 0 1.2rem; color:var(--suave); font-size:.92rem}
  footer p+p{margin-top:.45rem}
  footer strong{color:var(--tinta)}
  .f-nome{font-family:${par.fonteTitulo}; font-size:1.12rem; color:var(--tinta)}
  .credito{margin-top:1rem; font-size:.8rem; opacity:.75}
  .credito a{color:inherit; text-underline-offset:3px}
  img{-webkit-user-drag:none; -webkit-touch-callout:none; user-select:none}
  @media (max-width:1024px){ .hero-grade{column-gap:1.6rem} .colunas{gap:1.6rem} }
  @media (max-width:760px){
    .wrap{padding:0 1.25rem}
    .hero{padding:2.2rem 0}
    .hero-grade{display:flex; flex-direction:column; gap:1.05rem; align-items:stretch}
    .hero-grade>.foto-hero{order:2; width:100%}
    .hero .quem{order:3}.hero .publicos{order:4}.hero .para{order:5}.hero .preco-linha{order:6}.hero .hero-acao{order:7}
    .colunas{grid-template-columns:1fr; gap:1.4rem}
    .colunas .foto-lado{aspect-ratio:4/3.4}
    .espaco-fotos{grid-template-columns:1fr}
    section{padding:calc(2.6rem * var(--resp)) 0}
    .fixo{left:0; right:0; bottom:0; border-radius:18px 18px 0 0; display:flex; align-items:center; justify-content:center; padding:.95rem 1rem; padding-bottom:calc(.95rem + env(safe-area-inset-bottom))}
    footer{padding-bottom:5.6rem}
  }
  ${cssMobileAparelho}
  ${d.animacao ? `
  .revelar{opacity:0; transform:translateY(16px); transition:opacity ${d.duracaoAnimacao || 1150}ms cubic-bezier(.25,.6,.25,1), transform ${d.duracaoAnimacao || 1150}ms cubic-bezier(.25,.6,.25,1)}
  .revelar.visivel{opacity:1; transform:none}
  .revelar.a1{transition-delay:140ms}.revelar.a2{transition-delay:280ms}.revelar.a3{transition-delay:420ms}
  @media (prefers-reduced-motion: reduce){.revelar{opacity:1; transform:none; transition:none}}` : ''}
</style>
<script>if('scrollRestoration' in history)history.scrollRestoration='manual';window.addEventListener('load',function(){window.scrollTo(0,0)});</script>${ads}
</head>
<body>
<main class="wrap">
  <div class="hero">
    <div class="hero-grade">
      ${fotoHTML('hero', estado.fotos.hero, 'foto-hero', ed('foto:hero'))}
      <p class="rotulo"${ed('abertura.rotulo')}>${esc(estado.abertura.rotulo)}</p>
      <h1 class="revelar"${ed('abertura.titulo')}>${nl2br(estado.abertura.titulo)}</h1>
      <p class="quem revelar a1"><strong${ed('ficha.nomeCompleto')}>${esc(nome)}</strong> · ${profissao} · CRP ${esc(f.crp)}</p>
      <p class="publicos revelar a2"${ed('abertura.abordagem')}>${esc(estado.abertura.abordagem)}</p>
      <p class="para revelar a2">Para <strong${ed('abertura.publicos')}>${esc([...(estado.abertura.publicos || []), ...(estado.abertura.publicosLivres || [])].join(', '))}</strong>.</p>
      <div class="preco-linha revelar a3">
        <span class="preco-valor">R$ ${esc(estado.abertura.valor)} <small>/ sessão</small></span>
        <span class="preco-dur">Sessões de ${estado.abertura.duracao} minutos</span>
        ${estado.abertura.pacotes ? `<span class="pacotes"${ed('abertura.pacotes')}>${esc(estado.abertura.pacotes)}</span>` : ''}
      </div>
      <div class="hero-acao revelar a3">
        <a class="btn" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('abertura.botaoHero')}>${esc(estado.abertura.botaoHero)}</a>
      </div>
    </div>
  </div>
${meio}
  <section id="agendar">
    <div class="final revelar">
      <h2 class="revelar"${ed('convite.titulo')}>${esc(estado.convite.titulo)}</h2>
      <p class="intro" style="margin-left:auto;margin-right:auto"${ed('convite.texto')}>${nl2br(estado.convite.texto)}</p>
      <p class="preco-final">${precoLinha}</p>
      <a class="btn" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('convite.botaoFinal')}>${esc(estado.convite.botaoFinal)}</a>
    </div>
  </section>
</main>
<a class="btn fixo" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('publicacao.botaoFlutuante')}>${esc(estado.publicacao.botaoFlutuante || 'WhatsApp')}</a>
<footer>
  <div class="wrap">
    <p class="f-nome"><strong>${esc(nome)}</strong></p>
    <p>${profissao} · CRP ${esc(f.crp)}</p>
    <p>Psicoterapia ${f.modalidade === 'online' ? 'on-line' : f.modalidade === 'presencial' ? 'presencial' : 'on-line e presencial'}</p>
    ${f.endereco ? `<p>Atendimento presencial: ${esc(f.endereco)}</p>` : ''}
    ${f.modalidade !== 'presencial' ? `<p${ed('publicacao.linhaOnline')}>${esc(estado.publicacao.linhaOnline || 'On-line para todo o Brasil')}</p>` : ''}
    ${f.email ? `<p>${esc(f.email)}</p>` : ''}
    ${estado.publicacao.credito ? `<p class="credito">${creditoHTML(estado)}</p>` : ''}
  </div>
</footer>
${d.animacao ? `<script>
(function(){var els=document.querySelectorAll('.revelar');if(!('IntersectionObserver' in window)){els.forEach(function(el){el.classList.add('visivel')});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('visivel');io.unobserve(en.target);}})},{threshold:0,rootMargin:'0px 0px 80px 0px'});
els.forEach(function(el){io.observe(el)});})();
</script>` : ''}
<script>
(function(){var itens=[].slice.call(document.querySelectorAll('.faq-item'));if(!itens.length)return;
function abrir(it){itens.forEach(function(o){var on=o===it;o.classList.toggle('aberto',on);o.querySelector('.faq-q').setAttribute('aria-expanded',on?'true':'false');});}
function fechar(it){it.classList.remove('aberto');it.querySelector('.faq-q').setAttribute('aria-expanded','false');}
itens.forEach(function(it){it.querySelector('.faq-q').addEventListener('click',function(){it.classList.contains('aberto')?fechar(it):abrir(it);});});
if(window.matchMedia('(hover: hover) and (pointer: fine)').matches){var t;itens.forEach(function(it){it.addEventListener('mouseenter',function(){clearTimeout(t);abrir(it);});it.addEventListener('mouseleave',function(){t=setTimeout(function(){fechar(it);},250);});});}})();
</script>
<script>
document.addEventListener('contextmenu',function(e){if(e.target.closest('img'))e.preventDefault();});
document.addEventListener('dragstart',function(e){if(e.target.closest('img'))e.preventDefault();});
</script>
${editor ? `<script>
/* Ponte do editor (só na prévia — NUNCA no publicado): cliques viram mensagens. */
/* Etiqueta do bloco (v18): ao passar o mouse ou tocar, o bloco
   mostra o NOME da seção e onde ela se edita (Conteúdo → seção) —
   o mesmo mapa visível das páginas dele, para ele nunca precisar
   decorar a correspondência prévia↔painel. */
var ED_SECOES = { ficha: 'Ficha da cliente', abertura: 'Abertura', paraQuem: 'Para quem é', citacao: 'Citação', comoFunciona: 'Como funciona', espaco: 'O espaço', sobre: 'Sobre', faq: 'Perguntas frequentes', convite: 'Convite', publicacao: 'Publicação' };
var ED_FOTOS = { 'foto:hero': 'Foto principal', 'foto:sobre': 'Foto da seção Sobre', 'foto:espaco1': 'Foto do espaço 1', 'foto:espaco2': 'Foto do espaço 2', 'foto:og': 'Imagem de compartilhamento' };
var edTag = document.createElement('div');
edTag.className = 'ed-tag';
edTag.setAttribute('aria-hidden', 'true');
document.body.appendChild(edTag);
function edRotuloDe(alvo){
  var campo = alvo.getAttribute('data-ed');
  if (ED_FOTOS[campo]) return ED_FOTOS[campo] + ' · Conteúdo';
  var secao = ED_SECOES[campo.split('.')[0]];
  return secao ? secao + ' · Conteúdo' : campo;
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
  var alvo=e.target.closest('[data-ed]');
  document.querySelectorAll('.ed-sel').forEach(function(el){el.classList.remove('ed-sel')});
  if(alvo){alvo.classList.add('ed-sel');edMostrarTag(alvo);parent.postMessage({tipo:'ed-clique',campo:alvo.getAttribute('data-ed')},'*');}
  e.preventDefault();
},true);
/* Clique duplo SÓ em bloco de foto: vazio → adicionar foto; com foto →
   enquadrar. Texto não entra aqui (o clique duplo de texto é outro). */
document.addEventListener('dblclick',function(e){
  var alvo=e.target.closest('[data-ed]');
  if(alvo && alvo.getAttribute('data-ed').indexOf('foto:')===0){
    parent.postMessage({tipo:'ed-duplo-foto',campo:alvo.getAttribute('data-ed'),vazio:alvo.classList.contains('foto-ph')},'*');
    e.preventDefault();
  }
},true);
</script><style>[data-ed]{cursor:pointer}[data-ed]:hover{outline:2px dashed #b4552d;outline-offset:2px}.ed-sel{outline:2px solid #b4552d !important;outline-offset:2px}.ed-tag{position:fixed;z-index:9999;display:none;background:#1c1a17;color:#f5efe6;font:600 12px/1.35 system-ui,-apple-system,sans-serif;padding:5px 9px;border-radius:6px;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.35);max-width:82vw}
/* Bloco de foto VAZIO na prévia: sinaliza que está vazio e é clicável
   (affordance) — só na prévia; o site publicado não muda. */
[data-ed].foto-ph{position:relative;cursor:pointer}
[data-ed].foto-ph::after{content:'Sem foto · clique duas vezes para adicionar';position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);white-space:nowrap;font-size:.78rem;font-weight:600;color:var(--suave);background:var(--papel);border:1px solid var(--linha);border-radius:999px;padding:.3rem .7rem}</style>` : ''}
</body>
</html>`;
}
