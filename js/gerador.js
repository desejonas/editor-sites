// Gerador de sites — produz o HTML final de um site de cliente a partir do
// ESTADO (js/estado.js) + PRESET do modelo (js/presets.js). É o mesmo código
// no editor (prévia ao vivo e publicação) e no teste por linha de comando
// (scripts/gerar-site.mjs): a prévia é, por construção, igual ao publicado.
// Template canônico derivado da espinha real dos modelos (../modelo/*.html):
// Abertura → seções na ordem do estado → Convite final → Rodapé + WhatsApp fixo.

import { modeloPorId, FORMAS_FOTO, ESCALA_FONTE, RESPIROS, ALTURAS_FOTO, PARADAS_BOTAO } from './presets.js';
import { COLUNAS_HERO, BARRA_WA_FONTE, BARRA_WA_LINHA, respiroBarraWA } from './geometria.js';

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
  // Nome LEGAL (v27, F4): onde a regra do CFP morde — a linha de
  // identificação do rodapé — quem aparece é o nome COMPLETO, com o
  // CRP logo abaixo; o nome profissional é o nome de EXIBIÇÃO
  // (títulos, hero, aba). Antes os dois lugares usavam o nome de
  // exibição, e o completo sumia da página quando eles diferiam.
  const nomeLegal = f.nomeCompleto || nome;
  const profissao = f.profissao || (f.genero === 'o' ? 'Psicólogo clínico' : 'Psicóloga clínica');
  // Tamanho do botão: fator do modelo (Ajustes do modelo; preset = 1),
  // com a opção especial de Seus ajustes por cima, só deste site.
  const botaoFator = livre.botaoFator != null ? livre.botaoFator : (ajM.botaoFator != null ? ajM.botaoFator : 1);
  const tituloAba = estado.publicacao.tituloAba || `${f.genero === 'o' ? 'Psicólogo' : 'Psicóloga'} | ${nome}`;
  const temEspaco = f.modalidade !== 'online';
  const ed = campo => editor ? ` data-ed="${campo}"` : '';
  // Manipulação direta (v19): marcadores de ARRASTO, só na prévia.
  // data-ed-secao identifica a raiz de cada seção (a fronteira dela
  // é a alça dos respiros); data-ed-ordem marca as seções do meio —
  // as que design.ordem reordena; data-ed-item marca a raiz de cada
  // item de lista reordenável (cartões, passos, perguntas), com o
  // caminho da lista e o índice. Nada disto existe no publicado.
  const edSecao = id => editor ? ` data-ed-secao="${id}"` : '';
  const edOrdem = id => editor ? ` data-ed-secao="${id}" data-ed-ordem="${id}"` : '';
  const edItem = (caminho, i) => editor ? ` data-ed-item="${caminho}:${i}"` : '';
  // Configuração dos gestos (v19): os valores ATUAIS dos parâmetros
  // arrastáveis, embutidos na ponte para ela saber de onde o gesto
  // parte e quais são as paradas — as mesmas tabelas do gerador
  // (RESPIROS, ALTURAS_FOTO, PARADAS_BOTAO), sem duplicar constante.
  const edCfg = editor ? {
    respirosParadas: RESPIROS, respirosNomes: ['Justo', 'Padrão', 'Solto', 'Amplo'],
    respirosDesktop: d.respiros ?? 1, respirosMobile: mob.respiros ?? null,
    alturaOrdem: Object.keys(ALTURAS_FOTO), alturaRazoes: ALTURAS_FOTO,
    alturaRotulos: { baixa: 'Baixa', padrao: 'Padrão', alta: 'Alta' },
    alturaDesktop: d.alturaFoto || 'padrao', alturaMobile: mob.alturaFoto || null,
    botaoParadas: PARADAS_BOTAO.map(p => p[0]), botaoNomes: PARADAS_BOTAO.map(p => p[1]),
    botaoFator, citacaoTamanho: citFator, aparelho: opcoes.aparelho || 'desktop'
  } : null;

  // ——— Seções do meio, na ordem definida no estado ———
  const secoes = {
    'para-quem': () => `
  <section id="para-quem"${edOrdem('para-quem')}>
    <h2 class="revelar"${ed('paraQuem.tituloSecao')}>${nl2br(estado.paraQuem.tituloSecao || 'Para quem é')}</h2>
    ${estado.paraQuem.intro ? `<p class="intro revelar a1"${ed('paraQuem.intro')}>${nl2br(estado.paraQuem.intro)}</p>` : ''}
    <div class="grade ${estado.paraQuem.disposicao === 'lista' ? 'grade-lista' : ''}">
      ${estado.paraQuem.cartoes.map((c, i) => `
      <article class="cartao revelar ${i === 1 ? 'a1' : i === 2 ? 'a2' : ''}"${edItem('paraQuem.cartoes', i)}>
        ${c.frase ? `<p class="frase"${ed('paraQuem.cartoes.' + i + '.frase')}>${esc(c.frase)}</p>` : ''}
        <h3${ed('paraQuem.cartoes.' + i + '.titulo')}>${esc(c.titulo)}</h3>
        <p${ed('paraQuem.cartoes.' + i + '.texto')}>${nl2br(c.texto)}</p>
      </article>`).join('')}
    </div>
  </section>`,
    'citacao': () => estado.citacao.frase ? `
  <section id="citacao"${edOrdem('citacao')}>
    <blockquote class="citacao revelar" style="--cit:${citFator}">
      <p${ed('citacao.frase')}>${nl2br(estado.citacao.frase)}</p>
      ${estado.citacao.autoria ? `<cite${ed('citacao.autoria')}>— ${esc(estado.citacao.autoria)}</cite>` : ''}
    </blockquote>
  </section>` : '',
    'como-funciona': () => {
      // Seção sem conteúdo NÃO renderiza (v27, F2): nenhum passo com
      // título ou texto → a seção some da página, como a citação já
      // some. Comportamento único e documentado para FAQ, Como
      // funciona e O espaço: seção vazia não vira casca com título.
      // SÓ na publicação: na PRÉVIA do editor a seção vazia continua
      // presente — é a superfície onde ela se preenche.
      const temPasso = (estado.comoFunciona.passos || []).some(p => String((p && p.titulo) || '').trim() || String((p && p.texto) || '').trim());
      if (!editor && !temPasso) return '';
      // Foto lateral da seção (v24): a foto própria do Como funciona
      // (comoFunciona.foto, slot opcional) quando ela existe; senão a
      // foto do Sobre — salvo quando o Sobre mostra a própria foto
      // (sobre.mostrarFoto), caso em que a seção fica sem foto lateral.
      const fotoPropria = estado.comoFunciona.foto && estado.comoFunciona.foto.src ? estado.comoFunciona.foto : null;
      const fotoLado = fotoPropria
        ? fotoHTML('comoFunciona', fotoPropria, 'foto-lado', ed('foto:comoFunciona'))
        : (estado.sobre.mostrarFoto ? '' : fotoHTML('sobre', estado.fotos.sobre, 'foto-lado', ed('foto:sobre')));
      return `
  <section id="como-funciona"${edOrdem('como-funciona')}>
    <h2 class="revelar"${ed('comoFunciona.tituloSecao')}>${nl2br(estado.comoFunciona.tituloSecao || 'Como funciona')}</h2>
    <div class="${fotoLado ? 'colunas quadro' : 'quadro'}">
      ${fotoLado}
      <div class="miolo grade grade-1">
        ${estado.comoFunciona.passos.map((p, i) => `
        <article class="cartao revelar ${i === 1 ? 'a1' : i === 2 ? 'a2' : ''}"${edItem('comoFunciona.passos', i)}>
          <h3${ed('comoFunciona.passos.' + i + '.titulo')}>${esc(p.titulo)}</h3>
          <p${ed('comoFunciona.passos.' + i + '.texto')}>${nl2br(p.texto)}</p>
        </article>`).join('')}
        <a class="btn btn-secao revelar a3" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('comoFunciona.botaoMeio')}>${esc(estado.comoFunciona.botaoMeio)}</a>
      </div>
    </div>
  </section>`;
    },
    'espaco': () => {
      if (!temEspaco) return '';
      // Seção sem conteúdo NÃO renderiza (v27, F2): sem texto e sem
      // foto nenhuma, a seção some — a linha de endereço sozinha é
      // complemento da seção, não conteúdo dela. Só na publicação;
      // na prévia do editor ela continua presente para ser editada.
      const temConteudo = String(estado.espaco.texto || '').trim()
        || (estado.fotos.espaco1 && estado.fotos.espaco1.src)
        || (estado.fotos.espaco2 && estado.fotos.espaco2.src);
      if (!editor && !temConteudo) return '';
      return `
  <section id="espaco"${edOrdem('espaco')}>
    <h2 class="revelar"${ed('espaco.titulo')}>${nl2br(estado.espaco.titulo)}</h2>
    <p class="revelar a1"${ed('espaco.texto')}>${nl2br(estado.espaco.texto)}</p>
    <div class="espaco-fotos">
      ${fotoHTML('espaco1', estado.fotos.espaco1, '', ed('foto:espaco1'))}
      ${fotoHTML('espaco2', estado.fotos.espaco2, '', ed('foto:espaco2'))}
    </div>
    ${estado.espaco.enderecoLinha ? `<p class="revelar endereco" style="margin-top:1.2rem; color:var(--suave)"${ed('espaco.enderecoLinha')}>${esc(estado.espaco.enderecoLinha)}</p>` : ''}
  </section>`;
    },
    'sobre': () => {
      // Botão opcional no fim do texto (v24): sobre.botao vazio, sem
      // botão. Com sobre.mostrarFoto, a foto do Sobre vai ao lado do
      // texto nesta seção (e deixa de aparecer no Como funciona).
      const botaoSobre = estado.sobre.botao ? `<p><a class="btn" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('sobre.botao')}>${esc(estado.sobre.botao)}</a></p>` : '';
      const mioloSobre = paras(estado.sobre.texto).map(p => `<p${ed('sobre.texto')}>${nl2br(p)}</p>`).join('') + (botaoSobre ? '\n      ' + botaoSobre : '');
      if (estado.sobre.mostrarFoto) return `
  <section id="sobre"${edOrdem('sobre')}>
    <h2 class="revelar"${ed('sobre.titulo')}>${nl2br(estado.sobre.titulo)}</h2>
    <div class="colunas">
      ${fotoHTML('sobre', estado.fotos.sobre, 'foto-lado', ed('foto:sobre'))}
      <div class="miolo texto revelar a1">
      ${mioloSobre}
      </div>
    </div>
  </section>`;
      return `
  <section id="sobre"${edOrdem('sobre')}>
    <h2 class="revelar"${ed('sobre.titulo')}>${nl2br(estado.sobre.titulo)}</h2>
    <div class="texto revelar a1">
      ${mioloSobre}
    </div>
  </section>`;
    },
    'faq': () => {
      // Seção sem conteúdo NÃO renderiza (v27, F2): nenhuma pergunta
      // com pergunta ou resposta → a seção some, como a citação.
      // Só na publicação; na prévia do editor ela continua editável.
      const temPergunta = (estado.faq || []).some(it => String((it && it.p) || '').trim() || String((it && it.r) || '').trim());
      if (!editor && !temPergunta) return '';
      // Publicação (v33): item totalmente vazio (sem pergunta nem
      // resposta) não publica — era o "item vazio" no fim do FAQ.
      // Na prévia do editor todos aparecem, editáveis. Os itens saem
      // sempre IRMÃOS (um .faq-item por pergunta, nunca aninhados):
      // o acordeão de um-aberto-por-vez depende dessa estrutura.
      const itensFaq = (estado.faq || []).map((item, i) => ({ item, i }))
        .filter(({ item }) => editor || String((item && item.p) || '').trim() || String((item && item.r) || '').trim());
      return `
  <section id="faq"${edOrdem('faq')}>
    <h2 class="revelar"${ed('faqTitulo')}>${nl2br(estado.faqTitulo || 'Perguntas frequentes')}</h2>
    ${itensFaq.map(({ item, i }, j) => `
    <div class="faq-item revelar ${j % 3 === 1 ? 'a1' : j % 3 === 2 ? 'a2' : ''}"${edItem('faq', i)}>
      <button class="faq-q" aria-expanded="false"><span${ed('faq.' + i + '.p')}>${esc(item.p)}</span><span class="faq-icone" aria-hidden="true">+</span></button>
      <div class="faq-a"><div class="faq-a-in"><p><span class="f-maior"${ed('faq.' + i + '.r')}>${esc(item.r)}</span>${item.r2 ? `<span class="f-menor"${ed('faq.' + i + '.r2')}>${esc(item.r2)}</span>` : ''}</p></div></div>
    </div>`).join('')}
  </section>`;
    }
  };
  const meio = (d.ordem || Object.keys(secoes)).map(id => secoes[id] ? secoes[id]() : '').join('');

  const precoLinha = `Sessões de ${estado.abertura.duracao} min · R$ ${esc(estado.abertura.valor)}`;
  // Linha "Para …" do hero (v24): só existe quando há público —
  // sem público nenhum, a linha não é emitida (antes saía "Para .").
  const publicosHero = [...(estado.abertura.publicos || []), ...(estado.abertura.publicosLivres || [])];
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
  .hero-grade{display:grid; grid-template-columns:${COLUNAS_HERO}; column-gap:2.2rem; align-items:start}
  .hero-grade>.foto-hero{grid-column:2; grid-row:1 / span 7}
  .rotulo{font-size:.8rem; letter-spacing:.18em; text-transform:uppercase; color:var(--destaque); font-weight:700; margin-bottom:.9rem; text-align:left}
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
  .fixo{position:fixed; right:max(2rem, calc((100vw - 1320px)/2 + 2rem)); bottom:1rem; background:var(--tinta); color:var(--papel); z-index:20; box-shadow:0 8px 24px rgba(0,0,0,.25); border:none}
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
  /* Alvo do link do crédito (v27): padding vertical com margem negativa de compensação — área de toque maior sem mover o desenho. */
  .credito a{color:inherit; text-underline-offset:3px; display:inline-block; line-height:1.6; padding:.5rem .15rem; margin:-.5rem -.15rem}
  img{-webkit-user-drag:none; -webkit-touch-callout:none; user-select:none}
  /* Eyebrow de linha única (v34): a linha sobre o título NUNCA quebra.
     No desktop ela cabe na métrica cheia (.8rem/.18em); onde a coluna
     aperta — o tablet (a coluna do texto tem ~390px) e o mobile
     (~350px) — tamanho e espaçamento descem o bastante para a linha
     padrão caber inteira sem imprensar: a 390px de coluna, .76rem/.15em
     mede 379px; no mobile, .72rem/.12em mede 344px nos 350px — e o
     clamp em vw continua encolhendo a fonte nas telas mais estreitas
     (360/375px), para a linha seguir única onde a coluna é menor
     (DM Sans 700, o texto real da página de referência). */
  @media (max-width:1024px){ .hero-grade{column-gap:1.6rem} .colunas{gap:1.6rem} .rotulo{font-size:.76rem; letter-spacing:.15em} }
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
    .rotulo{font-size:clamp(.62rem, 2.95vw, .72rem); letter-spacing:.12em}
    .fixo{left:0; right:0; bottom:0; border-radius:18px 18px 0 0; display:flex; align-items:center; justify-content:center; padding:${respiroBarraWA()} 1rem; font-size:${BARRA_WA_FONTE}; line-height:${BARRA_WA_LINHA}}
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
  <div class="hero"${edSecao('abertura')}>
    <div class="hero-grade">
      ${fotoHTML('hero', estado.fotos.hero, 'foto-hero', ed('foto:hero'))}
      <p class="rotulo"${ed('abertura.rotulo')}>${esc(estado.abertura.rotulo)}</p>
      <h1 class="revelar"${ed('abertura.titulo')}>${nl2br(estado.abertura.titulo)}</h1>
      <p class="quem revelar a1"><strong${ed('ficha.nomeCompleto')}>${esc(nome)}</strong> · ${profissao} · CRP ${esc(f.crp)}</p>
      <p class="publicos revelar a2"${ed('abertura.abordagem')}>${esc(estado.abertura.abordagem)}</p>
      ${publicosHero.length ? `<p class="para revelar a2">Para <strong${ed('abertura.publicos')}>${esc(publicosHero.join(', '))}</strong>.</p>` : ''}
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
  <section id="agendar"${edSecao('convite')}>
    <div class="final revelar">
      <h2 class="revelar"${ed('convite.titulo')}>${nl2br(estado.convite.titulo)}</h2>
      <p class="intro" style="margin-left:auto;margin-right:auto"${ed('convite.texto')}>${nl2br(estado.convite.texto)}</p>
      ${estado.convite.mostrarPreco !== false ? `<p class="preco-final">${precoLinha}</p>` : ''}
      <a class="btn" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('convite.botaoFinal')}>${esc(estado.convite.botaoFinal)}</a>
    </div>
  </section>
