// Documentos do serviço (Fase 3) — lógica PURA (sem DOM): o catálogo
// de campos variáveis, o preenchimento a partir da ficha da cliente e
// a renderização do documento em página A4 na identidade do serviço
// (a mesma dos documentos reais: papel claro, Bricolage Grotesque +
// DM Sans, terracota). A saída em PDF é a impressão do navegador sobre
// este HTML — nenhuma dependência nova.
//
// Um modelo de documento é uma lista de blocos:
//   titulo    { rotulo?, texto }          — título do documento (h1)
//   meta      { esquerda, direita }       — linha fina (cidade · data)
//   paragrafo { texto, sub?, cartao?, rotulo?, nota? }
//   clausula  { texto, numero? }          — cabeçalho numerado de seção
//   subtitulo { texto }                   — cabeçalho menor (h3)
//   lista     { itens: [texto] }
//   dado      { rotulo, texto }           — linha rótulo : valor
//   assinatura{ rotulo, nome, detalhe, area }
// O texto dos blocos é HTML inline enxuto (strong/em/a/br) com os
// campos variáveis como {{campo}} ou {{manual|Rótulo}} — no editor de
// modelos eles aparecem como SELOS protegidos (ver app.js).

import { estadoDemoBeatriz, DOCUMENTOS_SERVICO } from './estado.js';
import { MODELOS_DOC_SEMENTE } from './documentos-semente.js';
import { modeloPorId } from './presets.js';

export { DOCUMENTOS_SERVICO };

// ————————————————— Campos variáveis —————————————————
// Cada campo sabe o rótulo que o selo mostra no editor e a ORIGEM do
// dado (de onde ele vem quando o documento é gerado para uma cliente).
export const CAMPOS_VARIAVEIS = [
  { chave: 'nome-cliente', rotulo: 'Nome da cliente', origem: 'Ficha da cliente → Nome completo' },
  { chave: 'nome-profissional', rotulo: 'Nome profissional', origem: 'Ficha da cliente → Nome profissional' },
  { chave: 'crp', rotulo: 'CRP', origem: 'Ficha da cliente → CRP' },
  { chave: 'email', rotulo: 'E-mail da cliente', origem: 'Registro da cliente (pedido do briefing ou ficha) — não vai ao estado público do site' },
  { chave: 'whatsapp', rotulo: 'WhatsApp da cliente', origem: 'Ficha da cliente → WhatsApp' },
  { chave: 'whatsapp-digitos', rotulo: 'WhatsApp (só dígitos)', origem: 'Ficha da cliente → WhatsApp, só os dígitos com o DDI — para os links wa.me' },
  { chave: 'cidade', rotulo: 'Cidade', origem: 'Ficha da cliente → Cidade' },
  { chave: 'endereco', rotulo: 'Endereço', origem: 'Ficha da cliente → Endereço do consultório' },
  { chave: 'dominio', rotulo: 'Domínio do site', origem: 'Ficha da cliente → Domínio' },
  { chave: 'pacote', rotulo: 'Pacote contratado', origem: 'Ficha da cliente → Pacote' },
  { chave: 'modelo', rotulo: 'Modelo do site', origem: 'O modelo escolhido para o site desta cliente' },
  { chave: 'adicional', rotulo: 'Adicional contratado', origem: 'Pedido do briefing → Adicionais (ou "nenhum")' },
  { chave: 'plano-mensal', rotulo: 'Plano mensal', origem: 'Ficha da cliente → Pacote (acompanhamento/gestão)' },
  { chave: 'mensalidade', rotulo: 'Mensalidade', origem: 'Tabela do serviço, pelo plano mensal' },
  { chave: 'valor-total', rotulo: 'Valor total do projeto', origem: 'Tabela do serviço: pacote + adicional (ensaio)' },
  { chave: 'valor-entrada', rotulo: 'Valor da entrada (50%)', origem: 'Metade do valor total do projeto' },
  { chave: 'valor-restante', rotulo: 'Valor restante (50%)', origem: 'Valor total menos a entrada' },
  { chave: 'valor-sessao', rotulo: 'Valor da sessão', origem: 'Abertura → Valor da sessão' },
  { chave: 'duracao', rotulo: 'Duração da sessão', origem: 'Abertura → Duração da sessão' },
  { chave: 'data-extenso', rotulo: 'Data de hoje (por extenso)', origem: 'Gerada na hora, ao gerar o documento' },
  { chave: 'data-hoje', rotulo: 'Data de hoje', origem: 'Gerada na hora, ao gerar o documento' }
];
export const campoPorChave = chave => CAMPOS_VARIAVEIS.find(c => c.chave === chave) || null;

