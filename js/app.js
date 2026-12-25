// Studio — aplicação (Fase 1).
// Sem IA no uso: tudo aqui é código determinístico sobre o arquivo de
// estado. A prévia é o HTML gerado pelo mesmo gerador da publicação.
import { MODELOS, modeloPorId, CLIMAS, PUBLICOS, ALTURAS_FOTO } from './presets.js';
import { estadoNovo, estadoDemoBeatriz, nomeExibicao, checklistPublicacao } from './estado.js';
import { gerarSiteHTML } from './gerador.js';
import { publicarSite, repoDoSite, lerSessao } from './intermediario.js';
import { explicarErro, ehErroCota, erroDeSessao } from './mensagens.js';

const $ = s => document.querySelector(s);
const clone = o => JSON.parse(JSON.stringify(o));
const CHAVE_INDICE = 'editor-sites:indice';
const chaveSite = id => 'editor-sites:site:' + id;

// ————————————————— Persistência local (rascunhos) —————————————————
function carregarIndice() {
  try { return JSON.parse(localStorage.getItem(CHAVE_INDICE)) || null; } catch (e) { return null; }
}
let avisouArmazenamento = false;
function salvarRegistro(id, reg) {
  // A pilha de Desfazer/Refazer vive na MEMÓRIA durante o uso; no
  // armazenamento local persistem no máximo as últimas 3 posições.
  // Persistir a pilha inteira multiplicava o peso do estado (fotos
  // embutidas) e estourou a cota do Safari em 2026-12-25.
  const fatia = reg.historico.slice(Math.max(0, reg.histIdx - 2), reg.histIdx + 1);
  const grav = { ...reg, historico: fatia, histIdx: fatia.length - 1 };
  try {
    localStorage.setItem(chaveSite(id), JSON.stringify(grav));
    avisouArmazenamento = false;
  } catch (e) {
    if (!ehErroCota(e)) {
      if (!avisouArmazenamento) { avisouArmazenamento = true; toast(explicarErro(e)); }
      return;
    }
    // Cota estourada: descarta a pilha persistida e tenta de novo —
    // o rascunho em si é o que não pode se perder.
    try {
      localStorage.setItem(chaveSite(id), JSON.stringify({ ...grav, historico: [], histIdx: -1 }));
      if (!avisouArmazenamento) {
        avisouArmazenamento = true;
        toast('Armazenamento deste navegador quase cheio: descartei a pilha de Desfazer salva para o rascunho caber.');
      }
    } catch (e2) {
      if (!avisouArmazenamento) { avisouArmazenamento = true; toast(explicarErro(e2)); }
      return;
    }
  }
  const idx = carregarIndice() || [];
  if (!idx.includes(id)) {
    idx.push(id);
    try { localStorage.setItem(CHAVE_INDICE, JSON.stringify(idx)); } catch (e) { /* índice se reconstrói no uso */ }
  }
}
function carregarRegistro(id) {
  try { return JSON.parse(localStorage.getItem(chaveSite(id))); } catch (e) { return null; }
}
function semearSeVazio() {
  if (carregarIndice()) return;
  const demo = estadoDemoBeatriz();
  salvarRegistro(demo.id, { rascunho: demo, publicado: null, historico: [], histIdx: -1 });
}

// ————————————————— Estado da sessão —————————————————
let atual = null;        // { id, reg } — reg = { rascunho, publicado, historico, histIdx }
let abaAtual = 'conteudo';
let secaoAtual = 'ficha';
let aparelho = 'desktop';
let mobileConferida = false;
let timerPreview = null, timerCommit = null;

const estado = () => atual.reg.rascunho;
const sujo = () => JSON.stringify(atual.reg.rascunho) !== JSON.stringify(atual.reg.publicado || null);

// ————————————————— Utilidades de caminho (a.b.0.c) —————————————————
function lerCaminho(obj, caminho) {
  return caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}
function gravarCaminho(obj, caminho, valor) {
  const partes = caminho.split('.');
  let alvo = obj;
  for (let i = 0; i < partes.length - 1; i++) alvo = alvo[partes[i]];
  alvo[partes[partes.length - 1]] = valor;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3400);
}

// ————————————————— Tema do programa (só a interface) —————————————————
// Três estados: auto (segue o sistema, padrão) · claro · escuro.
// A escolha persiste por aparelho ('studio_tema'); o atributo
// data-tema no <html> é quem o CSS lê — e já nasce certo na abertura
// pelo boot do index.html, sem flash. No automático, se o sistema
// virar o tema com o programa aberto, a interface acompanha na hora.
// A prévia NUNCA é afetada: ela é um documento gerado à parte, com as
// cores reais de cada site.
const CHAVE_TEMA = 'studio_tema';
const mqTemaSistema = window.matchMedia('(prefers-color-scheme: dark)');
function escolhaTema() {
  try { return localStorage.getItem(CHAVE_TEMA) || 'auto'; } catch (e) { return 'auto'; }
}
function aplicarTema() {
  const esc = escolhaTema();
  const escuro = esc === 'escuro' || (esc === 'auto' && mqTemaSistema.matches);
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
  document.documentElement.dataset.temaEscolha = esc;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = escuro ? '#17171a' : '#f3f1ec';
  document.querySelectorAll('[data-tema-op]').forEach(b =>
    b.classList.toggle('ativo', b.dataset.temaOp === esc));
}
function definirTema(esc) {
  try { localStorage.setItem(CHAVE_TEMA, esc); } catch (e) { /* vale para a sessão */ }
  aplicarTema();
}
if (mqTemaSistema.addEventListener) mqTemaSistema.addEventListener('change', () => { if (escolhaTema() === 'auto') aplicarTema(); });
else if (mqTemaSistema.addListener) mqTemaSistema.addListener(() => { if (escolhaTema() === 'auto') aplicarTema(); });
// ⌘⇧M / Ctrl+⇧M: circula Automático → Claro → Escuro (vale em qualquer tela).
document.addEventListener('keydown', ev => {
  if (!(ev.metaKey || ev.ctrlKey) || !ev.shiftKey || ev.key.toLowerCase() !== 'm') return;
  ev.preventDefault();
  const ordem = ['auto', 'claro', 'escuro'];
  const prox = ordem[(ordem.indexOf(escolhaTema()) + 1) % ordem.length];
  definirTema(prox);
  toast('Tema do programa: ' + ({ auto: 'Automático (segue o sistema)', claro: 'Claro', escuro: 'Escuro' })[prox] + '.');
});