</main>
<a class="btn fixo" href="${linkWhats(estado)}" target="_blank" rel="noopener"${ed('publicacao.botaoFlutuante')}>${esc(estado.publicacao.botaoFlutuante || 'WhatsApp')}</a>
<footer>
  <div class="wrap">
    <p class="f-nome"><strong>${esc(nomeLegal)}</strong></p>
    <p>${profissao} · CRP ${esc(f.crp)}</p>
    <p>Psicoterapia ${f.modalidade === 'online' ? 'on-line' : f.modalidade === 'presencial' ? 'presencial' : 'on-line e presencial'}</p>
    ${f.endereco ? `<p>Atendimento presencial: ${nl2br(f.endereco)}</p>` : ''}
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
/* Ponte do editor (só na prévia — NUNCA no publicado): cliques e
   GESTOS viram mensagens para o programa.
   Etiqueta do bloco (v18): ao passar o mouse ou tocar, o bloco
   mostra o NOME da seção e onde ela se edita.
   Manipulação direta (v19): arrastar REORDENA seções (pelo rótulo
   da seção) e itens (pela alça do item); arrastar a FRONTEIRA entre
   seções muda os respiros; a alça ↕ do elemento selecionado
   REDIMENSIONA o que tem parâmetro real (altura da foto, tamanho
   do botão, tamanho da citação). Cada gesto só ESCREVE ao soltar
   (uma mensagem de confirmação); Esc cancela sem escrever nada —
   o valor anterior nunca é tocado. Nada de posicionamento livre:
   todo gesto cai numa parada de um parâmetro que o gerador emite. */