const ROTULOS_PACOTE = {
  'so-pagina': 'Só a página', 'pagina-ads': 'Página + Google Ads',
  'acompanhamento': 'Acompanhamento', 'gestao': 'Site + gestão de Ads'
};

// Tabela de preços do serviço (a mesma da página de venda): os
// valores do Anexo I derivam dela + do pacote da ficha + do
// adicional do pedido — o sistema já sabe; não se pede à mão (v27,
// F6). A entrada é 50% e o restante os outros 50% (cláusula 4.1).
export const PRECOS_PROJETO = { 'so-pagina': 1490, 'pagina-ads': 2390 };
export const PRECO_ENSAIO = 600;
export const MENSAIS = { 'acompanhamento': 190, 'gestao': 690 };
const formatoMoeda = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');

// Valores dos campos a partir do estado de UMA cliente. `extras`
// (v27, F5/F6) traz o que mora no REGISTRO da cliente e não no
// estado público do site — o e-mail (do pedido/ficha) e os dados do
// pedido (adicionais, ensaio) — montado por quem chama (app.js), a
// partir do pedido ligado ao site. Nada de extras é gravado no
// estado: o fluxo é de leitura, do registro para o documento.
export function valoresDoEstado(e, extras = {}) {
  const f = (e && e.ficha) || {}, a = (e && e.abertura) || {};
  const hoje = new Date();
  const baseProjeto = PRECOS_PROJETO[f.pacote] || 0;
  const totalProjeto = baseProjeto ? baseProjeto + (extras.ensaio ? PRECO_ENSAIO : 0) : 0;
  const mensal = MENSAIS[f.pacote] || 0;
  const modelo = e && e.modelo != null ? modeloPorId(e.modelo) : null;
  return {
    'nome-cliente': f.nomeCompleto || '',
    'nome-profissional': f.nomeProfissional || f.nomeCompleto || '',
    'crp': f.crp || '',
    'email': f.email || extras.email || '',
    'whatsapp': f.whatsapp || '',
    'whatsapp-digitos': (() => { const d = (f.whatsapp || '').replace(/\D/g, ''); return d ? (d.length <= 11 ? '55' + d : d) : ''; })(),
    'cidade': f.cidade || '',
    'endereco': f.endereco || '',
    'dominio': f.dominio || (e && e.publicacao && e.publicacao.endereco) || '',
    'pacote': ROTULOS_PACOTE[f.pacote] || '',
    'modelo': modelo ? modelo.nome : '',
    'adicional': extras.temPedido ? (String(extras.adicional || '').trim() || 'nenhum') : '',
    'plano-mensal': f.pacote === 'acompanhamento' || f.pacote === 'gestao' ? ROTULOS_PACOTE[f.pacote] : (extras.temPedido || f.pacote ? 'nenhum' : ''),
    'mensalidade': mensal ? formatoMoeda(mensal) + '/mês' : ((extras.temPedido || f.pacote) ? '—' : ''),
    'valor-total': totalProjeto ? formatoMoeda(totalProjeto) : '',
    'valor-entrada': totalProjeto ? formatoMoeda(totalProjeto / 2) : '',
    'valor-restante': totalProjeto ? formatoMoeda(totalProjeto - totalProjeto / 2) : '',
    'valor-sessao': a.valor ? 'R$ ' + a.valor : '',
    'duracao': a.duracao ? a.duracao + ' minutos' : '',
    'data-extenso': hoje.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }),
    'data-hoje': hoje.toLocaleDateString('pt-BR')
  };
}

// Valores de EXEMPLO (a cliente fictícia da demonstração) — é com eles
// que o editor de modelos mostra a prévia do documento.
export function valoresExemplo() {
  return valoresDoEstado(estadoDemoBeatriz());
}

const RE_CAMPO = /\{\{(manual\|[^}]+|[a-z-]+)\}\}/g;

