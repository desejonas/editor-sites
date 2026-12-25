// Studio — aplicação (Fase 1).
// Sem IA no uso: tudo aqui é código determinístico sobre o arquivo de
// estado. A prévia é o HTML gerado pelo mesmo gerador da publicação.
import { MODELOS, modeloPorId, CLIMAS, PUBLICOS, ALTURAS_FOTO, PARADAS_BOTAO, GALERIA_MODELO } from './presets.js';
import { estadoNovo, estadoDemoBeatriz, nomeExibicao, checklistPublicacao } from './estado.js';
import { gerarSiteHTML } from './gerador.js';
import { publicarSite, repoDoSite, lerSessao, buscarAjustesModelos, gravarAjustesModelos, buscarGlobais, gravarGlobais } from './intermediario.js';
import { gerarPaginaJonasHTML } from './gerador-jonas.js';
import { GLOBAIS_RESERVA, secoesDaPagina, nomePaginaJonas, rotuloFormato, checklistPaginaJonas } from './estado-jonas.js';
import { explicarErro, ehErroCota, erroDeSessao } from './mensagens.js';

const $ = s => document.querySelector(s);
const clone = o => JSON.parse(JSON.stringify(o));
const escHTML = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

// ————————————————— Ajustes do modelo (v13) —————————————————
// A camada entre o preset (constante em presets.js) e o site: um
// objeto de parâmetros POR MODELO, editável nos "Ajustes do modelo"
// (Design → Modelo). Persiste neste aparelho (localStorage) e
// sincroniza pelo intermediário como um documento próprio — a mesma
// máquina dos rascunhos/publicações, sem infraestrutura nova. Se a
// implantação do intermediário ainda não conhece os tipos novos, a
// sincronização falha em silêncio e vale o local.
const CHAVE_AJUSTES_MODELOS = 'editor-sites:ajustes-modelos';
let ajustesModelos = carregarAjustesModelos();
let timerSyncModelos = null;
function carregarAjustesModelos() {
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE_AJUSTES_MODELOS));
    if (j && j.modelos) return j;
  } catch (e) { /* cai no vazio */ }
  return { atualizadoEm: null, modelos: {} };
}
function salvarAjustesModelos() {
  ajustesModelos.atualizadoEm = new Date().toISOString();
  try { localStorage.setItem(CHAVE_AJUSTES_MODELOS, JSON.stringify(ajustesModelos)); } catch (e) { /* cota: vale em memória */ }
  clearTimeout(timerSyncModelos);
  timerSyncModelos = setTimeout(() => {
    if (!lerSessao()) return;
    gravarAjustesModelos(ajustesModelos).catch(() => { /* sem rede/sessão ou intermediário antigo: fica local */ });
  }, 800);
}
function sincronizarAjustesModelos() {
  if (!lerSessao()) return;
  buscarAjustesModelos().then(j => {
    if (j && j.documento && j.documento.modelos &&
        (!ajustesModelos.atualizadoEm || (j.documento.atualizadoEm || '') > ajustesModelos.atualizadoEm)) {
      ajustesModelos = j.documento;
      try { localStorage.setItem(CHAVE_AJUSTES_MODELOS, JSON.stringify(ajustesModelos)); } catch (e) { /* idem */ }
      if (atual) { renderPainelLateral(); renderPreview(true); }
    }
  }).catch(() => { /* intermediário antigo ou sem rede: segue o local */ });
}
// O modelo como ele vale de verdade neste Studio: preset + ajustes
// do modelo. É o que os painéis mostram como identidade do modelo.
function modeloEfetivo(id) {
  const base = modeloPorId(id);
  const aj = (ajustesModelos.modelos || {})[base.id] || {};
  const M = { ...base };
  ['papel', 'tinta', 'suave', 'linha', 'destaque', 'cartao', 'cantos'].forEach(k => { if (aj[k]) M[k] = aj[k]; });
  if (aj.formaFoto) M.fotoHero = aj.formaFoto;
  if (aj.botaoFator != null) M.botaoFator = aj.botaoFator;
  return M;
}

// ————————————————— Fase 2: páginas do Jonas + elementos globais —————————————————
// Os estados dele têm tipo 'jonas' (esquema pagina/cabeca/conteudo) e
// convivem no mesmo índice/registros dos sites de cliente. Os
// elementos globais (menu, rodapé, transições, categorias da
// Fotografia) são UM documento à parte: mora neste aparelho e
// sincroniza pelo intermediário (tipos ler-globais/gravar-globais),
// com o mesmo padrão silencioso dos ajustes de modelo — implantação
// antiga do intermediário = vale o local, nada quebra.
const ehJonas = e => !!e && e.tipo === 'jonas';
const nomeQualquer = e => ehJonas(e) ? nomePaginaJonas(e) : nomeExibicao(e);
const CHAVE_GLOBAIS = 'editor-sites:globais';
let globais = carregarGlobais();
let timerSyncGlobais = null;
function carregarGlobais() {
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE_GLOBAIS));
    if (j && j.menu && j.rodape) return j;
  } catch (e) { /* cai na reserva migrada */ }
  return clone(GLOBAIS_RESERVA);
}
function salvarGlobais() {
  globais.atualizadoEm = new Date().toISOString();
  try { localStorage.setItem(CHAVE_GLOBAIS, JSON.stringify(globais)); } catch (e) { /* cota: vale em memória */ }
  clearTimeout(timerSyncGlobais);
  timerSyncGlobais = setTimeout(() => {
    if (!lerSessao()) return;
    gravarGlobais(globais).catch(() => { /* intermediário antigo ou sem rede: fica local */ });
  }, 800);
  if (atual && ehJonas(estado())) renderPreview(true);
}
function sincronizarGlobais() {
  if (!lerSessao()) return;
  buscarGlobais().then(j => {
    if (j && j.documento && j.documento.menu &&
        (!globais.atualizadoEm || (j.documento.atualizadoEm || '') > globais.atualizadoEm)) {
      globais = j.documento;
      try { localStorage.setItem(CHAVE_GLOBAIS, JSON.stringify(globais)); } catch (e) { /* idem */ }
      if (atual && ehJonas(estado())) renderPreview(true);
    }
  }).catch(() => { /* intermediário antigo ou sem rede: segue o local */ });
}

// Semeadura das páginas dele: os estados migrados moram em
// estados/jonas/*.json, servidos com o programa. Cada página entra
// UMA vez (a lista de semeados persiste — arquivar não ressuscita);
// edição posterior é sempre do rascunho local, nunca do arquivo.
const ARQUIVOS_JONAS = ['inicio', 'psicoterapia', 'fotografia', 'fotografia-retrato', 'fotografia-ensaio',
  'fotografia-evento', 'fotografia-moda', 'fotografia-natureza', 'fotografia-produto', 'fotografia-rua',
  'musica', 'artes-cenicas', 'artes-visuais', 'escrita', 'links', 'psicologia', 'lente'];