var ED_CFG = ${JSON.stringify(edCfg)};
var ED_SECOES = { ficha: 'Ficha da cliente', abertura: 'Abertura', paraQuem: 'Para quem é', citacao: 'Citação', comoFunciona: 'Como funciona', espaco: 'O espaço', sobre: 'Sobre', faq: 'Perguntas frequentes', convite: 'Convite', publicacao: 'Publicação' };
var ED_SECOES_ID = { 'abertura': 'Abertura', 'para-quem': 'Para quem é', 'citacao': 'Citação', 'como-funciona': 'Como funciona', 'espaco': 'O espaço', 'sobre': 'Sobre', 'faq': 'Perguntas frequentes', 'convite': 'Convite' };
var ED_FOTOS = { 'foto:hero': 'Foto principal', 'foto:sobre': 'Foto da seção Sobre', 'foto:espaco1': 'Foto do espaço 1', 'foto:espaco2': 'Foto do espaço 2', 'foto:og': 'Imagem de compartilhamento' };
var ED_ITENS = { 'paraQuem.cartoes': 'Cartão', 'comoFunciona.passos': 'Passo', 'faq': 'Pergunta' };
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
function edMostrarValor(texto, x, y){
  edTag.textContent = texto;
  edTag.style.display = 'block';
  var w = edTag.offsetWidth, h = edTag.offsetHeight;
  edTag.style.left = Math.min(Math.max(x - w / 2, 4), Math.max(window.innerWidth - w - 4, 4)) + 'px';
  edTag.style.top = Math.max(y - h - 14, 4) + 'px';
}
document.addEventListener('mouseover', function(e){
  if (edGesto) return;
  var alvo = e.target.closest('[data-ed]');
  if (alvo) edMostrarTag(alvo); else edEsconderTag();
});
document.addEventListener('scroll', function(){ if (!edGesto) edEsconderTag(); }, true);