// Substitui os campos de um texto. valores = mapa dos campos
// automáticos; manuais = { rótulo: valor } dos {{manual|rótulo}}.
// O que ficar sem valor vira um marcador visível .preencher — no
// documento gerado, campo vazio NUNCA some em silêncio.
export function substituirCampos(texto, valores, manuais = {}) {
  return String(texto ?? '').replace(RE_CAMPO, (tudo, corpo) => {
    if (corpo.startsWith('manual|')) {
      const rotulo = corpo.slice(7);
      const v = manuais[rotulo];
      return v ? escaparHTML(v) : `<span class="preencher">[${escaparHTML(rotulo)}]</span>`;
    }
    const v = valores[corpo];
    if (v) return escaparHTML(v);
    const c = campoPorChave(corpo);
    return `<span class="preencher">[${c ? c.rotulo : corpo}]</span>`;
  });
}

// O que falta para gerar o documento desta cliente: campos
// automáticos vazios (com a dica da origem) + rótulos manuais únicos.
export function camposFaltantes(blocos, valores) {
  const vistos = new Set();
  const faltam = [];
  const varrer = texto => {
    String(texto ?? '').replace(RE_CAMPO, (tudo, corpo) => {
      if (corpo.startsWith('manual|')) {
        const rotulo = corpo.slice(7);
        if (!vistos.has('m:' + rotulo)) { vistos.add('m:' + rotulo); faltam.push({ tipo: 'manual', rotulo }); }
      } else if (!valores[corpo] && !vistos.has('c:' + corpo)) {
        vistos.add('c:' + corpo);
        const c = campoPorChave(corpo);
        faltam.push({ tipo: 'campo', chave: corpo, rotulo: c ? c.rotulo : corpo, origem: c ? c.origem : '' });
      }
      return tudo;
    });
  };
  (blocos || []).forEach(b => {
    ['texto', 'rotulo', 'nome', 'detalhe', 'area', 'esquerda', 'direita'].forEach(k => { if (b[k]) varrer(b[k]); });
    (b.itens || []).forEach(varrer);
  });
  return faltam;
}

// Texto do bloco → HTML do EDITOR de modelos: os {{campos}} viram
// selos (spans não editáveis); o restante do HTML inline fica como
// está. A troca só acontece FORA das tags (um campo dentro de um
// href, ex.: https://{{dominio}}, continua texto — ele é resolvido
// na geração, não vira selo).
export function textoParaEditor(texto) {
  return String(texto ?? '').split(/(<[^>]+>)/g).map(parte => {
    if (parte.startsWith('<')) return parte;
    return parte.replace(RE_CAMPO, (tudo, corpo) => {
      if (corpo.startsWith('manual|')) {
        const rotulo = corpo.slice(7);
        return `<span class="selo-campo" contenteditable="false" data-campo="manual" data-rotulo="${escaparAttr(rotulo)}">${escaparHTML(rotulo)}<i>preencher ao gerar</i></span>`;
      }
      const c = campoPorChave(corpo);
      const rotulo = c ? c.rotulo : corpo;
      const origem = c ? c.origem : 'campo desconhecido';
      return `<span class="selo-campo" contenteditable="false" data-campo="${corpo}">${escaparHTML(rotulo)}<i>${escaparHTML(origem)}</i></span>`;
    });
  }).join('');
}