// ————————————————— PAINEL —————————————————
function renderPainel() {
  $('#view-editor').hidden = true; $('#view-painel').hidden = false;
  const idx = carregarIndice() || [];
  const lista = $('#lista-sites'); lista.innerHTML = '';
  let pendentes = [];
  idx.forEach(id => {
    const reg = carregarRegistro(id); if (!reg) return;
    const e = reg.rascunho, M = modeloPorId(e.modelo);
    const publicado = !!reg.publicado;
    const alterado = publicado && JSON.stringify(reg.rascunho) !== JSON.stringify(reg.publicado);
    if (e.aprovacao.status === 'aguardando' && publicado) pendentes.push(`${nomeExibicao(e)}: aprovação da cliente aguardando`);
    if (e.aprovacao.status === 'alteracoes') pendentes.push(`${nomeExibicao(e)}: cliente pediu alterações`);
    if (!e.fotos.og.src) pendentes.push(`${nomeExibicao(e)}: falta a imagem de compartilhamento`);
    const card = document.createElement('article');
    card.className = 'cartao-site';
    card.innerHTML = `
      <h3>${nomeExibicao(e)}</h3>
      <p class="meta">Modelo ${M.id} · ${M.nome}<br>${e.ficha.dominio || e.publicacao.endereco || 'sem domínio'} · editado ${new Date(e.atualizadoEm).toLocaleDateString('pt-BR')}</p>
      <div class="selos">
        <span class="selo ${publicado ? 'ok' : 'alerta'}">${publicado ? 'Publicado' : 'Não publicado'}</span>
        ${alterado ? '<span class="selo alerta">Rascunho com alterações</span>' : ''}
        <span class="selo">Aprovação: ${{ aguardando: 'aguardando', aprovado: 'aprovada', alteracoes: 'pediu alterações' }[e.aprovacao.status]}</span>
        <span class="selo ${e.saude.https ? 'ok' : ''}">Saúde: ${e.saude.dominioConectado ? 'domínio ok' : 'domínio pendente'}${e.saude.https ? ' · HTTPS' : ''}</span>
      </div>
      <div class="acoes">
        <button class="btn-laranja" data-acao="abrir">Abrir no editor</button>
        <button class="btn-neutro" data-acao="exportar">Exportar estado</button>
        <button class="btn-neutro perigo" data-acao="arquivar">Arquivar</button>
      </div>`;
    card.querySelector('[data-acao="abrir"]').onclick = () => abrirEditor(id);
    card.querySelector('[data-acao="exportar"]').onclick = () => baixarJSON(e, 'estado-' + id + '.json');
    card.querySelector('[data-acao="arquivar"]').onclick = () => {
      if (!confirm('Arquivar este site? O rascunho sai da lista (o estado publicado no repositório não é afetado).')) return;
      localStorage.removeItem(chaveSite(id));
      localStorage.setItem(CHAVE_INDICE, JSON.stringify((carregarIndice() || []).filter(x => x !== id)));
      renderPainel();
    };
    lista.appendChild(card);
  });
  const faixa = $('#faixa-precisa');
  if (pendentes.length) {
    faixa.hidden = false;
    $('#faixa-texto').textContent = pendentes.join(' · ');
  } else faixa.hidden = true;
  $('#modo-intermediario').textContent = 'Studio v12 · ' + (lerSessao()
    ? 'Intermediário conectado com a sua sessão: publicação e sincronização ativas.'
    : 'Intermediário conectado. Sem sessão neste aparelho — bloquear e entrar de novo com a senha reativa a publicação.');
}

function baixarJSON(obj, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = nome; a.click(); URL.revokeObjectURL(a.href);
}

// ————————————————— EDITOR —————————————————
const SECOES = [
  { id: 'ficha', nome: 'Ficha da cliente' },
  { id: 'abertura', nome: 'Abertura' },
  { id: 'para-quem', nome: 'Para quem é' },
  { id: 'citacao', nome: 'Citação' },
  { id: 'como-funciona', nome: 'Como funciona' },
  { id: 'espaco', nome: 'O espaço' },
  { id: 'sobre', nome: 'Sobre' },
  { id: 'faq', nome: 'Perguntas' },
  { id: 'convite', nome: 'Convite e rodapé' },
  { id: 'publicacao', nome: 'Publicação' }
];

function abrirEditor(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  atual = { id, reg };
  mobileConferida = false;
  $('#view-painel').hidden = true; $('#view-editor').hidden = false;
  renderTrilho(); renderBarra(); renderPainelLateral(); renderPreview(true);
  atualizarBotoesHistorico();
}

function renderBarra() {
  const e = estado();
  $('#barra-nome').textContent = nomeExibicao(e);
  $('#barra-endereco').textContent = e.ficha.dominio || e.publicacao.endereco || '';
  const ponto = $('#ponto-saude');
  ponto.className = 'ponto-saude' + (e.saude.dominioConectado && e.saude.https ? ' ok' : '');
  ponto.title = `Saúde: domínio ${e.saude.dominioConectado ? 'conectado' : 'pendente'} · HTTPS ${e.saude.https ? 'ativo' : 'pendente'} · última publicação: ${e.saude.ultimaPublicacao ? new Date(e.saude.ultimaPublicacao).toLocaleString('pt-BR') : 'nunca'}`;
  const selo = $('#selo-rascunho');
  if (sujo()) { selo.hidden = false; selo.textContent = 'Rascunho · alterações não publicadas'; }
  else selo.hidden = true;
}

function renderTrilho() {
  const trilho = $('#trilho-secoes');
  const temEspaco = estado().ficha.modalidade !== 'online';
  trilho.innerHTML = '<h4>Seções da página</h4>' + SECOES
    .filter(s => s.id !== 'espaco' || temEspaco)
    .map(s => `<button data-secao="${s.id}" class="${secaoAtual === s.id ? 'ativo' : ''}">${s.nome}</button>`).join('');
  trilho.querySelectorAll('button').forEach(b => b.onclick = () => {
    secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
    document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
    renderTrilho(); renderPainelLateral();
    $('#trilho-secoes').classList.remove('aberto');
  });
}

function renderPreview(imediato) {
  clearTimeout(timerPreview);
  const montar = () => {
    const html = gerarSiteHTML(estado(), { editor: true });
    const iframe = $('#canvas');
    iframe.srcdoc = html;
    const moldura = $('#canvas-moldura');
    const larguras = { desktop: '100%', tablet: '768px', mobile: '390px' };
    moldura.style.width = larguras[aparelho];
    $('#zoom-rotulo').textContent = aparelho === 'desktop' ? '100%' : aparelho === 'tablet' ? '768 px' : '390 px';
  };
  if (imediato) montar(); else timerPreview = setTimeout(montar, 250);
}