/* ————— Seleção + migalhas ————— */
function edPostarSelecao(campo, itemInfo){
  var migalhas = [];
  if (itemInfo) {
    migalhas = [ED_ITENS[itemInfo.caminho] ? (ED_SECOES[itemInfo.caminho.split('.')[0]] || 'Seção') : 'Seção', (ED_ITENS[itemInfo.caminho] || 'Item') + ' ' + (itemInfo.indice + 1)];
  } else if (ED_FOTOS[campo]) migalhas = [ED_FOTOS[campo]];
  else {
    var s = ED_SECOES[campo.split('.')[0]];
    if (s) migalhas = [s];
  }
  parent.postMessage({ tipo: 'ed-selecao', campo: campo, migalhas: migalhas }, '*');
}
function edLimparAlcasResize(){
  document.querySelectorAll('.ed-alca').forEach(function(a){ a.remove(); });
}
function edPrepararResize(alvo){
  edLimparAlcasResize();
  if (!alvo) return;
  var campo = alvo.getAttribute('data-ed');
  var tipo = campo === 'foto:hero' ? 'foto' : campo === 'abertura.botaoHero' ? 'botao' : campo === 'citacao.frase' ? 'citacao' : null;
  if (!tipo) return;
  if (getComputedStyle(alvo).position === 'static') alvo.style.position = 'relative';
  var a = document.createElement('div');
  a.className = 'ed-alca';
  a.setAttribute('data-resize', tipo);
  a.textContent = '↕';
  a.title = 'Arrastar para redimensionar';
  alvo.appendChild(a);
}
document.addEventListener('click',function(e){
  if (edSuprimirClique) { edSuprimirClique = false; e.preventDefault(); e.stopPropagation(); return; }
  var item = e.target.closest('[data-ed-item]');
  document.querySelectorAll('.ed-sel').forEach(function(el){el.classList.remove('ed-sel')});
  document.querySelectorAll('.ed-secao-sel').forEach(function(el){el.classList.remove('ed-secao-sel')});
  var secPai = e.target.closest('[data-ed-secao]'); if (secPai) secPai.classList.add('ed-secao-sel');
  if (item && !e.target.closest('.ed-item-alca')) {
    item.classList.add('ed-sel');
    edPrepararResize(null);
    var partes = item.getAttribute('data-ed-item').split(':');
    parent.postMessage({tipo:'ed-clique',campo:'item:' + item.getAttribute('data-ed-item')},'*');
    edPostarSelecao(null, { caminho: partes[0], indice: Number(partes[1]) });
    e.preventDefault();
    return;
  }
  var alvo=e.target.closest('[data-ed]');
  if(alvo){alvo.classList.add('ed-sel');edMostrarTag(alvo);edPrepararResize(alvo);parent.postMessage({tipo:'ed-clique',campo:alvo.getAttribute('data-ed')},'*');edPostarSelecao(alvo.getAttribute('data-ed'), null);}
  else { edPrepararResize(null); parent.postMessage({tipo:'ed-selecao',campo:'',migalhas:[]},'*'); }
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

/* ————— Alças injetadas (só na prévia) ————— */
function edInjetarAlcas(){
  document.querySelectorAll('[data-ed-ordem]').forEach(function(sec){
    if (sec.querySelector(':scope > .ed-rotulo-arrastar')) return;
    var h = document.createElement('div');
    h.className = 'ed-rotulo-arrastar';
    h.textContent = '⠿ ' + (ED_SECOES_ID[sec.getAttribute('data-ed-secao')] || 'Seção');
    h.title = 'Arrastar para reordenar a seção';
    sec.appendChild(h);
  });
  var secoes = [].slice.call(document.querySelectorAll('[data-ed-secao]'));
  secoes.forEach(function(sec, i){
    if (i === 0 || sec.querySelector(':scope > .ed-respiro')) return;
    var r = document.createElement('div');
    r.className = 'ed-respiro';
    r.textContent = '↕ respiros';
    r.title = 'Arrastar para ajustar os respiros entre as seções';
    sec.appendChild(r);
  });
  document.querySelectorAll('[data-ed-item]').forEach(function(it){
    if (it.querySelector(':scope > .ed-item-alca')) return;
    var a = document.createElement('div');
    a.className = 'ed-item-alca';
    a.textContent = '⠿';
    a.title = 'Arrastar para reordenar';
    it.appendChild(a);
  });
}
edInjetarAlcas();

/* ————— Motor dos gestos ————— */
var edGesto = null;
var edSuprimirClique = false;
function edAparelhoAtual(){ return ED_CFG.aparelho === 'mobile' ? 'mobile' : 'desktop'; }
function edLimparGesto(){
  if (!edGesto) return;
  if (edGesto.fantasma) edGesto.fantasma.remove();
  if (edGesto.linha) edGesto.linha.remove();
  if (edGesto.fonte) edGesto.fonte.classList.remove('ed-arrastando');
  if (edGesto.restaurar) edGesto.restaurar();
  edGesto = null;
  edEsconderTag();
}
function edCancelar(){ if (!edGesto) return; edLimparGesto(); edSuprimirClique = true; }
function edComecarReordenar(fonte, kind, e){
  var pares, chave = null;
  if (kind === 'secao') {
    pares = [].slice.call(document.querySelectorAll('[data-ed-ordem]'));
  } else {
    chave = fonte.getAttribute('data-ed-item').split(':')[0];
    pares = [].slice.call(fonte.parentElement.querySelectorAll('[data-ed-item]')).filter(function(el){ return el.getAttribute('data-ed-item').split(':')[0] === chave; });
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
  edGesto = { tipo: 'reordenar', kind: kind, chave: chave, fonte: fonte, pares: pares, de: de, para: de, fantasma: fantasma, linha: linha, dy: e.clientY - r.top, rotulo: kind === 'secao' ? (ED_SECOES_ID[fonte.getAttribute('data-ed-secao')] || 'Seção') : ((ED_ITENS[chave] || 'Item') + ' ' + (de + 1)) };
  edMoverReordenar(e);
}
function edMoverReordenar(e){
  var g = edGesto; if (!g || g.tipo !== 'reordenar') return;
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
  var yLinha, xLinha = 8, wLinha = window.innerWidth - 16;
  if (p < outros.length) { var ra = outros[p].getBoundingClientRect(); yLinha = ra.top - 2; xLinha = ra.left; wLinha = ra.width; }
  else { var ru = outros[outros.length - 1].getBoundingClientRect(); yLinha = ru.bottom - 2; xLinha = ru.left; wLinha = ru.width; }
  g.linha.style.left = xLinha + 'px';
  g.linha.style.top = yLinha + 'px';
  g.linha.style.width = wLinha + 'px';
  edMostrarValor(g.rotulo + ' → posição ' + (p + 1) + ' de ' + g.pares.length, e.clientX, e.clientY);
}
function edComecarRespiro(e){
  var ap = edAparelhoAtual();
  var base = ap === 'mobile' ? (ED_CFG.respirosMobile != null ? ED_CFG.respirosMobile : ED_CFG.respirosDesktop) : ED_CFG.respirosDesktop;
  var antResp = document.documentElement.style.getPropertyValue('--resp');
  edGesto = { tipo: 'respiro', y0: e.clientY, base: base, atual: base, aparelho: ap,
    restaurar: function(){ if (antResp) document.documentElement.style.setProperty('--resp', antResp); else document.documentElement.style.removeProperty('--resp'); } };
  edMostrarValor(edTextoRespiro(base, ap), e.clientX, e.clientY);
}
function edTextoRespiro(i, ap){
  return 'Respiros' + (ap === 'mobile' ? ' (mobile)' : '') + ': ' + ED_CFG.respirosNomes[i] + ' · ' + String(ED_CFG.respirosParadas[i]).replace('.', ',') + '×';
}
function edComecarResize(alca, e){
  var tipo = alca.getAttribute('data-resize');
  var el = alca.parentElement;
  var ap = edAparelhoAtual();
  var g = { tipo: 'resize', subtipo: tipo, el: el, x0: e.clientX, y0: e.clientY, aparelho: ap, restaurar: null };
  if (tipo === 'foto') {
    var ordem = ED_CFG.alturaOrdem;
    var baseChave = ap === 'mobile' ? (ED_CFG.alturaMobile || ED_CFG.alturaDesktop) : ED_CFG.alturaDesktop;
    g.ordem = ordem; g.base = Math.max(0, ordem.indexOf(baseChave)); g.atual = g.base;
    var arAnt = el.style.aspectRatio;
    g.restaurar = function(){ el.style.aspectRatio = arAnt; };
    edMostrarValor(edTextoFoto(g.atual, ap), e.clientX, e.clientY);
  } else if (tipo === 'botao') {
    g.paradas = ED_CFG.botaoParadas; g.nomes = ED_CFG.botaoNomes;
    var baseF = ED_CFG.botaoFator;
    var bi = 0, bd = 1e9;
    g.paradas.forEach(function(v, i){ var d = Math.abs(v - baseF); if (d < bd) { bd = d; bi = i; } });
    g.base = bi; g.atual = bi; g.baseFator = baseF;
    var trAnt = el.style.transform;
    g.restaurar = function(){ el.style.transform = trAnt; };
    edMostrarValor(edTextoBotao(g.atual), e.clientX, e.clientY);
  } else if (tipo === 'citacao') {
    g.base = ED_CFG.citacaoTamanho; g.atual = g.base;
    var fs = parseFloat(getComputedStyle(el).fontSize) || 16;
    g.fonteBase = fs;
    var fsAnt = el.style.fontSize;
    g.restaurar = function(){ el.style.fontSize = fsAnt; };
    edMostrarValor(edTextoCitacao(g.atual), e.clientX, e.clientY);
  }
  edGesto = g;
}
function edTextoFoto(i, ap){ var chave = ED_CFG.alturaOrdem[i]; return 'Altura da foto' + (ap === 'mobile' ? ' (mobile)' : '') + ': ' + ED_CFG.alturaRotulos[chave] + ' · ' + ED_CFG.alturaRazoes[chave]; }
function edTextoBotao(i){ return 'Tamanho do botão (deste site): ' + ED_CFG.botaoNomes[i] + ' · ' + String(ED_CFG.botaoParadas[i]).replace('.', ',') + '×'; }
function edTextoCitacao(v){ return 'Tamanho da citação: ' + String(Math.round(v * 100) / 100).replace('.', ',') + '×'; }
function edMoverResize(e){
  var g = edGesto; if (!g || g.tipo !== 'resize') return;
  if (g.subtipo === 'foto') {
    var idx = Math.min(g.ordem.length - 1, Math.max(0, g.base + Math.round((e.clientY - g.y0) / 30)));
    if (idx !== g.atual) { g.atual = idx; g.el.style.aspectRatio = ED_CFG.alturaRazoes[g.ordem[idx]]; }
    edMostrarValor(edTextoFoto(g.atual, g.aparelho), e.clientX, e.clientY);
  } else if (g.subtipo === 'botao') {
    var ib = Math.min(g.paradas.length - 1, Math.max(0, g.base + Math.round((e.clientY - g.y0) / 24)));
    if (ib !== g.atual) { g.atual = ib; g.el.style.transform = 'scale(' + (g.paradas[ib] / g.baseFator) + ')'; }
    edMostrarValor(edTextoBotao(g.atual), e.clientX, e.clientY);
  } else if (g.subtipo === 'citacao') {
    var v = Math.min(1.5, Math.max(0.8, Math.round((g.base + (e.clientX - g.x0) / 220) * 20) / 20));
    g.atual = v;
    g.el.style.fontSize = (g.fonteBase * v / g.base) + 'px';
    edMostrarValor(edTextoCitacao(v), e.clientX, e.clientY);
  }
}
function edSoltar(){
  var g = edGesto; if (!g) return;
  var eraResize = g.tipo === 'resize';
  if (g.tipo === 'reordenar') {
    if (g.para !== g.de) {
      if (g.kind === 'secao') parent.postMessage({ tipo: 'ed-reordenar', alvo: 'secao', de: g.de, para: g.para }, '*');
      else parent.postMessage({ tipo: 'ed-reordenar', alvo: 'item', caminho: g.chave, de: g.de, para: g.para }, '*');
    }
  } else if (g.tipo === 'respiro') {
    if (g.atual !== g.base) parent.postMessage({ tipo: 'ed-respiro', aparelho: g.aparelho, indice: g.atual }, '*');
  } else if (eraResize) {
    if (g.subtipo === 'foto' && g.atual !== g.base) parent.postMessage({ tipo: 'ed-altura-foto', aparelho: g.aparelho, valor: g.ordem[g.atual] }, '*');
    if (g.subtipo === 'botao' && g.atual !== g.base) parent.postMessage({ tipo: 'ed-botao-fator', valor: g.paradas[g.atual] }, '*');
    if (g.subtipo === 'citacao' && g.atual !== g.base) parent.postMessage({ tipo: 'ed-citacao-tamanho', valor: g.atual }, '*');
  }
  if (eraResize && g.restaurar) { var r = g.restaurar; g.restaurar = null; r(); }
  edLimparGesto();
  edSuprimirClique = true;
}
document.addEventListener('pointerdown', function(e){
  var alca = e.target.closest('.ed-alca');
  if (alca) { edComecarResize(alca, e); e.preventDefault(); return; }
  var resp = e.target.closest('.ed-respiro');
  if (resp) { edComecarRespiro(e); e.preventDefault(); return; }
  var rot = e.target.closest('.ed-rotulo-arrastar');
  if (rot) { var sec = rot.closest('[data-ed-ordem]'); if (sec) { edComecarReordenar(sec, 'secao', e); e.preventDefault(); } return; }
  var ia = e.target.closest('.ed-item-alca');
  if (ia) { var it = ia.closest('[data-ed-item]'); if (it) { edComecarReordenar(it, 'item', e); e.preventDefault(); } return; }
}, true);
window.addEventListener('pointermove', function(e){
  if (!edGesto) return;
  if (edGesto.tipo === 'reordenar') edMoverReordenar(e);
  else if (edGesto.tipo === 'resize') edMoverResize(e);
  else if (edGesto.tipo === 'respiro') {
    var g = edGesto;
    var idx = Math.min(3, Math.max(0, g.base + Math.round((e.clientY - g.y0) / 26)));
    g.atual = idx;
    document.documentElement.style.setProperty('--resp', ED_CFG.respirosParadas[idx]);
    edMostrarValor(edTextoRespiro(idx, g.aparelho), e.clientX, e.clientY);
  }
  e.preventDefault();
}, { passive: false });
window.addEventListener('pointerup', function(){ if (edGesto) edSoltar(); });
window.addEventListener('pointercancel', function(){ if (edGesto) edCancelar(); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && edGesto) edCancelar(); });
</script><style>[data-ed]{cursor:pointer}[data-ed]:hover{outline:2px dashed #b4552d;outline-offset:2px}.ed-sel{outline:2px solid #b4552d !important;outline-offset:2px}.ed-tag{position:fixed;z-index:9999;display:none;background:#1c1a17;color:#f5efe6;font:600 12px/1.35 system-ui,-apple-system,sans-serif;padding:5px 9px;border-radius:6px;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.35);max-width:82vw}
/* Bloco de foto VAZIO na prévia: sinaliza que está vazio e é clicável
   (affordance) — só na prévia; o site publicado não muda. */
[data-ed].foto-ph{position:relative;cursor:pointer}
[data-ed].foto-ph::after{content:'Sem foto · clique duas vezes para adicionar';position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);white-space:nowrap;font-size:.78rem;font-weight:600;color:var(--suave);background:var(--papel);border:1px solid var(--linha);border-radius:999px;padding:.3rem .7rem}
/* Manipulação direta (v19) — alças, fantasma e linha de inserção.
   Tudo isto vive SÓ na prévia; o publicado não recebe nada. */
[data-ed-secao]{position:relative}
.ed-rotulo-arrastar{position:absolute;top:.45rem;left:.45rem;z-index:60;background:#1c1a17;color:#f5efe6;font:600 11.5px/1 system-ui,-apple-system,sans-serif;padding:.42rem .6rem;border-radius:999px;cursor:grab;opacity:0;transition:opacity .15s;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:none;user-select:none;-webkit-user-select:none}
[data-ed-secao]:hover>.ed-rotulo-arrastar,.ed-secao-sel>.ed-rotulo-arrastar{opacity:1}
.ed-respiro{position:absolute;top:-.55rem;left:50%;transform:translateX(-50%);z-index:60;background:#1c1a17;color:#f5efe6;font:600 11px/1 system-ui,-apple-system,sans-serif;padding:.34rem .55rem;border-radius:999px;cursor:ns-resize;opacity:0;transition:opacity .15s;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:none;user-select:none;-webkit-user-select:none}
[data-ed-secao]:hover>.ed-respiro,.ed-secao-sel>.ed-respiro{opacity:1}
.ed-item-alca{position:absolute;top:.35rem;right:.35rem;z-index:60;background:#1c1a17;color:#f5efe6;font:600 12px/1 system-ui,-apple-system,sans-serif;width:26px;height:26px;display:flex;align-items:center;justify-content:center;border-radius:8px;cursor:grab;opacity:0;transition:opacity .15s;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:none;user-select:none;-webkit-user-select:none}
[data-ed-item]{position:relative}
[data-ed-item]:hover>.ed-item-alca,.ed-sel>.ed-item-alca{opacity:1}
.ed-alca{position:absolute;bottom:-.55rem;left:50%;transform:translateX(-50%);z-index:61;background:#b4552d;color:#fff;font:700 12px/1 system-ui,-apple-system,sans-serif;padding:.34rem .6rem;border-radius:999px;cursor:ns-resize;box-shadow:0 2px 8px rgba(0,0,0,.35);touch-action:none;user-select:none;-webkit-user-select:none}
.ed-fantasma{position:fixed;z-index:9998;pointer-events:none;opacity:.88;max-height:130px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);border-radius:10px}
.ed-linha{position:fixed;z-index:9997;height:3px;background:#b4552d;border-radius:2px;pointer-events:none;box-shadow:0 0 0 1px rgba(180,85,45,.35)}
.ed-arrastando{opacity:.4}</style>` : ''}

</body>
</html>`;
}