export function escaparHTML(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escaparAttr(s) {
  return escaparHTML(s).replace(/"/g, '&quot;');
}

// ————————————————— Renderização A4 —————————————————
// A folha de estilo é a dos documentos reais do serviço (mesmas
// variáveis e medidas), reduzida aos tipos de bloco do editor.
const CSS_DOCUMENTO = `
  :root{ --papel:#f6f2ea; --tinta:#171512; --suave:#6f6a5e; --linha:#ddd5c6; --destaque:#c8502e; --cartao:#ffffff }
  *{margin:0; padding:0; box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact}
  @page{ size:A4; margin:17mm 18mm 16mm; background:#f6f2ea }
  html,body{ background:var(--papel) }
  body{ font-family:"DM Sans",sans-serif; color:var(--tinta); font-size:11.5pt; line-height:1.55 }
  .pagina{ max-width:174mm; margin:0 auto; padding:14mm 0 }
  @media print{ .pagina{ max-width:none; padding:0 } }
  .rotulo{ font-size:8.5pt; font-weight:700; letter-spacing:.22em; text-transform:uppercase; color:var(--destaque) }
  h1{ font-family:"Bricolage Grotesque",sans-serif; font-weight:800; font-size:24pt; line-height:1.08; margin:.35rem 0 .5rem }
  .sub{ font-size:11.5pt; color:var(--suave) }
  .sub strong{ color:var(--tinta) }
  .fio{ border:0; border-top:2.2pt solid var(--tinta); margin:1.1rem 0 0 }
  .fio-fino{ border:0; border-top:.7pt solid var(--linha); margin:.55rem 0 1.3rem }
  .meta{ display:flex; justify-content:space-between; gap:1rem; font-size:8.5pt; letter-spacing:.14em; text-transform:uppercase; color:var(--suave); padding-top:.5rem }
  section{ margin-top:1.15rem }
  .sec-cab{ display:flex; align-items:baseline; gap:.7rem; border-bottom:.7pt solid var(--linha); padding-bottom:.3rem; margin-bottom:.55rem; break-after:avoid }
  .sec-num{ font-family:"Bricolage Grotesque",sans-serif; font-weight:800; font-size:14pt; color:var(--destaque) }
  h2{ font-family:"Bricolage Grotesque",sans-serif; font-weight:600; font-size:14pt; line-height:1.15 }
  h3{ font-family:"Bricolage Grotesque",sans-serif; font-weight:600; font-size:12pt; line-height:1.2; margin:.7rem 0 .3rem }
  p{ text-align:justify; margin-bottom:.45rem }
  p:last-child{ margin-bottom:0 }
  strong{ font-weight:700 }
  a{ color:var(--destaque); text-decoration:none; font-weight:700 }
  ul{ margin:.2rem 0 .6rem 1.1rem }
  li{ margin-bottom:.25rem; text-align:justify }
  .parte{ background:var(--cartao); border:.7pt solid var(--linha); border-radius:10px; padding:.8rem 1rem; margin-bottom:.6rem; break-inside:avoid }
  .parte .quem-rot{ font-size:8.3pt; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--destaque); margin-bottom:.25rem }
  .parte p{ text-align:left; margin-bottom:0 }
  .preencher{ color:var(--destaque); font-weight:700 }
  .assinaturas{ margin-top:1.8rem; break-inside:avoid }
  .ass{ background:var(--cartao); border:.7pt solid var(--linha); border-radius:10px; padding:.85rem 1rem .95rem; margin-bottom:.7rem; break-inside:avoid }
  .ass .quem-rot{ font-size:8.3pt; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--destaque); margin-bottom:.2rem }
  .ass .nome-ass{ font-family:"Bricolage Grotesque",sans-serif; font-weight:600; font-size:13pt; margin-bottom:.15rem }
  .ass .dados-ass{ font-size:9.3pt; color:var(--suave); text-align:left; margin-bottom:.6rem }
  .ass .area-ass{ border:1pt dashed var(--suave); border-radius:8px; padding:.55rem .8rem; font-size:9.3pt; color:var(--suave); text-align:left }
  .ass .area-ass strong{ color:var(--tinta) }
  .nota-ass{ font-size:9.3pt; color:var(--suave); text-align:justify }
  .dado{ display:flex; gap:1rem; border-bottom:.7pt solid var(--linha); padding:.45rem 0; break-inside:avoid }
  .dado .rot{ flex:0 0 30mm; font-size:8.6pt; font-weight:700; letter-spacing:.13em; text-transform:uppercase; color:var(--suave); padding-top:.18rem }
  .dado .val{ flex:1 }
  .dado .val p{ text-align:left; margin-bottom:0 }
  .fecho{ margin-top:1.5rem; border-top:2.2pt solid var(--tinta); padding-top:.8rem; display:flex; justify-content:space-between; align-items:baseline; break-inside:avoid }
  .fecho .quem{ font-family:"Bricolage Grotesque",sans-serif; font-weight:600; font-size:12pt }
  .fecho .papel{ font-size:8.6pt; letter-spacing:.12em; text-transform:uppercase; color:var(--suave); text-align:right }
`;

const FECHO_HTML = `<div class="fecho">
    <span class="quem">Jonas Araújo</span>
    <span class="papel"><span>Criação de sites para psicólogos · <a href="https://sites.jonasaraujo.com">sites.jonasaraujo.com</a></span></span>
  </div>`;

// Gera o documento completo (HTML pronto para abrir e imprimir →
// PDF), com os campos resolvidos pelos valores dados. secoesAbertas:
// as cláusulas agrupam os blocos seguintes numa <section>, como nos
// documentos reais.
export function gerarDocumentoHTML(modelo, valores, manuais = {}) {
  const sub = (t) => substituirCampos(t, valores, manuais);
  let num = 0;
  let corpo = '';
  let secaoAberta = false;
  const fecharSecao = () => { if (secaoAberta) { corpo += '\n  </section>'; secaoAberta = false; } };
  for (const b of (modelo.blocos || [])) {
    if (b.tipo === 'clausula') {
      fecharSecao();
      num++;
      const n = b.numero || String(num);
      if (b.numero) num--; // número próprio (ex.: Anexo "A") não consome a contagem
      corpo += `\n  <section>\n    <div class="sec-cab"><span class="sec-num">${escaparHTML(n)}</span><h2>${sub(b.texto)}</h2></div>`;
      secaoAberta = true;
      continue;
    }
    if (b.tipo === 'titulo') {
      fecharSecao();
      corpo += `\n  ${b.rotulo ? `<p class="rotulo">${sub(b.rotulo)}</p>` : ''}\n  <h1>${sub(b.texto)}</h1>`;
      continue;
    }
    if (b.tipo === 'meta') {
      corpo += `\n  <hr class="fio">\n  <div class="meta"><span>${sub(b.esquerda)}</span><span>${sub(b.direita)}</span></div>\n  <hr class="fio-fino">`;
      continue;
    }
    if (b.tipo === 'subtitulo') { corpo += `\n    <h3>${sub(b.texto)}</h3>`; continue; }
    if (b.tipo === 'lista') {
      corpo += `\n    <ul>${(b.itens || []).map(i => `<li>${sub(i)}</li>`).join('')}</ul>`;
      continue;
    }
    if (b.tipo === 'dado') {
      corpo += `\n    <div class="dado"><span class="rot">${sub(b.rotulo)}</span><div class="val"><p>${sub(b.texto)}</p></div></div>`;
      continue;
    }
    if (b.tipo === 'assinatura') {
      corpo += `\n    <div class="ass">\n      <p class="quem-rot">${sub(b.rotulo)}</p>\n      <p class="nome-ass">${sub(b.nome)}</p>\n      <p class="dados-ass">${sub(b.detalhe)}</p>\n      <div class="area-ass">${sub(b.area)}</div>\n    </div>`;
      continue;
    }
    // paragrafo (e qualquer tipo desconhecido, por segurança)
    const texto = sub(b.texto);
    if (b.cartao) {
      corpo += `\n  <div class="parte">${b.rotulo ? `\n    <p class="quem-rot">${sub(b.rotulo)}</p>` : ''}\n    <p>${texto}</p>\n  </div>`;
    } else if (b.sub) {
      corpo += `\n  <p class="sub">${texto}</p>`;
    } else if (b.nota) {
      corpo += `\n    <p class="nota-ass">${texto}</p>`;
    } else {
      corpo += `\n    <p>${texto}</p>`;
    }
  }
  fecharSecao();
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>${escaparHTML(modelo.nome || 'Documento')} — Sites para Psicólogos</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap" rel="stylesheet">
<style>${CSS_DOCUMENTO}</style>
</head>
<body>
<div class="pagina">${corpo}
  ${FECHO_HTML}
</div>
</body>
</html>`;
}

// ————————————————— Mestres: semente e normalização —————————————————
// Os mestres salvos pelo Jonas (editor de modelos) têm precedência;
// sem nada salvo, vale a semente convertida dos documentos reais.
export function modelosPadrao() {
  const modelos = {};
  for (const d of DOCUMENTOS_SERVICO) {
    modelos[d.id] = {
      id: d.id, nome: d.nome,
      blocos: JSON.parse(JSON.stringify((MODELOS_DOC_SEMENTE[d.id] || {}).blocos || [])),
      historico: []
    };
  }
  return { versao: 1, atualizadoEm: null, modelos };
}

export function normalizarModelos(j) {
  const base = modelosPadrao();
  if (!j || !j.modelos) return base;
  for (const d of DOCUMENTOS_SERVICO) {
    const m = j.modelos[d.id];
    if (m && Array.isArray(m.blocos)) {
      base.modelos[d.id] = {
        id: d.id, nome: d.nome,
        blocos: m.blocos,
        historico: Array.isArray(m.historico) ? m.historico : []
      };
    }
  }
  base.atualizadoEm = j.atualizadoEm || null;
  return base;
}