// ——— Histórico (desfazer/refazer) + salvamento automático ———
// O estado de salvamento aparece em DOIS lugares com o mesmo texto:
// a barra do editor (desktop) e a barra inferior (mobile) — no celular
// ele não pode sumir (Nielsen 1: estado do sistema sempre visível).
function pintarSalvamento(texto) {
  const barra = $('#salvamento'); if (barra) barra.textContent = texto;
  const nav = $('#salvamento-mobile'); if (nav) nav.textContent = texto;
}
function commit() {
  clearTimeout(timerCommit);
  pintarSalvamento('Salvando…');
  timerCommit = setTimeout(() => {
    const reg = atual.reg;
    reg.historico = reg.historico.slice(0, reg.histIdx + 1);
    reg.historico.push(JSON.stringify(reg.rascunho));
    if (reg.historico.length > 80) reg.historico.shift();
    reg.histIdx = reg.historico.length - 1;
    reg.rascunho.atualizadoEm = new Date().toISOString();
    salvarRegistro(atual.id, reg);
    pintarSalvamento('Rascunho salvo · ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    atualizarBotoesHistorico(); renderBarra();
  }, 500);
}
function atualizarBotoesHistorico() {
  if (!atual) return;
  $('#btn-desfazer').disabled = atual.reg.histIdx < 0;
  $('#btn-refazer').disabled = atual.reg.histIdx >= atual.reg.historico.length - 1;
}
function desfazer() {
  const reg = atual.reg; if (reg.histIdx < 0) return;
  reg.histIdx--;
  reg.rascunho = reg.histIdx >= 0 ? JSON.parse(reg.historico[reg.histIdx]) : reg.rascunho;
  salvarRegistro(atual.id, reg); depoisDeTrocarEstado('Desfeito');
}
function refazer() {
  const reg = atual.reg; if (reg.histIdx >= reg.historico.length - 1) return;
  reg.histIdx++;
  reg.rascunho = JSON.parse(reg.historico[reg.histIdx]);
  salvarRegistro(atual.id, reg); depoisDeTrocarEstado('Refeito');
}
function depoisDeTrocarEstado(msg) {
  renderTrilho(); renderBarra(); renderPainelLateral(); renderPreview(true); atualizarBotoesHistorico();
  pintarSalvamento(msg + ' · rascunho salvo');
}

function mudou(caminho, valor, semPreview) {
  gravarCaminho(estado(), caminho, valor);
  commit();
  if (!semPreview) renderPreview();
}

// ————————————————— Painel lateral (abas) —————————————————
function campo(caminho, rotulo, tipo = 'text', opcoes = {}) {
  const v = lerCaminho(estado(), caminho);
  const id = 'f-' + caminho.replace(/\./g, '-');
  if (tipo === 'textarea') return `<label class="campo"><span>${rotulo}</span><textarea data-campo="${caminho}" id="${id}">${v ?? ''}</textarea>${opcoes.dica ? `<small class="dica">${opcoes.dica}</small>` : ''}</label>`;
  if (tipo === 'select') return `<label class="campo"><span>${rotulo}</span><select data-campo="${caminho}" id="${id}">${opcoes.valores.map(([val, rot]) => `<option value="${val}" ${String(v) === String(val) ? 'selected' : ''}>${rot}</option>`).join('')}</select></label>`;
  if (tipo === 'numero') return `<label class="campo"><span>${rotulo}</span><input type="number" data-campo="${caminho}" id="${id}" value="${v ?? ''}"></label>`;
  return `<label class="campo"><span>${rotulo}</span><input type="text" data-campo="${caminho}" id="${id}" value="${String(v ?? '').replace(/"/g, '&quot;')}">${opcoes.dica ? `<small class="dica">${opcoes.dica}</small>` : ''}</label>`;
}
function fotoCampo(slot, rotulo) {
  const foto = estado().fotos[slot];
  return `<span style="display:block;font-size:.8rem;color:var(--suave);margin-bottom:.35rem">${rotulo}</span>
  <div class="foto-campo" data-foto="${slot}">
    ${foto.src ? `<img src="${foto.src}" alt="">` : '<div class="sem-foto">sem foto</div>'}
    <div class="botoes">
      <button class="btn-neutro" data-foto-acao="trocar">Trocar (URL ou arquivo)</button>
      <button class="btn-neutro" data-foto-acao="enquadrar">Enquadrar</button>
      <button class="btn-neutro" data-foto-acao="pb">${foto.pb ? 'Tirar P&B' : 'P&B'}</button>
    </div>
  </div>`;
}
function grupo(titulo, corpoHTML, seloFixo) {
  return `<div class="grupo"><button class="cab" type="button" aria-expanded="true">${titulo}${seloFixo ? '<span class="fixo-selo">FIXO DO MODELO</span>' : ''}<span>›</span></button><div class="corpo">${corpoHTML}</div></div>`;
}

function renderPainelLateral() {
  const corpo = $('#painel-corpo');
  document.querySelectorAll('.painel-abas button').forEach(x => x.setAttribute('aria-selected', x.dataset.aba === abaAtual ? 'true' : 'false'));
  const trilhoNomes = { conteudo: 'Conteúdo', design: 'Design', ajustes: 'Seus ajustes' };
  const secaoNome = (SECOES.find(s => s.id === secaoAtual) || {}).nome || '';
  $('#painel-trilha').textContent = abaAtual === 'conteudo' ? secaoNome : trilhoNomes[abaAtual];
  if (abaAtual === 'conteudo') corpo.innerHTML = htmlConteudo();
  else if (abaAtual === 'design') corpo.innerHTML = htmlDesign();
  else corpo.innerHTML = htmlAjustes();
  ligarEventosPainel();
}

function htmlConteudo() {
  const e = estado();
  switch (secaoAtual) {
    case 'ficha': return grupo('Ficha da cliente',
      campo('ficha.nomeCompleto', 'Nome completo (o do CRP)') +
      campo('ficha.nomeProfissional', 'Nome profissional (opcional)', 'text', { dica: 'Como o nome aparece no site; vazio = nome completo.' }) +
      campo('ficha.crp', 'CRP') +
      campo('ficha.genero', 'Gênero', 'select', { valores: [['a', 'Psicóloga'], ['o', 'Psicólogo']] }) +
      campo('ficha.whatsapp', 'WhatsApp (com DDI, só números)') +
      campo('ficha.email', 'E-mail') +
      campo('ficha.modalidade', 'Modalidade', 'select', { valores: [['online', 'On-line'], ['presencial', 'Presencial'], ['ambos', 'On-line e presencial']] }) +
      campo('ficha.cidade', 'Cidade') +
      campo('ficha.endereco', 'Endereço do consultório') +
      campo('ficha.dominio', 'Domínio') +
      campo('ficha.pacote', 'Pacote', 'select', { valores: [['so-pagina', 'Só a página'], ['pagina-ads', 'Página + Google Ads'], ['acompanhamento', 'Acompanhamento'], ['gestao', 'Site + gestão de Ads']] }));
    case 'abertura': return grupo('Abertura',
      campo('abertura.rotulo', 'Rótulo (modalidade + cidade)') +
      campo('abertura.titulo', 'Título (a promessa)', 'textarea') +
      campo('abertura.abordagem', 'Abordagem (texto corrido)') +
      `<span style="display:block;font-size:.8rem;color:var(--suave);margin-bottom:.35rem">Públicos ("Para:")</span><div style="display:flex;flex-wrap:wrap;gap:.4rem .9rem;margin-bottom:.9rem">${PUBLICOS.map(p => `<label style="font-size:.9rem"><input type="checkbox" data-publico="${p}" ${e.abertura.publicos.includes(p) ? 'checked' : ''}> ${p}</label>`).join('')}</div>` +
      campo('abertura.valor', 'Valor da sessão (R$)') +
      campo('abertura.duracao', 'Duração da sessão (min)', 'numero') +
      campo('abertura.pacotes', 'Pacotes de sessões (opcional)', 'textarea') +
      campo('abertura.botaoHero', 'Texto do botão de WhatsApp') +
      fotoCampo('hero', 'Foto principal'));
    case 'para-quem': return grupo('Para quem é',
      campo('paraQuem.intro', 'Texto de introdução', 'textarea') +
      e.paraQuem.cartoes.map((c, i) => `<div class="faq-item-ed"><div class="topo"><strong>Cartão ${i + 1}</strong></div>${campo(`paraQuem.cartoes.${i}.frase`, 'Frase de abertura')}${campo(`paraQuem.cartoes.${i}.titulo`, 'Título')}${campo(`paraQuem.cartoes.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      campo('paraQuem.disposicao', 'Disposição dos cartões', 'select', { valores: [['grade', 'Grade'], ['lista', 'Lista']] }));
    case 'citacao': return grupo('Citação',
      campo('citacao.frase', 'Frase', 'textarea') + campo('citacao.autoria', 'Autoria') +
      `<label class="campo"><span>Tamanho da citação</span><input type="range" min="0.8" max="1.3" step="0.05" data-campo="design.citacaoTamanho" value="${e.design.citacaoTamanho || 1}"></label>`);
    case 'como-funciona': return grupo('Como funciona',
      e.comoFunciona.passos.map((p, i) => `<div class="faq-item-ed"><div class="topo"><strong>Passo ${i + 1}</strong></div>${campo(`comoFunciona.passos.${i}.titulo`, 'Título')}${campo(`comoFunciona.passos.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      campo('comoFunciona.botaoMeio', 'Texto do botão intermediário'));
    case 'espaco': return grupo('O espaço',
      campo('espaco.titulo', 'Título') + campo('espaco.texto', 'Texto', 'textarea') +
      fotoCampo('espaco1', 'Foto 1 do consultório') + fotoCampo('espaco2', 'Foto 2 do consultório') +
      campo('espaco.enderecoLinha', 'Linha do endereço'));
    case 'sobre': return grupo('Sobre',
      campo('sobre.titulo', 'Título da seção') + campo('sobre.texto', 'Texto sobre a profissional', 'textarea') +
      fotoCampo('sobre', 'Foto da seção (aparece no Como funciona)'));
    case 'faq': return grupo('Perguntas frequentes',
      e.faq.map((item, i) => `<div class="faq-item-ed"><div class="topo"><strong>Pergunta ${i + 1}</strong><span><button class="btn-neutro mini" data-faq="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-faq="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-faq="remover" data-i="${i}">Remover</button></span></div>${campo(`faq.${i}.p`, 'Pergunta')}${campo(`faq.${i}.r`, 'Resposta (linha maior)')}${campo(`faq.${i}.r2`, 'Complemento (linha menor)')}</div>`).join('') +
      `<button class="btn-neutro" data-faq="adicionar">+ Adicionar pergunta</button>
       <small class="dica">Acordeão fixo do sistema: um aberto por vez, hover no desktop e toque no mobile.</small>`);
    case 'convite': return grupo('Convite final e rodapé',
      campo('convite.titulo', 'Título do convite') + campo('convite.texto', 'Texto do convite', 'textarea') +
      campo('convite.botaoFinal', 'Texto do botão final') +
      `<label class="campo"><span>Crédito "Site criado por Sites para Psicólogos"</span><select data-campo="publicacao.credito"><option value="true" ${e.publicacao.credito ? 'selected' : ''}>Ligado</option><option value="false" ${!e.publicacao.credito ? 'selected' : ''}>Desligado (a pedido da cliente)</option></select></label>
       <small class="dica">Nome, CRP, endereço e contato do rodapé vêm automáticos da ficha.</small>`);
    case 'publicacao': return grupo('Publicação e bastidores',
      campo('publicacao.tituloAba', 'Título da aba (vazio = padrão “Psicóloga | Nome”)') +
      campo('publicacao.descricao', 'Descrição (meta)', 'textarea') +
      fotoCampo('og', 'Imagem de compartilhamento (1:1)') +
      campo('publicacao.endereco', 'Endereço de publicação') +
      campo('publicacao.adsId', 'Google Ads — ID da conta (fiação)', 'text', { dica: 'Vazio = fiação preparada e inativa.' }) +
      campo('publicacao.adsRotulo', 'Google Ads — rótulo da conversão') +
      `<label class="campo"><span>Aprovação da cliente</span><select data-campo="aprovacao.status"><option value="aguardando" ${e.aprovacao.status === 'aguardando' ? 'selected' : ''}>Aguardando</option><option value="aprovado" ${e.aprovacao.status === 'aprovado' ? 'selected' : ''}>Aprovado</option><option value="alteracoes" ${e.aprovacao.status === 'alteracoes' ? 'selected' : ''}>Pediu alterações</option></select></label>` +
      campo('aprovacao.codigo', 'Código do link de aprovação (prova)') +
      `<label class="campo"><span>Domínio conectado</span><select data-campo="saude.dominioConectado"><option value="true" ${e.saude.dominioConectado ? 'selected' : ''}>Sim</option><option value="false" ${!e.saude.dominioConectado ? 'selected' : ''}>Não</option></select></label>` +
      `<label class="campo"><span>HTTPS ativo</span><select data-campo="saude.https"><option value="true" ${e.saude.https ? 'selected' : ''}>Sim</option><option value="false" ${!e.saude.https ? 'selected' : ''}>Não</option></select></label>` +
      `<small class="dica">Repositório de publicação: clientes-jonasaraujo/${repoDoSite(e)} · o estado publicado fica espelhado como estado.json na raiz do repositório do site.</small>`);
  }
  return '';
}

function htmlDesign() {
  const e = estado(), d = e.design, M = modeloPorId(e.modelo);
  const seg = (caminho, valores, atual) => `<div class="segmentado">${valores.map((v, i) => `<button data-seg="${caminho}" data-v="${i}" class="${atual === i ? 'ativo' : ''}">${v}</button>`).join('')}</div>`;
  return (
    grupo('Modelo', `<div class="amostras">${MODELOS.map(m => `<button class="amostra" data-modelo="${m.id}" title="${m.nome}" style="background:linear-gradient(135deg, ${m.papel} 50%, ${m.destaque} 50%)" ></button>`).join('')}</div>
      <small class="dica">Modelo atual: <strong>${M.id} · ${M.nome}</strong>. Trocar de modelo troca só o preset (cores, tipografia, forma) — o conteúdo fica.</small>`) +
    grupo('Cores', `<span style="font-size:.8rem;color:var(--suave)">Cor de destaque</span><div class="amostras" style="margin:.4rem 0 .6rem">${MODELOS.map(m => `<button class="amostra" data-destaque="${m.destaque}" title="${m.nome}" style="background:${m.destaque}"></button>`).join('')}</div>
      <small class="dica">Destaque atual: ${(d.destaque || M.destaque)}. As demais cores são do modelo — livres só nos Seus ajustes.</small>`, true) +
    grupo('Tipografia e respiros',
      `<div class="linha"><span class="rotulo">Escala de fonte</span>${seg('design.escalaFonte', ['Menor', 'Padrão', 'Maior', 'Máxima'], d.escalaFonte)}</div>` +
      `<div class="linha"><span class="rotulo">Respiros</span>${seg('design.respiros', ['Justo', 'Padrão', 'Solto', 'Amplo'], d.respiros)}</div>` +
      campo('design.clima', 'Clima geral', 'select', { valores: [['compacto', 'Compacto'], ['equilibrado', 'Equilibrado'], ['amplo', 'Amplo'], ['sereno', 'Sereno']] }) +
      campo('design.alturaFoto', 'Altura da foto principal', 'select', { valores: [['baixa', 'Baixa'], ['padrao', 'Padrão'], ['alta', 'Alta']] }) +
      campo('design.precoFator', 'Destaque do preço na abertura', 'select', { valores: [['0.85', 'Discreto'], ['1', 'Normal'], ['1.25', 'Mais destaque']] }), true) +
    grupo('Estrutura',
      `<span style="font-size:.8rem;color:var(--suave)">Ordem das seções (Abertura e Convite são fixos nas pontas)</span>` +
      d.ordem.map((id, i) => `<div class="linha"><span class="rotulo">${({ 'para-quem': 'Para quem é', citacao: 'Citação', 'como-funciona': 'Como funciona', espaco: 'O espaço', sobre: 'Sobre', faq: 'Perguntas' })[id]}</span><span><button class="btn-neutro mini" data-ordem="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-ordem="descer" data-i="${i}">↓</button></span></div>`).join('') +
      `<div class="linha"><span class="rotulo">Animação ao rolar</span><input type="checkbox" data-campo-bool="design.animacao" ${d.animacao ? 'checked' : ''}></div>
       <small class="dica">Estilo fixo do kit: esmaecer subindo, lento e fluido. Duração livre só nos Seus ajustes.</small>`) +
    grupo('Por aparelho (mobile)',
      campo('aparelho.mobile.escalaFonte', 'Escala de fonte no mobile', 'select', { valores: [['', 'Herdar do desktop'], ['0', 'Menor'], ['1', 'Padrão'], ['2', 'Maior'], ['3', 'Máxima']] }) +
      campo('aparelho.mobile.respiros', 'Respiros no mobile', 'select', { valores: [['', 'Herdar do desktop'], ['0', 'Justo'], ['1', 'Padrão'], ['2', 'Solto'], ['3', 'Amplo']] }) +
      campo('aparelho.mobile.alturaFoto', 'Altura da foto no mobile', 'select', { valores: [['', 'Herdar do desktop'], ['baixa', 'Baixa'], ['padrao', 'Padrão'], ['alta', 'Alta']] }) +
      `<small class="dica">Só fonte, respiros, altura e ponto focal aceitam valor por aparelho. O ponto focal do mobile se ajusta no Enquadrar, botão Mobile.</small>`)
  );
}

function htmlAjustes() {
  const e = estado(), livre = e.design.livre, M = modeloPorId(e.modelo);
  const corLivre = (chave, rotulo, padrao) => `<div class="linha"><span class="rotulo">${rotulo}</span><span style="display:flex;gap:.4rem;align-items:center"><input type="color" data-livre="${chave}" value="${livre[chave] || padrao}" style="width:3.2rem"><button class="btn-neutro mini" data-livre-reset="${chave}">do modelo</button></span></div>`;
  return grupo('Cores livres',
    corLivre('papel', 'Papel', M.papel) + corLivre('tinta', 'Tinta', M.tinta) +
    corLivre('suave', 'Suave', M.suave) + corLivre('linha', 'Linha', M.linha) +
    corLivre('destaque', 'Destaque', M.destaque) + corLivre('cartao', 'Cartão', M.cartao)) +
    grupo('Tipografia e forma',
      campo('design.livre.parTipografico', 'Par tipográfico', 'select', { valores: [['', 'Do modelo']] .concat(MODELOS.map(m => [String(m.id), `${m.id} · ${m.nome}`])) }) +
      campo('design.livre.cantos', 'Cantos', 'select', { valores: [['', 'Do modelo'], ['curvado', 'Curvado'], ['reto', 'Reto']] }) +
      campo('design.livre.formaFoto', 'Forma da foto principal', 'select', { valores: [['', 'Do modelo'], ['arco', 'Arco'], ['circular', 'Circular'], ['reta', 'Reta'], ['arredondada', 'Arredondada']] }) +
      campo('design.duracaoAnimacao', 'Duração da animação (ms)', 'numero')) +
    grupo('Alcance',
      campo('design.livre.alcance', 'Estes ajustes valem para', 'select', { valores: [['site', 'Este site'], ['modelo', 'Este modelo (sites novos)'], ['todos', 'Todos os modelos (sites novos)']] }) +
      `<small class="dica">Aplicar a sites de cliente já entregues continua fora do editor (decisão registrada no Inventário §5.9).</small>`);
}

function ligarEventosPainel() {
  const corpo = $('#painel-corpo');
  corpo.querySelectorAll('.grupo > .cab').forEach(cab => cab.onclick = () => {
    const c = cab.nextElementSibling; c.style.display = c.style.display === 'none' ? '' : 'none';
    cab.setAttribute('aria-expanded', c.style.display === 'none' ? 'false' : 'true');
  });
  corpo.querySelectorAll('[data-campo]').forEach(el => {
    el.addEventListener('input', () => {
      let v = el.value;
      if (el.dataset.campo.endsWith('.credito') || el.dataset.campo.endsWith('dominioConectado') || el.dataset.campo.endsWith('.https')) v = v === 'true';
      if (el.type === 'number' || el.dataset.campo === 'design.duracaoAnimacao') v = v === '' ? null : Number(v);
      if (el.dataset.campo === 'design.citacaoTamanho' || el.dataset.campo === 'design.precoFator') v = Number(v);
      if ((el.dataset.campo === 'aparelho.mobile.escalaFonte' || el.dataset.campo === 'aparelho.mobile.respiros')) v = v === '' ? null : Number(v);
      if (el.dataset.campo === 'aparelho.mobile.alturaFoto') v = v === '' ? null : v;
      if (el.dataset.campo === 'design.livre.parTipografico') v = v === '' ? null : Number(v);
      if ((el.dataset.campo === 'design.livre.cantos' || el.dataset.campo === 'design.livre.formaFoto') && v === '') v = null;
      mudou(el.dataset.campo, v);
      if (el.dataset.campo === 'ficha.modalidade') { renderTrilho(); }
      if (el.dataset.campo === 'design.clima') aplicarClima(v);
    });
  });
  corpo.querySelectorAll('[data-campo-bool]').forEach(el => el.addEventListener('change', () => mudou(el.dataset.campoBool, el.checked)));
  corpo.querySelectorAll('[data-publico]').forEach(el => el.addEventListener('change', () => {
    const pubs = [...corpo.querySelectorAll('[data-publico]:checked')].map(x => x.dataset.publico);
    mudou('abertura.publicos', pubs);
  }));
  corpo.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { mudou(b.dataset.seg, Number(b.dataset.v)); renderPainelLateral(); });
  corpo.querySelectorAll('[data-modelo]').forEach(b => b.onclick = () => { mudou('modelo', Number(b.dataset.modelo)); renderPainelLateral(); toast('Modelo trocado: ' + modeloPorId(b.dataset.modelo).nome + ' (só o preset — o conteúdo ficou).'); });
  corpo.querySelectorAll('[data-destaque]').forEach(b => b.onclick = () => { mudou('design.destaque', b.dataset.destaque); });
  corpo.querySelectorAll('[data-livre]').forEach(el => el.addEventListener('input', () => mudou('design.livre.' + el.dataset.livre, el.value, false)));
  corpo.querySelectorAll('[data-livre-reset]').forEach(b => b.onclick = () => { mudou('design.livre.' + b.dataset.livreReset, ''); renderPainelLateral(); });
  corpo.querySelectorAll('[data-ordem]').forEach(b => b.onclick = () => {
    const ordem = [...estado().design.ordem]; const i = Number(b.dataset.i);
    const j = b.dataset.ordem === 'subir' ? i - 1 : i + 1;
    if (j < 0 || j >= ordem.length) return;
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
    mudou('design.ordem', ordem); renderPainelLateral();
  });
  corpo.querySelectorAll('[data-faq]').forEach(b => b.onclick = () => {
    const faq = [...estado().faq]; const i = Number(b.dataset.i);
    if (b.dataset.faq === 'adicionar') faq.push({ p: '', r: '', r2: '' });
    if (b.dataset.faq === 'remover') faq.splice(i, 1);
    if (b.dataset.faq === 'subir' && i > 0) [faq[i - 1], faq[i]] = [faq[i], faq[i - 1]];
    if (b.dataset.faq === 'descer' && i < faq.length - 1) [faq[i + 1], faq[i]] = [faq[i], faq[i + 1]];
    mudou('faq', faq); renderPainelLateral();
  });
  corpo.querySelectorAll('[data-foto]').forEach(bloco => {
    const slot = bloco.dataset.foto;
    bloco.querySelector('[data-foto-acao="trocar"]').onclick = () => trocarFoto(slot);
    bloco.querySelector('[data-foto-acao="enquadrar"]').onclick = () => abrirCrop(slot);
    bloco.querySelector('[data-foto-acao="pb"]').onclick = () => { mudou(`fotos.${slot}.pb`, !estado().fotos[slot].pb); renderPainelLateral(); };
  });
}

function aplicarClima(clima) {
  const c = CLIMAS[clima]; if (!c) return;
  gravarCaminho(estado(), 'design.respiros', c.respiros);
  gravarCaminho(estado(), 'design.escalaFonte', c.escalaFonte);
  commit(); renderPreview(); renderPainelLateral();
}

// ————————————————— Fotos: trocar e enquadrar —————————————————
// Foto que entra por upload é comprimida no navegador ANTES de virar
// parte do estado: no máximo 1600px no maior lado, JPEG qualidade 0,82.
// Foto crua de celular embutida no estado foi o que estourou a cota do
// Safari em 2026-12-25. SVG não é raster — passa intocado.
function comprimirFoto(arquivo) {
  if (arquivo.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(leitor.result);
      leitor.onerror = reject;
      leitor.readAsDataURL(arquivo);
    });
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      const maior = Math.max(img.naturalWidth, img.naturalHeight);
      const escala = maior > 1600 ? 1600 / maior : 1;
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * escala));
      cv.height = Math.max(1, Math.round(img.naturalHeight * escala));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = e => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