async function semearJonas() {
  let semeados = [];
  try { semeados = JSON.parse(localStorage.getItem('editor-sites:jonas-semeados')) || []; } catch (e) { /* lista nova */ }
  if (!localStorage.getItem(CHAVE_GLOBAIS)) {
    try {
      const g = await (await fetch('estados/jonas/globais.json')).json();
      if (g && g.menu) { globais = g; try { localStorage.setItem(CHAVE_GLOBAIS, JSON.stringify(g)); } catch (e) { /* idem */ } }
    } catch (e) { /* sem o arquivo, vale a reserva embutida */ }
  }
  let entrou = false;
  for (const nome of ARQUIVOS_JONAS) {
    try {
      const est = await (await fetch('estados/jonas/' + nome + '.json')).json();
      if (!est || !est.id) continue;
      if (!semeados.includes(est.id)) {
        semeados.push(est.id);
        if (!carregarRegistro(est.id)) {
          salvarRegistro(est.id, { rascunho: est, publicado: null, historico: [], histIdx: -1 });
          entrou = true;
        }
      }
    } catch (e) { /* arquivo ausente neste aparelho: segue */ }
  }
  try { localStorage.setItem('editor-sites:jonas-semeados', JSON.stringify(semeados)); } catch (e) { /* idem */ }
  if (entrou && !atual) renderPainel();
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
  const listaJ0 = $('#lista-jonas'); if (listaJ0) listaJ0.innerHTML = '';
  let pendentes = [];
  idx.forEach(id => {
    const reg = carregarRegistro(id); if (!reg) return;
    const e = reg.rascunho;
    if (ehJonas(e)) {
      // Cartão de página do próprio Jonas (Fase 2): grupo separado,
      // sem modelo/cliente — é o jonasaraujo.com migrado do ar.
      if (!e.cabeca.ogImagem) pendentes.push(`${nomePaginaJonas(e)}: falta a imagem de compartilhamento`);
      if (!e.cabeca.descricao) pendentes.push(`${nomePaginaJonas(e)}: falta a descrição (meta)`);
      const cardJ = document.createElement('article');
      cardJ.className = 'cartao-site';
      cardJ.innerHTML = `
      <h3>${escHTML(nomePaginaJonas(e))}</h3>
      <p class="meta">${rotuloFormato(e.pagina.formato)} · jonasaraujo.com/${escHTML(e.pagina.caminho)}<br>migrada do site no ar · editada ${new Date(e.atualizadoEm).toLocaleDateString('pt-BR')}</p>
      <div class="selos">
        <span class="selo ok">No ar (cópia editável)</span>
        ${reg.publicado ? '' : '<span class="selo">Nada republicado pelo Studio</span>'}
      </div>
      <div class="acoes">
        <button class="btn-laranja" data-acao="abrir">Abrir no editor</button>
        <button class="btn-neutro" data-acao="exportar">Exportar estado</button>
        <button class="btn-neutro perigo" data-acao="arquivar">Arquivar</button>
      </div>`;
      cardJ.querySelector('[data-acao="abrir"]').onclick = () => abrirEditor(id);
      cardJ.querySelector('[data-acao="exportar"]').onclick = () => baixarJSON(e, 'estado-' + id + '.json');
      cardJ.querySelector('[data-acao="arquivar"]').onclick = () => {
        if (!confirm('Arquivar esta página? O rascunho sai da lista (o site no ar não é afetado).')) return;
        localStorage.removeItem(chaveSite(id));
        localStorage.setItem(CHAVE_INDICE, JSON.stringify((carregarIndice() || []).filter(x => x !== id)));
        renderPainel();
      };
      const listaJ = $('#lista-jonas');
      if (listaJ) listaJ.appendChild(cardJ);
      return;
    }
    const M = modeloPorId(e.modelo);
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
  $('#modo-intermediario').textContent = 'Studio v14 · ' + (lerSessao()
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

// Nome de exibição de uma seção nas listas do editor (trilho, trilha
// do painel, ordem das seções): para as seções de conteúdo com título
// visível na página, é o TÍTULO ATUAL no estado — renomeou a seção, a
// lista mostra o nome novo (v13). Ficha, Abertura, Citação, Convite e
// Publicação são áreas do editor e mantêm o nome fixo.
function nomeSecaoExibicao(id) {
  const e = estado();
  if (ehJonas(e)) {
    const s = secoesDaPagina(e).find(x => x.id === id);
    return s ? s.nome : id;
  }
  const titulos = {
    'para-quem': e.paraQuem.tituloSecao || 'Para quem é',
    'como-funciona': e.comoFunciona.tituloSecao || 'Como funciona',
    'espaco': e.espaco.titulo || 'O espaço',
    'sobre': e.sobre.titulo || 'Sobre',
    'faq': e.faqTitulo || 'Perguntas frequentes'
  };
  if (titulos[id]) return titulos[id];
  return (SECOES.find(s => s.id === id) || {}).nome || id;
}

function abrirEditor(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  atual = { id, reg };
  if (ehJonas(reg.rascunho)) { secaoAtual = 'pagina'; abaAtual = 'conteudo'; }
  mobileConferida = false;
  $('#view-painel').hidden = true; $('#view-editor').hidden = false;
  renderTrilho(); renderBarra(); renderPainelLateral(); renderPreview(true);
  atualizarBotoesHistorico();
}

function renderBarra() {
  const e = estado();
  const selo = $('#selo-rascunho');
  if (ehJonas(e)) {
    $('#barra-nome').textContent = nomePaginaJonas(e);
    $('#barra-endereco').textContent = e.pagina.url || '';
    const ponto = $('#ponto-saude');
    ponto.className = 'ponto-saude ok';
    ponto.title = 'Página do jonasaraujo.com migrada do site no ar. Editar aqui não muda nada no ar — publicar uma página sua é ato separado, só com a sua ordem.';
    if (!atual.reg.publicado) { selo.hidden = false; selo.textContent = 'Cópia editável — o site no ar não foi tocado'; }
    else if (sujo()) { selo.hidden = false; selo.textContent = 'Rascunho · alterações não publicadas'; }
    else selo.hidden = true;
    return;
  }
  $('#barra-nome').textContent = nomeExibicao(e);
  $('#barra-endereco').textContent = e.ficha.dominio || e.publicacao.endereco || '';
  const ponto = $('#ponto-saude');
  ponto.className = 'ponto-saude' + (e.saude.dominioConectado && e.saude.https ? ' ok' : '');
  ponto.title = `Saúde: domínio ${e.saude.dominioConectado ? 'conectado' : 'pendente'} · HTTPS ${e.saude.https ? 'ativo' : 'pendente'} · última publicação: ${e.saude.ultimaPublicacao ? new Date(e.saude.ultimaPublicacao).toLocaleString('pt-BR') : 'nunca'}`;
  if (sujo()) { selo.hidden = false; selo.textContent = 'Rascunho · alterações não publicadas'; }
  else selo.hidden = true;
}

function renderTrilho() {
  const trilho = $('#trilho-secoes');
  if (ehJonas(estado())) {
    trilho.innerHTML = '<h4>Seções da página</h4>' + secoesDaPagina(estado())
      .map(s => `<button data-secao="${s.id}" class="${secaoAtual === s.id ? 'ativo' : ''}">${s.nome}</button>`).join('');
    trilho.querySelectorAll('button').forEach(b => b.onclick = () => {
      secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      $('#trilho-secoes').classList.remove('aberto');
    });
    return;
  }
  const temEspaco = estado().ficha.modalidade !== 'online';
  trilho.innerHTML = '<h4>Seções da página</h4>' + SECOES
    .filter(s => s.id !== 'espaco' || temEspaco)
    .map(s => `<button data-secao="${s.id}" class="${secaoAtual === s.id ? 'ativo' : ''}">${nomeSecaoExibicao(s.id)}</button>`).join('');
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
    const html = ehJonas(estado())
      ? gerarPaginaJonasHTML(estado(), globais, { editor: true })
      : gerarSiteHTML(estado(), { editor: true, ajustesModelos: ajustesModelos.modelos });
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
  const secaoNome = nomeSecaoExibicao(secaoAtual);
  $('#painel-trilha').textContent = abaAtual === 'conteudo' ? secaoNome : trilhoNomes[abaAtual];
  if (ehJonas(estado())) {
    if (abaAtual === 'conteudo') corpo.innerHTML = htmlConteudoJonas();
    else if (abaAtual === 'design') corpo.innerHTML = htmlDesignJonas();
    else corpo.innerHTML = htmlAjustesJonas();
    ligarEventosJonas();
    return;
  }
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
      campo('ficha.profissao', 'Profissão exibida', 'text', { dica: 'Como a profissão aparece no site. Vazio = automática pelo gênero (“Psicóloga clínica” / “Psicólogo clínico”).' }) +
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
      `<span style="display:block;font-size:.8rem;color:var(--suave);margin-bottom:.35rem">Públicos ("Para")</span><div style="display:flex;flex-wrap:wrap;gap:.4rem .9rem;margin-bottom:.5rem">${PUBLICOS.map(p => `<label style="font-size:.9rem"><input type="checkbox" data-publico="${p}" ${e.abertura.publicos.includes(p) ? 'checked' : ''}> ${p}</label>`).join('')}</div>` +
      `<span style="display:block;font-size:.8rem;color:var(--suave);margin-bottom:.35rem">Outros públicos (escritos por você)</span>` +
      ((e.abertura.publicosLivres || []).length ? `<div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:.5rem">${(e.abertura.publicosLivres || []).map((p, i) => `<span class="pub-etiqueta">${escHTML(p)}<button type="button" data-pub-livre-remover="${i}" aria-label="Remover ${escHTML(p)}">✕</button></span>`).join('')}</div>` : '') +
      `<div style="display:flex;gap:.5rem;margin-bottom:.9rem"><input type="text" id="pub-livre-novo" placeholder="Escrever outro público…" style="flex:1"><button type="button" class="btn-neutro" data-pub-livre-add>Adicionar</button></div>` +
      campo('abertura.valor', 'Valor da sessão (R$)') +
      campo('abertura.duracao', 'Duração da sessão (min)', 'numero') +
      campo('abertura.pacotes', 'Pacotes de sessões (opcional)', 'textarea') +
      campo('abertura.botaoHero', 'Texto do botão de WhatsApp') +
      fotoCampo('hero', 'Foto principal'));
    case 'para-quem': return grupo(e.paraQuem.tituloSecao || 'Para quem é',
      campo('paraQuem.tituloSecao', 'Título da seção') +
      campo('paraQuem.intro', 'Texto de introdução', 'textarea') +
      e.paraQuem.cartoes.map((c, i) => `<div class="faq-item-ed"><div class="topo"><strong>Cartão ${i + 1}</strong></div>${campo(`paraQuem.cartoes.${i}.frase`, 'Frase de abertura')}${campo(`paraQuem.cartoes.${i}.titulo`, 'Título')}${campo(`paraQuem.cartoes.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      campo('paraQuem.disposicao', 'Disposição dos cartões', 'select', { valores: [['grade', 'Grade'], ['lista', 'Lista']] }));
    case 'citacao': return grupo('Citação',
      campo('citacao.frase', 'Frase', 'textarea') + campo('citacao.autoria', 'Autoria') +
      `<label class="campo"><span>Tamanho da citação</span><input type="range" min="0.8" max="1.3" step="0.05" data-campo="design.citacaoTamanho" value="${e.design.citacaoTamanho || 1}"></label>`);
    case 'como-funciona': return grupo(e.comoFunciona.tituloSecao || 'Como funciona',
      campo('comoFunciona.tituloSecao', 'Título da seção') +
      e.comoFunciona.passos.map((p, i) => `<div class="faq-item-ed"><div class="topo"><strong>Passo ${i + 1}</strong></div>${campo(`comoFunciona.passos.${i}.titulo`, 'Título')}${campo(`comoFunciona.passos.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      campo('comoFunciona.botaoMeio', 'Texto do botão intermediário'));
    case 'espaco': return grupo(e.espaco.titulo || 'O espaço',
      campo('espaco.titulo', 'Título da seção') + campo('espaco.texto', 'Texto', 'textarea') +
      fotoCampo('espaco1', 'Foto 1 do consultório') + fotoCampo('espaco2', 'Foto 2 do consultório') +
      campo('espaco.enderecoLinha', 'Linha do endereço'));
    case 'sobre': return grupo(e.sobre.titulo || 'Sobre',
      campo('sobre.titulo', 'Título da seção') + campo('sobre.texto', 'Texto sobre a profissional', 'textarea') +
      fotoCampo('sobre', 'Foto da seção (aparece no Como funciona)'));
    case 'faq': return grupo(e.faqTitulo || 'Perguntas frequentes',
      campo('faqTitulo', 'Título da seção') +
      e.faq.map((item, i) => `<div class="faq-item-ed"><div class="topo"><strong>Pergunta ${i + 1}</strong><span><button class="btn-neutro mini" data-faq="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-faq="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-faq="remover" data-i="${i}">Remover</button></span></div>${campo(`faq.${i}.p`, 'Pergunta')}${campo(`faq.${i}.r`, 'Resposta (linha maior)')}${campo(`faq.${i}.r2`, 'Complemento (linha menor)')}</div>`).join('') +
      `<button class="btn-neutro" data-faq="adicionar">+ Adicionar pergunta</button>
       <small class="dica">Acordeão fixo do sistema: um aberto por vez, hover no desktop e toque no mobile.</small>`);
    case 'convite': return grupo('Convite final e rodapé',
      campo('convite.titulo', 'Título da seção') + campo('convite.texto', 'Texto do convite', 'textarea') +
      campo('convite.botaoFinal', 'Texto do botão final') +
      `<label class="campo"><span>Crédito do rodapé</span><select data-campo="publicacao.credito"><option value="true" ${e.publicacao.credito ? 'selected' : ''}>Ligado</option><option value="false" ${!e.publicacao.credito ? 'selected' : ''}>Desligado (a pedido da cliente)</option></select></label>` +
      campo('publicacao.creditoTexto', 'Texto do crédito', 'text', { dica: 'Enquanto o texto contém “Sites para Psicólogos”, esse trecho continua sendo o link para o serviço.' }) +
      campo('publicacao.linhaOnline', 'Linha “atende on-line” do rodapé', 'text', { dica: 'Aparece no rodapé quando a modalidade inclui on-line.' }) +
      `<small class="dica">Nome, CRP, endereço e contato do rodapé vêm automáticos da ficha.</small>`);
    case 'publicacao': return grupo('Publicação e bastidores',
      campo('publicacao.tituloAba', 'Título da aba (vazio = padrão “Psicóloga | Nome”)') +
      campo('publicacao.descricao', 'Descrição (meta)', 'textarea') +
      fotoCampo('og', 'Imagem de compartilhamento (1:1)') +
      campo('publicacao.endereco', 'Endereço de publicação') +
      campo('publicacao.mensagemWhats', 'Mensagem inicial do WhatsApp', 'textarea', { dica: 'O texto que já vem escrito quando a visitante toca num botão de WhatsApp do site.' }) +
      campo('publicacao.botaoFlutuante', 'Texto do botão flutuante de WhatsApp') +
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
  const e = estado(), d = e.design, M = modeloEfetivo(e.modelo);
  const seg = (caminho, valores, atual) => `<div class="segmentado">${valores.map((v, i) => `<button data-seg="${caminho}" data-v="${i}" class="${atual === i ? 'ativo' : ''}">${v}</button>`).join('')}</div>`;
  return (
    grupo('Modelo', `<div class="amostras">${MODELOS.map(m => `<button class="amostra" data-modelo="${m.id}" title="${m.nome}" style="background:linear-gradient(135deg, ${m.papel} 50%, ${m.destaque} 50%)" ></button>`).join('')}</div>
      <small class="dica">Modelo atual: <strong>${M.id} · ${M.nome}</strong>. Trocar de modelo troca só o preset (cores, tipografia, forma) — o conteúdo fica.</small>
      <button type="button" class="btn-neutro" data-ajustes-modelo style="margin-top:.5rem">Ajustes deste modelo…</button>
      <small class="dica">A identidade do modelo (tamanho do botão, cantos, forma da foto, cores). Mudar aqui muda o MODELO: vale para todos os sites com ele — os novos já nascem assim; os antigos, ao serem republicados.</small>`) +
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
      d.ordem.map((id, i) => `<div class="linha"><span class="rotulo">${id === 'citacao' ? 'Citação' : nomeSecaoExibicao(id)}</span><span><button class="btn-neutro mini" data-ordem="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-ordem="descer" data-i="${i}">↓</button></span></div>`).join('') +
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
  const e = estado(), livre = e.design.livre, M = modeloEfetivo(e.modelo);
  const corLivre = (chave, rotulo, padrao) => `<div class="linha"><span class="rotulo">${rotulo}</span><span style="display:flex;gap:.4rem;align-items:center"><input type="color" data-livre="${chave}" value="${livre[chave] || padrao}" style="width:3.2rem"><button class="btn-neutro mini" data-livre-reset="${chave}">do modelo</button></span></div>`;
  return grupo('Cores livres',
    corLivre('papel', 'Papel', M.papel) + corLivre('tinta', 'Tinta', M.tinta) +
    corLivre('suave', 'Suave', M.suave) + corLivre('linha', 'Linha', M.linha) +
    corLivre('destaque', 'Destaque', M.destaque) + corLivre('cartao', 'Cartão', M.cartao)) +
    grupo('Tipografia e forma',
      campo('design.livre.parTipografico', 'Par tipográfico', 'select', { valores: [['', 'Do modelo']] .concat(MODELOS.map(m => [String(m.id), `${m.id} · ${m.nome}`])) }) +
      campo('design.livre.cantos', 'Cantos', 'select', { valores: [['', 'Do modelo'], ['curvado', 'Curvado'], ['reto', 'Reto']] }) +
      campo('design.livre.formaFoto', 'Forma da foto principal', 'select', { valores: [['', 'Do modelo'], ['arco', 'Arco'], ['circular', 'Circular'], ['reta', 'Reta'], ['arredondada', 'Arredondada']] }) +
      campo('design.livre.botaoFator', 'Tamanho do botão (opção especial)', 'select', { valores: [['', 'Do modelo'], ...PARADAS_BOTAO.map(([v, r]) => [String(v), r])], dica: 'Só deste site: passa por cima do tamanho definido nos Ajustes do modelo.' }) +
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
      if (el.dataset.campo === 'design.livre.botaoFator') v = v === '' ? null : Number(v);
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
  const adicionarPubLivre = () => {
    const inp = corpo.querySelector('#pub-livre-novo');
    const v = (inp.value || '').trim();
    if (!v) return;
    mudou('abertura.publicosLivres', [...(estado().abertura.publicosLivres || []), v]);
    renderPainelLateral();
  };
  const btnPubAdd = corpo.querySelector('[data-pub-livre-add]');
  if (btnPubAdd) btnPubAdd.onclick = adicionarPubLivre;
  const inpPub = corpo.querySelector('#pub-livre-novo');
  if (inpPub) inpPub.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); adicionarPubLivre(); } });
  corpo.querySelectorAll('[data-pub-livre-remover]').forEach(b => b.onclick = () => {
    const lista = [...(estado().abertura.publicosLivres || [])];
    lista.splice(Number(b.dataset.pubLivreRemover), 1);
    mudou('abertura.publicosLivres', lista);
    renderPainelLateral();
  });
  const btnAjm = corpo.querySelector('[data-ajustes-modelo]');
  if (btnAjm) btnAjm.onclick = () => abrirAjustesModelo();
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

const ROTULOS_SLOT = { hero: 'foto principal', sobre: 'foto da seção', espaco1: 'foto 1 do espaço', espaco2: 'foto 2 do espaço', og: 'imagem de compartilhamento', capa: 'foto de capa (Links)', retrato: 'foto de perfil (Links)' };

function definirFoto(slot, src) {
  mudou(`fotos.${slot}.src`, src);
  renderPainelLateral();
}

// Banco do Studio: as fotos que já moram nos sites salvos NESTE
// aparelho (rascunhos e publicados) — lido na hora, sem cópia nova
// (nenhum armazenamento a mais: é a coleção que o Studio já guarda).
function fotosDoBanco(excluirSrc) {
  const vistos = new Map();
  (carregarIndice() || []).forEach(id => {
    const reg = carregarRegistro(id);
    if (!reg) return;
    [reg.rascunho, reg.publicado].forEach(est => {
      if (!est || !est.fotos) return;
      Object.values(est.fotos).forEach(foto => {
        if (foto && foto.src && !vistos.has(foto.src)) vistos.set(foto.src, { src: foto.src, rotulo: nomeQualquer(est) });
      });
    });
  });
  const daGaleria = new Set(GALERIA_MODELO.map(g => g.src));
  return [...vistos.values()].filter(f => f.src !== excluirSrc && !daGaleria.has(f.src));
}

// Caixa de adicionar foto (v13) — abre pelo clique duplo num bloco
// VAZIO da prévia. Três fontes, nesta ordem: a galeria do modelo, o
// banco do Studio e o aparelho (arquivo ou URL, com a compressão de
// sempre). Escolher uma miniatura aplica na hora.
function abrirAdicionarFoto(slot) {
  const banco = fotosDoBanco(null);
  const grade = itens => `<div class="foto-grade">${itens.map(g => `<button type="button" class="foto-opcao" data-add-foto="${escHTML(g.src)}"><img src="${escHTML(g.src)}" alt=""><span>${escHTML(g.rotulo)}</span></button>`).join('')}</div>`;
  abrirModal('Adicionar foto — ' + (ROTULOS_SLOT[slot] || slot), `
    <p style="margin:.2rem 0 .25rem"><strong>Galeria do modelo</strong></p>
    ${grade(GALERIA_MODELO)}
    <p style="margin:.2rem 0 .25rem"><strong>Banco do Studio</strong></p>
    ${banco.length ? grade(banco) : '<small class="dica" style="display:block;margin-bottom:1rem">Nenhuma foto no banco ainda — as fotos que você usar nos seus sites aparecem aqui.</small>'}
    <p style="margin:.2rem 0 .25rem"><strong>Do aparelho</strong></p>
    <label class="campo"><span>Enviar um arquivo</span><input type="file" id="add-foto-arquivo" accept="image/*"></label>
    <label class="campo"><span>…ou colar o endereço (URL)</span><input type="text" id="add-foto-url" placeholder="https://…"></label>
    <small class="dica">Arquivo é comprimido automaticamente (no máximo 1600px, JPEG), como no painel.</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Usar foto do aparelho', primario: true, acao: () => {
        const url = $('#add-foto-url').value.trim();
        const arq = $('#add-foto-arquivo').files[0];
        if (arq) {
          comprimirFoto(arq)
            .then(src => definirFoto(slot, src))
            .catch(() => toast('Não consegui ler esse arquivo de foto. Tente outro arquivo ou use uma URL.'));
        } else if (url) definirFoto(slot, url);
      }
    }]);
  document.querySelectorAll('[data-add-foto]').forEach(b => b.onclick = () => { definirFoto(slot, b.dataset.addFoto); fecharModal(); });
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
  if (e && e.tipo === 'jonas') return slot === 'retrato' ? '1 / 1' : '16 / 10';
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
  $('#crop-titulo').textContent = 'Enquadrar — ' + (({ hero: 'foto principal', sobre: 'foto da seção', espaco1: 'foto 1 do espaço', espaco2: 'foto 2 do espaço', og: 'imagem de compartilhamento', capa: 'foto de capa (Links)', retrato: 'foto de perfil (Links)' })[slot] || slot);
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
// Alinhamento magnético do enquadramento (v13): enquanto arrasta, as
// guias aparecem (centro dos dois eixos + terços, discretos) e o foco
// GRUDA ao passar perto de um terço ou do centro — limiar de ~7px na
// tela, convertido para unidades de foco pela mesma sensibilidade do
// arrasto. O cálculo parte sempre do foco do início do arrasto, então
// o ímã não luta com o ajuste fino: forçou além do limiar, solta.
const GUIAS_FOCO = [100 / 3, 50, 200 / 3];
const LIMIAR_IMA_PX = 7;
function imaFoco(valor, limiar) {
  for (const g of GUIAS_FOCO) if (Math.abs(valor - g) <= limiar) return g;
  return null;
}
function imaZoom(z) {
  // Paradas inteiras do zoom (1 = foto inteira; 2 = dobro): arrastar
  // perto delas prende; o campo continua livre fora do limiar.
  for (const p of [1, 2]) if (Math.abs(z - p) <= 0.05) return p;
  return z;
}
function ligarCropGestos() {
  const palco = $('#crop-palco');
  const guiaV = $('#crop-guia-v'), guiaH = $('#crop-guia-h');
  let arrastando = null;
  const encerrar = () => {
    arrastando = null;
    palco.classList.remove('arrastando');
    guiaV.classList.remove('acesa'); guiaH.classList.remove('acesa');
  };
  palco.onpointerdown = ev => {
    arrastando = { x: ev.clientX, y: ev.clientY, foco: { ...cropAtual.foco } };
    palco.setPointerCapture(ev.pointerId);
    palco.classList.add('arrastando');
  };
  palco.onpointermove = ev => {
    if (!arrastando) return;
    const r = palco.getBoundingClientRect();
    const sens = 100 / Math.max(0.15, cropAtual.zoom - 0.6);
    let fx = arrastando.foco.x - (ev.clientX - arrastando.x) / r.width * sens;
    let fy = arrastando.foco.y - (ev.clientY - arrastando.y) / r.height * sens;
    const sx = imaFoco(fx, LIMIAR_IMA_PX / r.width * sens);
    const sy = imaFoco(fy, LIMIAR_IMA_PX / r.height * sens);
    if (sx != null) fx = sx;
    if (sy != null) fy = sy;
    guiaV.classList.toggle('acesa', sx === 50);
    guiaH.classList.toggle('acesa', sy === 50);
    cropAtual.foco.x = Math.min(100, Math.max(0, fx));
    cropAtual.foco.y = Math.min(100, Math.max(0, fy));
    aplicarCropPreview();
  };
  palco.onpointerup = encerrar;
  palco.onpointercancel = encerrar;
  palco.onwheel = ev => {
    ev.preventDefault();
    cropAtual.zoom = imaZoom(Math.min(3, Math.max(1, cropAtual.zoom - Math.sign(ev.deltaY) * 0.08)));
    $('#crop-zoom').value = cropAtual.zoom; aplicarCropPreview();
  };
}
$('#crop-zoom').addEventListener('input', ev => {
  const z = imaZoom(Number(ev.target.value));
  if (String(z) !== ev.target.value) ev.target.value = z;
  cropAtual.zoom = z; aplicarCropPreview();
});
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

// ————————————————— Ajustes do modelo (v13) —————————————————
// A superfície onde o FIXO do modelo se edita: tamanho do botão,
// cantos, forma da foto principal e as cores do preset — exibidas
// como a identidade do modelo. Cada mudança grava na camada de
// ajustes (local + sincronização pelo intermediário), reaplica a
// prévia e vale para todos os sites com o modelo: os novos já nascem
// assim; os antigos, ao serem republicados. O par tipográfico entra
// como exibição (trocar o par de UM site é dos Seus ajustes).
function abrirAjustesModelo() {
  const e = estado();
  const base = modeloPorId(e.modelo);
  const aj = () => (ajustesModelos.modelos || {})[base.id] || {};
  const M = modeloEfetivo(base.id);
  const nomeFonte = f => String(f || '').split(',')[0].replace(/["']/g, '');
  const sel = (chave, opcoes, atual) =>
    `<label class="campo"><span>${chave === 'botaoFator' ? 'Tamanho do botão' : chave === 'cantos' ? 'Cantos' : 'Forma da foto principal'}</span><select data-ajm="${chave}">${opcoes.map(([v, r]) => `<option value="${v}" ${String(atual) === String(v) ? 'selected' : ''}>${r}</option>`).join('')}</select></label>`;
  const corAjm = (chave, rotulo) =>
    `<div class="linha"><span class="rotulo">${rotulo}</span><span style="display:flex;gap:.5rem;align-items:center"><input type="color" data-ajm-cor="${chave}" value="${M[chave]}" style="width:3.25rem">${aj()[chave] ? '<button type="button" class="btn-neutro mini" data-ajm-cor-reset="' + chave + '">do preset</button>' : ''}</span></div>`;
  abrirModal('Ajustes do modelo — ' + base.nome, `
    <p><strong>Isto muda o modelo ${base.nome}</strong>, não só este site: vale para todos os seus sites com ele — os novos já nascem assim; os antigos, ao serem republicados.</p>
    ${sel('botaoFator', [['', 'Do preset (Padrão)'], ...PARADAS_BOTAO.map(([v, r]) => [String(v), r])], aj().botaoFator != null ? String(aj().botaoFator) : '')}
    ${sel('cantos', [['', `Do preset (${base.cantos === 'reto' ? 'Reto' : 'Curvado'})`], ['curvado', 'Curvado'], ['reto', 'Reto']], aj().cantos || '')}
    ${sel('formaFoto', [['', `Do preset (${({ arco: 'Arco', circular: 'Circular', reta: 'Reta', arredondada: 'Arredondada' })[base.fotoHero]})`], ['arco', 'Arco'], ['circular', 'Circular'], ['reta', 'Reta'], ['arredondada', 'Arredondada']], aj().formaFoto || '')}
    <p style="margin:.75rem 0 .25rem"><strong>Cores do modelo</strong></p>
    ${corAjm('papel', 'Papel')}${corAjm('tinta', 'Tinta')}${corAjm('suave', 'Suave')}${corAjm('linha', 'Linha')}${corAjm('destaque', 'Destaque')}${corAjm('cartao', 'Cartão')}
    <p style="margin:.75rem 0 0"><strong>Par tipográfico do modelo:</strong> títulos em ${nomeFonte(base.fonteTitulo)}, texto em ${nomeFonte(base.fonteTexto)} <span style="color:var(--suave)">(identidade do preset — trocar o par de um site específico é em Seus ajustes).</span></p>
    <p style="margin-top:1rem"><button type="button" class="btn-neutro" data-ajm-restaurar>Restaurar o modelo (voltar ao preset)</button></p>`,
    [{ rotulo: 'Fechar', primario: true }]);
  const aplicar = () => { salvarAjustesModelos(); renderPreview(true); renderPainelLateral(); };
  document.querySelectorAll('[data-ajm]').forEach(el => el.addEventListener('change', () => {
    const reg = { ...(ajustesModelos.modelos[base.id] || {}) };
    const v = el.value;
    if (el.dataset.ajm === 'botaoFator') { if (v === '') delete reg.botaoFator; else reg.botaoFator = Number(v); }
    else if (v === '') delete reg[el.dataset.ajm]; else reg[el.dataset.ajm] = v;
    ajustesModelos.modelos[base.id] = reg;
    aplicar();
  }));
  document.querySelectorAll('[data-ajm-cor]').forEach(el => el.addEventListener('input', () => {
    ajustesModelos.modelos[base.id] = { ...(ajustesModelos.modelos[base.id] || {}), [el.dataset.ajmCor]: el.value };
    aplicar();
  }));
  document.querySelectorAll('[data-ajm-cor-reset]').forEach(b => b.onclick = () => {
    const reg = { ...(ajustesModelos.modelos[base.id] || {}) };
    delete reg[b.dataset.ajmCorReset];
    ajustesModelos.modelos[base.id] = reg;
    aplicar(); fecharModal(); abrirAjustesModelo();
  });
  const btnRest = document.querySelector('[data-ajm-restaurar]');
  if (btnRest) btnRest.onclick = () => {
    delete ajustesModelos.modelos[base.id];
    aplicar(); fecharModal();
    toast('Modelo ' + base.nome + ' restaurado ao preset.');
  };
}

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
  const html = gerarSiteHTML(e, { ajustesModelos: ajustesModelos.modelos });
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
$('#btn-publicar').addEventListener('click', abrirPublicarQualquer);
$('#btn-visualizacao').addEventListener('click', () => {
  const html = gerarSiteHTML(estado(), { ajustesModelos: ajustesModelos.modelos });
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
  if (b.dataset.nav === 'publicar') abrirPublicarQualquer();
}));
window.addEventListener('message', ev => {
  if (!ev.data || !atual) return;
  // Páginas do Jonas (Fase 2): a ponte da prévia fala 'secao:<id>' —
  // o clique só troca a seção do painel. Clique duplo em foto não se
  // aplica às galerias dele (a gestão de fotos é no painel).
  if (ehJonas(estado())) {
    if (ev.data.tipo === 'ed-clique' && String(ev.data.campo || '').startsWith('secao:')) {
      const idSecao = String(ev.data.campo).slice(6);
      if (secoesDaPagina(estado()).some(s => s.id === idSecao)) {
        secaoAtual = idSecao; abaAtual = 'conteudo';
        document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
        renderTrilho(); renderPainelLateral();
        if (innerWidth <= 900) $('#painel').classList.add('aberto');
      }
    }
    return;
  }
  // Clique DUPLO num bloco de foto (v13): vazio → caixa de adicionar
  // foto (três fontes); com foto → enquadramento.
  if (ev.data.tipo === 'ed-duplo-foto') {
    const slotD = String(ev.data.campo || '').slice(5);
    if (ev.data.vazio) abrirAdicionarFoto(slotD); else abrirCrop(slotD);
    return;
  }
  if (ev.data.tipo !== 'ed-clique') return;
  const campoMsg = ev.data.campo;
  // Clique SIMPLES numa foto só seleciona (v13): leva o painel à seção
  // e ao campo da foto, sem abrir nada — antes ele abria o
  // enquadramento na hora. O gesto de abrir é o clique duplo.
  if (campoMsg.startsWith('foto:')) {
    const slot = campoMsg.slice(5);
    const secaoFoto = { hero: 'abertura', sobre: 'sobre', espaco1: 'espaco', espaco2: 'espaco', og: 'publicacao' }[slot];
    if (secaoFoto) {
      secaoAtual = secaoFoto; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      rolarPainelAte(document.querySelector(`[data-foto="${slot}"]`));
      if (innerWidth <= 900) $('#painel').classList.add('aberto');
      $('#painel-trilha').textContent = 'Selecionado na prévia: foto ' + slot + ' (clique duas vezes na foto: adicionar ou enquadrar)';
    }
    return;
  }
  const secaoId = { ficha: 'ficha', abertura: 'abertura', paraQuem: 'para-quem', citacao: 'citacao', comoFunciona: 'como-funciona', espaco: 'espaco', sobre: 'sobre', faq: 'faq', faqTitulo: 'faq', convite: 'convite', publicacao: 'publicacao' }[campoMsg.split('.')[0]];
  if (secaoId) {
    secaoAtual = secaoId; abaAtual = 'conteudo';
    document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
    renderTrilho(); renderPainelLateral();
    rolarPainelAte(document.querySelector(`[data-campo="${campoMsg}"]`));
    if (innerWidth <= 900) $('#painel').classList.add('aberto');
    $('#painel-trilha').textContent = 'Selecionado na prévia: ' + campoMsg;
  }
});

// Selecionar na prévia NÃO arranca a rolagem (v13, relato do Jonas).
// ANTES: a cada clique, o código chamava
// alvo.scrollIntoView({block:'center'}) — o que rolava a JANELA
// inteira do Studio (e o painel) até CENTRALIZAR o campo, e a página
// "saltava" a cada seleção, fazendo ele perder o lugar na prévia.
// AGORA: o painel só se move se o campo estiver fora da área visível
// dele, e aí o mínimo necessário (block:'nearest', suave). A janela e
// a prévia ficam onde estavam.
function rolarPainelAte(alvo) {
  if (!alvo) return;
  const cont = $('#painel-corpo');
  const r = alvo.getBoundingClientRect();
  const cr = cont ? cont.getBoundingClientRect() : r;
  if (r.height && (r.top < cr.top || r.bottom > cr.bottom)) {
    alvo.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  if (alvo.focus) alvo.focus({ preventScroll: true });
}
document.addEventListener('keydown', ev => {
  if (!atual) return;
  const mod = ev.metaKey || ev.ctrlKey;
  if (mod && ev.key.toLowerCase() === 'z' && !ev.shiftKey) { ev.preventDefault(); desfazer(); }
  else if (mod && ev.key.toLowerCase() === 'z' && ev.shiftKey) { ev.preventDefault(); refazer(); }
  else if (mod && ev.key.toLowerCase() === 's') { ev.preventDefault(); commit(); toast('Rascunho salvo agora.'); }
  else if (mod && ev.key === 'Enter') { ev.preventDefault(); abrirPublicarQualquer(); }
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
        toast('Estado importado: ' + nomeQualquer(e));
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

// ————————————————— Fase 2: painel das páginas do Jonas —————————————————
// Editores por formato. Campos simples usam o mesmo campo() dos
// sites de cliente (caminho no estado); listas usam os botões
// data-jop/data-jadd com fábricas de item novo em J_NOVOS.
const J_NOVOS = {
  'marco': () => ({ ano: '', titulo: '', textoHTML: '', foto: { src: '', alt: '' } }),
  'marcador': () => ({ periodo: '', texto: '' }),
  'ato': () => ({ rotulo: '', titulo: '', textosHTML: [''], foto: { src: '', alt: '' } }),
  'painel': () => ({ periodo: '', titulo: '', textoHTML: '', botao: { rotulo: '', href: '' }, foto: { src: '', alt: '' } }),
  'capitulo': () => ({ periodo: '', titulo: '', textoHTML: '', foto: { src: '', alt: '' } }),
  'botao-link': () => ({ rotulo: '', via: '', href: '', destaque: false, iconeSVG: '' }),
  'faq-item': () => ({ p: '', r: '' }),
  'plano': () => ({ nome: '', valor: '', detalhe: '' }),
  'passo': () => ({ num: '', titulo: '', texto: '' }),
  'cartao': () => ({ frase: '', titulo: '', texto: '' }),
  'caso': () => ({ num: '', meta: ['', '', ''], cliente: '', resumo: '', foto: '', alt: '', botao: '' }),
  'indice-item': () => ({ cat: 'artes-visuais', ano: '', nome: '', frente: '', cidade: '', foto: '', descricaoHTML: '' }),
  'foto-flutuante': () => ({ src: '', alt: '', classe: 'flutuante' }),
  'bloco-grade': () => ({ tipo: 'grade', rotulo: '', fotos: [] }),
  'menu-ancora': () => ({ rotulo: '', ancora: '' }),
  'menu-frente': () => ({ rotulo: '', caminho: '' }),
  'rede': () => ({ rotulo: '', href: '' }),
  'categoria-foto': () => ({ rotulo: '', slug: '' }),
  'paragrafo': () => ''
};
function opEmLista(caminho, op, i, alvo) {
  const obj = alvo || estado();
  const arr = [...(lerCaminho(obj, caminho) || [])];
  if (op === 'remover') arr.splice(i, 1);
  if (op === 'subir' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
  if (op === 'descer' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
  if (alvo) { gravarCaminho(obj, caminho, arr); salvarGlobais(); fecharModal(); abrirGlobais(); }
  else { mudou(caminho, arr); renderPainelLateral(); }
}
function editorLista(caminho, itens, camposHTML, opcoes = {}) {
  return (itens || []).map((item, i) => `<div class="faq-item-ed"><div class="topo"><strong>${opcoes.rotulo ? opcoes.rotulo(item, i) : 'Item ' + (i + 1)}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="${caminho}" data-i="${i}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="${caminho}" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="${caminho}" data-i="${i}">Remover</button></span></div>${camposHTML(item, i, `${caminho}.${i}`)}</div>`).join('') +
    (opcoes.semAdicionar ? '' : `<button class="btn-neutro" data-jadd="${opcoes.fabrica}" data-caminho="${caminho}">+ Adicionar</button>`);
}
function editorFotosBloco(bi, bloco) {
  const cam = `conteudo.blocos.${bi}.fotos`;
  const linhas = (bloco.fotos || []).map((f, fi) => `<div class="foto-linha">
    <img src="${escHTML(f.src)}" alt="">
    <div class="foto-linha-campos">
      <input type="text" data-jfoto="src" data-caminho="${cam}.${fi}.src" value="${escHTML(f.src)}" aria-label="Endereço da foto">
      <input type="text" data-jfoto="alt" data-caminho="${cam}.${fi}.alt" value="${escHTML(f.alt || '')}" placeholder="Texto alternativo" aria-label="Texto alternativo da foto">
    </div>
    <span class="foto-linha-ops"><button class="btn-neutro mini" data-jop="subir" data-caminho="${cam}" data-i="${fi}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="${cam}" data-i="${fi}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="${cam}" data-i="${fi}">✕</button></span>
  </div>`).join('');
  return `${linhas}
  <label class="campo"><span>Adicionar várias fotos (um endereço por linha)</span><textarea id="lote-${bi}" rows="3" placeholder="fotografia/retrato/22.jpg"></textarea></label>
  <button class="btn-neutro" data-jlote="${bi}">Adicionar fotos em lote</button>
  <small class="dica" style="display:block;margin-top:.5rem">Endereços relativos à raiz do site, como estão no ar (ex.: fotografia/retrato/22.jpg). O enquadramento fino por foto destas galerias fica para a Fase 3 (banco de mídia).</small>`;
}
const ROTULOS_BLOCO = { grade: 'Grade de fotos', galeria: 'Galeria', justa: 'Par justo', carrossel: 'Carrossel', mergulhe: 'Mergulhe (convite + fotos)', manifesto: 'Manifesto', fecho: 'Fecho', hero: 'Foto de abertura', citacaoFoto: 'Citação', html: 'Trecho preservado' };

function htmlConteudoJonas() {
  const e = estado(), c = e.conteudo || {};
  switch (secaoAtual) {
    case 'pagina': {
      const checks = checklistPaginaJonas(e).map(i => `<div class="check ${i.ok ? 'ok' : 'aviso'}"><span>${i.ok ? '✅' : '⚠️'}</span><span>${i.rotulo}${i.ok ? '' : `<br><small class="check-dica">${i.dica}</small>`}</span></div>`).join('');
      return grupo('Página — descoberta e compartilhamento',
        `<p class="meta" style="margin-bottom:.75rem">${escHTML(rotuloFormato(e.pagina.formato))} · endereço no ar: <strong>${escHTML(e.pagina.url || '')}</strong> · arquivo: ${escHTML(e.pagina.caminho)} (repositório ${escHTML(e.pagina.dono || '')}/${escHTML(e.pagina.repo || '')})</p>` +
        campo('cabeca.tituloAba', 'Título da aba') +
        campo('cabeca.ogTitulo', 'Título de compartilhamento (vazio = o da aba)') +
        campo('cabeca.descricao', 'Descrição (meta)', 'textarea') +
        campo('cabeca.ogImagem', 'Imagem de compartilhamento (URL)') +
        campo('cabeca.ogUrl', 'Endereço canônico (og:url)') +
        campo('cabeca.temaCor', 'Cor do tema (theme-color)') +
        (e.pagina.formato === 'redirecionamento' ? `<small class="dica" style="display:block;margin-top:.5rem">Esta página é hoje um redirecionamento para a Psicoterapia — a frente Psicologia foi reunida a ela em 2026-12-21. Os capítulos antigos estão guardados fora do ar; aqui só os metadados se editam.</small>` : '') +
        (e.pagina.formato === 'preservada' ? `<small class="dica" style="display:block;margin-top:.5rem">Página preservada como está no ar (experimento WebGL “Lente”): o corpo é mantido integral e só os metadados acima são editáveis.</small>` : '') +
        `<div style="margin-top:1rem">${checks}</div>`);
    }
    case 'globais':
      return grupo('Elementos globais',
        `<p>Menu, cabeçalho, rodapé, transições entre frentes e as categorias da Fotografia vivem num documento só: editou aqui, vale para <strong>todas</strong> as suas páginas ao regenerar.</p>
         <p style="margin-top:.75rem"><button class="btn-laranja" data-abrir-globais>Editar elementos globais</button></p>
         <small class="dica" style="display:block;margin-top:.5rem">Frentes do menu hoje: ${globais.menu.frentes.map(f => escHTML(f.rotulo)).join(' · ')}. Transições: ${globais.transicoes.ativa ? 'ligadas' : 'desligadas'} (${globais.transicoes.duracaoMs} ms).</small>`);
    case 'tunel': {
      const t = c.tunel;
      return grupo('Túnel — a abertura',
        campo('conteudo.tunel.fraseHTML', 'Frase do túnel (aceita <em> para itálico)', 'textarea') +
        campo('conteudo.tunel.fundoFrase', 'Frase do fundo (fim do túnel)') +
        campo('conteudo.tunel.dica', 'Dica de rolagem') +
        campo('conteudo.tunel.local', 'Local (canto da abertura)') +
        `<small class="dica" style="display:block;margin:.5rem 0">${escHTML(t.nota || '')}</small>`) +
        grupo('Casos do túnel', editorLista('conteudo.tunel.casos', t.casos, (caso, i, cam) =>
          campo(`${cam}.num`, 'Número (ex.: 01 / 04)') +
          campo(`${cam}.meta.0`, 'Meta 1 (ano)') + campo(`${cam}.meta.1`, 'Meta 2 (tipo)') + campo(`${cam}.meta.2`, 'Meta 3 (local)') +
          campo(`${cam}.cliente`, 'Título do caso') +
          campo(`${cam}.resumo`, 'Resumo', 'textarea') +
          campo(`${cam}.foto`, 'Foto (endereço)') + campo(`${cam}.alt`, 'Foto (texto alternativo)') +
          campo(`${cam}.botao`, 'Botão do caso (texto, vazio = sem botão)'),
          { fabrica: 'caso', rotulo: (caso, i) => 'Caso ' + (i + 1) + (caso.cliente ? ' — ' + escHTML(caso.cliente) : '') }));
    }
    case 'estudio':
      return grupo('O estúdio (sobre)',
        campo('conteudo.estudioHTML', 'Seção inteira (HTML preservado)', 'textarea', { dica: 'Esta seção guarda links e marcação próprios do site; é editável como HTML para a migração não perder nada. Mexa com o mesmo cuidado de um texto com links.' }));
    case 'metodo':
      return grupo('Como eu trabalho',
        campo('conteudo.metodo.titulo', 'Título da seção') +
        editorLista('conteudo.metodo.quadros', c.metodo.quadros, (q, i, cam) =>
          campo(`${cam}.foto`, 'Foto do quadro (endereço)') + campo(`${cam}.alt`, 'Texto alternativo') + campo(`${cam}.href`, 'Link do quadro'),
          { fabrica: 'cartao', rotulo: (q, i) => 'Quadro ' + (i + 1), semAdicionar: true }) +
        `<p style="margin:.75rem 0 .25rem"><strong>Etapas</strong></p>` +
        editorLista('conteudo.metodo.etapas', c.metodo.etapas, (et, i, cam) =>
          campo(`${cam}.nome`, 'Nome da etapa') + campo(`${cam}.frase`, 'Frase'),
          { fabrica: 'cartao', rotulo: (et, i) => 'Etapa ' + (i + 1), semAdicionar: true }));
    case 'indice':
      return grupo('Índice de trabalhos',
        `<small class="dica" style="display:block;margin-bottom:.5rem">${escHTML(c.indice.notaConta || '')}</small>` +
        campo('conteudo.indice.conta.visiveis', 'Contador — visíveis (número exibido)', 'numero') +
        campo('conteudo.indice.conta.total', 'Contador — total (número exibido)', 'numero') +
        editorLista('conteudo.indice.itens', c.indice.itens, (it, i, cam) =>
          campo(`${cam}.ano`, 'Ano') + campo(`${cam}.nome`, 'Nome') +
          campo(`${cam}.frente`, 'Frente') + campo(`${cam}.cidade`, 'Cidade') +
          campo(`${cam}.cat`, 'Categoria do filtro (data-cat)') +
          campo(`${cam}.foto`, 'Miniatura (endereço, vazio = sem foto)') +
          campo(`${cam}.descricaoHTML`, 'Descrição (aceita links em HTML)', 'textarea'),
          { fabrica: 'indice-item', rotulo: (it, i) => (i + 1) + ' — ' + escHTML(it.nome || 'sem nome') }));
    case 'contato':
      return grupo('Contato',
        campo('conteudo.contato.citacaoHTML', 'Citação do contato (HTML da figura)', 'textarea') +
        `<p style="margin:.5rem 0 .25rem"><strong>Fotos flutuantes do céu do contato</strong></p>` +
        editorLista('conteudo.contato.fotosFlutuantes', c.contato.fotosFlutuantes, (f, i, cam) =>
          campo(`${cam}.src`, 'Foto (endereço)') + campo(`${cam}.alt`, 'Texto alternativo') + campo(`${cam}.classe`, 'Classe (posição no céu)'),
          { fabrica: 'foto-flutuante', rotulo: (f, i) => 'Foto ' + (i + 1) }) +
        `<small class="dica" style="display:block;margin-top:.5rem">O rodapé desta página é o global — edite em Elementos globais.</small>`);
    case 'hero': {
      const h = c.hero;
      return grupo('Abertura da campanha',
        `<div class="prot-box">Página de campanha: o WhatsApp, o valor do FAQ e a tag do Ads moram na seção <strong>Campos protegidos</strong> — confira lá antes de qualquer mudança.</div>` +
        campo('conteudo.hero.rotulo', 'Rótulo (públicos, separados por ·)') +
        campo('conteudo.hero.titulo', 'Título') +
        campo('conteudo.hero.texto', 'Texto de abertura', 'textarea') +
        campo('conteudo.hero.valorExibido', 'Valor exibido na abertura') +
        campo('conteudo.hero.foto.src', 'Foto (endereço)') +
        campo('conteudo.hero.foto.alt', 'Foto (texto alternativo)'));
    }
    case 'protegido': {
      return grupo('Campos protegidos — não mexer sem conferir',
        `<div class="prot-box"><strong>Estes campos sustentam a campanha.</strong> O WhatsApp recebe os contatos, o valor do FAQ é o preço público e a tag mede a conversão do Google Ads. Mudou um deles, confira o efeito fora do Studio (número ativo, anúncio, conta do Ads) antes de publicar.</div>` +
        campo('conteudo.protegido.whatsapp', 'WhatsApp da campanha (com DDI, só números)') +
        campo('conteudo.protegido.mensagemWhats', 'Mensagem inicial do WhatsApp', 'textarea') +
        campo('conteudo.protegido.valorFaq', 'Valor no FAQ (1ª resposta)') +
        campo('conteudo.protegido.valorFaqComplemento', 'Complemento do valor no FAQ') +
        campo('conteudo.protegido.adsId', 'Google Ads — ID da conta') +
        campo('conteudo.protegido.adsRotulo', 'Google Ads — rótulo da conversão') +
        `<small class="dica" style="display:block;margin-top:.5rem">A 1ª pergunta do FAQ é montada a partir do valor protegido — editar aqui atualiza o FAQ junto.</small>`);
    }
    case 'faq':
      return grupo('Perguntas frequentes',
        campo('conteudo.faqTitulo', 'Título da seção') +
        `<small class="dica" style="display:block;margin-bottom:.5rem">A resposta da pergunta 1 (o valor) vem dos Campos protegidos e não se edita aqui — é de propósito.</small>` +
        editorLista('conteudo.faq', c.faq, (it, i, cam) =>
          campo(`${cam}.p`, 'Pergunta') + (i === 0
            ? `<label class="campo"><span>Resposta</span><input type="text" value="${escHTML(c.protegido.valorFaq + ' ' + c.protegido.valorFaqComplemento)}" disabled></label>`
            : campo(`${cam}.r`, 'Resposta', 'textarea')),
          { fabrica: 'faq-item', rotulo: (it, i) => 'Pergunta ' + (i + 1) }));
    case 'valor':
      return grupo('Pacotes e valor',
        campo('conteudo.valor.titulo', 'Título da seção') +
        campo('conteudo.valor.texto', 'Texto', 'textarea') +
        editorLista('conteudo.valor.planos', c.valor.planos, (p, i, cam) =>
          campo(`${cam}.nome`, 'Nome do plano') + campo(`${cam}.valor`, 'Valor') + campo(`${cam}.detalhe`, 'Detalhe (por sessão)'),
          { fabrica: 'plano', rotulo: (p, i) => 'Plano ' + (i + 1), semAdicionar: true }) +
        campo('conteudo.valor.selo', 'Selo (ex.: o que os pacotes garantem)', 'textarea'));
    case 'secoes': {
      const pq = c.paraQuem, cf = c.comoFunciona, pil = c.pilares, esp = c.espaco, sb = c.sobre, aj = c.ajuda;
      return grupo('Para quem é',
          campo('conteudo.paraQuem.titulo', 'Título da seção') + campo('conteudo.paraQuem.intro', 'Introdução', 'textarea') +
          editorLista('conteudo.paraQuem.cartoes', pq.cartoes, (it, i, cam) =>
            campo(`${cam}.frase`, 'Frase de abertura') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
            { fabrica: 'cartao', rotulo: (it, i) => 'Cartão ' + (i + 1), semAdicionar: true }) +
          campo('conteudo.paraQuem.notaFinal', 'Nota final da seção', 'textarea')) +
        grupo('Citação', campo('conteudo.citacao.frase', 'Frase', 'textarea') + campo('conteudo.citacao.autoria', 'Autoria')) +
        grupo('Como funciona',
          campo('conteudo.comoFunciona.titulo', 'Título da seção') +
          editorLista('conteudo.comoFunciona.passos', cf.passos, (p, i, cam) =>
            campo(`${cam}.num`, 'Número') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
            { fabrica: 'passo', rotulo: (p, i) => 'Passo ' + (i + 1), semAdicionar: true })) +
        grupo('Psicanálise', campo('conteudo.psicanalise.titulo', 'Título da seção') + campo('conteudo.psicanalise.texto', 'Texto', 'textarea')) +
        grupo('Pilares',
          campo('conteudo.pilares.titulo', 'Título da seção') +
          editorLista('conteudo.pilares.itens', pil.itens, (it, i, cam) =>
            campo(`${cam}.num`, 'Numeral') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
            { fabrica: 'cartao', rotulo: (it, i) => 'Pilar ' + (i + 1), semAdicionar: true })) +
        grupo('O espaço',
          campo('conteudo.espaco.titulo', 'Título da seção') + campo('conteudo.espaco.texto', 'Texto', 'textarea') +
          campo('conteudo.espaco.fotos.0.src', 'Foto 1 (endereço)') + campo('conteudo.espaco.fotos.0.alt', 'Foto 1 (texto alternativo)') +
          campo('conteudo.espaco.fotos.1.src', 'Foto 2 (endereço)') + campo('conteudo.espaco.fotos.1.alt', 'Foto 2 (texto alternativo)') +
          campo('conteudo.espaco.endereco', 'Linha do endereço')) +
        grupo('Sobre',
          campo('conteudo.sobre.titulo', 'Título da seção') +
          (sb.paragrafos || []).map((p, i) => campo(`conteudo.sobre.paragrafos.${i}`, 'Parágrafo ' + (i + 1), 'textarea')).join('') +
          `<button class="btn-neutro" data-jadd="paragrafo" data-caminho="conteudo.sobre.paragrafos">+ Adicionar parágrafo</button>` +
          campo('conteudo.sobre.botao', 'Texto do botão') +
          campo('conteudo.sobre.foto.src', 'Foto (endereço)') + campo('conteudo.sobre.foto.alt', 'Foto (texto alternativo)')) +
        grupo('Ajuda',
          campo('conteudo.ajuda.titulo', 'Título da seção') +
          editorLista('conteudo.ajuda.cartoes', aj.cartoes, (it, i, cam) =>
            campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
            { fabrica: 'cartao', rotulo: (it, i) => 'Cartão ' + (i + 1), semAdicionar: true })) +
        grupo('Convite e rodapé próprio',
          campo('conteudo.convite.titulo', 'Título do convite') + campo('conteudo.convite.texto', 'Texto do convite', 'textarea') +
          campo('conteudo.rodapeHTML', 'Rodapé da campanha (HTML)', 'textarea', { dica: 'Esta página tem rodapé próprio (não usa o global).' }) +
          campo('conteudo.botaoFixo', 'Texto do botão fixo de WhatsApp')) +
        grupo('Bastidores da página',
          campo('conteudo.cssInline', 'CSS embutido da página', 'textarea', { dica: 'A Psicoterapia é autossuficiente: o CSS mora na própria página. Mexer aqui muda o visual inteiro dela.' }) +
          campo('conteudo.adsHTML', 'HTML da tag do Ads (cabeça)', 'textarea', { dica: 'Os códigos {{ADS_ID}} e {{ROTULO_CONVERSAO}} são preenchidos a partir dos Campos protegidos.' }));
    }
  }
  return htmlConteudoJonas2();
}

function htmlConteudoJonas2() {
  const e = estado(), c = e.conteudo || {};
  switch (secaoAtual) {
    case 'conteudo': { // galeria
      const blocosHTML = (c.blocos || []).map((b, bi) => {
        const cam = `conteudo.blocos.${bi}`;
        let corpo = '';
        if (b.tipo === 'manifesto' || b.tipo === 'fecho') {
          corpo = campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea');
        } else if (b.tipo === 'citacaoFoto') {
          corpo = campo(`${cam}.frase`, 'Frase', 'textarea') + campo(`${cam}.autoria`, 'Autoria');
        } else if (b.tipo === 'html') {
          corpo = campo(`${cam}.html`, 'Trecho (HTML preservado)', 'textarea');
        } else if (b.tipo === 'mergulhe') {
          corpo = campo(`${cam}.convite`, 'Convite') + campo(`${cam}.texto`, 'Texto', 'textarea') + editorFotosBloco(bi, b);
        } else if (b.tipo === 'carrossel') {
          corpo = campo(`${cam}.grupo`, 'Grupo (data-grupo)') + editorFotosBloco(bi, b);
        } else {
          corpo = editorFotosBloco(bi, b);
        }
        return `<div class="faq-item-ed"><div class="topo"><strong>${bi + 1} · ${ROTULOS_BLOCO[b.tipo] || b.tipo}${b.rotulo ? ' — ' + escHTML(b.rotulo) : ''}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="conteudo.blocos" data-i="${bi}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="conteudo.blocos" data-i="${bi}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="conteudo.blocos" data-i="${bi}">Remover</button></span></div>${corpo}</div>`;
      }).join('');
      return grupo('Galeria — blocos e fotos',
        campo('conteudo.titulo', 'Título da página') +
        blocosHTML +
        `<button class="btn-neutro" data-jadd="bloco-grade" data-caminho="conteudo.blocos">+ Adicionar bloco de grade</button>
         <small class="dica" style="display:block;margin-top:.5rem">Gestão em lote: cole vários endereços de foto de uma vez em qualquer bloco. Reordenar é pelos botões ↑ ↓ de cada foto e de cada bloco.</small>`);
    }
    case 'marcos':
      return grupo('Linha do tempo',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        editorLista('conteudo.marcos', c.marcos, (m, i, cam) =>
          campo(`${cam}.ano`, 'Ano/período') + campo(`${cam}.titulo`, 'Título') +
          campo(`${cam}.textoHTML`, 'Texto (aceita links em HTML)', 'textarea') +
          campo(`${cam}.foto.src`, 'Foto (endereço)') + campo(`${cam}.foto.alt`, 'Foto (texto alternativo)'),
          { fabrica: 'marco', rotulo: (m, i) => escHTML(m.ano || 'Marco ' + (i + 1)) }));
    case 'apoio':
      return grupo('Textos de apoio',
        campo('conteudo.apoio.titulo', 'Título do bloco de apoio') +
        editorLista('conteudo.apoio.itens', c.apoio.itens, (m, i, cam) =>
          campo(`${cam}.periodo`, 'Período') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'marcador', rotulo: (m, i) => escHTML(m.periodo || 'Item ' + (i + 1)) }));
    case 'atos':
      return grupo('Os dois atos',
        campo('conteudo.titulo', 'Título da página') +
        editorLista('conteudo.atos', c.atos, (a, i, cam) =>
          campo(`${cam}.rotulo`, 'Rótulo (Ato I / Ato II)') + campo(`${cam}.titulo`, 'Título') +
          (a.textosHTML || []).map((t, ti) => campo(`${cam}.textosHTML.${ti}`, 'Texto ' + (ti + 1) + ' (HTML)', 'textarea')).join('') +
          `<button class="btn-neutro" data-jadd="paragrafo" data-caminho="${cam}.textosHTML">+ Adicionar texto</button>` +
          campo(`${cam}.foto.src`, 'Foto principal (endereço)') + campo(`${cam}.foto.alt`, 'Foto principal (texto alternativo)'),
          { fabrica: 'ato', rotulo: (a, i) => escHTML(a.rotulo || 'Ato ' + (i + 1)), semAdicionar: true }));
    case 'paineis':
      return grupo('Os três painéis',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        editorLista('conteudo.paineis', c.paineis, (p, i, cam) =>
          campo(`${cam}.periodo`, 'Período') + campo(`${cam}.titulo`, 'Título') +
          campo(`${cam}.textoHTML`, 'Texto (HTML)', 'textarea') +
          campo(`${cam}.botao.rotulo`, 'Botão — rótulo') + campo(`${cam}.botao.href`, 'Botão — endereço') +
          campo(`${cam}.foto.src`, 'Foto (endereço)') + campo(`${cam}.foto.alt`, 'Foto (texto alternativo)'),
          { fabrica: 'painel', rotulo: (p, i) => escHTML(p.titulo || 'Painel ' + (i + 1)), semAdicionar: true }));
    case 'capitulos':
      return grupo('Capítulos',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        campo('conteudo.destino', 'Destino (endereço da newsletter)') +
        editorLista('conteudo.capitulos', c.capitulos, (cp, i, cam) =>
          campo(`${cam}.periodo`, 'Período') + campo(`${cam}.titulo`, 'Título') +
          campo(`${cam}.textoHTML`, 'Texto (HTML)', 'textarea') +
          campo(`${cam}.foto.src`, 'Foto (endereço)') + campo(`${cam}.foto.alt`, 'Foto (texto alternativo)'),
          { fabrica: 'capitulo', rotulo: (cp, i) => escHTML(cp.titulo || 'Capítulo ' + (i + 1)) }));
    case 'perfil':
      return grupo('Perfil',
        fotoCampo('capa', 'Foto de capa') +
        fotoCampo('retrato', 'Foto de perfil (circular)') +
        `<small class="dica" style="display:block;margin:.5rem 0">A foto de perfil é circular na página: use o Enquadrar para escolher o ponto focal — ele vale no ar ao regenerar.</small>` +
        campo('conteudo.nome', 'Nome') +
        campo('conteudo.sub', 'Linha sob o nome') +
        campo('conteudo.cred', 'Créditos (linha pequena)'));
    case 'botoes':
      return grupo('Botões da página de links',
        editorLista('conteudo.botoes', c.botoes, (b, i, cam) =>
          campo(`${cam}.rotulo`, 'Rótulo') + campo(`${cam}.via`, 'Via (ex.: WhatsApp, Site)') +
          campo(`${cam}.href`, 'Endereço (href)') +
          `<label class="campo"><span>Destaque (botão cheio)</span><select data-campo="${cam}.destaque"><option value="false" ${!b.destaque ? 'selected' : ''}>Não</option><option value="true" ${b.destaque ? 'selected' : ''}>Sim</option></select></label>` +
          campo(`${cam}.iconeSVG`, 'Ícone (SVG)', 'textarea'),
          { fabrica: 'botao-link', rotulo: (b, i) => escHTML(b.rotulo || 'Botão ' + (i + 1)) }));
  }
  return '';
}

function htmlDesignJonas() {
  return grupo('Design das suas páginas',
    `<p>O visual das páginas do jonasaraujo.com mora no CSS do próprio site (pacotes em assets/), não nos modelos de cliente. O que é global e editável aqui são os <strong>elementos globais</strong> e as <strong>transições entre frentes</strong>.</p>
     <p style="margin-top:.75rem"><button class="btn-laranja" data-abrir-globais>Editar elementos globais</button></p>
     <small class="dica" style="display:block;margin-top:.5rem">Transições: ${globais.transicoes.ativa ? 'ligadas' : 'desligadas'} · ${globais.transicoes.duracaoMs} ms. O parâmetro fica guardado e emitido nas páginas geradas; o efeito de entrada atual mora no CSS de cada página (divergência conhecida da migração, registrada no Inventário).</small>`);
}
function htmlAjustesJonas() {
  return grupo('Seus ajustes',
    `<p>Os “Seus ajustes” (cores e forma livres por site) são dos modelos de cliente. Nas suas páginas, o equivalente é o CSS do próprio site — fora do alcance desta fase. Nada aqui muda a página aberta.</p>`);
}

function ligarEventosJonas() {
  const corpo = $('#painel-corpo');
  corpo.querySelectorAll('.grupo > .cab').forEach(cab => cab.onclick = () => {
    const c = cab.nextElementSibling; c.style.display = c.style.display === 'none' ? '' : 'none';
    cab.setAttribute('aria-expanded', c.style.display === 'none' ? 'false' : 'true');
  });
  corpo.querySelectorAll('[data-campo]').forEach(el => {
    el.addEventListener('input', () => {
      let v = el.value;
      if (el.type === 'number') v = v === '' ? null : Number(v);
      if (el.dataset.campo.endsWith('.destaque')) v = v === 'true';
      mudou(el.dataset.campo, v);
    });
  });
  corpo.querySelectorAll('[data-jop]').forEach(b => b.onclick = () => opEmLista(b.dataset.caminho, b.dataset.jop, Number(b.dataset.i)));
  corpo.querySelectorAll('[data-jadd]').forEach(b => b.onclick = () => {
    const fab = J_NOVOS[b.dataset.jadd]; if (!fab) return;
    const arr = [...(lerCaminho(estado(), b.dataset.caminho) || []), fab()];
    mudou(b.dataset.caminho, arr); renderPainelLateral();
  });
  corpo.querySelectorAll('[data-jfoto]').forEach(el => el.addEventListener('change', () => mudou(el.dataset.caminho, el.value)));
  corpo.querySelectorAll('[data-jlote]').forEach(b => b.onclick = () => {
    const bi = Number(b.dataset.jlote);
    const ta = corpo.querySelector('#lote-' + bi);
    const linhas = (ta.value || '').split('\n').map(s => s.trim()).filter(Boolean);
    if (!linhas.length) { toast('Cole ao menos um endereço de foto.'); return; }
    const cam = `conteudo.blocos.${bi}.fotos`;
    const arr = [...(lerCaminho(estado(), cam) || []), ...linhas.map(src => ({ src, alt: '' }))];
    mudou(cam, arr); renderPainelLateral();
    toast(linhas.length + ' foto(s) adicionada(s) ao bloco.');
  });
  corpo.querySelectorAll('[data-abrir-globais]').forEach(b => b.onclick = () => abrirGlobais());
  corpo.querySelectorAll('[data-foto]').forEach(bloco => {
    const slot = bloco.dataset.foto;
    bloco.querySelector('[data-foto-acao="trocar"]').onclick = () => trocarFoto(slot);
    bloco.querySelector('[data-foto-acao="enquadrar"]').onclick = () => abrirCrop(slot);
    bloco.querySelector('[data-foto-acao="pb"]').onclick = () => { mudou(`fotos.${slot}.pb`, !estado().fotos[slot].pb); renderPainelLateral(); };
  });
}

// ————————————————— Elementos globais (modal) —————————————————
function gcampo(caminho, rotulo, tipo = 'text') {
  const v = lerCaminho(globais, caminho);
  const id = 'g-' + caminho.replace(/\./g, '-');
  if (tipo === 'textarea') return `<label class="campo"><span>${rotulo}</span><textarea data-gcampo="${caminho}" id="${id}">${v ?? ''}</textarea></label>`;
  if (tipo === 'numero') return `<label class="campo"><span>${rotulo}</span><input type="number" data-gcampo="${caminho}" id="${id}" value="${v ?? ''}"></label>`;
  return `<label class="campo"><span>${rotulo}</span><input type="text" data-gcampo="${caminho}" id="${id}" value="${String(v ?? '').replace(/"/g, '&quot;')}"></label>`;
}
function glista(caminho, itens, camposHTML, fabrica, rotuloFn) {
  return (itens || []).map((item, i) => `<div class="faq-item-ed"><div class="topo"><strong>${rotuloFn ? rotuloFn(item, i) : 'Item ' + (i + 1)}</strong><span><button class="btn-neutro mini" data-gop="subir" data-caminho="${caminho}" data-i="${i}">↑</button> <button class="btn-neutro mini" data-gop="descer" data-caminho="${caminho}" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-gop="remover" data-caminho="${caminho}" data-i="${i}">Remover</button></span></div>${camposHTML(item, i, `${caminho}.${i}`)}</div>`).join('') +
    `<button class="btn-neutro" data-gadd="${fabrica}" data-caminho="${caminho}">+ Adicionar</button>`;
}
function gcampoEm(caminho, rotulo) {
  const v = lerCaminho(globais, caminho);
  return `<label class="campo"><span>${rotulo}</span><input type="text" data-gcampo="${caminho}" value="${String(v ?? '').replace(/"/g, '&quot;')}"></label>`;
}
function abrirGlobais() {
  const g = globais;
  abrirModal('Elementos globais — todas as suas páginas', `
    <p style="margin-bottom:.75rem">Editou aqui, vale para <strong>todas</strong> as páginas do jonasaraujo.com ao regenerar. Salva neste aparelho na hora e sincroniza pelo intermediário.</p>
    <p style="margin:.75rem 0 .25rem"><strong>Menu — antes das frentes</strong></p>
    ${glista('menu.antes', g.menu.antes, (it, i, cam) => gcampoEm(`${cam}.rotulo`, 'Rótulo') + gcampoEm(`${cam}.ancora`, 'Âncora (sem #)'), 'menu-ancora', (it, i) => escHTML(it.rotulo || 'Item ' + (i + 1)))}
    <p style="margin:.75rem 0 .25rem"><strong>Menu — frentes (Portfólio)</strong></p>
    ${glista('menu.frentes', g.menu.frentes, (it, i, cam) => gcampoEm(`${cam}.rotulo`, 'Rótulo') + gcampoEm(`${cam}.caminho`, 'Caminho (ex.: psicoterapia)'), 'menu-frente', (it, i) => escHTML(it.rotulo || 'Frente ' + (i + 1)))}
    <p style="margin:.75rem 0 .25rem"><strong>Menu — depois das frentes</strong></p>
    ${glista('menu.depois', g.menu.depois, (it, i, cam) => gcampoEm(`${cam}.rotulo`, 'Rótulo') + gcampoEm(`${cam}.ancora`, 'Âncora (sem #)'), 'menu-ancora', (it, i) => escHTML(it.rotulo || 'Item ' + (i + 1)))}
    ${gcampo('menu.rotuloBotao', 'Rótulo do botão do menu')}
    ${gcampo('menu.rotuloPortfolio', 'Rótulo do grupo de frentes')}
    <p style="margin:1rem 0 .25rem"><strong>Categorias da Fotografia</strong> (barra própria das páginas de fotografia)</p>
    ${glista('categoriasFoto', g.categoriasFoto, (it, i, cam) => gcampoEm(`${cam}.rotulo`, 'Rótulo') + gcampoEm(`${cam}.slug`, 'Slug (ex.: retrato)'), 'categoria-foto', (it, i) => escHTML(it.rotulo || 'Categoria ' + (i + 1)))}
    <p style="margin:1rem 0 .25rem"><strong>Rodapé</strong></p>
    ${gcampo('rodape.convite', 'Convite (frase do rodapé)')}
    ${gcampo('rodape.whatsRotulo', 'Botão do rodapé — rótulo')}
    ${gcampo('rodape.whatsHref', 'Botão do rodapé — endereço (WhatsApp)')}
    ${gcampo('rodape.emailRotulo', 'E-mail exibido')}
    ${gcampo('rodape.emailHref', 'E-mail — endereço (mailto:)')}
    ${gcampo('rodape.endereco', 'Endereço (linha do rodapé)')}
    ${gcampo('rodape.curriculoRotulo', 'Currículo — rótulo')}
    ${gcampo('rodape.curriculoHref', 'Currículo — endereço')}
    <p style="margin:.75rem 0 .25rem"><strong>Redes do rodapé</strong></p>
    ${glista('rodape.redes', g.rodape.redes, (it, i, cam) => gcampoEm(`${cam}.rotulo`, 'Rótulo') + gcampoEm(`${cam}.href`, 'Endereço'), 'rede', (it, i) => escHTML(it.rotulo || 'Rede ' + (i + 1)))}
    <p style="margin:1rem 0 .25rem"><strong>Transições entre frentes</strong> (parâmetro global único)</p>
    <label class="campo"><span>Transições ativas</span><select data-gcampo="transicoes.ativa"><option value="true" ${g.transicoes.ativa ? 'selected' : ''}>Ligadas</option><option value="false" ${!g.transicoes.ativa ? 'selected' : ''}>Desligadas</option></select></label>
    ${gcampo('transicoes.duracaoMs', 'Duração (ms)', 'numero')}
    <small class="dica" style="display:block">${escHTML(g.transicoes.nota || '')}</small>`,
    [{ rotulo: 'Fechar', primario: true }]);
  document.querySelectorAll('[data-gcampo]').forEach(el => {
    el.addEventListener('change', () => {
      let v = el.value;
      if (el.type === 'number') v = v === '' ? null : Number(v);
      if (el.dataset.gcampo === 'transicoes.ativa') v = v === 'true';
      gravarCaminho(globais, el.dataset.gcampo, v);
      salvarGlobais();
    });
  });
  document.querySelectorAll('[data-gop]').forEach(b => b.onclick = () => opEmLista(b.dataset.caminho, b.dataset.gop, Number(b.dataset.i), globais));
  document.querySelectorAll('[data-gadd]').forEach(b => b.onclick = () => {
    const fab = J_NOVOS[b.dataset.gadd]; if (!fab) return;
    const arr = [...(lerCaminho(globais, b.dataset.caminho) || []), fab()];
    gravarCaminho(globais, b.dataset.caminho, arr);
    salvarGlobais(); fecharModal(); abrirGlobais();
  });
}

// ————————————————— Publicar página do Jonas: DESENHO, sem ativar —————————————————
// O caminho de publicação das páginas dele é diferente do de
// cliente: um repositório só (o dele), várias páginas, caminho
// dentro do repo. O intermediário já sabe fazer (tipo
// 'publicar-pagina' na versão nova) e o cliente já tem a função
// (publicarPaginaJonas em intermediario.js) — mas o botão fica
// DESABILITADO de propósito: publicar página dele só com a ordem
// expressa dele, caso a caso. Nada aqui publica.
function abrirPublicarJonas() {
  const e = estado();
  const itens = checklistPaginaJonas(e);
  const caminhoEstado = e.pagina.caminho.replace(/\.html$/, '.estado.json');
  abrirModal('Publicar página sua — desenho pronto, sem ativar', `
    <div style="background:var(--superficie2);border:1px solid var(--destaque);border-radius:12px;padding:1rem;margin-bottom:1rem">
      <small style="letter-spacing:.14em;color:var(--suave)">VOCÊ PUBLICARIA</small>
      <p style="font-size:1.25rem;font-weight:800;margin:.2rem 0">${escHTML(nomePaginaJonas(e))}</p>
      <p style="color:var(--suave)">${escHTML(e.pagina.url || '')} · repositório ${escHTML(e.pagina.dono)}/${escHTML(e.pagina.repo)}</p>
    </div>
    <p style="margin-bottom:.75rem">Como funcionaria: o Studio gera a página a partir deste estado e o intermediário faz <strong>dois commits</strong> no seu repositório — <strong>${escHTML(e.pagina.caminho)}</strong> (a página) e <strong>${escHTML(caminhoEstado)}</strong> (o estado, ao lado dela, como espelho). O GitHub Pages serve a página nova em ~1–2 min.</p>
    ${itens.map(i => `<div class="check ${i.ok ? 'ok' : 'aviso'}"><span>${i.ok ? '✅' : '⚠️'}</span><span>${i.rotulo}${i.ok ? '' : `<br><small class="check-dica">${i.dica}</small>`}</span></div>`).join('')}
    <p class="pub-avisos" style="margin-top:.75rem">O botão de confirmar está <strong>desabilitado de propósito</strong>: ativar a publicação das suas páginas exige a sua ordem expressa, caso a caso — e a versão nova do intermediário publicada por você (a que traz o tipo “publicar-pagina”). Até lá, editar aqui não toca em nada no ar.</p>`,
    [{ rotulo: 'Entendi' }, {
      rotulo: 'Publicar esta página', primario: true, desabilitado: true
    }]);
}
function abrirPublicarQualquer() {
  if (atual && ehJonas(estado())) abrirPublicarJonas();
  else abrirPublicar();
}

$('#btn-globais')?.addEventListener('click', () => abrirGlobais());

// ————————————————— Início —————————————————
aplicarTema();
semearSeVazio();
semearJonas();
sincronizarAjustesModelos();
sincronizarGlobais();
renderPainel();