function trocarFoto(slot) {
  abrirModal('Trocar foto', `
    <label class="campo"><span>Endereço da foto (URL)</span><input type="text" id="foto-url" placeholder="https://…"></label>
    <label class="campo"><span>…ou um arquivo deste aparelho</span><input type="file" id="foto-arquivo" accept="image/*"></label>
    <small class="dica">Arquivo vira parte do estado — ao entrar, ele é comprimido automaticamente (no máximo 1600px, JPEG) para o site continuar leve.</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Usar foto', primario: true, acao: () => {
        const url = $('#foto-url').value.trim();
        const arq = $('#foto-arquivo').files[0];
        if (arq) {
          comprimirFoto(arq)
            .then(src => { mudou(`fotos.${slot}.src`, src); renderPainelLateral(); })
            .catch(() => toast('Não consegui ler esse arquivo de foto. Tente outro arquivo ou use uma URL.'));
        } else if (url) { mudou(`fotos.${slot}.src`, url); renderPainelLateral(); }
      }
    }]);
}

let cropAtual = null; // { slot, aparelho, foco, zoom, pb }
// O palco do enquadramento tem a FORMA REAL do slot no site gerado
// (a mesma proporção que o gerador usa), não um 4:3,2 fixo: o que se
// enquadra aqui é exatamente o que a cliente vai ver. As proporções
// vêm das mesmas fontes do gerador: ALTURAS_FOTO (foto principal,
// com o override de altura do mobile), 4/5 → 4/3.4 (foto da seção,
// desktop → mobile), 4/3 (fotos do espaço) e 1/1 (compartilhamento).
function proporcaoDoSlot(slot, ap) {
  const e = estado();
  if (slot === 'og') return '1 / 1';
  if (slot === 'espaco1' || slot === 'espaco2') return '4 / 3';
  if (slot === 'sobre') return ap === 'mobile' ? '4 / 3.4' : '4 / 5';
  const mob = (e.aparelho && e.aparelho.mobile) || {};
  const chave = ap === 'mobile' && mob.alturaFoto ? mob.alturaFoto : e.design.alturaFoto;
  return (ALTURAS_FOTO[chave] || ALTURAS_FOTO.padrao).replace('/', ' / ');
}
function aplicarProporcaoPalco() {
  if (!cropAtual) return;
  $('#crop-palco').style.aspectRatio = proporcaoDoSlot(cropAtual.slot, cropAtual.aparelho);
}
function abrirCrop(slot) {
  const foto = estado().fotos[slot];
  if (!foto.src) { toast('Troque a foto primeiro — o enquadramento precisa da imagem.'); return; }
  cropAtual = { slot, aparelho: 'desktop', foco: { ...(foto.foco || { x: 50, y: 20 }) }, zoom: foto.zoom || 1, pb: !!foto.pb };
  $('#crop-titulo').textContent = 'Enquadrar — ' + ({ hero: 'foto principal', sobre: 'foto da seção', espaco1: 'foto 1 do espaço', espaco2: 'foto 2 do espaço', og: 'imagem de compartilhamento' })[slot];
  const img = $('#crop-img'); img.src = foto.src;
  $('#crop-zoom').value = cropAtual.zoom;
  $('#crop-pb').checked = cropAtual.pb;
  $('#crop').hidden = false;
  aplicarProporcaoPalco();
  aplicarCropPreview();
  ligarCropGestos();
}
function aplicarCropPreview() {
  const img = $('#crop-img');
  img.style.objectPosition = `${cropAtual.foco.x}% ${cropAtual.foco.y}%`;
  img.style.transform = `scale(${cropAtual.zoom})`;
  img.style.transformOrigin = `${cropAtual.foco.x}% ${cropAtual.foco.y}%`;
  img.style.filter = cropAtual.pb ? 'grayscale(1)' : '';
}
function ligarCropGestos() {
  const palco = $('#crop-palco');
  let arrastando = null;
  palco.onpointerdown = ev => { arrastando = { x: ev.clientX, y: ev.clientY, foco: { ...cropAtual.foco } }; palco.setPointerCapture(ev.pointerId); };
  palco.onpointermove = ev => {
    if (!arrastando) return;
    const r = palco.getBoundingClientRect();
    const sens = 100 / Math.max(0.15, cropAtual.zoom - 0.6);
    cropAtual.foco.x = Math.min(100, Math.max(0, arrastando.foco.x - (ev.clientX - arrastando.x) / r.width * sens));
    cropAtual.foco.y = Math.min(100, Math.max(0, arrastando.foco.y - (ev.clientY - arrastando.y) / r.height * sens));
    aplicarCropPreview();
  };
  palco.onpointerup = () => arrastando = null;
  palco.onwheel = ev => {
    ev.preventDefault();
    cropAtual.zoom = Math.min(3, Math.max(1, cropAtual.zoom - Math.sign(ev.deltaY) * 0.08));
    $('#crop-zoom').value = cropAtual.zoom; aplicarCropPreview();
  };
}
$('#crop-zoom').addEventListener('input', ev => { cropAtual.zoom = Number(ev.target.value); aplicarCropPreview(); });
$('#crop-pb').addEventListener('change', ev => { cropAtual.pb = ev.target.checked; aplicarCropPreview(); });
$('#crop-ap-desktop').addEventListener('click', () => alternarCropAparelho('desktop'));
$('#crop-ap-mobile').addEventListener('click', () => alternarCropAparelho('mobile'));
function alternarCropAparelho(ap) {
  const foto = estado().fotos[cropAtual.slot];
  if (ap === cropAtual.aparelho) return;
  if (ap === 'mobile') {
    cropAtual.foco = foto.focoMobile ? { ...foto.focoMobile } : { ...cropAtual.foco };
  } else {
    cropAtual.foco = { ...(foto.foco || { x: 50, y: 20 }) };
  }
  cropAtual.aparelho = ap;
  $('#crop-ap-desktop').classList.toggle('ativo', ap === 'desktop');
  $('#crop-ap-mobile').classList.toggle('ativo', ap === 'mobile');
  aplicarProporcaoPalco();
  aplicarCropPreview();
}
$('#crop-cancelar').addEventListener('click', () => { $('#crop').hidden = true; cropAtual = null; });
$('#crop-aplicar').addEventListener('click', () => {
  const slot = cropAtual.slot;
  if (cropAtual.aparelho === 'mobile') mudou(`fotos.${slot}.focoMobile`, { ...cropAtual.foco }, true);
  else mudou(`fotos.${slot}.foco`, { ...cropAtual.foco }, true);
  gravarCaminho(estado(), `fotos.${slot}.zoom`, cropAtual.zoom);
  gravarCaminho(estado(), `fotos.${slot}.pb`, cropAtual.pb);
  commit(); renderPreview(true);
  $('#crop').hidden = true; cropAtual = null;
  toast('Enquadramento aplicado ao rascunho.');
});

// ————————————————— Modal —————————————————
function abrirModal(titulo, corpoHTML, botoes) {
  $('#modal-titulo').textContent = titulo;
  $('#modal-corpo').innerHTML = corpoHTML;
  const rod = $('#modal-rodape'); rod.innerHTML = '';
  // Sem botões por padrão: fechar é pelo × do cabeçalho. Um botão
  // "Fechar" no rodapé duplicaria o × (auditoria de interface,
  // achado do Jonas em 2026-12-25).
  (botoes || []).forEach(b => {
    const btn = document.createElement('button');
    btn.className = b.primario ? 'btn-laranja' : 'btn-neutro';
    btn.textContent = b.rotulo;
    if (b.id) btn.id = b.id;
    if (b.desabilitado) btn.disabled = true;
    btn.onclick = () => { if (b.acao) b.acao(); if (!b.manterAberto) fecharModal(); };
    rod.appendChild(btn);
  });
  $('#modal').hidden = false;
  // Foco vai para dentro do modal (primeiro campo, senão a ação
  // primária, senão o ×) — teclado e leitor de tela não ficam fora.
  const alvo = document.querySelector('#modal-corpo input, #modal-corpo select, #modal-corpo textarea, #modal-rodape .btn-laranja, #modal-fechar');
  if (alvo) alvo.focus({ preventScroll: true });
}
function fecharModal() { $('#modal').hidden = true; }
$('#modal-fechar').addEventListener('click', fecharModal);
// Esc fecha o que estiver aberto por cima (modal, depois o
// enquadramento) — liberdade de saída sem caçar o × com o mouse.
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  const crop = $('#crop');
  if (crop && !crop.hidden) { crop.hidden = true; cropAtual = null; return; }
  const modal = $('#modal');
  if (modal && !modal.hidden) fecharModal();
});

// ————————————————— Publicar —————————————————
function abrirPublicar() {
  const e = estado();
  const itens = checklistPublicacao(e, mobileConferida);
  // A lista AVISA; só o endereço bloqueia (sem ele não há onde
  // publicar). Publicar com pendências é decisão do Jonas.
  const bloqueios = itens.filter(i => !i.ok && i.bloqueia);
  const avisos = itens.filter(i => !i.ok && !i.bloqueia);
  abrirModal('Publicar site', `
    <div style="background:var(--superficie2);border:1px solid var(--destaque);border-radius:12px;padding:1rem;margin-bottom:1rem">
      <small style="letter-spacing:.14em;color:var(--suave)">VOCÊ VAI PUBLICAR</small>
      <p style="font-size:1.25rem;font-weight:800;margin:.2rem 0">${nomeExibicao(e)}</p>
      <p style="color:var(--suave)">${e.ficha.dominio || e.publicacao.endereco || 'sem endereço'} · repositório clientes-jonasaraujo/${repoDoSite(e)}</p>
    </div>
    ${itens.map(i => `<div class="check ${i.ok ? 'ok' : (i.bloqueia ? 'bloqueio' : 'aviso')}"><span>${i.ok ? '✅' : (i.bloqueia ? '⛔' : '⚠️')}</span><span>${i.rotulo}${i.ok ? '' : `<br><small class="check-dica">${i.dica}</small>`}</span></div>`).join('')}
    ${avisos.length ? '<p class="pub-avisos">Há pendências — você pode publicar mesmo assim.</p>' : ''}
    ${bloqueios.length ? '<p class="pub-bloqueios">Falta o endereço de publicação — sem ele, não há onde publicar. A dica está no item marcado acima.</p>' : ''}`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Confirmar publicação', primario: true, desabilitado: bloqueios.length > 0, manterAberto: true,
      acao: async () => { await executarPublicacao(); }
    }]);
}

async function executarPublicacao() {
  const e = estado();
  if (!lerSessao()) {
    $('#modal-corpo').innerHTML = `<p>Não foi possível publicar. ${explicarErro(erroDeSessao())}</p>`;
    return;
  }
  const html = gerarSiteHTML(e);
  try {
    $('#modal-corpo').innerHTML = '<p>Publicando pelo intermediário…</p>';
    await publicarSite(e, html);
    atual.reg.publicado = clone(e);
    atual.reg.publicado.saude.ultimaPublicacao = new Date().toISOString();
    atual.reg.rascunho.saude.ultimaPublicacao = atual.reg.publicado.saude.ultimaPublicacao;
    salvarRegistro(atual.id, atual.reg);
    fecharModal(); renderBarra();
    toast('Publicado. O GitHub Pages leva ~1–2 min para refletir.');
  } catch (err) {
    $('#modal-corpo').innerHTML = `<p>Não foi possível publicar. ${explicarErro(err)}</p>`;
  }
}

// ————————————————— Barra / navegação / atalhos —————————————————
$('#btn-voltar').addEventListener('click', () => { atual = null; renderPainel(); });
$('#btn-desfazer').addEventListener('click', desfazer);
$('#btn-refazer').addEventListener('click', refazer);
$('#btn-publicar').addEventListener('click', abrirPublicar);
$('#btn-visualizacao').addEventListener('click', () => {
  const html = gerarSiteHTML(estado());
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank');
});
document.querySelectorAll('#seg-aparelho button').forEach(b => b.addEventListener('click', () => {
  aparelho = b.dataset.ap;
  document.querySelectorAll('#seg-aparelho button').forEach(x => x.classList.toggle('ativo', x === b));
  if (aparelho === 'mobile') mobileConferida = true;
  renderPreview(true);
}));
document.querySelectorAll('.painel-abas button').forEach(b => b.addEventListener('click', () => {
  abaAtual = b.dataset.aba;
  document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x === b));
  renderPainelLateral();
}));
document.querySelectorAll('.nav-inferior button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.nav === 'secoes') { $('#trilho-secoes').classList.toggle('aberto'); $('#painel').classList.remove('aberto'); }
  if (b.dataset.nav === 'propriedades') { $('#painel').classList.toggle('aberto'); $('#trilho-secoes').classList.remove('aberto'); }
  if (b.dataset.nav === 'publicar') abrirPublicar();
}));
window.addEventListener('message', ev => {
  if (!ev.data || ev.data.tipo !== 'ed-clique' || !atual) return;
  const campoMsg = ev.data.campo;
  if (campoMsg.startsWith('foto:')) { abrirCrop(campoMsg.slice(5)); return; }
  const secaoId = { ficha: 'ficha', abertura: 'abertura', paraQuem: 'para-quem', citacao: 'citacao', comoFunciona: 'como-funciona', espaco: 'espaco', sobre: 'sobre', faq: 'faq', convite: 'convite' }[campoMsg.split('.')[0]];
  if (secaoId) {
    secaoAtual = secaoId; abaAtual = 'conteudo';
    document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
    renderTrilho(); renderPainelLateral();
    const alvo = document.querySelector(`[data-campo="${campoMsg}"]`);
    if (alvo) { alvo.scrollIntoView({ block: 'center' }); alvo.focus({ preventScroll: true }); }
    if (innerWidth <= 900) $('#painel').classList.add('aberto');
    $('#painel-trilha').textContent = 'Selecionado na prévia: ' + campoMsg;
  }
});
document.addEventListener('keydown', ev => {
  if (!atual) return;
  const mod = ev.metaKey || ev.ctrlKey;
  if (mod && ev.key.toLowerCase() === 'z' && !ev.shiftKey) { ev.preventDefault(); desfazer(); }
  else if (mod && ev.key.toLowerCase() === 'z' && ev.shiftKey) { ev.preventDefault(); refazer(); }
  else if (mod && ev.key.toLowerCase() === 's') { ev.preventDefault(); commit(); toast('Rascunho salvo agora.'); }
  else if (mod && ev.key === 'Enter') { ev.preventDefault(); abrirPublicar(); }
});

// ————————————————— Painel: novo site e configurações —————————————————
$('#btn-novo-site').addEventListener('click', () => {
  abrirModal('Novo site', `
    <label class="campo"><span>Nome completo da cliente</span><input type="text" id="novo-nome"></label>
    <label class="campo"><span>Modelo</span><select id="novo-modelo">${MODELOS.map(m => `<option value="${m.id}">${m.id} · ${m.nome}</option>`).join('')}</select></label>
    <small class="dica">O site nasce como rascunho com a espinha do modelo — conteúdo vazio, pronto para preencher (ou importar do briefing).</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Criar rascunho', primario: true, acao: () => {
        const e = estadoNovo(Number($('#novo-modelo').value));
        e.ficha.nomeCompleto = $('#novo-nome').value.trim();
        salvarRegistro(e.id, { rascunho: e, publicado: null, historico: [], histIdx: -1 });
        renderPainel(); abrirEditor(e.id);
      }
    }]);
});
$('#btn-config').addEventListener('click', () => {
  abrirModal('Configurações', `
    <p style="margin-bottom:.5rem"><strong>Aparência</strong></p>
    <div class="segmentado" role="group" aria-label="Tema do programa">
      <button type="button" data-tema-op="auto">Automático</button>
      <button type="button" data-tema-op="claro">Claro</button>
      <button type="button" data-tema-op="escuro">Escuro</button>
    </div>
    <small class="dica" style="display:block;margin-top:.5rem">Automático acompanha o tema do sistema deste aparelho — inclusive se ele virar com o Studio aberto. A escolha vale só para a interface do programa: a prévia continua mostrando as cores reais de cada site. Atalho: ⌘⇧M troca o tema de qualquer tela. <strong>Tema e Face ID valem na hora</strong> — não existe um botão de salvar neste modal: o que você escolhe aqui já está valendo.</small>
    <p style="margin:1.1rem 0 .8rem"><strong>Acesso</strong></p>
    <small class="dica">O Studio fala com o intermediário pela sua sessão — não há nada para configurar por aparelho. Aparelho novo: é só abrir o Studio e entrar com a sua senha. Troca de senha: pelo “Esqueci a senha” na tela de entrada (o link vai para o seu e-mail).</small>
    <p style="margin:1.1rem 0 .5rem"><strong>Face ID / Touch ID neste aparelho</strong></p>
    <small class="dica" id="cfg-bio-estado">Verificando disponibilidade…</small>
    <div style="display:flex; gap:.6rem; margin-top:.6rem">
      <button type="button" class="btn-fantasma" id="cfg-bio-ativar" hidden>Ativar neste aparelho</button>
      <button type="button" class="btn-fantasma" id="cfg-bio-desativar" hidden>Desativar</button>
    </div>
    <small class="dica">Atalho deste aparelho: a biometria destrava a entrada sem digitar a senha. A senha continua existindo (é ela que vale em aparelho novo e na redefinição por e-mail). A opção precisa do endereço em HTTPS para funcionar.</small>
    <p style="margin:1.1rem 0 .5rem"><strong>Importar estado</strong></p>
    <label class="campo"><span>Arquivo estado.json de um site</span><input type="file" id="cfg-importar" accept="application/json"></label>
    <button type="button" class="btn-laranja" id="cfg-importar-btn">Importar estado</button>
    <small class="dica" style="display:block;margin-top:.5rem">A importação acontece ao tocar no botão: o site entra na lista do Painel como rascunho.</small>`);
  // Aparência — fiação do controle segmentado de tema.
  document.querySelectorAll('[data-tema-op]').forEach(b =>
    b.addEventListener('click', () => definirTema(b.dataset.temaOp)));
  aplicarTema();
  // Importar estado — botão próprio, junto ao campo de arquivo, e a
  // importação acontece no toque dele. O antigo "Salvar
  // configurações" foi aposentado (auditoria de interface, v12):
  // ele prometia um salvamento que não existia — tema e Face ID já
  // valiam na hora — e na prática só executava esta importação.
  const impBtn = document.getElementById('cfg-importar-btn');
  if (impBtn) impBtn.addEventListener('click', () => {
    const arq = document.getElementById('cfg-importar').files[0];
    if (!arq) { toast('Escolha primeiro o arquivo estado.json.'); return; }
    arq.text().then(t => {
      try {
        const e = JSON.parse(t);
        if (!e || !e.id) throw new Error('sem id');
        salvarRegistro(e.id, { rascunho: e, publicado: null, historico: [], histIdx: -1 });
        fecharModal(); renderPainel();
        toast('Estado importado: ' + nomeExibicao(e));
      } catch (err) {
        toast('Não consegui importar: o arquivo não parece um estado.json válido do Studio.');
      }
    }).catch(() => toast('Não consegui ler esse arquivo. Tente de novo.'));
  });
  // Face ID / Touch ID — a seção mostra o ESTADO e só a ação
  // relevante: indisponível = botão desabilitado com o motivo no
  // texto de estado; ativo = só Desativar; não ativo = só Ativar.
  // (Auditoria de interface, achado do Jonas em 2026-12-25: as ações
  // apareciam como texto puro, sem cara de botão, e as duas juntas.)
  const bioEstado = document.getElementById('cfg-bio-estado');
  const bioAtivar = document.getElementById('cfg-bio-ativar');
  const bioDesativar = document.getElementById('cfg-bio-desativar');
  function pintarBio() {
    if (!bioEstado || !window.StudioBio) {
      if (bioEstado) bioEstado.textContent = 'Indisponível neste aparelho.';
      return;
    }
    StudioBio.disponivel().then(function (d) {
      if (!d) {
        bioEstado.textContent = 'Indisponível neste aparelho por enquanto: precisa do endereço em HTTPS e de Face ID/Touch ID ativo no aparelho.';
        bioAtivar.hidden = false; bioAtivar.disabled = true;
        bioDesativar.hidden = true;
        return;
      }
      const ativo = StudioBio.ativado();
      bioEstado.textContent = ativo ? 'Ativo neste aparelho.' : 'Disponível, mas não ativo neste aparelho.';
      bioAtivar.hidden = ativo; bioAtivar.disabled = false;
      bioDesativar.hidden = !ativo; bioDesativar.disabled = false;
    });
  }
  if (bioAtivar) bioAtivar.addEventListener('click', async () => {
    const r = await StudioBio.ativar();
    if (r.ok) { pintarBio(); toast('Face ID / Touch ID ativado neste aparelho.'); }
    else toast(r.erro || 'Não foi possível ativar.');
  });
  if (bioDesativar) bioDesativar.addEventListener('click', () => {
    StudioBio.desativar();
    pintarBio();
    toast('Face ID / Touch ID desativado neste aparelho.');
  });
  pintarBio();
});

// ————————————————— Início —————————————————
aplicarTema();
semearSeVazio();
renderPainel();
