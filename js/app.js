// Studio — aplicação (Fase 1).
// Sem IA no uso: tudo aqui é código determinístico sobre o arquivo de
// estado. A prévia é o HTML gerado pelo mesmo gerador da publicação.
import { MODELOS, modeloPorId, CLIMAS, PUBLICOS, ALTURAS_FOTO, PARADAS_BOTAO, GALERIA_MODELO } from './presets.js';
import { estadoNovo, estadoDemoBeatriz, nomeExibicao, checklistPublicacao, DOCUMENTOS_SERVICO, documentosDoEstado, midiaBancoDoEstado, estadoLivreNovo, estadoLivreJonas, blocoLivreNovo, TIPOS_BLOCO_LIVRE, PARADAS_TAMANHO_LIVRE, moverNaLista } from './estado.js';
import { gerarSiteHTML } from './gerador.js';
import { gerarPaginaLivreHTML } from './gerador-livre.js';
import { publicarSite, repoDoSite, lerSessao, buscarEstadoPublicado, buscarEstadoPublicadoCandidatos, buscarRascunhos, gravarRascunhos, buscarAjustesModelos, gravarAjustesModelos, buscarGlobais, gravarGlobais, buscarModelosDocumentos, gravarModelosDocumentos, apagarRepoSite, pingIntermediario, buscarPedidos, gravarPedidos, buscarOpcoesCliente, gravarOpcoesCliente, publicarPaginaJonas } from './intermediario.js';
import { analisarEnderecoLivre, caminhoListaLivre, caminhoBlocoLivre, caminhoListaDestinoLivre, destinoValidoLivre, moverEntreListas, analisarFileiras, arvoreDaPagina, COMPORTAMENTOS_BLOCO } from './estrutura.js';
import { destinoPublicacao, montarPublicacaoPagina, verificarProtegidosCampanha } from './publicar-jonas.js';
import { normalizarOpcoesCliente, cardapioDoModelo, estadoDoPedido, resumoEscolhas, MODOS_PUBLICOS, ROTULOS_FORMA_FOTO, ROTULOS_CANTOS, idModeloDoFormulario } from './pedidos.js';
import { tipoDeMidia, nomeDeMidia, coletarMidiasDoSite, coletarMidiasDaPaginaJonas, juntarBanco } from './midia.js';
import { gerarPaginaJonasHTML } from './gerador-jonas.js';
import { GLOBAIS_RESERVA, secoesDaPagina, nomePaginaJonas, rotuloFormato, checklistPaginaJonas, ordemCampanha } from './estado-jonas.js';
import { explicarErro, ehErroCota, erroDeSessao } from './mensagens.js';
import { aplicarCorrecoesDeAbertura } from './correcoes.js';
import { temPublicado, dataPublicacao, origemDaBase, registroRedefinido } from './redefinir.js';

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
  // Rascunho de site de cliente mudou → agenda a sincronização
  // pelo intermediário (v17), para o outro aparelho ver o mesmo.
  if (reg && reg.rascunho && !ehJonas(reg.rascunho)) agendarSyncRascunho(id);
}
function carregarRegistro(id) {
  try { return JSON.parse(localStorage.getItem(chaveSite(id))); } catch (e) { return null; }
}
function semearSeVazio() {
  if (carregarIndice()) return;
  const demo = estadoDemoBeatriz();
  salvarRegistro(demo.id, { rascunho: demo, publicado: null, historico: [], histIdx: -1 });
}

// ————————————————— Rascunhos sincronizados (v17) —————————————————
// Um documento no intermediário guarda os rascunhos de todos os
// sites de cliente; Mac e iPhone passam a ver o MESMO rascunho
// (antes cada aparelho tinha o seu e as datas divergiam — achado
// do Jonas: um dizia editado 25/12, o outro 24/12). A regra é uma
// só: vale o atualizadoEm mais novo. A implantação antiga do
// intermediário não conhece os tipos 'ler-rascunhos'/
// 'gravar-rascunhos' (versão 5): as chamadas falham em silêncio e
// o Studio segue só com o aparelho — nada quebra, nada é perdido.
let rascunhosDoc = null;       // documento remoto conhecido (ou null)
let timerSyncRascunho = null;
function agendarSyncRascunho() {
  if (!lerSessao() || !rascunhosDoc) return;
  clearTimeout(timerSyncRascunho);
  timerSyncRascunho = setTimeout(enviarRascunhos, 2500);
}
async function enviarRascunhos() {
  if (!lerSessao() || !rascunhosDoc) return;
  rascunhosDoc.sites = rascunhosDoc.sites || {};
  for (const id of carregarIndice() || []) {
    const reg = carregarRegistro(id);
    if (!reg || ehJonas(reg.rascunho)) continue;
    const localEm = reg.rascunho.atualizadoEm || '';
    const remoto = rascunhosDoc.sites[id];
    if (!remoto || (remoto.atualizadoEm || '') < localEm) {
      rascunhosDoc.sites[id] = { rascunho: reg.rascunho, atualizadoEm: localEm };
    }
  }
  try { await gravarRascunhos(rascunhosDoc); } catch (e) { /* sem rede/implantação antiga: tenta na próxima */ }
}

// Reconciliação ao abrir o Painel (v17; busca reforçada na v18):
// (1) site de cliente que consta "Não publicado" mas TEM estado no
// repositório — foi publicado por fora do app (o caso da Beatriz)
// — ganha o selo certo; (2) rascunhos: o mais novo entre aparelho
// e intermediário vence, nos dois sentidos. Roda uma vez por
// abertura do programa, em silêncio, e só repinta se algo mudou.
// v18: a busca (1) tenta os REPOS CANDIDATOS do registro (a v17
// derivava um repo só e errava a Beatriz em silêncio) e, ao achar,
// VINCULA o repo real ao registro (publicacao.repo) e grava o
// endereço público real (urlPublicada, o github.io) — o selo de
// saúde "domínio pendente" continua sendo o que é (o domínio
// próprio dela não está configurado), mas a SITUAÇÃO é Publicado.
// E o "feita" só vira verdade quando a passada TERMINA: na v17 a
// marca subia antes do laço e um erro de rede no meio impedia
// qualquer nova tentativa na mesma abertura.
let reconciliacaoFeita = false;
let reconciliacaoEmCurso = false;
async function reconciliarComIntermediario() {
  if (reconciliacaoFeita || reconciliacaoEmCurso || !lerSessao()) return;
  reconciliacaoEmCurso = true;
  let mudou = false;
  try {
    for (const id of carregarIndice() || []) {
      const reg = carregarRegistro(id);
      if (!reg || ehJonas(reg.rascunho) || regArquivado(reg) || reg.publicado) continue;
      const achado = await buscarEstadoPublicadoCandidatos(reg.rascunho);
      if (!achado) continue;
      reg.publicado = achado.estado;
      reg.rascunho.publicacao = reg.rascunho.publicacao || {};
      if (!reg.rascunho.publicacao.repo) reg.rascunho.publicacao.repo = achado.repo;
      reg.urlPublicada = 'https://clientes-jonasaraujo.github.io/' + achado.repo + '/';
      salvarRegistro(id, reg);
      mudou = true;
    }
    try {
      const r = await buscarRascunhos();
      const doc = (r && r.documento && typeof r.documento === 'object') ? r.documento : { versao: 1, sites: {} };
      doc.sites = doc.sites || {};
      rascunhosDoc = doc;
      for (const id of carregarIndice() || []) {
        const reg = carregarRegistro(id);
        if (!reg || ehJonas(reg.rascunho)) continue;
        const remoto = doc.sites[id];
        if (remoto && remoto.rascunho && (remoto.atualizadoEm || '') > (reg.rascunho.atualizadoEm || '')) {
          reg.rascunho = remoto.rascunho;
          salvarRegistro(id, reg);
          mudou = true;
        }
      }
      await enviarRascunhos();
    } catch (e) { /* implantação antiga: rascunhos ficam só no aparelho */ }
    reconciliacaoFeita = true;
  } catch (e) { /* sem rede: a próxima ida ao Painel tenta de novo */ }
  reconciliacaoEmCurso = false;
  if (mudou && !atual) renderPainel();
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

// ————————————————— Pedidos automáticos + cardápio (v20) —————————————————
// O cardápio de opções da cliente (o que ela pode escolher no
// briefing, por modelo) é um documento próprio, irmão dos ajustes
// de modelo: mora neste aparelho (localStorage) e sincroniza pelo
// intermediário (tipos ler/gravar-opcoes-cliente, documento
// opcoes-cliente.json no studio-documentos). A página do briefing
// lê o arquivo publicado direto do repositório. Implantação
// anterior à versão 6 = vale o local, em silêncio. A lógica pura
// (padrões, normalização, conversora) mora em js/pedidos.js.
const CHAVE_OPCOES_CLIENTE = 'editor-sites:opcoes-cliente';
let opcoesCliente = carregarOpcoesCliente();
let timerSyncOpcoes = null;
function carregarOpcoesCliente() {
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE_OPCOES_CLIENTE));
    if (j && j.modelos) return normalizarOpcoesCliente(j);
  } catch (e) { /* cai no padrão derivado dos presets */ }
  return normalizarOpcoesCliente(null);
}
function salvarOpcoesCliente() {
  opcoesCliente.atualizadoEm = new Date().toISOString();
  try { localStorage.setItem(CHAVE_OPCOES_CLIENTE, JSON.stringify(opcoesCliente)); } catch (e) { /* cota: vale em memória */ }
  clearTimeout(timerSyncOpcoes);
  timerSyncOpcoes = setTimeout(() => {
    if (!lerSessao()) return;
    gravarOpcoesCliente(opcoesCliente).catch(() => { /* sem rede/sessão ou intermediário antigo: fica local */ });
  }, 800);
}
function sincronizarOpcoesCliente() {
  if (!lerSessao()) return;
  buscarOpcoesCliente().then(j => {
    if (j && j.documento && j.documento.modelos &&
        (!opcoesCliente.atualizadoEm || (j.documento.atualizadoEm || '') > opcoesCliente.atualizadoEm)) {
      opcoesCliente = normalizarOpcoesCliente(j.documento);
      try { localStorage.setItem(CHAVE_OPCOES_CLIENTE, JSON.stringify(opcoesCliente)); } catch (e) { /* idem */ }
    }
  }).catch(() => { /* intermediário antigo ou sem rede: segue o local */ });
}

// Os pedidos que o briefing encaminhou (documento pedidos.json):
// o espelho local guarda as situações (novo | aprovado |
// arquivado); o intermediário é quem RECEBE (tipo receber-pedido,
// chamado pelo script do briefing). A gravação das situações é
// com RELEITURA + MESCLA por id: um pedido pode chegar entre a
// leitura e a gravação do Studio, e a mescla por união (o registro
// local manda na situação dos ids conhecidos) garante que ele
// nunca se perca numa escrita do documento inteiro.
const CHAVE_PEDIDOS = 'editor-sites:pedidos';
let pedidosDoc = carregarPedidos();
let timerSyncPedidos = null;
let syncPedidosEmCurso = false;
function carregarPedidos() {
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE_PEDIDOS));
    if (j && Array.isArray(j.pedidos)) return { versao: 1, atualizadoEm: j.atualizadoEm || null, pedidos: j.pedidos };
  } catch (e) { /* cai no vazio */ }
  return { versao: 1, atualizadoEm: null, pedidos: [] };
}
function salvarPedidosLocais() {
  pedidosDoc.atualizadoEm = new Date().toISOString();
  try { localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(pedidosDoc)); } catch (e) { /* cota: vale em memória */ }
}
function mesclarPedidos(local, remoto) {
  const porId = new Map();
  for (const p of (remoto && remoto.pedidos) || []) porId.set(p.id, p);
  for (const p of local.pedidos || []) porId.set(p.id, p); // o local manda nos ids que conhece
  return { versao: 1, atualizadoEm: new Date().toISOString(), pedidos: [...porId.values()] };
}
async function enviarPedidos() {
  if (!lerSessao() || syncPedidosEmCurso) return;
  syncPedidosEmCurso = true;
  try {
    const r = await buscarPedidos();
    const mesclado = mesclarPedidos(pedidosDoc, r && r.documento);
    pedidosDoc = mesclado;
    salvarPedidosLocais();
    await gravarPedidos(pedidosDoc);
  } catch (e) { /* intermediário antigo ou sem rede: fica local */ }
  syncPedidosEmCurso = false;
}
function agendarSyncPedidos() {
  salvarPedidosLocais();
  clearTimeout(timerSyncPedidos);
  timerSyncPedidos = setTimeout(enviarPedidos, 800);
}
async function sincronizarPedidos() {
  if (!lerSessao() || syncPedidosEmCurso) return;
  syncPedidosEmCurso = true;
  let mudou = false;
  try {
    const r = await buscarPedidos();
    if (r && r.documento && Array.isArray(r.documento.pedidos)) {
      const antes = JSON.stringify(pedidosDoc.pedidos.map(p => p.id + ':' + p.situacao));
      pedidosDoc = mesclarPedidos(pedidosDoc, r.documento);
      salvarPedidosLocais();
      mudou = JSON.stringify(pedidosDoc.pedidos.map(p => p.id + ':' + p.situacao)) !== antes;
    }
  } catch (e) { /* intermediário antigo ou sem rede: segue o local */ }
  syncPedidosEmCurso = false;
  if (mudou) { pintarPedidos(); pintarBlocosPainel(); }
}
const pedidoPorId = id => (pedidosDoc.pedidos || []).find(p => p.id === id);
const pedidosNovos = () => (pedidosDoc.pedidos || []).filter(p => p.situacao === 'novo');

// ————————————————— Fase 2: páginas do Jonas + elementos globais —————————————————
// Os estados dele têm tipo 'jonas' (esquema pagina/cabeca/conteudo) e
// convivem no mesmo índice/registros dos sites de cliente. Os
// elementos globais (menu, rodapé, transições, categorias da
// Fotografia) são UM documento à parte: mora neste aparelho e
// sincroniza pelo intermediário (tipos ler-globais/gravar-globais),
// com o mesmo padrão silencioso dos ajustes de modelo — implantação
// antiga do intermediário = vale o local, nada quebra.
const ehJonas = e => !!e && (e.tipo === 'jonas' || e.tipo === 'servico');
const ehServico = e => !!e && e.tipo === 'servico';
// Páginas do zero (v19): formato 'livre' — cliente (formato no topo
// do estado) ou página dele (pagina.formato). A árvore vive em
// secoesLivre nos dois casos.
const ehLivre = e => !!e && (e.formato === 'livre' || (e.pagina && e.pagina.formato === 'livre'));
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

// ————————————————— Fase 3, Bloco 2: modelos de documentos —————————————————
// Os modelos-mestre dos quatro documentos do serviço: UM documento
// próprio (localStorage + sincronização pelo intermediário, tipos
// ler/gravar-modelos-documentos), no mesmo padrão dos ajustes de
// modelo e dos globais — implantação antiga = vale o local, em
// silêncio. A lógica pura (campos, preenchimento, renderização A4 e
// a semente convertida dos documentos reais) mora em js/documentos.js,
// carregado sob demanda para a casca do programa continuar leve.
const CHAVE_MODELOS_DOC = 'editor-sites:modelos-documentos';
let DOCS = null;                 // o módulo js/documentos.js, quando carregado
let modelosDocumentos = null;    // { versao, atualizadoEm, modelos }
let timerSyncDocs = null;

async function carregarModuloDocumentos() {
  if (!DOCS) {
    try { DOCS = await import('./documentos.js'); }
    catch (e) { toast('Não consegui carregar o módulo de documentos.'); return null; }
  }
  if (!modelosDocumentos) {
    let salvo = null;
    try { salvo = JSON.parse(localStorage.getItem(CHAVE_MODELOS_DOC)); } catch (e) { /* semente */ }
    modelosDocumentos = DOCS.normalizarModelos(salvo);
  }
  return DOCS;
}
function salvarModelosDocumentos() {
  if (!modelosDocumentos) return;
  modelosDocumentos.atualizadoEm = new Date().toISOString();
  try { localStorage.setItem(CHAVE_MODELOS_DOC, JSON.stringify(modelosDocumentos)); } catch (e) { /* cota: vale em memória */ }
  clearTimeout(timerSyncDocs);
  timerSyncDocs = setTimeout(() => {
    if (!lerSessao()) return;
    gravarModelosDocumentos(modelosDocumentos).catch(() => { /* intermediário antigo ou sem rede: fica local */ });
  }, 800);
}
function sincronizarModelosDocumentos() {
  if (!lerSessao()) return;
  carregarModuloDocumentos().then(D => {
    if (!D) return;
    buscarModelosDocumentos().then(j => {
      if (j && j.documento && j.documento.modelos &&
          (!modelosDocumentos.atualizadoEm || (j.documento.atualizadoEm || '') > modelosDocumentos.atualizadoEm)) {
        modelosDocumentos = D.normalizarModelos(j.documento);
        try { localStorage.setItem(CHAVE_MODELOS_DOC, JSON.stringify(modelosDocumentos)); } catch (e) { /* idem */ }
      }
    }).catch(() => { /* intermediário antigo ou sem rede: segue o local */ });
  });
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

// Semeadura de sites de cliente ENTREGUES por fora do Studio (v17):
// a Raiza Cardoso foi entregue antes de o Studio existir como
// publicador — o site está no ar, mas ela não aparecia no Painel.
// O estado em estados/clientes/ foi montado a partir da página viva
// (mesma técnica da migração das páginas dele) e entra como site
// PUBLICADO/entregue. Uso interno do Painel dele — não é vitrine.
const ARQUIVOS_CLIENTES_SEMEADOS = ['raiza-cardoso'];
async function semearClientes() {
  let semeados = [];
  try { semeados = JSON.parse(localStorage.getItem('editor-sites:clientes-semeados')) || []; } catch (e) { /* lista nova */ }
  let entrou = false;
  for (const nome of ARQUIVOS_CLIENTES_SEMEADOS) {
    try {
      const est = await (await fetch('estados/clientes/' + nome + '.json')).json();
      if (!est || !est.id) continue;
      if (!semeados.includes(est.id)) {
        semeados.push(est.id);
        if (!carregarRegistro(est.id)) {
          salvarRegistro(est.id, { rascunho: clone(est), publicado: clone(est), historico: [], histIdx: -1 });
          entrou = true;
        }
      }
    } catch (e) { /* arquivo ausente neste aparelho: segue */ }
  }
  try { localStorage.setItem('editor-sites:clientes-semeados', JSON.stringify(semeados)); } catch (e) { /* idem */ }
  if (entrou && !atual) renderPainel();
}

// Semeadura das páginas do site do serviço (v17, Bloco 5): as
// páginas principais de sites.jonasaraujo.com entram como cópias
// editáveis fiéis (formato preservada, tipo 'servico'), no grupo
// próprio do Painel. A página 'ajustes' NÃO entra: ela é uma
// ferramenta viva do serviço, não uma página de conteúdo — uma
// cópia editável dela no Studio não mudaria a ferramenta no ar e
// só confundiria. Motivo registrado também no Inventário.
const ARQUIVOS_SERVICO = ['inicio', 'obrigado', 'prova'];
async function semearServico() {
  let semeados = [];
  try { semeados = JSON.parse(localStorage.getItem('editor-sites:servico-semeados')) || []; } catch (e) { /* lista nova */ }
  let entrou = false;
  for (const nome of ARQUIVOS_SERVICO) {
    try {
      const est = await (await fetch('estados/servico/' + nome + '.json')).json();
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
  try { localStorage.setItem('editor-sites:servico-semeados', JSON.stringify(semeados)); } catch (e) { /* idem */ }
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
  // Níveis que faltam nascem como objetos vazios: estados antigos
  // não têm os ramos novos (documentos, midiaBanco — Fase 3) e a
  // escrita não pode quebrar neles; a leitura normaliza o resto.
  for (let i = 0; i < partes.length - 1; i++) {
    if (alvo[partes[i]] == null || typeof alvo[partes[i]] !== 'object') alvo[partes[i]] = {};
    alvo = alvo[partes[i]];
  }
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
// ————————————————— Bloco 4 (Fase 3): arquivar de verdade —————————————————
// Arquivar NÃO apaga: o registro ganha a marca `arquivado` e sai das
// listas principais para a área Arquivados, com o rascunho intacto e
// restauração a um toque. (Antes, o botão "Arquivar" apagava o
// rascunho local sem área de arquivados nem volta — nome e
// comportamento divergiam; corrigido na Fase 3.) Excluir de verdade é
// um ato separado, só a partir dos Arquivados, digitando o nome.
const regArquivado = reg => !!(reg && reg.arquivado);
// Endereço público de um registro de cliente (v18): o domínio
// próprio quando está conectado; sem ele, o endereço REAL da
// publicação (o github.io) que a reconciliação grava em
// reg.urlPublicada — é o caso da Beatriz: publicada de verdade,
// domínio próprio ainda pendente (isso é nota de saúde, não de
// situação) e o cartão apontava para o domínio que não responde.
function enderecoPublicoDoRegistro(reg) {
  const e = reg.rascunho; if (!e || !e.ficha) return '';
  if (e.saude && e.saude.dominioConectado && e.ficha.dominio) return 'https://' + e.ficha.dominio;
  if (reg.urlPublicada) return reg.urlPublicada;
  if (e.ficha.dominio) return 'https://' + e.ficha.dominio;
  if (e.publicacao && e.publicacao.endereco) return 'https://' + e.publicacao.endereco;
  return '';
}

function arquivarRegistro(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  reg.arquivado = true;
  reg.arquivadoEm = new Date().toISOString();
  salvarRegistro(id, reg);
  renderPainel();
  toast('Arquivado: ' + nomeQualquer(reg.rascunho) + ' — está na área Arquivados, com o rascunho intacto.');
}

function removerRegistroLocal(id) {
  localStorage.removeItem(chaveSite(id));
  try { localStorage.setItem(CHAVE_INDICE, JSON.stringify((carregarIndice() || []).filter(x => x !== id))); } catch (e) { /* índice se reconstrói */ }
}

// Excluir definitivo (LOCAL): só dos Arquivados, digitando o nome.
// Apaga o rascunho/estado deste aparelho — o publicado NÃO é
// afetado, e a confirmação diz isso com essas palavras.
function abrirExcluirLocal(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  const e = reg.rascunho;
  const nome = nomeQualquer(e);
  const ehJ = ehJonas(e);
  abrirModal('Excluir de vez — ' + nome, `
    <p>Você está prestes a excluir <strong>${escHTML(nome)}</strong> deste aparelho.</p>
    <p style="margin-top:.5rem">Isto apaga o rascunho/estado guardado aqui. <strong>O que está publicado NÃO é afetado</strong>${ehJ ? ': a página no ar continua no ar.' : ': o site no ar continua no ar.'}</p>
    <label class="campo" style="margin-top:1rem"><span>Para confirmar, digite o nome exatamente como ele aparece: <strong>${escHTML(nome)}</strong></span><input type="text" id="exc-nome" autocomplete="off"></label>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Excluir deste aparelho', primario: true, desabilitado: true, id: 'exc-confirmar',
      acao: () => { removerRegistroLocal(id); renderPainel(); toast('Excluído deste aparelho: ' + nome + '.'); }
    }]);
  const inp = document.getElementById('exc-nome');
  const btn = document.getElementById('exc-confirmar');
  if (inp && btn) inp.addEventListener('input', () => { btn.disabled = inp.value.trim() !== nome; });
}

// Apagar o site PUBLICADO (Bloco 4): apaga o repositório da cliente
// via intermediário e some com o item local. Ação separada da
// exclusão local e rotulada como destrutiva. Fica DESABILITADA com o
// motivo enquanto a implantação do intermediário no ar não tiver o
// tipo 'apagar-repo' (o ping de versão é quem confirma).
const podeApagarRepo = () => !!(infoIntermediario && infoIntermediario.recursos.includes('apagar-repo'));

function abrirApagarPublicado(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  const e = reg.rascunho;
  const nome = nomeExibicao(e);
  const repo = repoDoSite(e);
  abrirModal('Apagar site publicado — ' + nome, `
    <div class="prot-box"><strong>Ação destrutiva, sem volta pelo Studio.</strong> O repositório <strong>clientes-jonasaraujo/${escHTML(repo)}</strong> será apagado do GitHub.</div>
    <p style="margin-top:.75rem">Com isso, <strong>o endereço público do site sai do ar</strong> — e, se houver um domínio da cliente conectado a ele, <strong>o domínio para de resolver</strong> (o registro do domínio em si, no nome dela, não é apagado; só o site por trás dele).</p>
    <p style="margin-top:.5rem">O item também some deste aparelho. Para confirmar, digite o nome do site: <strong>${escHTML(nome)}</strong></p>
    <label class="campo" style="margin-top:1rem"><span>Nome do site</span><input type="text" id="apg-nome" autocomplete="off"></label>
    <p id="apg-erro" class="gate-erro" hidden></p>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Apagar site publicado', primario: true, desabilitado: true, id: 'apg-confirmar', manterAberto: true,
      acao: async () => {
        try {
          await apagarRepoSite(e);
          removerRegistroLocal(id);
          fecharModal(); renderPainel();
          toast('Site publicado apagado: o repositório de ' + nome + ' foi removido e o endereço sai do ar.');
        } catch (err) {
          const p = document.getElementById('apg-erro');
          if (p) { p.hidden = false; p.textContent = 'Não foi possível apagar. ' + explicarErro(err); }
        }
      }
    }]);
  const inp = document.getElementById('apg-nome');
  const btn = document.getElementById('apg-confirmar');
  if (inp && btn) inp.addEventListener('input', () => { btn.disabled = inp.value.trim() !== nome; });
}

// Grupos das páginas dele no Painel (v17): recolhíveis, com
// contagem. Psicologia (endereço antigo) e Lente (teste) moram no
// grupo próprio, fora das páginas principais; o grupo Links fica
// mesmo com uma página só — pedido expresso do Jonas.
const GRUPOS_PAINEL = [
  ['principais', 'Páginas de jonasaraujo.com'],
  ['fotografia', 'Fotografia'],
  ['links', 'Links'],
  ['servico', 'Meu serviço — sites.jonasaraujo.com'],
  ['antigos', 'Endereço antigo e testes']
];
function grupoDaPagina(e) {
  if (ehServico(e)) return 'servico';
  const cam = e.pagina.caminho;
  if (cam === 'psicologia.html' || cam === 'lente.html') return 'antigos';
  if (e.pagina.familia === 'fotografia') return 'fotografia';
  if (cam === 'links.html') return 'links';
  return 'principais';
}
function gruposFechados() {
  try { return JSON.parse(localStorage.getItem('editor-sites:grupos-fechados')) || []; } catch (e) { return []; }
}
function pintarGruposJonas(grupos) {
  const cont = $('#lista-jonas'); if (!cont) return;
  const fechados = gruposFechados();
  for (const [chave, titulo] of GRUPOS_PAINEL) {
    const itens = grupos[chave];
    if (!itens || !itens.length) continue;
    const aberto = !fechados.includes(chave);
    const sec = document.createElement('section');
    sec.className = 'grupo-paginas';
    sec.innerHTML = `<button type="button" class="grupo-cab" aria-expanded="${aberto}"><span>${titulo}</span><span class="grupo-meta">${itens.length} ${itens.length === 1 ? 'página' : 'páginas'} <span class="grupo-seta" aria-hidden="true">${aberto ? '▾' : '▸'}</span></span></button><div class="lista-sites grupo-corpo" ${aberto ? '' : 'hidden'}></div>`;
    const corpo = sec.querySelector('.grupo-corpo');
    itens.forEach(c => corpo.appendChild(c));
    sec.querySelector('.grupo-cab').onclick = () => {
      const f = gruposFechados();
      const i = f.indexOf(chave);
      if (i >= 0) f.splice(i, 1); else f.push(chave);
      try { localStorage.setItem('editor-sites:grupos-fechados', JSON.stringify(f)); } catch (e) { /* sem persistência, o clique só não fica guardado */ }
      renderPainel();
    };
    cont.appendChild(sec);
  }
}

// Seção de Modelos do Painel (v17, Bloco 5): os 8 modelos abertos
// direto — demonstração com persona fictícia e Ajustes do modelo,
// sem passar pelo fluxo de Novo site.
const DEMO_SLUG_MODELO = { 1: 'demo-editorial', 2: 'demo-escuro', 3: 'demo-claro', 4: 'demo-classico', 5: 'demo-organico', 6: 'demo-urbano', 7: 'demo-essencial', 8: 'demo-neutro' };
function abrirDemoModelo(idModelo, comAjustes) {
  // O modelo 3 já tem a demonstração viva da Beatriz no Painel.
  if (idModelo === 3 && carregarRegistro('beatrizlemos')) {
    abrirEditor('beatrizlemos');
    if (comAjustes) setTimeout(() => abrirAjustesModelo(), 350);
    return;
  }
  const id = 'modelo-demo-' + idModelo;
  if (!carregarRegistro(id)) {
    const M = modeloPorId(idModelo);
    const est = estadoNovo(idModelo);
    est.id = id;
    est.demonstracao = 'modelo';
    est.ficha.nomeCompleto = M.demo;
    est.ficha.nomeProfissional = M.demo;
    est.ficha.profissao = 'Psicóloga';
    salvarRegistro(id, { rascunho: est, publicado: null, historico: [], histIdx: -1 });
  }
  abrirEditor(id);
  if (comAjustes) setTimeout(() => abrirAjustesModelo(), 350);
}
function pintarModelos() {
  const cont = $('#lista-modelos'); if (!cont) return;
  cont.innerHTML = '';
  for (const M of MODELOS) {
    const card = document.createElement('article');
    card.className = 'cartao-site';
    card.innerHTML = `
      <h3>Modelo ${M.id} · ${escHTML(M.nome)}</h3>
      <p class="meta">Demonstração com ${escHTML(M.demo)} (persona fictícia)</p>
      <p class="amostra-cores" aria-hidden="true"><span style="background:${M.papel}"></span><span style="background:${M.tinta}"></span><span style="background:${M.destaque}"></span></p>
      <div class="acoes">
        <button class="btn-laranja" data-acao="abrir">Abrir demonstração</button>
        <button class="btn-neutro" data-acao="ajustes">Ajustes do modelo</button>
        <button class="btn-neutro" data-acao="restaurar">Restaurar modelo original</button>
        <a class="btn-neutro link-acao" href="https://sites.jonasaraujo.com/${DEMO_SLUG_MODELO[M.id]}" target="_blank" rel="noopener">Abrir no navegador</a>
      </div>`;
    card.querySelector('[data-acao="abrir"]').onclick = () => abrirDemoModelo(M.id, false);
    card.querySelector('[data-acao="ajustes"]').onclick = () => abrirDemoModelo(M.id, true);
    // v22: a restauração também mora no cartão (onde ele procura
    // primeiro), com a mesma confirmação do modal de Ajustes —
    // aqui só os ajustes do modelo estão em jogo (nenhum site
    // aberto é tocado). Funções na seção "Restaurar o modelo
    // original", junto de abrirAjustesModelo.
    card.querySelector('[data-acao="restaurar"]').onclick = () => confirmarRestaurarModelo(M, 'painel');
    cont.appendChild(card);
  }
}

// ————————————————— v18, Frente 1: blocos do Painel —————————————————
// TODAS as seções do Painel são acordeão (uma aberta por vez) e
// TODAS nascem FECHADAS a cada abertura do programa — pedido do
// Jonas nos prints da v17 ("quero que todos esses blocos tenham
// abas pra abrir e fechar e já comecem com elas fechadas"). O
// estado vive nesta variável, só na memória: NÃO persiste entre
// aberturas (persistir era o comportamento que ele rejeitou).
let blocoAbertoPainel = null;
let contasBlocosPainel = { clientes: 0, pedidos: 0, paginas: 0, modelos: 0, arquivados: 0 };
const ROTULOS_CONTA_BLOCO = { clientes: 'site(s)', pedidos: 'pedido(s)', paginas: 'página(s)', modelos: 'modelo(s)', arquivados: 'item(ns)' };
function pintarBlocosPainel() {
  document.querySelectorAll('#view-painel [data-bloco]').forEach(sec => {
    const chave = sec.dataset.bloco;
    const aberto = blocoAbertoPainel === chave;
    const cab = sec.querySelector('[data-bloco-cab]');
    const corpo = sec.querySelector('.bloco-corpo');
    const conta = sec.querySelector('[data-bloco-conta]');
    const n = contasBlocosPainel[chave] || 0;
    if (conta) {
      const rotulo = ROTULOS_CONTA_BLOCO[chave] || 'item(ns)';
      const singular = rotulo.replace('(s)', '').replace('(ns)', 'm');
      conta.textContent = n + ' ' + (n === 1 ? singular : rotulo.replace('(s)', 's').replace('(ns)', 'ns'));
    }
    if (cab) {
      cab.setAttribute('aria-expanded', String(aberto));
      const seta = cab.querySelector('.grupo-seta');
      if (seta) seta.textContent = aberto ? '▾' : '▸';
    }
    if (corpo) corpo.hidden = !aberto;
    // O bloco Arquivados (páginas dele) só existe quando tem item —
    // os sites de cliente arquivados moram no subgrupo próprio,
    // dentro de Sites de cliente (Frente 2).
    if (chave === 'arquivados') sec.hidden = n === 0;
  });
}
document.addEventListener('click', e => {
  const cab = e.target.closest('[data-bloco-cab]');
  if (!cab) return;
  const chave = cab.dataset.blocoCab;
  blocoAbertoPainel = blocoAbertoPainel === chave ? null : chave;
  pintarBlocosPainel();
});

// Subgrupos por situação dentro de Sites de cliente (v18, Frente
// 2): Abertos (em edição, não publicados) · Publicados ·
// Arquivados — recolhíveis com contagem, no mesmo padrão visual
// dos grupos de páginas. Publicado tem precedência sobre aberto;
// arquivado é o estado próprio do registro. O estado fechado dos
// subgrupos persiste por aparelho (como o dos grupos de páginas);
// quem nasce fechado por regra são os BLOCOS do Painel.
const SUBGRUPOS_CLIENTES = [
  ['abertos', 'Abertos — em edição'],
  ['publicados', 'Publicados'],
  ['arquivados', 'Arquivados']
];
function subgruposFechados() {
  try { return JSON.parse(localStorage.getItem('editor-sites:subgrupos-fechados')) || []; } catch (e) { return []; }
}
function pintarSubgruposClientes(subgrupos) {
  const cont = $('#lista-sites'); if (!cont) return;
  cont.innerHTML = '';
  const fechados = subgruposFechados();
  for (const [chave, titulo] of SUBGRUPOS_CLIENTES) {
    const itens = subgrupos[chave];
    if (!itens || !itens.length) continue;
    const aberto = !fechados.includes(chave);
    const sec = document.createElement('section');
    sec.className = 'grupo-paginas subgrupo-clientes';
    sec.innerHTML = `<button type="button" class="grupo-cab" aria-expanded="${aberto}"><span>${titulo}</span><span class="grupo-meta">${itens.length} ${itens.length === 1 ? 'site' : 'sites'} <span class="grupo-seta" aria-hidden="true">${aberto ? '▾' : '▸'}</span></span></button><div class="lista-sites grupo-corpo" ${aberto ? '' : 'hidden'}></div>`;
    const corpo = sec.querySelector('.grupo-corpo');
    itens.forEach(c => corpo.appendChild(c));
    sec.querySelector('.grupo-cab').onclick = () => {
      const f = subgruposFechados();
      const i = f.indexOf(chave);
      if (i >= 0) f.splice(i, 1); else f.push(chave);
      try { localStorage.setItem('editor-sites:subgrupos-fechados', JSON.stringify(f)); } catch (e) { /* sem persistência, o clique só não fica guardado */ }
      renderPainel();
    };
    cont.appendChild(sec);
  }
  if (!cont.children.length) {
    cont.innerHTML = '<p class="sub">Nenhum site de cliente ainda. Use “+ Novo site” para criar o primeiro rascunho.</p>';
  }
}

// ————————————————— Pedidos (v20): a fábrica briefing → rascunho —————————————————
// O pedido chega sozinho (o script do briefing encaminha ao
// intermediário; o Studio busca na abertura do Painel). Abrir o
// pedido mostra as respostas, as escolhas do visual e a PRÉVIA do
// site já montado pela conversora; "Criar o site deste pedido"
// grava o rascunho (editável e publicável pelo fluxo normal) e
// marca o pedido como aprovado. A conversão NUNCA publica nada.
const nomeDoPedido = p => {
  const r = (p && p.respostas) || {};
  return String(r.nome_profissional || r.nome || 'Pedido sem nome').trim() || 'Pedido sem nome';
};
const SITUACOES_PEDIDO = { novo: 'Novo — aguardando você', aprovado: 'Site criado', arquivado: 'Arquivado' };
function pintarPedidos() {
  const cont = $('#lista-pedidos'); if (!cont) return;
  contasBlocosPainel.pedidos = (pedidosDoc.pedidos || []).length;
  cont.innerHTML = '';
  const ordem = { novo: 0, aprovado: 1, arquivado: 2 };
  const lista = [...(pedidosDoc.pedidos || [])].sort((a, b) =>
    (ordem[a.situacao] - ordem[b.situacao]) || String(b.recebidoEm || '').localeCompare(String(a.recebidoEm || '')));
  if (infoIntermediario && !infoIntermediario.recursos.includes('pedidos')) {
    cont.innerHTML = '<p class="sub">A lista de pedidos espera a nova versão do intermediário (a que traz os pedidos) ser publicada por você. Até lá, os pedidos seguem chegando pelo e-mail e pela planilha, como hoje — nada se perde.</p>';
    return;
  }
  if (!lista.length) {
    cont.innerHTML = '<p class="sub">Nenhum pedido por aqui ainda. Quando uma cliente enviar o briefing pelo site do serviço, o pedido aparece aqui sozinho, já montado — é só abrir, conferir e aprovar.</p>';
    return;
  }
  for (const p of lista) {
    const r = p.respostas || {};
    const card = document.createElement('article');
    card.className = 'cartao-site';
    card.innerHTML = `
      <h3>${escHTML(nomeDoPedido(p))}</h3>
      <p class="meta">${escHTML(r.modelo || 'Modelo a definir')} · ${escHTML(r.pacote || '')}<br>recebido ${p.recebidoEm ? new Date(p.recebidoEm).toLocaleString('pt-BR') : ''}</p>
      <div class="selos">
        <span class="selo ${p.situacao === 'novo' ? 'alerta' : 'ok'}">${SITUACOES_PEDIDO[p.situacao] || p.situacao}</span>
        ${p.escolhas ? '<span class="selo">Escolhas do visual no pedido</span>' : '<span class="selo">Sem escolhas do visual (envio anterior)</span>'}
      </div>
      <div class="acoes">
        <button class="btn-laranja" data-acao="abrir">Abrir pedido</button>
        ${p.situacao === 'aprovado' && p.siteId && carregarRegistro(p.siteId) ? '<button class="btn-neutro" data-acao="site">Abrir o site</button>' : ''}
        ${p.situacao !== 'arquivado'
          ? '<button class="btn-neutro" data-acao="arquivar">Arquivar</button>'
          : '<button class="btn-neutro" data-acao="restaurar">Restaurar</button>'}
      </div>`;
    card.querySelector('[data-acao="abrir"]').onclick = () => abrirPedido(p.id);
    const btnSite = card.querySelector('[data-acao="site"]');
    if (btnSite) btnSite.onclick = () => abrirEditor(p.siteId);
    const btnArq = card.querySelector('[data-acao="arquivar"]');
    if (btnArq) btnArq.onclick = () => { p.situacao = 'arquivado'; agendarSyncPedidos(); renderPainel(); toast('Pedido arquivado: ' + nomeDoPedido(p) + '.'); };
    const btnRes = card.querySelector('[data-acao="restaurar"]');
    if (btnRes) btnRes.onclick = () => { p.situacao = p.siteId ? 'aprovado' : 'novo'; agendarSyncPedidos(); renderPainel(); };
    cont.appendChild(card);
  }
}

function abrirPedido(id) {
  const p = pedidoPorId(id); if (!p) return;
  const r = p.respostas || {};
  const campos = [
    ['Nome completo', r.nome], ['Nome profissional', r.nome_profissional], ['CRP', r.crp],
    ['WhatsApp', r.whatsapp], ['E-mail', r.email], ['Foto (link)', r.foto],
    ['Modelo', r.modelo], ['Pacote', r.pacote], ['Adicionais', r.adicionais],
    ['Abordagem', r.abordagem], ['Públicos', r.publicos], ['Modalidade', r.modalidade],
    ['Cidade/bairro', r.cidade], ['Valor da sessão', r.valor ? 'R$ ' + r.valor : ''], ['Duração', r.duracao],
    ['Pacotes de sessões', r.pacotes], ['Domínio', r.dominio], ['Domínio atual', r.dominio_atual],
    ['Opções de domínio', [r.dominio_opcao1, r.dominio_opcao2, r.dominio_opcao3].filter(Boolean).join(' · ')],
    ['Campanha no Google', r.campanha_google_ads], ['Verba Google', r.verba ? 'R$ ' + r.verba + '/mês' : ''],
    ['Sobre ela', r.sobre], ['Sobre o atendimento', r.sobre_atendimento], ['Observações', r.observacoes],
    ['Escolhas na prévia (texto)', r.escolhas_na_previa]
  ].filter(([, v]) => v && String(v).trim());
  const escolhas = resumoEscolhas(p);
  const conv = estadoDoPedido(p, modeloEfetivo(idModeloDoFormulario(r.modelo) || 3));
  const caixa = document.querySelector('.modal-caixa'); if (caixa) caixa.classList.add('larga');
  abrirModal('Pedido — ' + nomeDoPedido(p), `
    <p class="meta" style="margin-bottom:.75rem">Recebido ${p.recebidoEm ? new Date(p.recebidoEm).toLocaleString('pt-BR') : ''} · Situação: ${SITUACOES_PEDIDO[p.situacao] || p.situacao}${p.situacao === 'aprovado' ? ' — o rascunho já foi criado a partir dele' : ''}</p>
    <table class="pedido-tabela"><tbody>
      ${campos.map(([rotulo, v]) => `<tr><td>${escHTML(rotulo)}</td><td>${escHTML(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}
    </tbody></table>
    ${escolhas.length ? `<p style="margin:.9rem 0 .35rem"><strong>Escolhas do visual</strong> (dentro do cardápio do modelo)</p>
    <table class="pedido-tabela"><tbody>${escolhas.map(([rotulo, v]) => `<tr><td>${escHTML(rotulo)}</td><td>${escHTML(v)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${conv.avisos.length ? `<p style="margin:.9rem 0 .35rem"><strong>Na montagem automática</strong></p>${conv.avisos.map(a => `<p class="meta" style="margin:.15rem 0">• ${escHTML(a)}</p>`).join('')}` : ''}
    <p style="margin:1rem 0 .4rem"><strong>Prévia do site montado</strong> — é assim que o rascunho nasce; você ajusta o que quiser no editor antes de publicar.</p>
    <iframe id="pedido-previa" title="Prévia do site montado do pedido" style="width:100%;height:430px;border:1px solid var(--linha);border-radius:12px;background:#fff"></iframe>`,
    [
      ...(p.situacao === 'novo' ? [{ rotulo: 'Arquivar pedido', acao: () => { p.situacao = 'arquivado'; agendarSyncPedidos(); renderPainel(); } }] : []),
      ...(p.situacao === 'arquivado' ? [{ rotulo: 'Restaurar pedido', acao: () => { p.situacao = p.siteId ? 'aprovado' : 'novo'; agendarSyncPedidos(); renderPainel(); } }] : []),
      ...(p.situacao === 'novo' ? [{
        rotulo: 'Criar o site deste pedido', primario: true, acao: () => {
          salvarRegistro(conv.estado.id, { rascunho: conv.estado, publicado: null, historico: [], histIdx: -1 });
          p.situacao = 'aprovado'; p.siteId = conv.estado.id;
          agendarSyncPedidos();
          renderPainel(); abrirEditor(conv.estado.id);
          toast('Site criado do pedido de ' + nomeDoPedido(p) + ' — rascunho pronto para revisar.');
        }
      }] : []),
      ...(p.situacao === 'aprovado' && p.siteId && carregarRegistro(p.siteId) ? [{
        rotulo: 'Abrir o site criado', primario: true, acao: () => abrirEditor(p.siteId)
      }] : [])
    ]);
  const ifr = document.getElementById('pedido-previa');
  if (ifr) ifr.srcdoc = gerarSiteHTML(conv.estado, { ajustesModelos: ajustesModelos.modelos });
}

// Natureza do site (v23): de onde vem a forma dele — um modelo
// (e qual) ou fora de modelo. O selo aparece no cartão do Painel
// e no cabeçalho do editor. Páginas dele (e as do serviço) são
// fora de modelo por desenho: cada uma tem o formato próprio —
// a campanha NÃO entra em modelo nenhum (decisão dele, 2026-12-26).
// Site de cliente de estrutura livre também é fora de modelo: a
// base só empresta as cores de partida. O menu genérico
// "Transformar em modelo / Desvincular" NÃO está nesta rodada —
// o conversor que ele usaria nasceu no Item A (js/conversor.js).
function naturezaDoEstado(e) {
  if (ehJonas(e)) return 'Fora de modelo';
  if (e.formato === 'livre') {
    const M = modeloPorId(e.modelo);
    return `Fora de modelo — estrutura livre (base: ${M.nome})`;
  }
  const M = modeloPorId(e.modelo);
  return `Modelo ${M.id} — ${M.nome}`;
}

function renderPainel() {
  $('#view-editor').hidden = true; $('#view-painel').hidden = false;
  const idx = carregarIndice() || [];
  const lista = $('#lista-sites'); lista.innerHTML = '';
  const listaJ0 = $('#lista-jonas'); if (listaJ0) listaJ0.innerHTML = '';
  const listaArq = $('#lista-arquivados'); if (listaArq) listaArq.innerHTML = '';
  const gruposJonas = { principais: [], fotografia: [], links: [], servico: [], antigos: [] };
  // Subgrupos por situação (v18, Frente 2) e contagens dos blocos
  // (v18, Frente 1): arquivados de CLIENTE vão para o subgrupo
  // Arquivados dentro de Sites de cliente; os das páginas dele vão
  // para o bloco Arquivados do Painel.
  const subgrupos = { abertos: [], publicados: [], arquivados: [] };
  let arquivadosJonas = 0;
  let totalClientes = 0;
  let totalPaginas = 0;
  // Pendências agrupadas por página/site (v16): uma entrada por
  // item, com as pendências dele juntas. Antes era uma lista plana
  // e a mesma página se repetia uma vez por pendência na faixa
  // "Precisa de você" (achado do Jonas em print, 2026-12-25).
  const pendentes = new Map();
  const anotarPendencia = (nome, texto) => {
    if (!pendentes.has(nome)) pendentes.set(nome, []);
    pendentes.get(nome).push(texto);
  };
  idx.forEach(id => {
    const reg = carregarRegistro(id); if (!reg) return;
    const e = reg.rascunho;
    if (regArquivado(reg)) {
      const ehJ = ehJonas(e);
      const cardA = document.createElement('article');
      cardA.className = 'cartao-site arquivado';
      cardA.innerHTML = `
      <h3>${escHTML(nomeQualquer(e))}</h3>
      <p class="meta">${ehJ ? rotuloFormato(e.pagina.formato) + ' · ' + naturezaDoEstado(e) + ' · jonasaraujo.com' : 'Site de cliente · ' + naturezaDoEstado(e) + ' · ' + (e.ficha.dominio || e.publicacao.endereco || 'sem domínio')}<br>arquivado em ${reg.arquivadoEm ? new Date(reg.arquivadoEm).toLocaleDateString('pt-BR') : ''}</p>
      <div class="selos">
        ${reg.publicado ? '<span class="selo ok">Tem versão publicada</span>' : '<span class="selo">Nunca publicado pelo Studio</span>'}
      </div>
      <div class="acoes">
        <button class="btn-laranja" data-acao="restaurar">Restaurar</button>
        ${ehJ ? `<a class="btn-neutro link-acao" href="${escHTML(e.pagina.url)}" target="_blank" rel="noopener">Abrir no navegador</a>` : (reg.publicado && enderecoPublicoDoRegistro(reg) ? `<a class="btn-neutro link-acao" href="${escHTML(enderecoPublicoDoRegistro(reg))}" target="_blank" rel="noopener">Abrir no navegador</a>` : '')}
        ${!ehJ && reg.publicado ? `<button class="btn-neutro perigo" data-acao="apagar-publicado" ${podeApagarRepo() ? '' : 'disabled title="Aguardando a nova versão do intermediário (a que traz o tipo apagar-repo)"'}>Apagar site publicado</button>` : ''}
        <button class="btn-neutro perigo" data-acao="excluir">Excluir deste aparelho…</button>
      </div>
      ${!ehJ && reg.publicado && !podeApagarRepo() ? '<small class="dica">“Apagar site publicado” está desabilitado por enquanto: ele espera a nova versão do intermediário (a que traz o tipo apagar-repo) ser publicada por você. Excluir deste aparelho já funciona — e não afeta o que está no ar.</small>' : ''}`;
      cardA.querySelector('[data-acao="restaurar"]').onclick = () => {
        reg.arquivado = false; delete reg.arquivadoEm;
        salvarRegistro(id, reg); renderPainel();
        toast('Restaurado: ' + nomeQualquer(e) + ' voltou à lista, com o rascunho intacto.');
      };
      const btnApagar = cardA.querySelector('[data-acao="apagar-publicado"]');
      if (btnApagar && podeApagarRepo()) btnApagar.onclick = () => abrirApagarPublicado(id);
      cardA.querySelector('[data-acao="excluir"]').onclick = () => abrirExcluirLocal(id);
      // Rota do arquivado (v18): cliente → subgrupo Arquivados de
      // Sites de cliente; página dele → bloco Arquivados do Painel.
      // Restaurar tira reg.arquivado e o próximo render devolve o
      // item ao subgrupo certo pela situação dele.
      if (ehJ) { arquivadosJonas++; if (listaArq) listaArq.appendChild(cardA); }
      else { totalClientes++; subgrupos.arquivados.push(cardA); }
      return;
    }
    if (ehJonas(e)) {
      // Cartão de página do próprio Jonas (Fase 2) ou do serviço
      // (Bloco 5): entra no GRUPO dela (v17), não mais numa lista
      // plana — os grupos são pintados depois do laço.
      // Pendências de cabeça só onde a cabeça é editável de fato:
      // página preservada e redirecionamento trazem a cabeça do ar
      // como ela é — apontar "falta" nelas é ruído (v17).
      if (e.pagina.formato !== 'preservada' && e.pagina.formato !== 'redirecionamento') {
        if (!e.cabeca.ogImagem) anotarPendencia(nomePaginaJonas(e), 'falta a imagem de compartilhamento');
        if (!e.cabeca.descricao) anotarPendencia(nomePaginaJonas(e), 'falta a descrição (meta)');
      }
      const dominioPagina = ehServico(e) ? 'sites.jonasaraujo.com' : 'jonasaraujo.com';
      const ehLivreJonas = e.pagina.formato === 'livre';
      const cardJ = document.createElement('article');
      cardJ.className = 'cartao-site';
      cardJ.innerHTML = `
      <h3>${escHTML(nomePaginaJonas(e))}</h3>
      <p class="meta">${rotuloFormato(e.pagina.formato)} · ${naturezaDoEstado(e)} · ${dominioPagina}/${escHTML(e.pagina.caminho)}<br>${ehLivreJonas ? 'criada no Studio' : 'migrada do site no ar'} · editada ${new Date(e.atualizadoEm).toLocaleDateString('pt-BR')}</p>
      <div class="selos">
        ${ehLivreJonas
          ? (reg.publicado ? '<span class="selo ok">Publicada pelo Studio</span>' : '<span class="selo">Rascunho — ainda não publicada</span>')
          : `<span class="selo ok">No ar (cópia editável)</span>${reg.publicado ? '' : '<span class="selo">Nada republicado pelo Studio</span>'}`}
      </div>
      <div class="acoes">
        <button class="btn-laranja" data-acao="abrir">Abrir no editor</button>
        ${ehLivreJonas && !reg.publicado ? '' : `<a class="btn-neutro link-acao" href="${escHTML(e.pagina.url)}" target="_blank" rel="noopener">Abrir no navegador</a>`}
        <button class="btn-neutro" data-acao="exportar">Exportar estado</button>
        <button class="btn-neutro" data-acao="arquivar">Arquivar</button>
        <button class="btn-neutro perigo" data-acao="apagar">Apagar…</button>
      </div>
      <small class="dica">Arquivar só tira da lista (reversível, não apaga nada). Apagar… remove a cópia do Studio deste aparelho — o site no ar NÃO é tocado.</small>`;
      cardJ.querySelector('[data-acao="abrir"]').onclick = () => abrirEditor(id);
      cardJ.querySelector('[data-acao="exportar"]').onclick = () => baixarJSON(e, 'estado-' + id + '.json');
      cardJ.querySelector('[data-acao="arquivar"]').onclick = () => arquivarRegistro(id);
      cardJ.querySelector('[data-acao="apagar"]').onclick = () => abrirExcluirLocal(id);
      gruposJonas[grupoDaPagina(e)].push(cardJ);
      totalPaginas++;
      return;
    }
    // Demonstrações de modelo (seção própria abaixo) não são sites
    // de cliente: fora desta lista.
    if (e.demonstracao === 'modelo') return;
    const M = modeloPorId(e.modelo);
    const publicado = !!reg.publicado;
    const alterado = publicado && JSON.stringify(reg.rascunho) !== JSON.stringify(reg.publicado);
    if (e.aprovacao.status === 'aguardando' && publicado) anotarPendencia(nomeExibicao(e), 'aprovação da cliente aguardando');
    if (e.aprovacao.status === 'alteracoes') anotarPendencia(nomeExibicao(e), 'cliente pediu alterações');
    if (!e.fotos.og.src) anotarPendencia(nomeExibicao(e), 'falta a imagem de compartilhamento');
    const card = document.createElement('article');
    card.className = 'cartao-site';
    card.innerHTML = `
      <h3>${nomeExibicao(e)}</h3>
      <p class="meta">${naturezaDoEstado(e)}<br>${e.ficha.dominio || e.publicacao.endereco || 'sem domínio'} · editado ${new Date(e.atualizadoEm).toLocaleDateString('pt-BR')}</p>
      <div class="selos">
        <span class="selo ${publicado ? 'ok' : 'alerta'}">${publicado ? 'Publicado' : 'Não publicado'}</span>
        ${alterado ? '<span class="selo alerta">Rascunho com alterações</span>' : ''}
        <span class="selo">Aprovação: ${{ aguardando: 'aguardando', aprovado: 'aprovada', alteracoes: 'pediu alterações' }[e.aprovacao.status]}</span>
        <span class="selo ${e.saude.https ? 'ok' : ''}">Saúde: ${e.saude.dominioConectado ? 'domínio ok' : 'domínio pendente'}${e.saude.https ? ' · HTTPS' : ''}</span>
      </div>
      <div class="acoes">
        <button class="btn-laranja" data-acao="abrir">Abrir no editor</button>
        ${enderecoPublicoDoRegistro(reg) ? `<a class="btn-neutro link-acao" href="${escHTML(enderecoPublicoDoRegistro(reg))}" target="_blank" rel="noopener">Abrir no navegador</a>` : ''}
        <button class="btn-neutro" data-acao="exportar">Exportar estado</button>
        <button class="btn-neutro" data-acao="arquivar">Arquivar</button>
        <button class="btn-neutro perigo" data-acao="apagar">Apagar…</button>
      </div>
      <small class="dica">Arquivar só tira da lista (reversível, não apaga nada). Apagar… é definitivo${publicado ? ' — apaga o site publicado e esta cópia' : ' — remove esta cópia do aparelho'}.</small>`;
    card.querySelector('[data-acao="abrir"]').onclick = () => abrirEditor(id);
    card.querySelector('[data-acao="exportar"]').onclick = () => baixarJSON(e, 'estado-' + id + '.json');
    card.querySelector('[data-acao="arquivar"]').onclick = () => arquivarRegistro(id);
    card.querySelector('[data-acao="apagar"]').onclick = () => {
      if (!publicado) { abrirExcluirLocal(id); return; }
      if (!podeApagarRepo()) { toast('Apagar o site publicado espera a nova versão do intermediário (a que traz o tipo apagar-repo) ser publicada por você. Arquivar já funciona — e excluir a cópia deste aparelho também, sem tocar no ar.'); return; }
      abrirApagarPublicado(id);
    };
    // Situação manda no subgrupo (v18, Frente 2): publicado tem
    // precedência sobre aberto.
    totalClientes++;
    (publicado ? subgrupos.publicados : subgrupos.abertos).push(card);
  });
  // Pedidos novos também são "precisa de você" (v20): um por
  // cliente, na mesma faixa agrupada das pendências dos sites.
  for (const p of pedidosNovos()) anotarPendencia(nomeDoPedido(p), 'novo pedido pelo briefing — aguardando você abrir e aprovar');
  pintarSubgruposClientes(subgrupos);
  pintarGruposJonas(gruposJonas);
  // Nova página dele do zero (v19): o mesmo "Do zero — estrutura
  // livre" dos sites de cliente, no fluxo das páginas dele.
  if (listaJ0) {
    const acaoNova = document.createElement('div');
    acaoNova.className = 'acao-nova-pagina';
    acaoNova.innerHTML = '<button type="button" class="btn-neutro" id="btn-nova-pagina-livre">+ Nova página do zero — estrutura livre</button><small class="dica" style="display:block;margin-top:.45rem">Nasce como rascunho com uma seção vazia para compor com blocos. Publicar páginas suas pelo Studio é a rodada v21.</small>';
    acaoNova.querySelector('#btn-nova-pagina-livre').onclick = () => {
      abrirModal('Nova página do zero', `
        <label class="campo"><span>Nome da página</span><input type="text" id="nova-pagina-nome" placeholder="Ex.: Oficina de escrita"></label>
        <label class="campo"><span>Endereço (arquivo no jonasaraujo.com)</span><input type="text" id="nova-pagina-caminho" placeholder="Ex.: oficina.html"></label>
        <small class="dica">A página nasce rascunho no Studio, com uma seção vazia. O endereço é o nome do arquivo onde ela vai morar quando for publicada (v21).</small>`,
        [{ rotulo: 'Cancelar' }, {
          rotulo: 'Criar rascunho', primario: true, manterAberto: true, acao: () => {
            const nome = $('#nova-pagina-nome').value.trim();
            const caminho = $('#nova-pagina-caminho').value.trim().replace(/^\/+/, '');
            if (!nome) { toast('Dê um nome à página.'); return; }
            const e = estadoLivreJonas(nome, caminho);
            salvarRegistro(e.id, { rascunho: e, publicado: null, historico: [], histIdx: -1 });
            fecharModal(); renderPainel(); abrirEditor(e.id);
          }
        }]);
    };
    listaJ0.appendChild(acaoNova);
  }
  pintarModelos();
  pintarPedidos();
  sincronizarPedidos();
  sincronizarOpcoesCliente();
  contasBlocosPainel = { clientes: totalClientes, pedidos: (pedidosDoc.pedidos || []).length, paginas: totalPaginas, modelos: MODELOS.length, arquivados: arquivadosJonas };
  pintarBlocosPainel();
  // Faixa de sessão (v17): visível quando NÃO há sessão neste
  // aparelho — o rodapé em microcópia não bastava (ele não viu no
  // iPhone). Entrar = limpar a sessão guardada e recarregar: o
  // portão de entrada aparece.
  const faixaSessao = $('#faixa-sessao');
  if (faixaSessao) faixaSessao.hidden = !!lerSessao();
  reconciliarComIntermediario();
  const faixa = $('#faixa-precisa');
  if (pendentes.size) {
    faixa.hidden = false;
    // As pendências do mesmo item viram uma frase só — "falta X e
    // Y": quando a frase já abriu com "falta", o segundo cai.
    const frasePendencias = itens => {
      const partes = itens.map((t, i) => (i > 0 && itens[0].startsWith('falta ') && t.startsWith('falta ')) ? t.slice('falta '.length) : t);
      return partes.length === 1 ? partes[0] : partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1];
    };
    $('#faixa-texto').textContent = [...pendentes.entries()]
      .map(([nome, itens]) => `${nome} — ${frasePendencias(itens)}`).join(' · ');
  } else faixa.hidden = true;
  pintarRodapePainel();
  verificarIntermediario();
}

// Rodapé do Painel: a versão do programa + o estado da sessão + o
// indicador de versão do intermediário (Bloco 4) — discreto, sem
// alarme: "atualizado" / "desatualizado — sincronizações novas em
// espera" / "não confirmado" (sem sessão, sem rede, ou implantação
// antiga demais até para o ping existir).
let infoIntermediario = null;   // null = ainda não verificado
let pingEmAndamento = false;
function pintarRodapePainel() {
  const el = $('#modo-intermediario');
  if (!el) return;
  let texto = 'Studio v25 · ' + (lerSessao()
    ? 'Intermediário conectado com a sua sessão: publicação e sincronização ativas.'
    : 'Intermediário conectado. Sem sessão neste aparelho — bloquear e entrar de novo com a senha reativa a publicação.');
  if (infoIntermediario) {
    if (infoIntermediario.estado === 'atualizado') texto += ' Intermediário atualizado.';
    else if (infoIntermediario.estado === 'desatualizado') texto += ' Intermediário desatualizado — sincronizações novas em espera (elas valem neste aparelho; publicar a nova versão da implantação as ativa).';
    else texto += ' Versão do intermediário não confirmada.';
  }
  el.textContent = texto;
}
function verificarIntermediario() {
  if (infoIntermediario || pingEmAndamento || !lerSessao()) return;
  pingEmAndamento = true;
  pingIntermediario().then(info => {
    infoIntermediario = info;
    pingEmAndamento = false;
    pintarRodapePainel();
    // Se o ping liberou o "Apagar site publicado", os cartões de
    // arquivados precisam ser repintados com o botão habilitado.
    if (info.recursos.includes('apagar-repo')) renderPainel();
  }).catch(() => { pingEmAndamento = false; });
}

function baixarJSON(obj, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = nome; a.click(); URL.revokeObjectURL(a.href);
}

// ————————————————— EDITOR —————————————————
const SECOES = [
  { id: 'ficha', nome: 'Ficha da cliente' },
  { id: 'documentos', nome: 'Documentos' },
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
  definirSelecaoPrevia(null);
  ancoraRolagemPrevia = null; // trocar de site abre no topo (v19)
  if (ehLivre(reg.rascunho)) { secaoAtual = 'livre:0'; abaAtual = 'conteudo'; }
  else if (ehJonas(reg.rascunho)) { secaoAtual = 'pagina'; abaAtual = 'conteudo'; garantirAssetsVivos(reg.rascunho); }
  mobileConferida = false;
  $('#view-painel').hidden = true; $('#view-editor').hidden = false;
  renderTrilho(); renderBarra(); renderPainelLateral(); renderPreview(true);
  atualizarBotoesHistorico();
}

function renderBarra() {
  const e = estado();
  // Redefinir para a última publicação (v25): o botão mora junto
  // do Publicar e só existe para quem tem estado publicado —
  // site nunca publicado não mostra a ação.
  const btnRedef = $('#btn-redefinir');
  if (btnRedef) btnRedef.hidden = !temPublicado(atual.reg);
  const selo = $('#selo-rascunho');
  // Natureza do site (v23): a faixa fina sob a barra — a barra em
  // si não tem largura de sobra a 1280px para mais um texto
  // (medido na suíte de QA da rodada: 8px de folga no estado
  // sujo; o selo dentro da barra a quebrava em duas linhas).
  const natureza = $('#barra-natureza');
  if (natureza) natureza.textContent = naturezaDoEstado(e);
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
  // Cabeçalho da folha (só aparece no mobile, via CSS): alça +
  // Fechar visível — a folha inferior sem affordance de fechar era
  // o "não consigo voltar" do Jonas (v17).
  const folhaCab = '<div class="folha-cab"><span class="folha-alca" aria-hidden="true"></span><button type="button" class="folha-fechar" data-fechar-folha aria-label="Fechar lista de seções">Fechar ✕</button></div>';
  if (ehLivre(estado())) {
    // Trilho da árvore (v19): uma entrada por seção + a Página.
    // As seções reordenam ARRASTANDO pela alça (⠿) — o mesmo gesto
    // da prévia, no trilho.
    trilho.innerHTML = folhaCab + '<h4>Seções da página</h4>' +
      (estado().secoesLivre || []).map((s, i) => `<button data-secao="livre:${i}" class="${secaoAtual === 'livre:' + i ? 'ativo' : ''}"><span class="trilho-alca" data-alca-trilho title="Arrastar para reordenar a seção">⠿</span>Seção ${i + 1} · ${s.blocos.length} bloco(s)</button>`).join('') +
      `<button data-secao="livre-pagina" class="${secaoAtual === 'livre-pagina' ? 'ativo' : ''}">Página — nome, endereço, crédito</button>`;
    trilho.querySelectorAll('button[data-secao]').forEach(b => b.onclick = () => {
      if (Date.now() - ultimoArrastoTrilho < 300) return; // foi arrasto, não clique
      secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      $('#trilho-secoes').classList.remove('aberto');
    });
    ligarArrastoTrilhoLivre();
    return;
  }
  if (ehJonas(estado())) {
    // Campanha (v23): as seções do meio nascem de secoesDaPagina,
    // que já vem na ORDEM DO ESTADO — e ganham a alça de arrastar,
    // como nos sites de cliente. As pontas (Página, Abertura,
    // Convite, Protegidos, Globais) não têm alça: não se movem.
    const meioCampanha = estado().pagina.formato === 'campanha' ? ordemCampanha(estado()) : [];
    trilho.innerHTML = folhaCab + '<h4>Seções da página</h4>' + secoesDaPagina(estado())
      .map(s => `<button data-secao="${s.id}" class="${secaoAtual === s.id ? 'ativo' : ''}">${meioCampanha.includes(s.id) ? '<span class="trilho-alca" data-alca-trilho title="Arrastar para mudar a posição da seção na página">⠿</span>' : ''}${s.nome}</button>`).join('');
    trilho.querySelectorAll('button[data-secao]').forEach(b => b.onclick = () => {
      if (Date.now() - ultimoArrastoTrilho < 300) return; // foi arrasto, não clique
      secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      $('#trilho-secoes').classList.remove('aberto');
    });
    if (meioCampanha.length) ligarArrastoTrilhoCampanha();
    return;
  }
  const temEspaco = estado().ficha.modalidade !== 'online';
  // A lista do trilho deriva da ORDEM DO ESTADO (v22 — defeito
  // relatado pelo Jonas: ele reordenava as seções na página e a
  // lista do painel "não acompanhava"). Antes a lista nascia da
  // ordem fixa do SECOES e o design.ordem só decidia a alça —
  // a ordem visual era sempre a canônica, qualquer que fosse o
  // caminho da reordenação (arrasto na prévia, arrasto no trilho,
  // botões no painel). Agora: as seções fixas das pontas (Ficha,
  // Documentos, Abertura · Convite, Publicação) ficam onde o
  // SECOES as põe, e as do meio entram na ordem de design.ordem —
  // a mesma ordem que o gerador emite na página. Id que o estado
  // liste fora do SECOES é ignorado aqui como o gerador ignora.
  const ordemMeio = (estado().design.ordem || []).filter(id => id !== 'espaco' || temEspaco);
  const idsMeio = new Set(ordemMeio);
  const listaSecoes = [];
  let meioInserido = false;
  for (const s of SECOES) {
    if (idsMeio.has(s.id)) {
      if (!meioInserido) {
        meioInserido = true;
        for (const id of ordemMeio) { const def = SECOES.find(x => x.id === id); if (def) listaSecoes.push(def); }
      }
      continue;
    }
    listaSecoes.push(s);
  }
  trilho.innerHTML = folhaCab + '<h4>Seções da página</h4>' + listaSecoes
    .filter(s => s.id !== 'espaco' || temEspaco)
    .map(s => `<button data-secao="${s.id}" class="${secaoAtual === s.id ? 'ativo' : ''}">${estado().design.ordem.includes(s.id) ? '<span class="trilho-alca" data-alca-trilho title="Arrastar para mudar a posição da seção na página">⠿</span>' : ''}${nomeSecaoExibicao(s.id)}</button>`).join('');
  trilho.querySelectorAll('button[data-secao]').forEach(b => b.onclick = () => {
    if (Date.now() - ultimoArrastoTrilho < 300) return; // foi arrasto, não clique
    secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
    document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
    renderTrilho(); renderPainelLateral();
    $('#trilho-secoes').classList.remove('aberto');
  });
  ligarArrastoTrilhoCliente();
}

// ————————————————— v19: arrastar para reordenar no trilho —————————————————
// A alça (⠿) de um botão do trilho arrasta a seção: o destino é o
// botão sob o ponteiro ao soltar, e a seção toma o lugar dele na
// ordem da página (moverNaLista). Vale para as seções do meio dos
// sites de cliente (design.ordem) e para as seções da árvore livre.
let ultimoArrastoTrilho = 0;
function ligarArrastoTrilho(itens, aoConfirmar) {
  itens.forEach(({ el, alca, de }) => {
    if (!alca) return;
    alca.addEventListener('pointerdown', ev => {
      ev.preventDefault(); ev.stopPropagation();
      const botoes = itens.map(x => x.el);
      let alvo = null;
      const mover = e2 => {
        const b = botoes.find(x => { const r = x.getBoundingClientRect(); return e2.clientY >= r.top && e2.clientY <= r.bottom; });
        botoes.forEach(x => x.classList.remove('trilho-destino'));
        alvo = b || null;
        if (b) b.classList.add('trilho-destino');
      };
      const soltar = () => {
        window.removeEventListener('pointermove', mover);
        window.removeEventListener('pointerup', soltar);
        botoes.forEach(x => x.classList.remove('trilho-destino'));
        ultimoArrastoTrilho = Date.now();
        if (alvo && alvo !== el) aoConfirmar(de, alvo);
      };
      window.addEventListener('pointermove', mover);
      window.addEventListener('pointerup', soltar);
    });
  });
}
function ligarArrastoTrilhoCliente() {
  const itens = [];
  document.querySelectorAll('#trilho-secoes button[data-secao]').forEach(b => {
    const alca = b.querySelector('[data-alca-trilho]');
    if (alca) itens.push({ el: b, alca, de: estado().design.ordem.indexOf(b.dataset.secao) });
  });
  ligarArrastoTrilho(itens, (de, alvoEl) => {
    const para = estado().design.ordem.indexOf(alvoEl.dataset.secao);
    if (para < 0 || para === de) return;
    mudou('design.ordem', moverNaLista([...estado().design.ordem], de, para));
    renderTrilho(); renderPainelLateral();
    toast('Seção movida para a posição ' + (para + 1) + ' da página.');
  });
}
// Arrasto no trilho da CAMPANHA (v23): a mesma máquina do
// ligarArrastoTrilho dos clientes, escrevendo em conteudo.ordem —
// a ordem que o corpoCampanha emite e que secoesDaPagina lê, os
// dois sincronizados por construção.
function ligarArrastoTrilhoCampanha() {
  const itens = [];
  document.querySelectorAll('#trilho-secoes button[data-secao]').forEach(b => {
    const alca = b.querySelector('[data-alca-trilho]');
    if (alca) itens.push({ el: b, alca, de: ordemCampanha(estado()).indexOf(b.dataset.secao) });
  });
  ligarArrastoTrilho(itens, (de, alvoEl) => {
    const ordem = ordemCampanha(estado());
    const para = ordem.indexOf(alvoEl.dataset.secao);
    if (para < 0 || para === de) return;
    mudou('conteudo.ordem', moverNaLista([...ordem], de, para));
    renderTrilho(); renderPainelLateral();
    toast('Seção movida para a posição ' + (para + 1) + ' da página.');
  });
}
function ligarArrastoTrilhoLivre() {
  const itens = [];
  document.querySelectorAll('#trilho-secoes button[data-secao^="livre:"]').forEach(b => {
    const alca = b.querySelector('[data-alca-trilho]');
    if (alca) itens.push({ el: b, alca, de: Number(b.dataset.secao.slice(6)) });
  });
  ligarArrastoTrilho(itens, (de, alvoEl) => {
    const para = Number(alvoEl.dataset.secao.slice(6));
    if (para === de) return;
    mudou('secoesLivre', moverNaLista([...(estado().secoesLivre || [])], de, para));
    secaoAtual = 'livre:' + para;
    renderTrilho(); renderPainelLateral();
    toast('Seção movida para a posição ' + (para + 1) + '.');
  });
}

// Assets ao vivo das páginas dele (v17): os pacotes em assets/ do
// jonasaraujo.com têm hash no nome e o hash muda a cada republicação
// do site — o assetsHTML guardado no estado envelhece e a prévia
// ficava sem CSS (Música, Escrita e Links na auditoria). Ao abrir
// uma página dele, o Studio lê a página NO AR e usa os assets DELA
// na prévia (só na prévia: estado e publicação intocados). Sem rede
// ou sem resposta, vale o que o estado guarda — como era antes.
const assetsVivosPorCaminho = {};
function garantirAssetsVivos(e) {
  const cam = e.pagina.caminho;
  if (!e.cabeca || !e.cabeca.assetsHTML) return;
  if (assetsVivosPorCaminho[cam] !== undefined) return;
  assetsVivosPorCaminho[cam] = null; // busca em andamento
  let controle;
  try { controle = new AbortController(); setTimeout(() => controle.abort(), 6000); } catch (err) { /* sem AbortController: vai sem */ }
  fetch(e.pagina.url, controle ? { signal: controle.signal } : {})
    .then(r => (r && r.ok) ? r.text() : Promise.reject(new Error('sem resposta')))
    .then(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const tags = [...doc.querySelectorAll('head link[rel="stylesheet"], head script[src]')]
        .filter(el => ((el.getAttribute('href') || el.getAttribute('src') || '').includes('/assets/')))
        .map(el => el.outerHTML);
      if (!tags.length) return;
      assetsVivosPorCaminho[cam] = tags.join('\n  ');
      if (atual && ehJonas(estado()) && estado().pagina.caminho === cam) renderPreview(true);
    })
    .catch(() => { /* sem rede: a prévia usa os assets do estado */ });
}

// Rótulos da prévia das páginas dele (v18): o mapa data-ed →
// "Nome do bloco · onde se edita" que a ponte mostra na etiqueta
// ao passar o mouse/tocar. Vem das seções REAIS do formato — o
// nome que o painel usa é o nome que a etiqueta mostra.
function rotulosPreviaJonas(e) {
  const mapa = {};
  for (const s of secoesDaPagina(e)) mapa['secao:' + s.id] = s.nome + ' · Conteúdo';
  mapa['secao:globais'] = 'Elementos globais · painel: Elementos globais';
  mapa['bloco:'] = 'Bloco {n} da galeria · Conteúdo';
  if (e.pagina.formato === 'botoes') {
    mapa['foto:capa'] = 'Foto de capa · Conteúdo → Perfil';
    mapa['foto:retrato'] = 'Foto de retrato · Conteúdo → Perfil';
  }
  if (e.pagina.formato === 'campanha') {
    mapa['foto:hero'] = 'Foto da abertura · Conteúdo → Abertura da campanha';
    mapa['foto:sobre'] = 'Foto da seção Sobre · Conteúdo → Sobre';
    ((e.conteudo && e.conteudo.espaco && e.conteudo.espaco.fotos) || []).forEach((f, i) => {
      mapa['foto:espaco:' + i] = 'Foto ' + (i + 1) + ' do espaço · Conteúdo → O espaço';
    });
  }
  return mapa;
}

// ——— Rolagem da prévia preservada (v19) ———
// Defeito relatado pelo Jonas editando os cartões de "Para quem é":
// a cada edição no painel, a prévia regenerava e voltava ao TOPO,
// obrigando a descer de novo até a seção em edição. A troca de
// srcdoc nasce sempre com a rolagem zerada; a correção captura a
// posição ANTES de trocar o documento — com âncora: o elemento que
// cruza a linha do topo da prévia e o quanto dele está acima dela —
// e restaura no load do documento novo (a âncora absorve a mudança
// de altura que a própria edição causa). Vale para edição vinda do
// painel e da própria prévia, em qualquer aparelho. Trocar de site
// zera (abrirEditor limpa a âncora): abrir outro site no topo é o
// comportamento certo. Família do defeito da v13 (o clique que
// rolava o PAINEL) — mas esta é a rolagem DA PRÉVIA.
let ancoraRolagemPrevia = null; // { chave, y, relTopo }
function capturarRolagemPrevia(iframe) {
  try {
    const w = iframe.contentWindow;
    if (!w || !w.document || !w.document.body) return null;
    const y = w.scrollY || 0;
    if (y <= 0) return { chave: null, y: 0, relTopo: 0 };
    const candidatos = w.document.querySelectorAll('[data-ed-secao], [data-ed], section, footer');
    let ancora = null;
    candidatos.forEach((el, i) => {
      if (ancora) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 2 && r.top < w.innerHeight) {
        ancora = {
          chave: el.getAttribute('data-ed-secao') || el.getAttribute('data-ed') || el.id || ('idx:' + i),
          y, relTopo: r.top
        };
      }
    });
    return ancora || { chave: null, y, relTopo: 0 };
  } catch (e) { return null; }
}
function restaurarRolagemPrevia(iframe) {
  const a = ancoraRolagemPrevia;
  if (!a || !(a.y > 0)) return;
  try {
    const w = iframe.contentWindow;
    if (!w || !w.document) return;
    let destino = a.y;
    if (a.chave) {
      let el = null;
      if (a.chave.startsWith('idx:')) el = w.document.querySelectorAll('[data-ed-secao], [data-ed], section, footer')[Number(a.chave.slice(4))];
      else el = w.document.querySelector(`[data-ed-secao="${a.chave}"], [data-ed="${a.chave}"], #${CSS.escape(a.chave)}`);
      if (el) destino = el.getBoundingClientRect().top + w.scrollY - a.relTopo;
    }
    w.scrollTo(0, Math.max(0, destino));
  } catch (e) { /* prévia sem documento acessível: nada a restaurar */ }
}

function renderPreview(imediato) {
  clearTimeout(timerPreview);
  const montar = () => {
    const iframe = $('#canvas');
    // Captura a rolagem do documento atual ANTES de trocá-lo.
    const captura = capturarRolagemPrevia(iframe);
    if (captura) ancoraRolagemPrevia = captura;
    const eAtual = estado();
    const html = ehLivre(eAtual)
      ? gerarPaginaLivreHTML(eAtual, { editor: true, ajustesModelos: ajustesModelos.modelos, aparelho })
      : ehJonas(eAtual)
      ? gerarPaginaJonasHTML(eAtual, globais, { editor: true, assetsHTML: assetsVivosPorCaminho[eAtual.pagina.caminho] || undefined, rotulosPrevia: rotulosPreviaJonas(eAtual) })
      : gerarSiteHTML(eAtual, { editor: true, ajustesModelos: ajustesModelos.modelos, aparelho });
    if (ancoraRolagemPrevia && ancoraRolagemPrevia.y > 0) {
      const aoCarregar = () => {
        iframe.removeEventListener('load', aoCarregar);
        restaurarRolagemPrevia(iframe);
        // Segunda passada curta: fontes/imagens tardias podem
        // empurrar o layout depois do load — a âncora se reancora.
        setTimeout(() => restaurarRolagemPrevia(iframe), 90);
      };
      iframe.addEventListener('load', aoCarregar);
    }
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

// ————————————————— v19: painel das páginas do zero (formato 'livre') —————————————————
// Conteúdo = a ÁRVORE: a seção escolhida no trilho, com os blocos
// dela (campos por tipo, subir/descer/duplicar/remover) e os botões
// de compor (adicionar bloco/seção). Design = os dados da Página
// (nome, endereço, título da aba, crédito). Tudo escreve pelos
// caminhos de sempre (mudou → Desfazer + salvamento automático).
function indiceSecaoLivre() {
  const m = /^livre:(\d+)$/.exec(secaoAtual || '');
  const total = (estado().secoesLivre || []).length;
  return m ? Math.min(Number(m[1]), Math.max(0, total - 1)) : 0;
}
// Destinos do "Mover para…" de um bloco livre: o fim de cada
// seção e o fim de cada contêiner — menos o próprio contêiner
// quando o bloco É um contêiner (contêiner não entra em contêiner:
// o endereço dos filhos dele teria 4 partes, que o painel e a
// ponte não endereçam) e menos ele mesmo como destino.
function destinosMoverLivre(endAtual) {
  const e = estado();
  const end = analisarEnderecoLivre(endAtual);
  const blocoAtual = end ? lerCaminho(e, caminhoBlocoLivre(end)) : null;
  const opts = [];
  (e.secoesLivre || []).forEach((s, si) => {
    opts.push({ valor: 'secao:' + si, rotulo: 'Seção ' + (si + 1) + ' (fim)' });
    (s.blocos || []).forEach((b, bi) => {
      if (b.tipo !== 'conteiner') return;
      if (blocoAtual && blocoAtual.tipo === 'conteiner') return;
      if (end && end.filho === null && end.secao === si && end.bloco === bi) return;
      opts.push({ valor: `cont:${si}:${bi}`, rotulo: `Seção ${si + 1} · Contêiner ${bi + 1} (fim)` });
    });
  });
  return opts;
}

function htmlLivreConteudo() {
  const e = estado();
  const i = indiceSecaoLivre();
  const s = (e.secoesLivre || [])[i] || { respiro: 1, blocos: [] };
  const nomesRespiro = ['Justo', 'Padrão', 'Solto', 'Amplo'];
  const campoBloco = (rotulo, inner) => `<label class="campo"><span>${rotulo}</span>${inner}</label>`;
  // Bloco endereçado: 'S:B' no topo da seção, 'S:B:K' dentro do
  // contêiner B (modo estrutura, v21). Os campos e as operações
  // carregam o endereço inteiro em data-livre-end.
  const blocoHTML = (b, end) => {
    const endObj = analisarEnderecoLivre(end);
    const j = endObj ? (endObj.filho === null ? endObj.bloco : endObj.filho) : 0;
    const dentroDeConteiner = !!endObj && endObj.filho !== null;
    let campos = '';
    if (b.tipo === 'titulo') {
      campos = campoBloco('Texto do título', `<textarea data-livre-campo="texto" data-livre-end="${end}" rows="2">${escHTML(b.texto || '')}</textarea>`) +
        campoBloco('Tamanho', `<select data-livre-campo="tamanho" data-livre-end="${end}">${PARADAS_TAMANHO_LIVRE.map(v => `<option value="${v}" ${Number(b.tamanho || 1) === v ? 'selected' : ''}>${v === 0.85 ? 'Menor' : v === 1 ? 'Padrão' : v === 1.2 ? 'Maior' : 'Máximo'} (${String(v).replace('.', ',')}×)</option>`).join('')}</select>`);
    } else if (b.tipo === 'texto') {
      campos = campoBloco('Texto (parágrafos separados por linha em branco)', `<textarea data-livre-campo="texto" data-livre-end="${end}" rows="5">${escHTML(b.texto || '')}</textarea>`);
    } else if (b.tipo === 'imagem') {
      const f = b.foto || {};
      campos = `<div class="foto-previa">${f.src ? `<img src="${escHTML(f.src)}" alt="">` : '<span>Sem foto</span>'}</div>
        <div style="display:flex;gap:.5rem;margin:.5rem 0"><button type="button" class="btn-neutro mini" data-livre-foto data-livre-end="${end}">${f.src ? 'Trocar foto' : 'Adicionar foto'}</button></div>` +
        campoBloco('Altura da imagem', `<select data-livre-campo="altura" data-livre-end="${end}">${Object.entries(ALTURAS_FOTO).map(([v, r]) => `<option value="${v}" ${(b.altura || 'padrao') === v ? 'selected' : ''}>${{ baixa: 'Baixa', padrao: 'Padrão', alta: 'Alta' }[v]} (${r})</option>`).join('')}</select>`) +
        campoBloco('Legenda (opcional)', `<input type="text" data-livre-campo="legenda" data-livre-end="${end}" value="${escHTML(b.legenda || '')}">`);
    } else if (b.tipo === 'botao') {
      campos = campoBloco('Texto do botão', `<input type="text" data-livre-campo="texto" data-livre-end="${end}" value="${escHTML(b.texto || '')}">`) +
        campoBloco('Destino (vazio = WhatsApp da ficha, em site de cliente)', `<input type="text" data-livre-campo="href" data-livre-end="${end}" value="${escHTML(b.href || '')}" placeholder="https://…">`);
    } else if (b.tipo === 'citacao') {
      campos = campoBloco('Frase', `<textarea data-livre-campo="frase" data-livre-end="${end}" rows="3">${escHTML(b.frase || '')}</textarea>`) +
        campoBloco('Autoria (opcional)', `<input type="text" data-livre-campo="autoria" data-livre-end="${end}" value="${escHTML(b.autoria || '')}">`) +
        campoBloco('Tamanho', `<select data-livre-campo="tamanho" data-livre-end="${end}">${PARADAS_TAMANHO_LIVRE.map(v => `<option value="${v}" ${Number(b.tamanho || 1) === v ? 'selected' : ''}>${v === 0.85 ? 'Menor' : v === 1 ? 'Padrão' : v === 1.2 ? 'Maior' : 'Máximo'} (${String(v).replace('.', ',')}×)</option>`).join('')}</select>`);
    } else if (b.tipo === 'espacador') {
      campos = campoBloco('Altura do respiro', `<select data-livre-campo="altura" data-livre-end="${end}">${[1, 2, 3, 4, 6, 8, 10, 12].map(u => `<option value="${u}" ${Number(b.altura || 4) === u ? 'selected' : ''}>${u * 8}px</option>`).join('')}</select>`);
    } else if (b.tipo === 'conteiner') {
      const filhos = b.blocos || [];
      campos =
        campoBloco('Direção da pilha', `<select data-livre-cont="direcao" data-livre-end="${end}"><option value="horizontal" ${b.direcao !== 'vertical' ? 'selected' : ''}>Horizontal — blocos lado a lado</option><option value="vertical" ${b.direcao === 'vertical' ? 'selected' : ''}>Vertical — blocos empilhados</option></select>`) +
        campoBloco('Colunas (na horizontal)', `<select data-livre-cont="colunas" data-livre-end="${end}">${[2, 3].map(n => `<option value="${n}" ${Number(b.colunas || 2) === n ? 'selected' : ''}>${n} colunas</option>`).join('')}</select>`) +
        campoBloco('Lacuna entre os blocos', `<select data-livre-cont="lacuna" data-livre-end="${end}">${[0, 8, 16, 24, 32].map(n => `<option value="${n}" ${Number(b.lacuna ?? 16) === n ? 'selected' : ''}>${n}px</option>`).join('')}</select>`) +
        campoBloco('No celular', `<select data-livre-cont="empilhaMobile" data-livre-end="${end}"><option value="true" ${b.empilhaMobile !== false ? 'selected' : ''}>Empilhar (um bloco por linha)</option><option value="false" ${b.empilhaMobile === false ? 'selected' : ''}>Manter lado a lado</option></select>`) +
        (filhos.length ? filhos.map((f, k) => blocoHTML(f, `${end}:${k}`)).join('') : '<p class="sub" style="margin:.5rem 0">Contêiner vazio — adicione blocos dentro dele:</p>') +
        `<div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.5rem">${TIPOS_BLOCO_LIVRE.filter(([t]) => t !== 'conteiner').map(([t, r]) => `<button type="button" class="btn-neutro mini" data-livre-add="${t}" data-livre-end="${end}">+ ${r} no contêiner</button>`).join('')}</div>` +
        `<small class="dica" style="display:block;margin-top:.5rem">O tamanho de cada bloco dentro do contêiner (fixo, proporcional, preencher) se escolhe no cartão do próprio bloco, em “Comportamento do tamanho”. Na direção vertical os blocos empilham e o comportamento não se aplica. Dividir a seção em colunas é isto: um contêiner horizontal com os blocos dentro.</small>`;
    }
    const comportamento = dentroDeConteiner
      ? campoBloco('Comportamento do tamanho (no contêiner)', `<select data-livre-campo="comportamento" data-livre-end="${end}">${COMPORTAMENTOS_BLOCO.map(([v, r]) => `<option value="${v}" ${(b.comportamento || 'proporcional') === v ? 'selected' : ''}>${r}</option>`).join('')}</select>`)
      : '';
    const mover = campoBloco('Mover para', `<select data-livre-mover data-livre-end="${end}"><option value="">Escolher destino…</option>${destinosMoverLivre(end).map(o => `<option value="${o.valor}">${o.rotulo}</option>`).join('')}</select>`);
    return `<div class="faq-item-ed" data-livre-end="${end}">
      <div class="topo"><strong>${ROTULOS_BLOCO_LIVRE[b.tipo] || 'Bloco'} ${j + 1}</strong><span>
        <button class="btn-neutro mini" data-livre-op="subir" data-livre-end="${end}">↑</button>
        <button class="btn-neutro mini" data-livre-op="descer" data-livre-end="${end}">↓</button>
        <button class="btn-neutro mini" data-livre-op="duplicar" data-livre-end="${end}">Duplicar</button>
        <button class="btn-neutro mini perigo" data-livre-op="remover" data-livre-end="${end}">Remover</button></span></div>
      ${campos}${comportamento}${mover}</div>`;
  };
  return grupo(`Seção ${i + 1}`,
    `<div class="linha"><span class="rotulo">Respiro da seção</span><span class="segmentado">${nomesRespiro.map((n, k) => `<button data-livre-respiro="${k}" class="${(s.respiro ?? 1) === k ? 'ativo' : ''}">${n}</button>`).join('')}</span></div>
     <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin:.4rem 0 .8rem">
       <button type="button" class="btn-neutro mini" data-livre-secao-op="subir">↑ Seção</button>
       <button type="button" class="btn-neutro mini" data-livre-secao-op="descer">↓ Seção</button>
       <button type="button" class="btn-neutro mini perigo" data-livre-secao-op="remover">Remover seção</button>
     </div>
     <small class="dica">Reordenar também arrastando: a seção, pelo rótulo dela na prévia ou pela alça no trilho; os blocos, pela alça de cada um na prévia.</small>`, true) +
    (s.blocos.length ? s.blocos.map((b, j) => blocoHTML(b, `${i}:${j}`)).join('') : '<p class="sub" style="margin:.5rem 0">Seção vazia — ela ensina pelo vazio: adicione o primeiro bloco abaixo e a prévia mostra na hora.</p>') +
    grupo('Adicionar bloco', `<div style="display:flex;flex-wrap:wrap;gap:.5rem">${TIPOS_BLOCO_LIVRE.map(([t, r]) => `<button type="button" class="btn-neutro" data-livre-add="${t}">+ ${r}</button>`).join('')}</div>
     <p style="margin-top:.9rem"><button type="button" class="btn-neutro" data-livre-add-secao>+ Adicionar seção</button></p>`, true);
}
function htmlLivrePagina() {
  const e = estado();
  if (ehJonas(e)) {
    return grupo('Página', `
      ${campo('pagina.nome', 'Nome da página')}
      ${campo('pagina.caminho', 'Endereço (arquivo no site, ex.: nova-pagina.html)')}
      ${campo('pagina.tituloAba', 'Título da aba (vazio = Nome | Jonas Araújo)')}
      ${campo('pagina.credito', 'Crédito do rodapé (vazio = sem crédito)')}
      <label class="campo"><span>Modelo-base (cores e tipografia)</span><select data-campo="pagina.modeloBase">${MODELOS.map(m => `<option value="${m.id}" ${Number(e.pagina.modeloBase || 3) === m.id ? 'selected' : ''}>${m.id} · ${m.nome}</option>`).join('')}</select></label>
      <small class="dica">Página sua em estrutura livre: nasce rascunho no Studio. O botão Publicar, no topo, publica esta página no seu site — com a confirmação forte e a cópia de segurança do que está no ar.</small>`, true);
  }
  return grupo('Página e ficha', `
    <label class="campo"><span>Modelo-base (cores e tipografia)</span><select data-campo="modelo">${MODELOS.map(m => `<option value="${m.id}" ${Number(e.modelo || 3) === m.id ? 'selected' : ''}>${m.id} · ${m.nome}</option>`).join('')}</select></label>
    ${campo('ficha.nomeCompleto', 'Nome completo')}
    ${campo('ficha.nomeProfissional', 'Nome profissional (cabeçalho e rodapé)')}
    ${campo('ficha.crp', 'CRP')}
    ${campo('ficha.whatsapp', 'WhatsApp (só números, com DDI)')}
    ${campo('ficha.dominio', 'Domínio')}
    ${campo('publicacao.endereco', 'Endereço de publicação')}
    ${campo('publicacao.tituloAba', 'Título da aba (vazio = padrão Psicóloga | Nome)')}
    ${campo('publicacao.creditoTexto', 'Crédito do rodapé')}
    <small class="dica">Site de estrutura livre: publica pelo intermediário como os sites de modelo (mesmo repositório, mesmo fluxo). O modelo escolhido na criação é a base de cores e tipografia — os Ajustes do modelo e os Seus ajustes valem como nos outros sites.</small>`, true);
}
function htmlLivreAjustes() {
  return grupo('Seus ajustes nesta página', `<small class="dica">Numa página de estrutura livre, os parâmetros moram nos blocos e nas seções (Conteúdo) e nos dados da página (Design). As cores livres deste site, quando existirem, se ajustam trocando o modelo-base ou pelos Ajustes do modelo — a cascata é a mesma dos sites de modelo.</small>`, true);
}
function ligarEventosLivre() {
  const corpo = $('#painel-corpo');
  const i = indiceSecaoLivre();
  const caminhoSecao = `secoesLivre.${i}`;
  corpo.querySelectorAll('.grupo > .cab').forEach(cab => cab.onclick = () => {
    const c = cab.nextElementSibling; c.style.display = c.style.display === 'none' ? '' : 'none';
    cab.setAttribute('aria-expanded', c.style.display === 'none' ? 'false' : 'true');
  });
  corpo.querySelectorAll('[data-campo]').forEach(el => {
    el.addEventListener('input', () => {
      let v = el.value;
      if (el.dataset.campo === 'pagina.modeloBase' || el.dataset.campo === 'modelo') v = Number(v);
      mudou(el.dataset.campo, v);
    });
    el.addEventListener('change', () => { if (el.dataset.campo === 'pagina.modeloBase' || el.dataset.campo === 'modelo') renderPreview(true); });
  });
  corpo.querySelectorAll('[data-livre-campo]').forEach(el => {
    el.addEventListener('input', () => {
      // Endereço do bloco (v21): 'S:B' no topo, 'S:B:K' dentro do
      // contêiner B — o caminho sai de estrutura.js.
      const end = analisarEnderecoLivre(el.dataset.livreEnd);
      if (!end) return;
      const caminhoBloco = caminhoBlocoLivre(end);
      let v = el.value;
      if (el.dataset.livreCampo === 'tamanho') v = Number(v);
      if (el.dataset.livreCampo === 'altura' && (lerCaminho(estado(), caminhoBloco) || {}).tipo === 'espacador') v = Number(v);
      mudou(`${caminhoBloco}.${el.dataset.livreCampo}`, v);
    });
  });
  corpo.querySelectorAll('[data-livre-cont]').forEach(el => {
    el.addEventListener('input', () => {
      const end = analisarEnderecoLivre(el.dataset.livreEnd);
      if (!end) return;
      let v = el.value;
      if (el.dataset.livreCont === 'colunas' || el.dataset.livreCont === 'lacuna') v = Number(v);
      if (el.dataset.livreCont === 'empilhaMobile') v = v === 'true';
      mudou(`${caminhoBlocoLivre(end)}.${el.dataset.livreCont}`, v);
    });
  });
  corpo.querySelectorAll('[data-livre-respiro]').forEach(b => b.onclick = () => { mudou(`${caminhoSecao}.respiro`, Number(b.dataset.livreRespiro)); renderPainelLateral(); });
  corpo.querySelectorAll('[data-livre-op]').forEach(b => b.onclick = () => {
    const end = analisarEnderecoLivre(b.dataset.livreEnd);
    if (!end) return;
    const j = end.filho === null ? end.bloco : end.filho;
    const caminho = caminhoListaLivre(end);
    const arr = [...(lerCaminho(estado(), caminho) || [])];
    if (b.dataset.livreOp === 'subir' && j > 0) [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
    else if (b.dataset.livreOp === 'descer' && j < arr.length - 1) [arr[j + 1], arr[j]] = [arr[j], arr[j + 1]];
    else if (b.dataset.livreOp === 'duplicar') arr.splice(j + 1, 0, clone(arr[j]));
    else if (b.dataset.livreOp === 'remover') arr.splice(j, 1);
    else return;
    mudou(caminho, arr); renderTrilho(); renderPainelLateral();
  });
  corpo.querySelectorAll('[data-livre-mover]').forEach(sel => sel.onchange = () => {
    const end = analisarEnderecoLivre(sel.dataset.livreEnd);
    const dest = sel.value;
    if (!end || !dest) return;
    if (!destinoValidoLivre(end, dest)) { toast('Um contêiner não pode ir para dentro de si mesmo.'); renderPainelLateral(); return; }
    const caminhoOrigem = caminhoListaLivre(end);
    const caminhoDestino = caminhoListaDestinoLivre(dest);
    if (!caminhoDestino) { toast('Destino inválido.'); renderPainelLateral(); return; }
    const indice = end.filho === null ? end.bloco : end.filho;
    const arrOrigem = lerCaminho(estado(), caminhoOrigem) || [];
    const mesma = caminhoDestino === caminhoOrigem;
    // moverEntreListas (estrutura.js) recebe as LISTAS e devolve
    // as duas novas; na mesma lista, a referência é a mesma.
    const r = moverEntreListas(arrOrigem, mesma ? arrOrigem : (lerCaminho(estado(), caminhoDestino) || []), indice);
    if (!r.item) { toast('Não deu para mover para lá.'); renderPainelLateral(); return; }
    const novo = clone(estado());
    gravarCaminho(novo, caminhoOrigem, r.origem);
    if (!mesma) gravarCaminho(novo, caminhoDestino, r.destino);
    commit(novo);
    renderPreview(); renderTrilho(); renderPainelLateral();
    toast('Bloco movido.');
  });
  corpo.querySelectorAll('[data-livre-secao-op]').forEach(b => b.onclick = () => {
    if (b.dataset.livreSecaoOp === 'remover') { definirSelecaoPrevia(selecaoSecaoLivre(i)); const sel = selecaoPrevia; if (sel && sel.remover) sel.remover(); return; }
    const dir = b.dataset.livreSecaoOp === 'subir' ? -1 : 1;
    if (trocarEmLista('secoesLivre', i, dir)) { secaoAtual = 'livre:' + (i + dir); renderTrilho(); renderPainelLateral(); }
  });
  const addBloco = corpo.querySelectorAll('[data-livre-add]');
  addBloco.forEach(b => b.onclick = () => {
    // Sem data-livre-end: adiciona na seção aberta. Com: adiciona
    // DENTRO daquele contêiner (v21).
    const end = b.dataset.livreEnd ? analisarEnderecoLivre(b.dataset.livreEnd) : null;
    const caminho = end ? caminhoBlocoLivre(end) + '.blocos' : `${caminhoSecao}.blocos`;
    const arr = [...(lerCaminho(estado(), caminho) || []), blocoLivreNovo(b.dataset.livreAdd)];
    mudou(caminho, arr); renderTrilho(); renderPainelLateral();
    toast(end ? 'Bloco adicionado ao contêiner.' : 'Bloco adicionado à Seção ' + (i + 1) + '.');
  });
  const addSecao = corpo.querySelector('[data-livre-add-secao]');
  if (addSecao) addSecao.onclick = () => {
    const arr = [...(estado().secoesLivre || []), { respiro: 1, blocos: [] }];
    mudou('secoesLivre', arr);
    secaoAtual = 'livre:' + (arr.length - 1);
    renderTrilho(); renderPainelLateral();
    toast('Seção ' + arr.length + ' criada — vazia, pronta para compor.');
  };
  corpo.querySelectorAll('[data-livre-foto]').forEach(b => b.onclick = () => {
    const end = analisarEnderecoLivre(b.dataset.livreEnd);
    if (!end) return;
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = async () => {
      const arq = inp.files && inp.files[0]; if (!arq) return;
      try {
        const dados = await comprimirFoto(arq);
        mudou(`${caminhoBlocoLivre(end)}.foto`, { src: dados, foco: { x: 50, y: 20 }, focoMobile: null, zoom: 1, pb: false });
        renderPainelLateral();
      } catch (err) { toast('Não consegui ler essa foto.'); }
    };
    inp.click();
  });
}

function renderPainelLateral() {
  const corpo = $('#painel-corpo');
  document.querySelectorAll('.painel-abas button').forEach(x => x.setAttribute('aria-selected', x.dataset.aba === abaAtual ? 'true' : 'false'));
  const trilhoNomes = { conteudo: 'Conteúdo', design: 'Design', ajustes: 'Seus ajustes' };
  if (ehLivre(estado())) {
    // Painel da árvore (v19): Conteúdo = seção e blocos; Design =
    // dados da Página; Seus ajustes = a nota de onde os parâmetros
    // moram neste formato.
    const secaoNome = secaoAtual === 'livre-pagina' ? 'Página' : 'Seção ' + (indiceSecaoLivre() + 1);
    $('#painel-trilha').textContent = abaAtual === 'conteudo' ? secaoNome : trilhoNomes[abaAtual];
    if (abaAtual === 'conteudo') corpo.innerHTML = secaoAtual === 'livre-pagina' ? htmlLivrePagina() : htmlLivreConteudo();
    else if (abaAtual === 'design') corpo.innerHTML = htmlLivrePagina();
    else corpo.innerHTML = htmlLivreAjustes();
    ligarEventosLivre();
    return;
  }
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

// ————————————————— Fase 3, Bloco 1: documentos por cliente —————————————————
// A seção Documentos da ficha: os quatro documentos do serviço, cada
// um com a sua situação e as suas datas. O conteúdo de cada documento
// vem do modelo-mestre (Configurações → Modelos de documentos),
// preenchido com os dados desta ficha. A versão assinada anexada
// mora no estado (só neste aparelho — ver estado.js).
const ROTULOS_SITUACAO_DOC = {
  'para-enviar': 'Para enviar', 'enviado': 'Enviado',
  'assinado': 'Assinado', 'nao-se-aplica': 'Não se aplica'
};

function htmlDocumentos() {
  const e = estado();
  const docs = documentosDoEstado(e);
  const cartoes = DOCUMENTOS_SERVICO.map(d => {
    const reg = docs[d.id];
    const arq = reg.arquivo;
    return `<div class="faq-item-ed doc-cartao">
      <div class="topo"><strong>${d.nome}</strong><span class="selo ${reg.situacao === 'assinado' ? 'ok' : reg.situacao === 'enviado' ? '' : reg.situacao === 'nao-se-aplica' ? '' : 'alerta'}">${ROTULOS_SITUACAO_DOC[reg.situacao] || reg.situacao}</span></div>
      <label class="campo"><span>Situação</span><select data-campo="documentos.${d.id}.situacao">
        ${Object.entries(ROTULOS_SITUACAO_DOC).map(([v, r]) => `<option value="${v}" ${reg.situacao === v ? 'selected' : ''}>${r}</option>`).join('')}
      </select></label>
      <div class="doc-datas">
        <label class="campo"><span>Enviado em</span><input type="date" data-campo="documentos.${d.id}.enviadoEm" value="${reg.enviadoEm || ''}"></label>
        <label class="campo"><span>Assinado em</span><input type="date" data-campo="documentos.${d.id}.assinadoEm" value="${reg.assinadoEm || ''}"></label>
      </div>
      ${arq ? `<p class="meta" style="margin:.25rem 0 .5rem">Versão assinada anexada: <strong>${escHTML(arq.nome || 'arquivo')}</strong>${arq.tamanho ? ' (' + Math.max(1, Math.round(arq.tamanho / 1024)) + ' KB)' : ''}${arq.local ? ' — guardada num aparelho; neste, o arquivo não está.' : ''}</p>` : ''}
      <div class="doc-acoes">
        <button type="button" class="btn-neutro" data-doc-ver="${d.id}">Ver documento</button>
        ${d.id === 'contrato' ? `<button type="button" class="btn-laranja" data-doc-gerar="${d.id}">Gerar preenchido</button>` : ''}
        ${reg.situacao === 'para-enviar' ? `<button type="button" class="btn-neutro" data-doc-enviado="${d.id}">Marcar como enviado</button>` : ''}
        ${arq && !arq.local ? `<button type="button" class="btn-neutro" data-doc-baixar="${d.id}">Baixar versão assinada</button>` : ''}
        <button type="button" class="btn-neutro" data-doc-anexar="${d.id}">${arq ? 'Trocar versão assinada' : 'Anexar versão assinada'}</button>
        ${arq ? `<button type="button" class="btn-neutro perigo" data-doc-desanexar="${d.id}">Remover arquivo</button>` : ''}
      </div>
      <input type="file" id="doc-arquivo-${d.id}" accept="application/pdf,image/*" hidden>
    </div>`;
  }).join('');
  return grupo('Documentos do serviço',
    `<small class="dica" style="display:block;margin-bottom:.75rem">Os quatro documentos desta cliente. “Ver documento” e “Gerar preenchido” montam o documento a partir do modelo-mestre (Configurações → Modelos de documentos) com os dados da ficha — o que faltar, o Studio pede na hora ou mostra marcado no documento. A versão assinada anexada fica guardada <strong>somente neste aparelho</strong> (ela não vai para o repositório público do site).</small>` + cartoes);
}

// Abre o documento (modelo preenchido com os dados desta cliente)
// numa janela pronta para imprimir/salvar em PDF. Se faltarem campos
// — os que a ficha não tem (CPF, valores do projeto) ou campos da
// ficha ainda vazios — um formulário curto pede só o que falta, na
// hora; o que for digitado vale só para esta geração.
async function abrirDocumentoDaCliente(docId) {
  const DOCS = await carregarModuloDocumentos();
  if (!DOCS) return;
  const e = estado();
  const mestre = modelosDocumentos.modelos[docId];
  if (!mestre) { toast('Modelo deste documento não encontrado.'); return; }
  const valores = DOCS.valoresDoEstado(e);
  const faltam = DOCS.camposFaltantes(mestre.blocos, valores);
  const gerar = (manuais) => {
    const html = DOCS.gerarDocumentoHTML({ nome: DOCUMENTOS_SERVICO.find(d => d.id === docId).nome, blocos: mestre.blocos }, valores, manuais);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank');
    toast('Documento aberto numa nova janela — imprimir ou salvar em PDF é pelo navegador (Ctrl+P).');
  };
  if (!faltam.length) { gerar({}); return; }
  abrirModal('Antes de gerar — falta pouco', `
    <p>O documento usa campos que ainda não têm valor para esta cliente. Preencha o que quiser agora (vale só para esta geração e <strong>não</strong> é salvo na ficha); o que ficar vazio aparece marcado no documento.</p>
    ${faltam.map((f, i) => f.tipo === 'manual'
      ? `<label class="campo"><span>${escHTML(f.rotulo)} (o documento pede na hora)</span><input type="text" data-falta-manual="${escHTML(f.rotulo)}"></label>`
      : `<label class="campo"><span>${escHTML(f.rotulo)} — vem de: ${escHTML(f.origem)}</span><input type="text" data-falta-campo="${f.chave}" placeholder="Vazio na ficha — digite para esta geração"></label>`).join('')}`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Gerar documento', primario: true, acao: () => {
        const manuais = {};
        document.querySelectorAll('[data-falta-manual]').forEach(inp => { if (inp.value.trim()) manuais[inp.dataset.faltaManual] = inp.value.trim(); });
        document.querySelectorAll('[data-falta-campo]').forEach(inp => { if (inp.value.trim()) valores[inp.dataset.faltaCampo] = inp.value.trim(); });
        gerar(manuais);
      }
    }]);
}

function ligarEventosDocumentos(corpo) {
  corpo.querySelectorAll('[data-doc-ver]').forEach(b => b.onclick = () => abrirDocumentoDaCliente(b.dataset.docVer));
  corpo.querySelectorAll('[data-doc-gerar]').forEach(b => b.onclick = () => abrirDocumentoDaCliente(b.dataset.docGerar));
  corpo.querySelectorAll('[data-doc-enviado]').forEach(b => b.onclick = () => {
    const id = b.dataset.docEnviado;
    gravarCaminho(estado(), `documentos.${id}.situacao`, 'enviado');
    if (!documentosDoEstado(estado())[id].enviadoEm) {
      gravarCaminho(estado(), `documentos.${id}.enviadoEm`, new Date().toISOString().slice(0, 10));
    }
    commit(); renderPainelLateral();
    toast('Marcado como enviado.');
  });
  corpo.querySelectorAll('[data-doc-anexar]').forEach(b => b.onclick = () => {
    const inp = corpo.querySelector('#doc-arquivo-' + b.dataset.docAnexar);
    if (inp) inp.click();
  });
  corpo.querySelectorAll('input[id^="doc-arquivo-"]').forEach(inp => inp.addEventListener('change', () => {
    const arq = inp.files[0]; if (!arq) return;
    const id = inp.id.replace('doc-arquivo-', '');
    const leitor = new FileReader();
    leitor.onload = () => {
      gravarCaminho(estado(), `documentos.${id}.arquivo`, {
        nome: arq.name, tipo: arq.type, tamanho: arq.size, dados: leitor.result
      });
      gravarCaminho(estado(), `documentos.${id}.situacao`, 'assinado');
      gravarCaminho(estado(), `documentos.${id}.assinadoEm`, new Date().toISOString().slice(0, 10));
      commit(); renderPainelLateral();
      toast('Versão assinada anexada: ' + arq.name + ' (guardada neste aparelho).');
    };
    leitor.onerror = () => toast('Não consegui ler esse arquivo. Tente de novo.');
    leitor.readAsDataURL(arq);
  }));
  corpo.querySelectorAll('[data-doc-baixar]').forEach(b => b.onclick = () => {
    const reg = documentosDoEstado(estado())[b.dataset.docBaixar];
    if (!reg || !reg.arquivo || !reg.arquivo.dados) { toast('O arquivo desta versão assinada não está neste aparelho.'); return; }
    const a = document.createElement('a');
    a.href = reg.arquivo.dados;
    a.download = reg.arquivo.nome || 'documento-assinado';
    a.target = '_blank';
    a.click();
  });
  corpo.querySelectorAll('[data-doc-desanexar]').forEach(b => b.onclick = () => {
    const id = b.dataset.docDesanexar;
    if (!confirm('Remover o arquivo da versão assinada deste documento? A situação e as datas ficam.')) return;
    gravarCaminho(estado(), `documentos.${id}.arquivo`, null);
    commit(); renderPainelLateral();
  });
}

// ————————————————— Fase 3, Bloco 2: editor de modelos de documentos —————————————————
// NÃO é um editor de PDF: é um editor de DOCUMENTO (blocos) cuja
// saída é o PDF via impressão. Os campos variáveis são SELOS
// protegidos (spans contenteditable=false): apaga-se o selo inteiro
// ou nada, e cada selo mostra de onde o dado vem. Editar o mestre
// não toca em documento já enviado/assinado — eles são cópias.
let docEd = null;          // { docId, sujo }
let docEdSelecao = null;   // { el, range } — último cursor num bloco
let timerPreviaDoc = null;

const ROTULOS_TIPO_BLOCO = {
  titulo: 'Título do documento', meta: 'Linha fina (cidade · data)',
  paragrafo: 'Parágrafo', clausula: 'Cláusula numerada', subtitulo: 'Subtítulo',
  lista: 'Lista', dado: 'Linha rótulo : valor', assinatura: 'Assinatura'
};
const DOC_BLOCO_NOVO = {
  titulo: () => ({ tipo: 'titulo', rotulo: '', texto: 'Novo título' }),
  meta: () => ({ tipo: 'meta', esquerda: 'Recife', direita: '{{data-extenso}}' }),
  paragrafo: () => ({ tipo: 'paragrafo', texto: 'Novo parágrafo…' }),
  clausula: () => ({ tipo: 'clausula', texto: 'Nova seção' }),
  subtitulo: () => ({ tipo: 'subtitulo', texto: 'Novo subtítulo' }),
  lista: () => ({ tipo: 'lista', itens: ['Primeiro item'] }),
  dado: () => ({ tipo: 'dado', rotulo: 'Rótulo', texto: 'Valor' }),
  assinatura: () => ({ tipo: 'assinatura', rotulo: 'Assinatura', nome: '{{nome-cliente}}', detalhe: '', area: '<strong>Assinatura eletrônica</strong> — ' })
};

async function abrirEditorModelo(docId) {
  const D = await carregarModuloDocumentos();
  if (!D) return;
  docEd = { docId, sujo: false };
  docEdSelecao = null;
  $('#doced-titulo').textContent = 'Modelo — ' + (DOCUMENTOS_SERVICO.find(d => d.id === docId) || {}).nome;
  $('#doced-campos').innerHTML = D.CAMPOS_VARIAVEIS.map(c =>
    `<button type="button" class="btn-neutro mini" data-selo="${c.chave}" title="Vem de: ${escHTML(c.origem)}">${c.rotulo}</button>`).join('');
  document.querySelectorAll('#doced-campos [data-selo]').forEach(b => b.onclick = () => {
    inserirSeloDocEd(D.textoParaEditor('{{' + b.dataset.selo + '}}'));
  });
  $('#doced').hidden = false;
  renderDocEd();
}

function fecharEditorModelo(forcar) {
  if (docEd && docEd.sujo && !forcar &&
      !confirm('Há alterações não salvas neste modelo. Fechar e perdê-las?')) return;
  $('#doced').hidden = true;
  docEd = null; docEdSelecao = null;
}

function pintarVersaoDocEd() {
  const m = modelosDocumentos.modelos[docEd.docId];
  const n = (m.historico || []).length;
  $('#doced-versao').textContent =
    (n ? `${n} ${n === 1 ? 'versão anterior guardada' : 'versões anteriores guardadas'} no histórico` : 'Versão original — a dos documentos do serviço') +
    (docEd.sujo ? ' · alterações não salvas' : '');
}

function htmlBlocoDocEd(D, b, i) {
  const textoEd = t => `<div class="doced-texto" contenteditable="true" data-bi="${i}">${D.textoParaEditor(t || '')}</div>`;
  const cab = `<div class="topo"><strong>${ROTULOS_TIPO_BLOCO[b.tipo] || b.tipo}${b.tipo === 'paragrafo' && b.cartao ? ' · cartão' : ''}${b.tipo === 'paragrafo' && b.sub ? ' · subtítulo do documento' : ''}${b.tipo === 'paragrafo' && b.nota ? ' · nota pequena' : ''}</strong><span><button class="btn-neutro mini" data-doced-op="subir" data-bi="${i}">↑</button> <button class="btn-neutro mini" data-doced-op="descer" data-bi="${i}">↓</button> <button class="btn-neutro mini perigo" data-doced-op="remover" data-bi="${i}">Remover</button></span></div>`;
  let corpo = '';
  if (b.tipo === 'titulo') {
    corpo = `<label class="campo"><span>Rótulo (linha pequena acima do título)</span><input type="text" data-doced-rotulo value="${escHTML(b.rotulo || '')}"></label>` + textoEd(b.texto);
  } else if (b.tipo === 'meta') {
    corpo = `<span class="doced-rotulo-parte">À esquerda</span>` + textoEd(b.esquerda) + `<span class="doced-rotulo-parte">À direita</span>` + textoEd(b.direita);
  } else if (b.tipo === 'dado') {
    corpo = `<label class="campo"><span>Rótulo</span><input type="text" data-doced-rotulo value="${escHTML(b.rotulo || '')}"></label>` + textoEd(b.texto);
  } else if (b.tipo === 'lista') {
    corpo = (b.itens || []).map((item, ii) => `<div class="doced-item-linha"><div class="doced-texto doced-item" contenteditable="true" data-bi="${i}" data-ii="${ii}">${D.textoParaEditor(item)}</div><button class="btn-neutro mini perigo" data-doced-item-remover="${ii}" data-bi="${i}">✕</button></div>`).join('') +
      `<button class="btn-neutro mini" data-doced-item-add data-bi="${i}">+ Item</button>`;
  } else if (b.tipo === 'assinatura') {
    corpo = `<label class="campo"><span>Quem assina (rótulo)</span><input type="text" data-doced-rotulo value="${escHTML(b.rotulo || '')}"></label>` +
      `<span class="doced-rotulo-parte">Nome</span>` + textoEd(b.nome) +
      `<span class="doced-rotulo-parte">Dados sob o nome</span>` + textoEd(b.detalhe) +
      `<span class="doced-rotulo-parte">Área da assinatura</span>` + textoEd(b.area);
  } else {
    corpo = textoEd(b.texto);
    if (b.tipo === 'paragrafo' && b.cartao) {
      corpo = `<label class="campo"><span>Rótulo do cartão</span><input type="text" data-doced-rotulo value="${escHTML(b.rotulo || '')}"></label>` + corpo;
    }
  }
  const flags = [
    b.sub ? 'data-flag-sub="1"' : '', b.cartao ? 'data-flag-cartao="1"' : '',
    b.nota ? 'data-flag-nota="1"' : '', b.numero ? `data-numero="${escHTML(b.numero)}"` : ''
  ].join(' ');
  return `<div class="faq-item-ed doc-bloco" data-tipo="${b.tipo}" data-bi="${i}" ${flags}>${cab}${corpo}</div>`;
}

function renderDocEd() {
  const D = DOCS;
  const m = modelosDocumentos.modelos[docEd.docId];
  $('#doced-blocos').innerHTML = m.blocos.map((b, i) => htmlBlocoDocEd(D, b, i)).join('') ||
    '<p class="meta">Nenhum bloco. Adicione o primeiro pelo rodapé.</p>';
  pintarVersaoDocEd();
  ligarEventosDocEd();
  atualizarPreviaDocEd();
}

function ligarEventosDocEd() {
  const caixa = $('#doced-blocos');
  caixa.querySelectorAll('[data-doced-op]').forEach(b => b.onclick = () => {
    const blocos = lerBlocosDocEd();
    const i = Number(b.dataset.bi);
    if (b.dataset.docedOp === 'remover') {
      if (!confirm('Remover este bloco do modelo? (Só vale ao salvar a nova versão.)')) return;
      blocos.splice(i, 1);
    } else {
      const j = b.dataset.docedOp === 'subir' ? i - 1 : i + 1;
      if (j < 0 || j >= blocos.length) return;
      [blocos[i], blocos[j]] = [blocos[j], blocos[i]];
    }
    modelosDocumentos.modelos[docEd.docId].blocos = blocos;
    marcarDocEdSujo();
    renderDocEd();
  });
  caixa.querySelectorAll('[data-doced-item-add]').forEach(b => b.onclick = () => {
    const blocos = lerBlocosDocEd();
    blocos[Number(b.dataset.bi)].itens.push('Novo item');
    modelosDocumentos.modelos[docEd.docId].blocos = blocos;
    marcarDocEdSujo(); renderDocEd();
  });
  caixa.querySelectorAll('[data-doced-item-remover]').forEach(b => b.onclick = () => {
    const blocos = lerBlocosDocEd();
    blocos[Number(b.dataset.bi)].itens.splice(Number(b.dataset.docedItemRemover), 1);
    modelosDocumentos.modelos[docEd.docId].blocos = blocos;
    marcarDocEdSujo(); renderDocEd();
  });
  caixa.querySelectorAll('.doced-texto').forEach(el => {
    el.addEventListener('input', () => { marcarDocEdSujo(); atualizarPreviaDocEd(); });
    el.addEventListener('paste', ev => {
      ev.preventDefault();
      const texto = (ev.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, texto);
    });
    el.addEventListener('focus', guardarSelecaoDocEd);
    el.addEventListener('keyup', guardarSelecaoDocEd);
    el.addEventListener('mouseup', guardarSelecaoDocEd);
  });
  caixa.querySelectorAll('[data-doced-rotulo]').forEach(inp => inp.addEventListener('input', () => { marcarDocEdSujo(); atualizarPreviaDocEd(); }));
}

function guardarSelecaoDocEd() {
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const el = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  const caixaTexto = el && el.closest ? el.closest('.doced-texto') : null;
  if (caixaTexto) docEdSelecao = { el: caixaTexto, range: range.cloneRange() };
}

function inserirSeloDocEd(htmlSelo) {
  if (!docEd) return;
  const alvo = docEdSelecao && document.contains(docEdSelecao.el) ? docEdSelecao : null;
  if (alvo) {
    const sel = window.getSelection();
    const range = alvo.range;
    sel.removeAllRanges(); sel.addRange(range);
    range.deleteContents();
    const frag = document.createRange().createContextualFragment(htmlSelo + ' ');
    const ultimo = frag.lastChild;
    range.insertNode(frag);
    const r2 = document.createRange();
    r2.setStartAfter(ultimo); r2.collapse(true);
    sel.removeAllRanges(); sel.addRange(r2);
    docEdSelecao = { el: alvo.el, range: r2 };
  } else {
    const primeiro = document.querySelector('#doced-blocos .doced-texto');
    if (primeiro) { primeiro.insertAdjacentHTML('beforeend', htmlSelo + ' '); primeiro.focus(); }
    else { toast('Adicione um bloco de texto primeiro — o campo entra dentro de um bloco.'); return; }
  }
  marcarDocEdSujo(); atualizarPreviaDocEd();
}

// Serializa uma área editável de volta para o texto do bloco: os
// selos viram {{campo}} de novo; strong/em/a/br sobrevivem; o resto
// vira texto puro.
function serializarDocEd(el) {
  let out = '';
  const andar = no => {
    no.childNodes.forEach(n => {
      if (n.nodeType === 3) out += n.textContent;
      else if (n.nodeType === 1) {
        if (n.classList && n.classList.contains('selo-campo')) {
          out += n.dataset.campo === 'manual' ? `{{manual|${n.dataset.rotulo || ''}}}` : `{{${n.dataset.campo}}}`;
        } else if (n.tagName === 'BR') out += '<br>';
        else if (['STRONG', 'B', 'EM', 'I', 'U'].includes(n.tagName)) { out += `<${n.tagName.toLowerCase()}>`; andar(n); out += `</${n.tagName.toLowerCase()}>`; }
        else if (n.tagName === 'A') { out += `<a href="${n.getAttribute('href') || ''}">`; andar(n); out += '</a>'; }
        else if (n.tagName === 'DIV' || n.tagName === 'P') { if (out && !out.endsWith('<br>')) out += '<br>'; andar(n); }
        else andar(n);
      }
    });
  };
  andar(el);
  return out.replace(/ /g, ' ').replace(/^(<br>)+/, '').replace(/(<br>)+$/, '').trim();
}

function lerBlocosDocEd() {
  const cartoes = [...document.querySelectorAll('#doced-blocos .doc-bloco')];
  return cartoes.map(cartao => {
    const tipo = cartao.dataset.tipo;
    const textos = [...cartao.querySelectorAll(':scope > .doced-texto, :scope .doced-item-linha .doced-texto')];
    const rotuloInp = cartao.querySelector('[data-doced-rotulo]');
    const rotulo = rotuloInp ? rotuloInp.value : undefined;
    const flags = {};
    if (cartao.dataset.flagSub) flags.sub = true;
    if (cartao.dataset.flagCartao) flags.cartao = true;
    if (cartao.dataset.flagNota) flags.nota = true;
    if (tipo === 'titulo') return { tipo, rotulo: rotulo || '', texto: serializarDocEd(textos[0]) };
    if (tipo === 'meta') return { tipo, esquerda: serializarDocEd(textos[0]), direita: serializarDocEd(textos[1]) };
    if (tipo === 'dado') return { tipo, rotulo: rotulo || '', texto: serializarDocEd(textos[0]) };
    if (tipo === 'lista') return { tipo, itens: textos.map(serializarDocEd) };
    if (tipo === 'assinatura') return { tipo, rotulo: rotulo || '', nome: serializarDocEd(textos[0]), detalhe: serializarDocEd(textos[1]), area: serializarDocEd(textos[2]) };
    if (tipo === 'clausula') { const b = { tipo, texto: serializarDocEd(textos[0]) }; if (cartao.dataset.numero) b.numero = cartao.dataset.numero; return b; }
    const b = { tipo, texto: serializarDocEd(textos[0]), ...flags };
    if (flags.cartao) b.rotulo = rotulo || '';
    return b;
  });
}

function marcarDocEdSujo() {
  if (docEd) { docEd.sujo = true; pintarVersaoDocEd(); }
}

function atualizarPreviaDocEd() {
  clearTimeout(timerPreviaDoc);
  timerPreviaDoc = setTimeout(() => {
    if (!docEd || !DOCS) return;
    const nome = (DOCUMENTOS_SERVICO.find(d => d.id === docEd.docId) || {}).nome || 'Documento';
    const html = DOCS.gerarDocumentoHTML({ nome, blocos: lerBlocosDocEd() }, DOCS.valoresExemplo());
    const ifr = $('#doced-iframe');
    ifr.srcdoc = html;
    const folha = ifr.parentElement;
    const escala = Math.min(1, folha.clientWidth / 794);
    ifr.style.transform = `scale(${escala})`;
    folha.style.height = Math.round(1123 * escala) + 'px';
  }, 300);
}

$('#doced-fechar').addEventListener('click', () => fecharEditorModelo(false));
$('#doced-salvar').addEventListener('click', () => {
  if (!docEd) return;
  const m = modelosDocumentos.modelos[docEd.docId];
  const blocosNovos = lerBlocosDocEd();
  m.historico = [...(m.historico || []), { em: new Date().toISOString(), blocos: m.blocos }].slice(-12);
  m.blocos = blocosNovos;
  docEd.sujo = false;
  salvarModelosDocumentos();
  pintarVersaoDocEd();
  toast('Nova versão do modelo salva. Documentos já enviados ou assinados não mudam.');
});
$('#doced-historico').addEventListener('click', () => {
  if (!docEd) return;
  const m = modelosDocumentos.modelos[docEd.docId];
  const hist = [...(m.historico || [])].reverse();
  abrirModal('Histórico do modelo — ' + m.nome, `
    <p style="margin-bottom:.75rem">Cada “Salvar nova versão” guarda a anterior aqui. Restaurar traz a versão escolhida para a edição — ela só vira a versão do modelo quando você salvar de novo.</p>
    ${hist.length ? hist.map((h, i) => `<div class="check"><span>🕘</span><span>${new Date(h.em).toLocaleString('pt-BR')} · ${h.blocos.length} blocos<br><button type="button" class="btn-neutro mini" data-hist-restaurar="${(m.historico.length - 1) - i}" style="margin-top:.35rem">Restaurar esta versão na edição</button></span></div>`).join('') : '<p class="meta">Nenhuma versão anterior ainda — a primeira nasce no primeiro “Salvar nova versão”.</p>'}`);
  document.querySelectorAll('[data-hist-restaurar]').forEach(b => b.onclick = () => {
    const versao = modelosDocumentos.modelos[docEd.docId].historico[Number(b.dataset.histRestaurar)];
    if (!versao) return;
    modelosDocumentos.modelos[docEd.docId].blocos = clone(versao.blocos);
    fecharModal();
    marcarDocEdSujo();
    renderDocEd();
    toast('Versão restaurada na edição — confira e salve como nova versão para valer.');
  });
});
$('#doced-exemplo').addEventListener('click', () => {
  if (!docEd || !DOCS) return;
  const nome = (DOCUMENTOS_SERVICO.find(d => d.id === docEd.docId) || {}).nome || 'Documento';
  const html = DOCS.gerarDocumentoHTML({ nome, blocos: lerBlocosDocEd() }, DOCS.valoresExemplo());
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank');
});
$('#doced-campo-manual').addEventListener('click', () => {
  const rotulo = prompt('Rótulo do campo a preencher na hora de gerar (ex.: CPF da cliente):');
  if (!rotulo || !rotulo.trim()) return;
  inserirSeloDocEd(DOCS.textoParaEditor('{{manual|' + rotulo.trim() + '}}'));
});
$('#doced-novo').addEventListener('click', () => {
  if (!docEd) return;
  const fab = DOC_BLOCO_NOVO[$('#doced-novo-tipo').value];
  if (!fab) return;
  const blocos = lerBlocosDocEd();
  blocos.push(fab());
  modelosDocumentos.modelos[docEd.docId].blocos = blocos;
  marcarDocEdSujo(); renderDocEd();
});

function htmlConteudo() {
  const e = estado();
  switch (secaoAtual) {
    case 'documentos': return htmlDocumentos();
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
      e.paraQuem.cartoes.map((c, i) => `<div class="faq-item-ed" data-item-painel="paraQuem.cartoes:${i}"><div class="topo"><strong>Cartão ${i + 1}</strong><span><button class="btn-neutro mini" data-listaop="paraQuem.cartoes" data-op="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-listaop="paraQuem.cartoes" data-op="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-listaop="paraQuem.cartoes" data-op="remover" data-i="${i}">Remover</button></span></div>${campo(`paraQuem.cartoes.${i}.frase`, 'Frase de abertura')}${campo(`paraQuem.cartoes.${i}.titulo`, 'Título')}${campo(`paraQuem.cartoes.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      `<button class="btn-neutro" data-listaop="paraQuem.cartoes" data-op="adicionar" data-novo='{"frase":"","titulo":"","texto":""}'>+ Adicionar cartão</button>` +
      campo('paraQuem.disposicao', 'Disposição dos cartões', 'select', { valores: [['grade', 'Grade'], ['lista', 'Lista']] }));
    case 'citacao': return grupo('Citação',
      campo('citacao.frase', 'Frase', 'textarea') + campo('citacao.autoria', 'Autoria') +
      `<label class="campo"><span>Tamanho da citação</span><input type="range" min="0.8" max="1.3" step="0.05" data-campo="design.citacaoTamanho" value="${e.design.citacaoTamanho || 1}"></label>`);
    case 'como-funciona': return grupo(e.comoFunciona.tituloSecao || 'Como funciona',
      campo('comoFunciona.tituloSecao', 'Título da seção') +
      e.comoFunciona.passos.map((p, i) => `<div class="faq-item-ed" data-item-painel="comoFunciona.passos:${i}"><div class="topo"><strong>Passo ${i + 1}</strong><span><button class="btn-neutro mini" data-listaop="comoFunciona.passos" data-op="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-listaop="comoFunciona.passos" data-op="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-listaop="comoFunciona.passos" data-op="remover" data-i="${i}">Remover</button></span></div>${campo(`comoFunciona.passos.${i}.titulo`, 'Título')}${campo(`comoFunciona.passos.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      `<button class="btn-neutro" data-listaop="comoFunciona.passos" data-op="adicionar" data-novo='{"titulo":"","texto":""}'>+ Adicionar passo</button>` +
      campo('comoFunciona.botaoMeio', 'Texto do botão intermediário') +
      fotoCampanhaHTML('comoFunciona.foto', 'Foto própria da seção (opcional)') +
      `<small class="dica">Com foto própria, ela aparece ao lado dos passos. Sem foto própria, aparece a foto do Sobre — a menos que o Sobre mostre a foto nele.</small>`);
    case 'espaco': return grupo(e.espaco.titulo || 'O espaço',
      campo('espaco.titulo', 'Título da seção') + campo('espaco.texto', 'Texto', 'textarea') +
      fotoCampo('espaco1', 'Foto 1 do consultório') + fotoCampo('espaco2', 'Foto 2 do consultório') +
      campo('espaco.enderecoLinha', 'Linha do endereço'));
    case 'sobre': return grupo(e.sobre.titulo || 'Sobre',
      campo('sobre.titulo', 'Título da seção') + campo('sobre.texto', 'Texto sobre a profissional', 'textarea') +
      `<label class="campo"><span>Onde a foto aparece</span><select data-campo="sobre.mostrarFoto"><option value="false" ${!e.sobre.mostrarFoto ? 'selected' : ''}>No Como funciona (padrão)</option><option value="true" ${e.sobre.mostrarFoto ? 'selected' : ''}>No Sobre, ao lado do texto</option></select></label>` +
      fotoCampo('sobre', e.sobre.mostrarFoto ? 'Foto da seção (aparece no Sobre)' : 'Foto da seção (aparece no Como funciona)') +
      campo('sobre.botao', 'Texto do botão no fim do Sobre (vazio = sem botão)'));
    case 'faq': return grupo(e.faqTitulo || 'Perguntas frequentes',
      campo('faqTitulo', 'Título da seção') +
      e.faq.map((item, i) => `<div class="faq-item-ed" data-item-painel="faq:${i}"><div class="topo"><strong>Pergunta ${i + 1}</strong><span><button class="btn-neutro mini" data-faq="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-faq="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-faq="remover" data-i="${i}">Remover</button></span></div>${campo(`faq.${i}.p`, 'Pergunta')}${campo(`faq.${i}.r`, 'Resposta (linha maior)')}${campo(`faq.${i}.r2`, 'Complemento (linha menor)')}</div>`).join('') +
      `<button class="btn-neutro" data-faq="adicionar">+ Adicionar pergunta</button>
       <small class="dica">Acordeão fixo do sistema: um aberto por vez, hover no desktop e toque no mobile.</small>`);
    case 'convite': return grupo('Convite final e rodapé',
      campo('convite.titulo', 'Título da seção') + campo('convite.texto', 'Texto do convite', 'textarea') +
      campo('convite.botaoFinal', 'Texto do botão final') +
      `<label class="campo"><span>Preço no convite final</span><select data-campo="convite.mostrarPreco"><option value="true" ${e.convite.mostrarPreco !== false ? 'selected' : ''}>Ligado</option><option value="false" ${e.convite.mostrarPreco === false ? 'selected' : ''}>Desligado</option></select></label>` +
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
      if (el.dataset.campo.endsWith('.credito') || el.dataset.campo.endsWith('dominioConectado') || el.dataset.campo.endsWith('.https') || el.dataset.campo.endsWith('.mostrarFoto') || el.dataset.campo.endsWith('.mostrarPreco')) v = v === 'true';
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
    mudou('design.ordem', ordem); renderTrilho(); renderPainelLateral();
  });
  // Listas de conteúdo dos modelos (cartões de Para quem é, passos
  // de Como funciona): adicionar, remover e reordenar — o gerador
  // sempre aceitou qualquer quantidade; o editor é que fixava em 3.
  corpo.querySelectorAll('[data-listaop]').forEach(b => b.onclick = () => {
    const caminho = b.dataset.listaop;
    const arr = [...(lerCaminho(estado(), caminho) || [])];
    const i = Number(b.dataset.i);
    if (b.dataset.op === 'adicionar') { try { arr.push(JSON.parse(b.dataset.novo || '{}')); } catch (e) { arr.push({}); } }
    if (b.dataset.op === 'remover') arr.splice(i, 1);
    if (b.dataset.op === 'subir' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    if (b.dataset.op === 'descer' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
    mudou(caminho, arr); renderPainelLateral();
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
  // Fotos por caminho no painel de cliente (v24): a foto própria
  // do Como funciona usa os mesmos botões da campanha (Trocar,
  // Banco de mídia, Enquadrar) — as funções são genéricas por
  // caminho, a ligação é que só existia no painel das páginas dele.
  corpo.querySelectorAll('[data-trocar-foto]').forEach(b => b.onclick = () =>
    trocarFotoCaminho(b.dataset.trocarFoto, b.dataset.rotuloFoto || 'Foto'));
  corpo.querySelectorAll('[data-banco-foto]').forEach(b => b.onclick = () => {
    const caminho = b.dataset.bancoFoto;
    abrirBancoMidia({
      titulo: 'Banco de mídia — escolher a foto',
      aoEscolher: (src) => { mudou(caminho + '.src', src); renderPainelLateral(); }
    });
  });
  corpo.querySelectorAll('[data-enquadrar-foto]').forEach(b => b.onclick = () =>
    abrirCropCaminho(b.dataset.enquadrarFoto, b.dataset.rotuloFoto || 'Foto'));
  ligarEventosDocumentos(corpo);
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
  const registroFotos = registroBancoAtual().filter(r => r.tipo === 'foto')
    .map(r => ({ src: r.src, rotulo: r.nome }));
  const grade = itens => `<div class="foto-grade">${itens.map(g => `<button type="button" class="foto-opcao" data-add-foto="${escHTML(g.src)}"><img src="${escHTML(g.src)}" alt=""><span>${escHTML(g.rotulo)}</span></button>`).join('')}</div>`;
  abrirModal('Adicionar foto — ' + (ROTULOS_SLOT[slot] || slot), `
    <p style="margin:.2rem 0 .25rem"><strong>Galeria do modelo</strong></p>
    ${grade(GALERIA_MODELO)}
    ${registroFotos.length ? `<p style="margin:.2rem 0 .25rem"><strong>Banco de mídia</strong></p>${grade(registroFotos)}` : ''}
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

let cropAtual = null; // { caminho, rotulo, slot?, aparelho, foco, zoom, pb, proporcao? }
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
  $('#crop-palco').style.aspectRatio = cropAtual.proporcao || proporcaoDoSlot(cropAtual.slot, cropAtual.aparelho);
}
function abrirCrop(slot) {
  abrirCropAlvo('fotos.' + slot,
    (({ hero: 'foto principal', sobre: 'foto da seção', espaco1: 'foto 1 do espaço', espaco2: 'foto 2 do espaço', og: 'imagem de compartilhamento', capa: 'foto de capa (Links)', retrato: 'foto de perfil (Links)' })[slot] || slot),
    slot);
}
// Enquadramento de QUALQUER foto por caminho (Fase 3): as fotos das
// galerias das páginas do Jonas ganham o mesmo enquadramento por
// ponto focal dos campos de foto — o alvo é o caminho no estado
// (ex.: conteudo.blocos.2.fotos.0) e o foco/zoom/P&B gravam na
// própria foto-objeto, que o gerador honra via estiloFoco.
function abrirCropCaminho(caminho, rotulo) {
  abrirCropAlvo(caminho, rotulo, null);
}
function abrirCropAlvo(caminho, rotulo, slot) {
  const foto = lerCaminho(estado(), caminho);
  if (!foto || !foto.src) { toast('Esta foto ainda não tem imagem — adicione uma primeiro.'); return; }
  const ehSlot = !!slot;
  cropAtual = {
    caminho, slot, aparelho: 'desktop',
    foco: { ...(foto.foco || { x: 50, y: ehSlot ? 20 : 50 }) },
    zoom: foto.zoom || 1, pb: !!foto.pb,
    proporcao: ehSlot ? null : (foto.largura && foto.altura ? `${foto.largura} / ${foto.altura}` : (foto.razao ? `${foto.razao} / 1` : '4 / 3'))
  };
  $('#crop-titulo').textContent = 'Enquadrar — ' + rotulo;
  // Nas páginas do Jonas os srcs das fotos são relativos à página: a
  // TELA do enquadramento resolve contra o endereço da página (o
  // estado continua guardando o src relativo, intacto).
  let srcTela = foto.src;
  if (ehJonas(estado()) && !/^(data:|https?:|\/)/i.test(foto.src) && estado().pagina && estado().pagina.url) {
    try { srcTela = new URL(foto.src, estado().pagina.url).href; } catch (e) { /* fica o src cru */ }
  }
  const img = $('#crop-img'); img.src = srcTela;
  $('#crop-zoom').value = cropAtual.zoom;
  $('#crop-pb').checked = cropAtual.pb;
  // O alternador desktop/celular só existe para os slots (é onde o
  // site tem focoMobile); foto de galeria tem um foco só.
  const segAp = document.querySelector('#crop .segmentado');
  if (segAp) segAp.style.display = ehSlot ? '' : 'none';
  $('#crop-ap-desktop').classList.add('ativo');
  $('#crop-ap-mobile').classList.remove('ativo');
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
  // Pinça (v18): a dica da tela prometia "pinça para o zoom" desde
  // sempre, mas o gesto NÃO existia — só arrasto, roda do mouse e
  // deslizante (achado da varredura, provado com toque emulado:
  // dois dedos não mudavam nada). Agora os ponteiros ativos são
  // rastreados: com dois dedos, a razão entre a distância atual e
  // a do início da pinça escala o zoom (com o mesmo ímã das
  // paradas inteiras); com um dedo, vale o arrasto de sempre.
  const ponteiros = new Map();
  let pincaBase = null;
  const encerrar = () => {
    arrastando = null;
    pincaBase = null;
    palco.classList.remove('arrastando');
    guiaV.classList.remove('acesa'); guiaH.classList.remove('acesa');
  };
  palco.onpointerdown = ev => {
    ponteiros.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    palco.setPointerCapture(ev.pointerId);
    palco.classList.add('arrastando');
    if (ponteiros.size === 2) {
      const [a, b] = [...ponteiros.values()];
      pincaBase = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: cropAtual.zoom };
      arrastando = null; // a pinça substitui o arrasto
    } else {
      arrastando = { x: ev.clientX, y: ev.clientY, foco: { ...cropAtual.foco } };
    }
  };
  palco.onpointermove = ev => {
    if (!ponteiros.has(ev.pointerId)) return;
    ponteiros.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pincaBase && ponteiros.size === 2) {
      const [a, b] = [...ponteiros.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pincaBase.dist > 0) {
        cropAtual.zoom = imaZoom(Math.min(3, Math.max(1, pincaBase.zoom * dist / pincaBase.dist)));
        $('#crop-zoom').value = cropAtual.zoom;
        aplicarCropPreview();
      }
      return;
    }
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
  const soltar = ev => {
    ponteiros.delete(ev.pointerId);
    if (ponteiros.size < 2) pincaBase = null;
    if (ponteiros.size === 0) encerrar();
    else if (ponteiros.size === 1) {
      // Sobrou um dedo: o arrasto recomeça dele, sem salto.
      const [p] = [...ponteiros.values()];
      arrastando = { x: p.x, y: p.y, foco: { ...cropAtual.foco } };
    }
  };
  palco.onpointerup = soltar;
  palco.onpointercancel = soltar;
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
  const foto = lerCaminho(estado(), cropAtual.caminho);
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
  const base = cropAtual.caminho;
  if (cropAtual.aparelho === 'mobile') mudou(`${base}.focoMobile`, { ...cropAtual.foco }, true);
  else mudou(`${base}.foco`, { ...cropAtual.foco }, true);
  gravarCaminho(estado(), `${base}.zoom`, cropAtual.zoom);
  gravarCaminho(estado(), `${base}.pb`, cropAtual.pb);
  commit(); renderPreview(true);
  // Se o alvo é foto de galeria, o painel mostra o painel de novo
  // (a prévia já reflete o foco via estiloFoco).
  if (!cropAtual.slot) renderPainelLateral();
  $('#crop').hidden = true; cropAtual = null;
  toast('Enquadramento aplicado ao rascunho.');
});

// ————————————————— Fase 3, Bloco 3: banco de mídia —————————————————
// O banco é uma VISÃO sobre os estados, não uma cópia: itens
// derivados (o que já está usado, com o lugar do uso) + um registro
// de itens adicionados e ainda não usados. Na cliente, o registro
// mora no estado dela (midiaBanco). Nas páginas do Jonas, o registro
// é do programa neste aparelho (editor-sites:banco-jonas) — as fotos
// dele são arquivos do site, não de uma página só. Item derivado não
// se exclui do banco (ele mora na página); item do registro que está
// em uso pede confirmação com a lista de usos — e excluir do banco
// nunca tira a foto da página: ela guarda a própria referência.
const CHAVE_BANCO_JONAS = 'editor-sites:banco-jonas';
let midiaUI = { busca: '', tipo: 'todas', escopo: 'pagina', aoEscolher: null };

function bancoJonas() {
  try { const j = JSON.parse(localStorage.getItem(CHAVE_BANCO_JONAS)); return Array.isArray(j) ? j : []; }
  catch (e) { return []; }
}
function salvarBancoJonas(lista) {
  try { localStorage.setItem(CHAVE_BANCO_JONAS, JSON.stringify(lista)); } catch (e) { /* cota: vale em memória */ }
}
function registroBancoAtual() {
  if (!atual) return [];
  return ehJonas(estado()) ? bancoJonas() : midiaBancoDoEstado(estado());
}
function gravarRegistroBancoAtual(novo) {
  if (ehJonas(estado())) salvarBancoJonas(novo);
  else { gravarCaminho(estado(), 'midiaBanco', novo); commit(); }
}
function derivadosBancoAtual(escopo) {
  const e = estado();
  if (!ehJonas(e)) return coletarMidiasDoSite(e);
  if (escopo !== 'tudo') return coletarMidiasDaPaginaJonas(e);
  const porSrc = new Map();
  (carregarIndice() || []).forEach(id => {
    const reg = carregarRegistro(id);
    if (!reg || !ehJonas(reg.rascunho) || regArquivado(reg)) return;
    for (const item of coletarMidiasDaPaginaJonas(reg.rascunho)) {
      const rotulo = nomePaginaJonas(reg.rascunho);
      const usos = item.usos.map(u => rotulo + ' · ' + u);
      if (porSrc.has(item.src)) {
        const ex = porSrc.get(item.src);
        ex.usos = [...new Set([...ex.usos, ...usos])];
      } else {
        porSrc.set(item.src, { ...item, usos, paginaUrl: reg.rascunho.pagina && reg.rascunho.pagina.url });
      }
    }
  });
  return [...porSrc.values()];
}
function srcExibicaoMidia(src, item) {
  const e = estado();
  if (e && ehJonas(e) && !/^(data:|https?:|\/)/i.test(src)) {
    const base = (item && item.paginaUrl) || (e.pagina && e.pagina.url);
    if (base) { try { return new URL(src, base).href; } catch (err) { /* fica o src cru */ } }
  }
  return src;
}
function abrirBancoMidia(opcoes = {}) {
  if (!atual) return;
  midiaUI = { busca: '', tipo: 'todas', escopo: 'pagina', aoEscolher: opcoes.aoEscolher || null };
  $('#midia-titulo').textContent = opcoes.titulo || (ehJonas(estado())
    ? 'Banco de mídia — jonasaraujo.com'
    : 'Banco de mídia — ' + nomeExibicao(estado()));
  const sel = $('#midia-escopo');
  sel.hidden = !ehJonas(estado());
  sel.value = 'pagina';
  $('#midia-busca').value = '';
  document.querySelectorAll('#midia-tipo [data-mtipo]').forEach(b => b.classList.toggle('ativo', b.dataset.mtipo === 'todas'));
  $('#midia').hidden = false;
  renderBancoMidia();
}
function fecharBancoMidia() { $('#midia').hidden = true; midiaUI.aoEscolher = null; }
function renderBancoMidia() {
  const derivados = derivadosBancoAtual(midiaUI.escopo);
  let itens = juntarBanco(derivados, registroBancoAtual());
  const q = midiaUI.busca.trim().toLowerCase();
  itens = itens.filter(i => (midiaUI.tipo === 'todas' || i.tipo === midiaUI.tipo) &&
    (!q || i.nome.toLowerCase().includes(q) || i.src.toLowerCase().includes(q)));
  const grade = $('#midia-grade');
  grade.innerHTML = itens.length ? itens.map((i, ix) => `
    <div class="midia-item">
      ${i.tipo === 'video'
        ? '<div class="midia-video"><span>▶</span><small>vídeo</small></div>'
        : `<img src="${escHTML(srcExibicaoMidia(i.src, i))}" alt="" loading="lazy">`}
      <div class="midia-meta">
        <strong>${escHTML(i.nome)}</strong>
        <small>${i.usos.length ? 'Usado em: ' + escHTML(i.usos.join(' · ')) : 'Ainda não usado'}</small>
        ${i.origem === 'pagina' ? '<small class="dica">Mora numa página — excluir do banco não se aplica.</small>' : ''}
      </div>
      <div class="midia-acoes">
        ${midiaUI.aoEscolher ? `<button type="button" class="btn-laranja mini" data-midia-usar="${ix}">Usar aqui</button>` : ''}
        ${i.origem === 'banco' ? `<button type="button" class="btn-neutro mini perigo" data-midia-excluir="${ix}">Excluir do banco</button>` : ''}
      </div>
    </div>`).join('')
    : '<p class="meta" style="grid-column:1/-1">Nada por aqui com esse filtro. Adicione pelo formulário abaixo da grade.</p>';
  grade.querySelectorAll('[data-midia-usar]').forEach(b => b.onclick = () => {
    const item = itens[Number(b.dataset.midiaUsar)];
    const cb = midiaUI.aoEscolher;
    // Foto de OUTRA página do Jonas com src relativo: aplicar o
    // endereço absoluto resolvido, que vale de qualquer página.
    let src = item.src;
    if (ehJonas(estado()) && item.paginaUrl && estado().pagina && item.paginaUrl !== estado().pagina.url) {
      src = srcExibicaoMidia(item.src, item);
    }
    fecharBancoMidia();
    if (cb) cb(src);
  });
  grade.querySelectorAll('[data-midia-excluir]').forEach(b => b.onclick = () => {
    const item = itens[Number(b.dataset.midiaExcluir)];
    const avisoUso = item.usos.length
      ? `\n\nEle está em uso em: ${item.usos.join(' · ')}.\nExcluir do banco NÃO tira a foto dessas páginas — elas guardam a própria referência; o item só some do banco.`
      : '';
    if (!confirm(`Excluir “${item.nome}” do banco?${avisoUso}`)) return;
    gravarRegistroBancoAtual(registroBancoAtual().filter(r => r.src !== item.src));
    renderBancoMidia();
    toast('Item removido do banco.');
  });
}
$('#btn-midia').addEventListener('click', () => abrirBancoMidia());
$('#midia-fechar').addEventListener('click', fecharBancoMidia);
$('#midia-busca').addEventListener('input', ev => { midiaUI.busca = ev.target.value; renderBancoMidia(); });
document.querySelectorAll('#midia-tipo [data-mtipo]').forEach(b => b.addEventListener('click', () => {
  midiaUI.tipo = b.dataset.mtipo;
  document.querySelectorAll('#midia-tipo [data-mtipo]').forEach(x => x.classList.toggle('ativo', x === b));
  renderBancoMidia();
}));
$('#midia-escopo').addEventListener('change', ev => { midiaUI.escopo = ev.target.value; renderBancoMidia(); });
$('#midia-adicionar').addEventListener('click', async () => {
  const arq = $('#midia-arquivo').files[0];
  const url = $('#midia-url').value.trim();
  if (!arq && !url) { toast('Escolha um arquivo de foto ou cole um endereço.'); return; }
  let src;
  if (arq) {
    if (!arq.type.startsWith('image/')) { toast('Esse arquivo não é imagem — vídeo entra pelo endereço.'); return; }
    try { src = await comprimirFoto(arq); }
    catch (e) { toast('Não consegui ler esse arquivo. Tente outro.'); return; }
  } else src = url;
  if (registroBancoAtual().some(r => r.src === src) || derivadosBancoAtual(midiaUI.escopo).some(d => d.src === src)) {
    toast('Esse item já está no banco.'); return;
  }
  const registro = registroBancoAtual();
  registro.push({ src, tipo: tipoDeMidia(src), nome: arq ? arq.name : nomeDeMidia(src) });
  gravarRegistroBancoAtual(registro);
  $('#midia-arquivo').value = ''; $('#midia-url').value = '';
  renderBancoMidia();
  toast('Adicionado ao banco de mídia.');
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
function fecharModal() {
  $('#modal').hidden = true;
  const caixa = document.querySelector('.modal-caixa'); if (caixa) caixa.classList.remove('larga');
}
$('#modal-fechar').addEventListener('click', fecharModal);
// Esc fecha o que estiver aberto por cima (modal, depois o
// enquadramento) — liberdade de saída sem caçar o × com o mouse.
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  const modal = $('#modal');
  if (modal && !modal.hidden) { fecharModal(); return; }
  const midia = $('#midia');
  if (midia && !midia.hidden) { fecharBancoMidia(); return; }
  const doced = $('#doced');
  if (doced && !doced.hidden) { fecharEditorModelo(false); return; }
  const crop = $('#crop');
  if (crop && !crop.hidden) { crop.hidden = true; cropAtual = null; }
});

// ————————————————— Ajustes do modelo (v13) —————————————————
// A superfície onde o FIXO do modelo se edita: tamanho do botão,
// cantos, forma da foto principal e as cores do preset — exibidas
// como a identidade do modelo. Cada mudança grava na camada de
// ajustes (local + sincronização pelo intermediário), reaplica a
// prévia e vale para todos os sites com o modelo: os novos já nascem
// assim; os antigos, ao serem republicados. O par tipográfico entra
// como exibição (trocar o par de UM site é dos Seus ajustes).

// ——— Restaurar o modelo original (v22) ———
// Defeito relatado pelo Jonas: a restauração existia só como um
// botão no FIM do modal de Ajustes do modelo ("Restaurar o modelo
// (voltar ao preset)") — ele não a encontrava. Agora a ação tem o
// nome que ele procura, "Restaurar modelo original", em dois
// lugares visíveis: no TOPO do modal de Ajustes do modelo e no
// cartão do modelo no Painel — as duas chamam a mesma confirmação
// e a mesma execução (uma ação, uma via). A confirmação diz o que
// se perde e o que se mantém; ela existe porque os ajustes do
// modelo NÃO entram no Desfazer (só as sobreposições do site
// aberto entram). Semântica herdada da v19, sem mudar: restaurar
// apaga os ajustes do modelo e — no contexto de um site aberto —
// as sobreposições daquele site (design.destaque e as chaves de
// design.livre); o CARDÁPIO da cliente não é apagado (mora em
// opcoesCliente, documento separado — comportamento da v20).
const ROTULOS_AJUSTE_MODELO = { papel: 'a cor Papel', tinta: 'a cor Tinta', suave: 'a cor Suave', linha: 'a cor Linha', destaque: 'a cor de Destaque', cartao: 'a cor Cartão', cantos: 'os Cantos', formaFoto: 'a Forma da foto', botaoFator: 'o Tamanho do botão' };
const CHAVES_SOBREPOSICAO = ['papel', 'tinta', 'suave', 'linha', 'destaque', 'cartao', 'parTipografico', 'cantos', 'formaFoto', 'botaoFator'];
function listaAjustesModelo(id) {
  const aj = (ajustesModelos.modelos || {})[id] || {};
  return Object.keys(aj).filter(k => aj[k] !== '' && aj[k] != null).map(k => ROTULOS_AJUSTE_MODELO[k] || k);
}
function listaSobreposicoesSite(e) {
  const lista = [];
  if (!e || !e.design) return lista;
  if (e.design.destaque) lista.push('a cor de destaque definida no Design');
  const livre = e.design.livre || {};
  if (CHAVES_SOBREPOSICAO.some(k => livre[k])) lista.push('os Seus ajustes deste site');
  return lista;
}
function executarRestaurarModelo(base, limparSiteAberto) {
  delete ajustesModelos.modelos[base.id];
  salvarAjustesModelos();
  if (!limparSiteAberto) return;
  const e2 = estado();
  if (e2 && e2.design) {
    if (e2.design.destaque) mudou('design.destaque', '');
    const livre = { ...(e2.design.livre || {}) };
    let mexeu = false;
    for (const k of CHAVES_SOBREPOSICAO) { if (livre[k]) { livre[k] = ''; mexeu = true; } }
    if (mexeu) mudou('design.livre', livre);
  }
  renderPreview(true); renderPainelLateral();
}
function confirmarRestaurarModelo(base, contexto) {
  // contexto: 'modal' (um site está aberto no editor) ou 'painel'
  // (cartão do modelo no Painel — só os ajustes do modelo em jogo).
  const ajustes = listaAjustesModelo(base.id);
  const sobre = contexto === 'modal' ? listaSobreposicoesSite(estado()) : [];
  if (!ajustes.length && !sobre.length) { toast('O modelo ' + base.nome + ' já está no original — nenhum ajuste dele para apagar.'); return; }
  const perde = [];
  if (ajustes.length) perde.push('os ajustes do modelo: ' + ajustes.join(', '));
  if (sobre.length) perde.push('as sobreposições deste site que escondem o modelo: ' + sobre.join(', '));
  const corpo = `
    <p>O modelo <strong>${escHTML(base.nome)}</strong> volta ao preset original do Studio.</p>
    <p style="margin-top:.5rem"><strong>Você perde:</strong> ${perde.join('; ')}.</p>
    <p style="margin-top:.5rem"><strong>Fica como está:</strong> o cardápio de opções da cliente deste modelo — ele <strong>não</strong> é apagado —, os pedidos recebidos e o conteúdo dos sites.${contexto === 'modal' ? ' Neste site, a escala de fonte, os respiros e a ordem das seções também ficam.' : ''}</p>
    <p style="margin-top:.5rem">Os ajustes do modelo não entram no Desfazer — é por isso que esta ação pede confirmação.</p>`;
  if (contexto === 'modal') {
    abrirModal('Restaurar o modelo original — ' + base.nome, corpo, [
      { rotulo: 'Voltar', manterAberto: true, acao: () => abrirAjustesModelo() },
      { rotulo: 'Restaurar modelo original', primario: true, manterAberto: true, acao: () => { executarRestaurarModelo(base, true); abrirAjustesModelo(); toast('Modelo ' + base.nome + ' restaurado ao original.'); } }
    ]);
  } else {
    abrirModal('Restaurar o modelo original — ' + base.nome, corpo, [
      { rotulo: 'Cancelar' },
      { rotulo: 'Restaurar modelo original', primario: true, acao: () => { executarRestaurarModelo(base, false); toast('Modelo ' + base.nome + ' restaurado ao original — os ajustes dele foram apagados; o cardápio ficou.'); } }
    ]);
  }
}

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
    <div style="margin:1rem 0;padding:.75rem 1rem;border:1px solid var(--linha);border-radius:var(--raio)">
      <p><strong>Restaurar o modelo original</strong></p>
      <p style="margin:.25rem 0 .5rem">Volta este modelo ao preset original: apaga os ajustes dele (os campos abaixo) e, neste site, as sobreposições que escondem o modelo. O cardápio de opções da cliente <strong>não</strong> é apagado. A ação pede confirmação.</p>
      <button type="button" class="btn-neutro" data-ajm-restaurar>Restaurar modelo original</button>
    </div>
    ${sel('botaoFator', [['', 'Do preset (Padrão)'], ...PARADAS_BOTAO.map(([v, r]) => [String(v), r])], aj().botaoFator != null ? String(aj().botaoFator) : '')}
    ${sel('cantos', [['', `Do preset (${base.cantos === 'reto' ? 'Reto' : 'Curvado'})`], ['curvado', 'Curvado'], ['reto', 'Reto']], aj().cantos || '')}
    ${sel('formaFoto', [['', `Do preset (${({ arco: 'Arco', circular: 'Circular', reta: 'Reta', arredondada: 'Arredondada' })[base.fotoHero]})`], ['arco', 'Arco'], ['circular', 'Circular'], ['reta', 'Reta'], ['arredondada', 'Arredondada']], aj().formaFoto || '')}
    <p style="margin:.75rem 0 .25rem"><strong>Cores do modelo</strong></p>
    ${corAjm('papel', 'Papel')}${corAjm('tinta', 'Tinta')}${corAjm('suave', 'Suave')}${corAjm('linha', 'Linha')}${corAjm('destaque', 'Destaque')}${corAjm('cartao', 'Cartão')}
    <p style="margin:.75rem 0 0"><strong>Par tipográfico do modelo:</strong> títulos em ${nomeFonte(base.fonteTitulo)}, texto em ${nomeFonte(base.fonteTexto)} <span style="color:var(--suave)">(identidade do preset — trocar o par de um site específico é em Seus ajustes).</span></p>
    <p style="margin:1.25rem 0 .25rem"><strong>Opções da cliente — o cardápio deste modelo no briefing</strong></p>
    <small class="dica" style="display:block;margin-bottom:.5rem">É aqui que você decide o que a cliente pode escolher sozinha no briefing deste modelo. O que estiver ligado aparece para ela como opção (já marcado no visual do próprio modelo); o que estiver desligado, ela não vê. Cada escolha dela cai num parâmetro de verdade do site — nada é enfeite. O cardápio vale para os pedidos novos; pedidos já recebidos não mudam.</small>
    ${(() => {
      const card = cardapioDoModelo(opcoesCliente, base.id);
      const amostras = chave => card[chave].opcoes.map((o, i) => `
        <div class="linha"><span style="display:flex;gap:.5rem;align-items:center;flex:1;min-width:0">
          <span class="opc-amostra" style="background:${o.valor}"></span>
          <input type="text" data-opc-rotulo="${chave}:${i}" value="${escHTML(o.rotulo)}" aria-label="Nome da cor" style="flex:1;min-width:0">
          <input type="text" data-opc-valor="${chave}:${i}" value="${o.valor}" aria-label="Cor em hexadecimal" style="width:6.2rem">
        </span><button type="button" class="btn-neutro mini" data-opc-remover="${chave}:${i}">remover</button></div>`).join('') + `
        <div class="linha"><span style="display:flex;gap:.5rem;align-items:center;flex:1;min-width:0">
          <input type="text" data-opc-novo-rotulo="${chave}" placeholder="Nome da cor nova" aria-label="Nome da cor nova" style="flex:1;min-width:0">
          <input type="text" data-opc-novo-valor="${chave}" placeholder="#000000" aria-label="Cor nova em hexadecimal" style="width:6.2rem">
        </span><button type="button" class="btn-neutro mini" data-opc-add="${chave}">adicionar</button></div>`;
      const liga = (chave, rotulo) => `
        <div class="linha"><span class="rotulo">${rotulo}</span><label style="display:flex;gap:.4rem;align-items:center"><input type="checkbox" data-opc-ativa="${chave}" ${card[chave].ativa ? 'checked' : ''}> oferecida no briefing</label></div>`;
      return `
      ${liga('destaque', 'Cor de destaque')}${card.destaque.ativa ? amostras('destaque') : ''}
      ${liga('papel', 'Cor de fundo')}${card.papel.ativa ? amostras('papel') : ''}
      ${liga('formaFoto', 'Forma da foto')}
      ${liga('cantos', 'Cantos')}
      ${liga('botao', 'Tamanho do botão')}
      ${liga('tipografia', 'Tipografia (o par de outro modelo)')}
      <div class="linha"><span class="rotulo">Públicos no briefing</span><select data-opc-publicos>${MODOS_PUBLICOS.map(([v, r]) => `<option value="${v}" ${card.publicos.modo === v ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <small class="dica" style="display:block">Forma da foto: ${Object.values(ROTULOS_FORMA_FOTO).join(' · ')}. Cantos: ${Object.values(ROTULOS_CANTOS).join(' · ')}. Botão: Menor · Padrão · Maior. São os conjuntos fechados do próprio modelo — por isso aqui é só ligar ou desligar; as cores é que ganham amostras suas.</small>`;
    })()}
`);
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
  // ——— Cardápio (v20): as opções da cliente deste modelo ———
  // Mora num documento próprio (opcoesCliente), NÃO nos ajustes
  // do modelo: restaurar o preset não apaga o cardápio, e o
  // cardápio não muda a prévia de site nenhum — ele só decide o
  // que o briefing oferece. Editar grava na hora (local + sync).
  const cardAtual = () => cardapioDoModelo(opcoesCliente, base.id);
  const gravarCardapio = card => { opcoesCliente.modelos[base.id] = card; salvarOpcoesCliente(); };
  document.querySelectorAll('[data-opc-ativa]').forEach(el => el.addEventListener('change', () => {
    const card = cardAtual();
    card[el.dataset.opcAtiva].ativa = el.checked;
    gravarCardapio(card);
    fecharModal(); abrirAjustesModelo();
  }));
  document.querySelectorAll('[data-opc-rotulo]').forEach(el => el.addEventListener('change', () => {
    const [chave, i] = el.dataset.opcRotulo.split(':');
    const card = cardAtual();
    card[chave].opcoes[Number(i)].rotulo = el.value.trim() || card[chave].opcoes[Number(i)].rotulo;
    gravarCardapio(card);
  }));
  document.querySelectorAll('[data-opc-valor]').forEach(el => el.addEventListener('change', () => {
    const [chave, i] = el.dataset.opcValor.split(':');
    const v = el.value.trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(v)) { toast('Cor inválida — use o formato #rrggbb. Nada foi gravado.'); fecharModal(); abrirAjustesModelo(); return; }
    const card = cardAtual();
    card[chave].opcoes[Number(i)].valor = v;
    gravarCardapio(card);
    fecharModal(); abrirAjustesModelo();
  }));
  document.querySelectorAll('[data-opc-remover]').forEach(b => b.onclick = () => {
    const [chave, i] = b.dataset.opcRemover.split(':');
    const card = cardAtual();
    if (card[chave].opcoes.length <= 1) { toast('A lista precisa de pelo menos uma cor — desligue a opção se não quer oferecê-la.'); return; }
    card[chave].opcoes.splice(Number(i), 1);
    gravarCardapio(card);
    fecharModal(); abrirAjustesModelo();
  });
  document.querySelectorAll('[data-opc-add]').forEach(b => b.onclick = () => {
    const chave = b.dataset.opcAdd;
    const rotulo = (document.querySelector(`[data-opc-novo-rotulo="${chave}"]`) || {}).value || '';
    const valor = ((document.querySelector(`[data-opc-novo-valor="${chave}"]`) || {}).value || '').trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(valor)) { toast('Para adicionar, escreva a cor no formato #rrggbb.'); return; }
    const card = cardAtual();
    card[chave].opcoes.push({ valor, rotulo: rotulo.trim() || valor });
    gravarCardapio(card);
    fecharModal(); abrirAjustesModelo();
  });
  const selPublicos = document.querySelector('[data-opc-publicos]');
  if (selPublicos) selPublicos.addEventListener('change', () => {
    const card = cardAtual();
    card.publicos.modo = selPublicos.value;
    gravarCardapio(card);
  });
  const btnRest = document.querySelector('[data-ajm-restaurar]');
  if (btnRest) btnRest.onclick = () => {
    // v19 — restauração com efeito visível e persistente. O defeito
    // relatado ("a opção de restaurar o preset não funcionou"):
    // a restauração antiga limpava SÓ a camada dos ajustes do
    // modelo — com qualquer sobreposição no site aberto
    // (design.destaque ou design.livre), a prévia não mudava nada;
    // e o modal, que não repintava, seguia mostrando os valores
    // afastados. Agora: limpa o modelo E as sobreposições deste
    // site que o mascaram (via mudou: entra no Desfazer e salva),
    // e o modal reabre mostrando os valores do preset.
    // v22 — o botão subiu para o TOPO do modal, ganhou o nome
    // "Restaurar modelo original" e passou a pedir confirmação
    // (os ajustes do modelo não entram no Desfazer — só as
    // sobreposições do site entram). A execução é a de
    // executarRestaurarModelo, a mesma do cartão do modelo no
    // Painel; a confirmação mora em confirmarRestaurarModelo.
    confirmarRestaurarModelo(base, 'modal');
  };
}

// ————————————————— Redefinir para a última publicação (v25) —————————————————
// Pedido do Jonas: "Nos sites publicados. Seja modelo ou não,
// opção de redefinir ao estado atual da última publicação."
// O rascunho volta a ser clone do retrato `publicado` do
// registro; o site no ar não muda (ele já está nesse estado).
// Nas páginas dele ainda não publicadas pelo Studio, o retrato
// é o estado migrado — a página como está no ar. A redefinição
// entra na pilha de Desfazer (o cálculo puro é de redefinir.js):
// um ⌘Z na sessão traz de volta o rascunho descartado.
function abrirRedefinicao() {
  const reg = atual.reg;
  if (!temPublicado(reg)) return;
  const nome = ehJonas(estado()) ? nomePaginaJonas(estado()) : nomeExibicao(estado());
  if (!sujo()) {
    // Modal só informativo: sem botão no rodapé — um "Entendi"
    // seria o × com outro nome (uma ação, uma via; régua da v16).
    abrirModal('Redefinir para a última publicação',
      `<p>O rascunho de <strong>${escHTML(nome)}</strong> já é idêntico ao estado publicado — não há alteração para descartar.</p>`);
    return;
  }
  const data = dataPublicacao(reg);
  const dataTxt = data ? new Date(data).toLocaleString('pt-BR') : null;
  const baseTxt = origemDaBase(reg) === 'publicacao'
    ? (dataTxt ? `o que foi publicado em <strong>${escHTML(dataTxt)}</strong>` : 'o que foi publicado por último')
    : 'o <strong>estado migrado</strong> — a página como está no ar, ainda não republicada pelo Studio';
  abrirModal('Redefinir para a última publicação', `
    <p>O rascunho de <strong>${escHTML(nome)}</strong> volta a ser exatamente ${baseTxt}.</p>
    <p style="margin-top:.75rem"><strong>O que se descarta:</strong> todas as alterações que você fez no rascunho depois disso e ainda não publicou.</p>
    <p style="margin-top:.75rem"><strong>O site no ar não muda</strong> — ele já está nesse estado. E dá para voltar atrás nesta sessão com o Desfazer (⌘Z).</p>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Redefinir rascunho', primario: true, acao: () => {
        atual.reg = registroRedefinido(atual.reg, new Date().toISOString());
        commit();
        depoisDeTrocarEstado('Redefinido para a última publicação');
        toast('Rascunho redefinido para a última publicação. Desfazer: ⌘Z.');
      }
    }]);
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
  const html = ehLivre(e) ? gerarPaginaLivreHTML(e, { ajustesModelos: ajustesModelos.modelos }) : gerarSiteHTML(e, { ajustesModelos: ajustesModelos.modelos });
  try {
    $('#modal-corpo').innerHTML = '<p>Publicando pelo intermediário…</p>';
    await publicarSite(e, html);
    atual.reg.publicado = clone(e);
    atual.reg.publicadoEm = new Date().toISOString();
    atual.reg.publicado.saude.ultimaPublicacao = atual.reg.publicadoEm;
    atual.reg.rascunho.saude.ultimaPublicacao = atual.reg.publicado.saude.ultimaPublicacao;
    salvarRegistro(atual.id, atual.reg);
    fecharModal(); renderBarra();
    toast('Publicado. O GitHub Pages leva ~1–2 min para refletir.');
  } catch (err) {
    $('#modal-corpo').innerHTML = `<p>Não foi possível publicar. ${explicarErro(err)}</p>`;
  }
}

// ————————————————— Barra / navegação / atalhos —————————————————
$('#btn-voltar').addEventListener('click', () => { atual = null; definirSelecaoPrevia(null); renderPainel(); });
$('#btn-desfazer').addEventListener('click', desfazer);
$('#btn-refazer').addEventListener('click', refazer);
$('#btn-publicar').addEventListener('click', abrirPublicarQualquer);
$('#btn-redefinir')?.addEventListener('click', abrirRedefinicao);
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
  if (b.dataset.nav === 'midia') abrirBancoMidia();
  if (b.dataset.nav === 'publicar') abrirPublicarQualquer();
}));
// ————————————————— v19: seleção da prévia, migalhas e barra flutuante —————————————————
// A seleção nasce do clique na prévia (as pontes postam ed-clique).
// As MIGALHAS (faixa sob a barra do editor) dizem onde ele está na
// página, com os pais clicáveis levando o painel ao nível escolhido.
// A BARRA FLUTUANTE (pílula sobre o rodapé do canvas, como no Wix
// Studio Two) traz as ações do selecionado — mover, duplicar,
// remover — e o "Mais ações" com os atalhos escritos ao lado de
// cada item (só atalhos que funcionam de verdade neste programa).
let selecaoPrevia = null; // { migalhas, rotulo, irNivel, mover, duplicar, remover }
function definirSelecaoPrevia(sel) {
  selecaoPrevia = sel;
  pintarMigalhas(); pintarBarraSelecao();
}
function pintarMigalhas() {
  const nav = $('#migalhas'); if (!nav) return;
  if (!atual || !selecaoPrevia || !selecaoPrevia.migalhas || !selecaoPrevia.migalhas.length) { nav.hidden = true; nav.innerHTML = ''; return; }
  nav.hidden = false;
  const raiz = ehJonas(estado()) ? nomePaginaJonas(estado()) : nomeExibicao(estado());
  nav.innerHTML = '<span class="mig-raiz">' + escHTML(raiz) + '</span>' + selecaoPrevia.migalhas.map((m, i) =>
    `<span class="mig-sep" aria-hidden="true">›</span><button type="button" class="mig-item" data-mig="${i}">${escHTML(m)}</button>`).join('');
  nav.querySelectorAll('[data-mig]').forEach(b => b.onclick = () => {
    if (selecaoPrevia && selecaoPrevia.irNivel) selecaoPrevia.irNivel(Number(b.dataset.mig));
  });
}
// Folha inferior aberta no mobile (v25): a folha de Propriedades
// já traz os controles do elemento selecionado, e a de Seções é
// navegação — a barra flutuante sobre qualquer uma das duas só
// escondia conteúdo (defeito relatado pelo Jonas: a pílula sobre
// a folha cobria o grupo Abertura). Com folha aberta, a barra se
// recolhe; fechou a folha, ela volta.
function folhaInferiorAberta() {
  if (innerWidth > 900) return false;
  const p = $('#painel'), t = $('#trilho-secoes');
  return !!((p && p.classList.contains('aberto')) || (t && t.classList.contains('aberto')));
}
function pintarBarraSelecao() {
  const barra = $('#barra-selecao'); if (!barra) return;
  const tem = !!(atual && selecaoPrevia && selecaoPrevia.rotulo) && !folhaInferiorAberta();
  barra.hidden = !tem;
  if (!tem) { const menu = $('#bs-menu'); if (menu) menu.hidden = true; return; }
  $('#bs-rotulo').textContent = selecaoPrevia.rotulo;
  $('#bs-subir').disabled = !selecaoPrevia.mover;
  $('#bs-descer').disabled = !selecaoPrevia.mover;
  $('#bs-duplicar').disabled = !selecaoPrevia.duplicar;
  $('#bs-remover').disabled = !selecaoPrevia.remover;
}
function trocarEmLista(caminho, i, dir) {
  const arr = [...(lerCaminho(estado(), caminho) || [])];
  const j = i + dir;
  if (j < 0 || j >= arr.length) return false;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  mudou(caminho, arr);
  return true;
}
const NOMES_ITEM_CLIENTE = { 'paraQuem.cartoes': ['Para quem é', 'Cartão', 'para-quem'], 'comoFunciona.passos': ['Como funciona', 'Passo', 'como-funciona'], 'faq': ['Perguntas frequentes', 'Pergunta', 'faq'] };
function selecaoItemCliente(caminho, i) {
  const [nomeSecao, nomeItem, idSecao] = NOMES_ITEM_CLIENTE[caminho] || ['Seção', 'Item', 'conteudo'];
  const total = (lerCaminho(estado(), caminho) || []).length;
  return {
    migalhas: [nomeSecao, nomeItem + ' ' + (i + 1)], rotulo: nomeItem + ' ' + (i + 1) + ' de ' + total,
    irNivel: n => { if (n === 0) { secaoAtual = idSecao; abaAtual = 'conteudo'; renderTrilho(); renderPainelLateral(); } },
    mover: dir => { if (trocarEmLista(caminho, i, dir)) { renderPainelLateral(); definirSelecaoPrevia(selecaoItemCliente(caminho, i + dir)); } },
    duplicar: () => { const arr = [...(lerCaminho(estado(), caminho) || [])]; arr.splice(i + 1, 0, clone(arr[i])); mudou(caminho, arr); renderPainelLateral(); definirSelecaoPrevia(selecaoItemCliente(caminho, i + 1)); toast(nomeItem + ' duplicado.'); },
    remover: () => { const arr = [...(lerCaminho(estado(), caminho) || [])]; arr.splice(i, 1); mudou(caminho, arr); renderPainelLateral(); definirSelecaoPrevia(arr.length ? selecaoItemCliente(caminho, Math.min(i, arr.length - 1)) : null); toast(nomeItem + ' removido. Desfazer: ⌘Z.'); }
  };
}
const NOMES_SECAO_CLIENTE = { 'para-quem': 'Para quem é', 'citacao': 'Citação', 'como-funciona': 'Como funciona', 'espaco': 'O espaço', 'sobre': 'Sobre', 'faq': 'Perguntas frequentes', 'abertura': 'Abertura', 'convite': 'Convite' };
const SECAO_DO_CAMPO = { paraQuem: 'para-quem', citacao: 'citacao', comoFunciona: 'como-funciona', espaco: 'espaco', sobre: 'sobre', faq: 'faq', abertura: 'abertura', convite: 'convite' };
function selecaoSecaoCliente(idSecao) {
  const ordem = estado().design.ordem;
  const idx = ordem.indexOf(idSecao);
  return {
    migalhas: [NOMES_SECAO_CLIENTE[idSecao] || idSecao], rotulo: NOMES_SECAO_CLIENTE[idSecao] || idSecao,
    irNivel: () => {},
    mover: idx >= 0 ? dir => { const o = [...ordem]; const j = idx + dir; if (j < 0 || j >= o.length) return; [o[idx], o[j]] = [o[j], o[idx]]; mudou('design.ordem', o); renderPainelLateral(); definirSelecaoPrevia(selecaoSecaoCliente(idSecao)); } : null,
    duplicar: null, remover: null
  };
}
function selecaoSecaoLivre(i) {
  const total = (estado().secoesLivre || []).length;
  const nBlocos = ((estado().secoesLivre || [])[i] || { blocos: [] }).blocos.length;
  return {
    migalhas: ['Seção ' + (i + 1)], rotulo: 'Seção ' + (i + 1) + ' de ' + total,
    irNivel: () => {},
    mover: dir => { if (trocarEmLista('secoesLivre', i, dir)) { secaoAtual = 'livre:' + (i + dir); renderTrilho(); renderPainelLateral(); definirSelecaoPrevia(selecaoSecaoLivre(i + dir)); } },
    duplicar: null,
    remover: () => abrirModal('Remover a Seção ' + (i + 1) + '?',
      `<p>${nBlocos ? `A seção tem ${nBlocos} bloco(s) — eles saem junto.` : 'A seção está vazia.'} Dá para desfazer com ⌘Z.</p>`,
      [{ rotulo: 'Cancelar' }, { rotulo: 'Remover seção', primario: true, acao: () => {
        const arr = [...(estado().secoesLivre || [])];
        arr.splice(i, 1);
        if (!arr.length) arr.push({ respiro: 1, blocos: [] });
        mudou('secoesLivre', arr);
        secaoAtual = 'livre:' + Math.min(i, arr.length - 1);
        renderTrilho(); renderPainelLateral(); definirSelecaoPrevia(null);
        toast('Seção removida. Desfazer: ⌘Z.');
      } }])
  };
}
const ROTULOS_BLOCO_LIVRE = { titulo: 'Título', texto: 'Texto', imagem: 'Imagem', botao: 'Botão', citacao: 'Citação', espacador: 'Espaçador' };
// Seleção de bloco livre por ENDEREÇO (v21): 'S:B' no topo da
// seção, 'S:B:K' dentro do contêiner B. A barra flutuante opera na
// lista-mãe do bloco (mover/duplicar/remover), qualquer que seja.
function selecaoBlocoLivreEnd(endStr) {
  const end = analisarEnderecoLivre(endStr);
  if (!end) return null;
  const i = end.secao;
  const j = end.filho === null ? end.bloco : end.filho;
  const caminho = caminhoListaLivre(end);
  const blocos = lerCaminho(estado(), caminho) || [];
  const b = blocos[j] || {};
  const nome = ROTULOS_BLOCO_LIVRE[b.tipo] || 'Bloco';
  const migalhas = end.filho === null
    ? ['Seção ' + (i + 1), nome + ' ' + (j + 1)]
    : ['Seção ' + (i + 1), 'Contêiner ' + (end.bloco + 1), nome + ' ' + (j + 1)];
  const endDe = k => end.filho === null ? `${i}:${k}` : `${i}:${end.bloco}:${k}`;
  return {
    migalhas, rotulo: nome + ' ' + (j + 1) + ' de ' + blocos.length,
    irNivel: n => { if (n === 0) { secaoAtual = 'livre:' + i; abaAtual = 'conteudo'; renderTrilho(); renderPainelLateral(); } },
    mover: dir => { if (trocarEmLista(caminho, j, dir)) { renderPainelLateral(); definirSelecaoPrevia(selecaoBlocoLivreEnd(endDe(j + dir))); } },
    duplicar: () => { const arr = [...blocos]; arr.splice(j + 1, 0, clone(arr[j])); mudou(caminho, arr); renderPainelLateral(); definirSelecaoPrevia(selecaoBlocoLivreEnd(endDe(j + 1))); toast('Bloco duplicado.'); },
    remover: () => { const arr = [...blocos]; arr.splice(j, 1); mudou(caminho, arr); renderPainelLateral(); definirSelecaoPrevia(arr.length ? selecaoBlocoLivreEnd(endDe(Math.min(j, arr.length - 1))) : selecaoSecaoLivre(i)); toast('Bloco removido. Desfazer: ⌘Z.'); }
  };
}
function selecaoBlocoLivre(i, j) { return selecaoBlocoLivreEnd(i + ':' + j); }
// Fiação da barra flutuante (uma vez, na abertura do programa).
(function ligarBarraSelecao() {
  const barra = $('#barra-selecao'); if (!barra) return;
  $('#bs-subir').onclick = () => { if (selecaoPrevia && selecaoPrevia.mover) selecaoPrevia.mover(-1); };
  $('#bs-descer').onclick = () => { if (selecaoPrevia && selecaoPrevia.mover) selecaoPrevia.mover(1); };
  $('#bs-duplicar').onclick = () => { if (selecaoPrevia && selecaoPrevia.duplicar) selecaoPrevia.duplicar(); };
  $('#bs-remover').onclick = () => { if (selecaoPrevia && selecaoPrevia.remover) selecaoPrevia.remover(); };
  const menu = $('#bs-menu');
  $('#bs-mais').onclick = ev => { ev.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener('click', ev => { if (!menu.hidden && !ev.target.closest('#barra-selecao')) menu.hidden = true; });
  menu.querySelectorAll('[data-bs-acao]').forEach(b => b.onclick = () => {
    menu.hidden = true;
    const acao = b.dataset.bsAcao;
    if (acao === 'desfazer') desfazer();
    else if (acao === 'refazer') refazer();
    else if (acao === 'salvar') { commit(); toast('Rascunho salvo agora.'); }
    else if (acao === 'publicar') abrirPublicarQualquer();
  });
  // Recolher/ressurgir com as folhas inferiores do mobile (v25):
  // quem abre/fecha folha é a navegação inferior e os cliques na
  // prévia — o observador de classe repinta a barra na hora.
  const obsFolhas = new MutationObserver(() => pintarBarraSelecao());
  ['#painel', '#trilho-secoes'].forEach(s => {
    const el = document.querySelector(s);
    if (el) obsFolhas.observe(el, { attributes: true, attributeFilter: ['class'] });
  });
  addEventListener('resize', () => pintarBarraSelecao());
})();

// ————————————————— v19: confirmações dos gestos da prévia —————————————————
// A ponte só manda a confirmação ao SOLTAR; quem escreve no estado
// é o programa, pelo caminho de sempre (mudou → Desfazer + salvar).
function tratarGestosCliente(d) {
  const e = estado();
  if (d.tipo === 'ed-reordenar' && d.alvo === 'secao') {
    const ordem = moverNaLista([...e.design.ordem], d.de, d.para);
    if (JSON.stringify(ordem) !== JSON.stringify(e.design.ordem)) { mudou('design.ordem', ordem); renderTrilho(); renderPainelLateral(); toast('Ordem das seções atualizada.'); }
  } else if (d.tipo === 'ed-reordenar' && d.alvo === 'item') {
    mudou(d.caminho, moverNaLista([...(lerCaminho(e, d.caminho) || [])], d.de, d.para));
    renderPainelLateral();
    definirSelecaoPrevia(selecaoItemCliente(d.caminho, d.para));
    toast('Item movido para a posição ' + (d.para + 1) + '.');
  } else if (d.tipo === 'ed-respiro') {
    if (d.aparelho === 'mobile') mudou('aparelho.mobile.respiros', d.indice); else mudou('design.respiros', d.indice);
    renderPainelLateral();
  } else if (d.tipo === 'ed-altura-foto') {
    if (d.aparelho === 'mobile') mudou('aparelho.mobile.alturaFoto', d.valor); else mudou('design.alturaFoto', d.valor);
    renderPainelLateral();
  } else if (d.tipo === 'ed-botao-fator') {
    mudou('design.livre.botaoFator', d.valor);
    toast('Tamanho do botão (deste site) ajustado.');
  } else if (d.tipo === 'ed-citacao-tamanho') {
    mudou('design.citacaoTamanho', d.valor);
  }
}
function tratarCliqueItemCliente(spec) {
  const k = spec.lastIndexOf(':');
  const caminho = spec.slice(0, k), i = Number(spec.slice(k + 1));
  const info = NOMES_ITEM_CLIENTE[caminho];
  if (!info) return;
  secaoAtual = info[2]; abaAtual = 'conteudo';
  document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
  renderTrilho(); renderPainelLateral();
  rolarPainelAte(document.querySelector(`[data-item-painel="${caminho}:${i}"]`));
  definirSelecaoPrevia(selecaoItemCliente(caminho, i));
  if (innerWidth <= 900) $('#painel').classList.add('aberto');
  $('#painel-trilha').textContent = 'Selecionado na prévia: ' + info[1] + ' ' + (i + 1);
}
function tratarMensagensLivre(d) {
  const e = estado();
  if (d.tipo === 'ed-clique') {
    const c = String(d.campo || '');
    if (c.startsWith('livre-secao:')) {
      const i = Number(c.slice('livre-secao:'.length));
      secaoAtual = 'livre:' + i; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      definirSelecaoPrevia(selecaoSecaoLivre(i));
      if (innerWidth <= 900) $('#painel').classList.add('aberto');
    } else if (c.startsWith('livre:')) {
      // 'livre:S:B' (topo) ou 'livre:S:B:K' (dentro do contêiner B).
      const endStr = c.slice('livre:'.length);
      const end = analisarEnderecoLivre(endStr);
      if (!end) return;
      secaoAtual = 'livre:' + end.secao; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      rolarPainelAte(document.querySelector(`[data-livre-end="${endStr}"]`));
      definirSelecaoPrevia(selecaoBlocoLivreEnd(endStr));
      if (innerWidth <= 900) $('#painel').classList.add('aberto');
    }
    return;
  }
  if (d.tipo === 'ed-reordenar' && d.alvo === 'livre-secoes') {
    mudou('secoesLivre', moverNaLista([...(e.secoesLivre || [])], d.de, d.para));
    secaoAtual = 'livre:' + d.para; renderTrilho(); renderPainelLateral();
    definirSelecaoPrevia(selecaoSecaoLivre(d.para));
    toast('Seção movida para a posição ' + (d.para + 1) + '.');
  } else if (d.tipo === 'ed-reordenar' && d.alvo === 'livre-blocos') {
    // d.conteiner presente (v21): a lista é a dos filhos DELE.
    const caminho = d.conteiner == null ? `secoesLivre.${d.secao}.blocos` : `secoesLivre.${d.secao}.blocos.${d.conteiner}.blocos`;
    mudou(caminho, moverNaLista([...(lerCaminho(e, caminho) || [])], d.de, d.para));
    renderPainelLateral();
    definirSelecaoPrevia(selecaoBlocoLivreEnd(d.conteiner == null ? `${d.secao}:${d.para}` : `${d.secao}:${d.conteiner}:${d.para}`));
    toast('Bloco movido para a posição ' + (d.para + 1) + '.');
  } else if (d.tipo === 'ed-respiro-secao') {
    mudou(`secoesLivre.${d.secao}.respiro`, d.indice);
  } else if (d.tipo === 'ed-imagem-altura' || d.tipo === 'ed-espacador-altura' || d.tipo === 'ed-bloco-tamanho') {
    // A ponte manda {secao, conteiner, bloco}: bloco é o índice
    // do bloco na lista dele; conteiner, o índice do contêiner
    // (ausente no topo da seção).
    const endMsg = d.conteiner == null
      ? { secao: d.secao, bloco: d.bloco, filho: null }
      : { secao: d.secao, bloco: d.conteiner, filho: d.bloco };
    const prop = d.tipo === 'ed-bloco-tamanho' ? 'tamanho' : 'altura';
    mudou(`${caminhoBlocoLivre(endMsg)}.${prop}`, d.valor);
  }
}

window.addEventListener('message', ev => {
  if (!ev.data || !atual) return;
  const d = ev.data;
  // Seleção (v19): limpar a seleção vale para todos os geradores;
  // nas páginas dele (formatos fixos), a migalha nasce da ed-selecao
  // — a ponte dele não tem itens nem gestos, só blocos nomeados.
  if (d.tipo === 'ed-selecao') {
    // Clique num ITEM da prévia (achado da v25, pela suíte): a
    // ponte posta o ed-clique do item e, logo depois, um
    // ed-selecao com campo null e as MIGALHAS do item — e era
    // esse segundo recado que apagava a seleção que o primeiro
    // acabara de criar: a barra flutuante nascia e morria no
    // mesmo clique, e as ações do item ficavam inalcançáveis
    // pela prévia. Limpar a seleção é só para o clique em área
    // vazia, que as três pontes postam igual: campo '' e
    // migalhas vazias.
    if (!d.campo && !(d.migalhas && d.migalhas.length)) definirSelecaoPrevia(null);
    else if (ehJonas(estado()) && !ehLivre(estado())) definirSelecaoPrevia({ migalhas: d.migalhas || [], rotulo: (d.migalhas || []).slice(-1)[0] || '', irNivel: null, mover: null, duplicar: null, remover: null });
    return;
  }
  // Páginas do zero (v19): cliques e gestos têm tratamento próprio.
  if (ehLivre(estado())) { tratarMensagensLivre(d); return; }
  // Gestos da prévia de cliente (v19): reordenar, respiros, tamanhos.
  if (d.tipo === 'ed-reordenar' || d.tipo === 'ed-respiro' || d.tipo === 'ed-altura-foto' || d.tipo === 'ed-botao-fator' || d.tipo === 'ed-citacao-tamanho') { tratarGestosCliente(d); return; }
  // Páginas do Jonas (Fase 2): a ponte da prévia fala 'secao:<id>' —
  // o clique só troca a seção do painel. Na CAMPANHA (v23), as
  // fotos também falam: clique seleciona a foto (o painel abre na
  // seção e na linha dela) e o clique duplo enquadra — ou troca,
  // se a foto estiver vazia. Nas galerias dele, o clique duplo em
  // foto não se aplica (a gestão de fotos é no painel).
  if (ehJonas(estado())) {
    if (estado().pagina.formato === 'campanha' && ev.data.tipo === 'ed-duplo-foto') {
      const caminhoFoto = caminhoFotoCampanha(String(ev.data.campo || '').slice(5));
      if (caminhoFoto) {
        const foto = lerCaminho(estado(), caminhoFoto);
        if (foto && foto.src) abrirCropCaminho(caminhoFoto, rotuloFotoCampanha(String(ev.data.campo).slice(5)));
        else trocarFotoCaminho(caminhoFoto, rotuloFotoCampanha(String(ev.data.campo).slice(5)));
      }
      return;
    }
    if (estado().pagina.formato === 'campanha' && ev.data.tipo === 'ed-clique' && String(ev.data.campo || '').startsWith('foto:')) {
      const chaveFoto = String(ev.data.campo).slice(5);
      const caminhoFoto = caminhoFotoCampanha(chaveFoto);
      const secaoFoto = chaveFoto === 'hero' ? 'hero' : chaveFoto === 'sobre' ? 'sobre' : chaveFoto.startsWith('espaco:') ? 'espaco' : null;
      if (caminhoFoto && secaoFoto) {
        secaoAtual = secaoFoto; abaAtual = 'conteudo';
        document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
        renderTrilho(); renderPainelLateral();
        rolarPainelAte(document.querySelector(`[data-foto-campanha-row="${caminhoFoto}"]`));
        if (innerWidth <= 900) $('#painel').classList.add('aberto');
        $('#painel-trilha').textContent = 'Selecionado na prévia: ' + rotuloFotoCampanha(chaveFoto) + ' (clique duas vezes na foto: enquadrar)';
      }
      return;
    }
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
    // A foto própria do Como funciona (v24) mora fora de fotos.*:
    // o enquadramento dela é o genérico por caminho.
    if (slotD === 'comoFunciona') { abrirCropCaminho('comoFunciona.foto', 'Foto do Como funciona'); return; }
    if (ev.data.vazio) abrirAdicionarFoto(slotD); else abrirCrop(slotD);
    return;
  }
  if (ev.data.tipo !== 'ed-clique') return;
  const campoMsg = ev.data.campo;
  // Clique num ITEM de lista (v19): seleciona o item — o painel vai
  // à seção e ao cartão dele, e a barra flutuante ganha as ações do
  // item (mover, duplicar, remover).
  if (campoMsg.startsWith('item:')) { tratarCliqueItemCliente(campoMsg.slice(5)); return; }
  // Clique SIMPLES numa foto só seleciona (v13): leva o painel à seção
  // e ao campo da foto, sem abrir nada — antes ele abria o
  // enquadramento na hora. O gesto de abrir é o clique duplo.
  if (campoMsg.startsWith('foto:')) {
    const slot = campoMsg.slice(5);
    // Foto própria do Como funciona (v24): leva o painel à seção e
    // à linha da foto (o controle dela é por caminho, não é um slot
    // de fotos.*).
    if (slot === 'comoFunciona') {
      secaoAtual = 'como-funciona'; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      rolarPainelAte(document.querySelector('[data-trocar-foto="comoFunciona.foto"]'));
      if (innerWidth <= 900) $('#painel').classList.add('aberto');
      $('#painel-trilha').textContent = 'Selecionado na prévia: foto do Como funciona (clique duas vezes na foto: enquadrar)';
      definirSelecaoPrevia({ migalhas: ['Foto do Como funciona'], rotulo: 'Foto do Como funciona', irNivel: null, mover: null, duplicar: null, remover: null });
      return;
    }
    const secaoFoto = { hero: 'abertura', sobre: 'sobre', espaco1: 'espaco', espaco2: 'espaco', og: 'publicacao' }[slot];
    if (secaoFoto) {
      secaoAtual = secaoFoto; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      rolarPainelAte(document.querySelector(`[data-foto="${slot}"]`));
      if (innerWidth <= 900) $('#painel').classList.add('aberto');
      $('#painel-trilha').textContent = 'Selecionado na prévia: foto ' + slot + ' (clique duas vezes na foto: adicionar ou enquadrar)';
      const rotuloFoto = { hero: 'Foto principal', sobre: 'Foto da seção Sobre', espaco1: 'Foto do espaço 1', espaco2: 'Foto do espaço 2', og: 'Imagem de compartilhamento' }[slot] || 'Foto';
      definirSelecaoPrevia({ migalhas: [rotuloFoto], rotulo: rotuloFoto, irNivel: null, mover: null, duplicar: null, remover: null });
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
    definirSelecaoPrevia(selecaoSecaoCliente(secaoId));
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
  // ——— v19: a seleção da prévia pelo teclado ———
  // ⌘D duplica a seleção; ↑/↓ movem a seleção (só fora de campos,
  // onde as setas têm outro trabalho); Esc limpa a seleção. Os
  // atalhos também estão escritos no "Mais ações" da barra
  // flutuante.
  else if (selecaoPrevia && mod && ev.key.toLowerCase() === 'd' && selecaoPrevia.duplicar) { ev.preventDefault(); selecaoPrevia.duplicar(); }
  else if (selecaoPrevia && selecaoPrevia.mover && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) {
    const t = ev.target;
    const editando = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (!editando) { ev.preventDefault(); selecaoPrevia.mover(ev.key === 'ArrowUp' ? -1 : 1); }
  }
  else if (selecaoPrevia && ev.key === 'Escape') {
    const t = ev.target;
    const editando = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (!editando) definirSelecaoPrevia(null);
  }
});

// ————————————————— Painel: novo site e configurações —————————————————
// ——— Seletor de nascimento do site (v25) ———
// Componente reaproveitável: dois cartões de modo (Com um
// modelo × Do zero) + a lista dos 8 modelos em linhas próprias.
// Substitui o <select> nativo, cujo campo fechado cortava o nome
// ("1 · Edit…") e cuja lista cobria a tela (defeito relatado
// pelo Jonas nos prints de 2026-12-26). A rodada de organização
// pode reaproveitar montarSeletorNascimento/ligarSeletorNascimento/
// lerSeletorNascimento quando inverter o fluxo do "+ Novo site" —
// o componente não depende da ordem dos passos do modal.
// Estado selecionado visível por borda + fundo + marca, nunca só
// pela cor; cada linha é um alvo de ≥44px (role=radio).
const fontesCurtasDoModelo = m => [m.fonteTitulo, m.fonteTexto]
  .map(f => String(f).split(',')[0].replace(/["']/g, '').trim()).join(' · ');
function montarSeletorNascimento() {
  return `
  <div class="novo-modos" role="radiogroup" aria-label="Como o site nasce">
    <button type="button" class="novo-modo sel" data-novo-modo="modelo" role="radio" aria-checked="true">
      <strong>Com um modelo</strong>
      <small>O site nasce com a espinha de um dos 8 modelos — conteúdo vazio, pronto para preencher.</small>
    </button>
    <button type="button" class="novo-modo" data-novo-modo="livre" role="radio" aria-checked="false">
      <strong>Do zero</strong>
      <small>Estrutura livre, sem modelo: a página nasce com uma seção vazia para compor com blocos.</small>
    </button>
  </div>
  <div class="novo-modelos" id="novo-modelos" role="radiogroup" aria-label="Modelo do site">
    ${MODELOS.map(m => `
    <button type="button" class="novo-modelo-linha${m.id === 1 ? ' sel' : ''}" data-novo-modelo="${m.id}" role="radio" aria-checked="${m.id === 1 ? 'true' : 'false'}">
      <span class="nm-num" aria-hidden="true">${m.id}</span>
      <span class="nm-texto"><strong>${escHTML(m.nome)}</strong><small>${escHTML(fontesCurtasDoModelo(m))}</small></span>
      <span class="nm-cores" aria-hidden="true"><span style="background:${m.papel}"></span><span style="background:${m.tinta}"></span><span style="background:${m.destaque}"></span></span>
      <span class="nm-marca" aria-hidden="true">✓</span>
    </button>`).join('')}
  </div>
  <small class="dica" id="novo-dica-livre" hidden>Do zero: a base de cores é o modelo Claro e acolhedor, trocável depois em Design → Página. Os blocos são título, texto, imagem, botão, citação e espaçador.</small>`;
}
function ligarSeletorNascimento() {
  const pintar = () => {
    const modo = document.querySelector('[data-novo-modo].sel')?.dataset.novoModo || 'modelo';
    const lista = $('#novo-modelos'); if (lista) lista.hidden = modo !== 'modelo';
    const dica = $('#novo-dica-livre'); if (dica) dica.hidden = modo !== 'livre';
  };
  document.querySelectorAll('[data-novo-modo]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-novo-modo]').forEach(x => {
      const sel = x === b;
      x.classList.toggle('sel', sel);
      x.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
    pintar();
  }));
  document.querySelectorAll('[data-novo-modelo]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-novo-modelo]').forEach(x => {
      const sel = x === b;
      x.classList.toggle('sel', sel);
      x.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
  }));
  pintar();
}
// A escolha atual: { modo: 'modelo', modelo: <id> } ou { modo: 'livre' }.
function lerSeletorNascimento() {
  const modo = document.querySelector('[data-novo-modo].sel')?.dataset.novoModo || 'modelo';
  if (modo === 'livre') return { modo: 'livre' };
  const id = Number(document.querySelector('[data-novo-modelo].sel')?.dataset.novoModelo || 1);
  return { modo: 'modelo', modelo: id };
}
$('#btn-novo-site').addEventListener('click', () => {
  abrirModal('Novo site', `
    <label class="campo"><span>Nome completo da cliente</span><input type="text" id="novo-nome"></label>
    <span class="campo-rotulo" id="novo-rotulo-modo">Como o site nasce</span>
    ${montarSeletorNascimento()}`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Criar rascunho', primario: true, acao: () => {
        const escolha = lerSeletorNascimento();
        const e = escolha.modo === 'livre' ? estadoLivreNovo(3) : estadoNovo(escolha.modelo);
        e.ficha.nomeCompleto = $('#novo-nome').value.trim();
        salvarRegistro(e.id, { rascunho: e, publicado: null, historico: [], histIdx: -1 });
        renderPainel(); abrirEditor(e.id);
      }
    }]);
  ligarSeletorNascimento();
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
    <small class="dica" style="display:block;margin-top:.5rem">A importação acontece ao tocar no botão: o site entra na lista do Painel como rascunho.</small>
    <p style="margin:1.1rem 0 .5rem"><strong>Modelos de documentos</strong></p>
    <small class="dica" style="display:block;margin-bottom:.5rem">Os arquivos-mestre dos documentos do serviço — é deles que a seção Documentos de cada cliente gera o documento preenchido. Editar o mestre não altera documentos já enviados ou assinados.</small>
    <div style="display:flex;flex-wrap:wrap;gap:.5rem">
      ${DOCUMENTOS_SERVICO.map(d => `<button type="button" class="btn-neutro" data-modelo-doc="${d.id}">${d.nome}</button>`).join('')}
    </div>`);
  document.querySelectorAll('[data-modelo-doc]').forEach(b => b.addEventListener('click', () => { fecharModal(); abrirEditorModelo(b.dataset.modeloDoc); }));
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
  'faq-item': () => ({ p: '', r: '', r2: '' }),
  'pacote': () => ({ qtd: '', total: '', porSessao: '' }),
  'plano': () => ({ nome: '', valor: '', detalhe: '' }),
  'passo': () => ({ num: '', titulo: '', texto: '' }),
  'cartao': () => ({ frase: '', titulo: '', texto: '' }),
  'foto-campanha': () => ({ src: '', alt: '' }),
  'caso': () => ({ num: '', meta: ['', '', ''], cliente: '', resumo: '', foto: '', alt: '', botao: '' }),
  'indice-item': () => ({ cat: 'artes-visuais', ano: '', nome: '', frente: '', cidade: '', foto: '', descricaoHTML: '' }),
  'foto-flutuante': () => ({ src: '', alt: '', x: 10, y: 10, w: 14, p: 0.9 }),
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
function editorFotosBloco(bi, bloco, todosBlocos) {
  const cam = `conteudo.blocos.${bi}.fotos`;
  // Mover foto entre blocos (v21, modo estrutura): a foto sai
  // deste bloco e entra no FIM do bloco escolhido — uma escrita
  // só no estado (uma entrada no Desfazer), pelo manipulador
  // data-jmoverfoto em ligarEventosJonas.
  const moverFoto = (todosBlocos && todosBlocos.length > 1)
    ? fi => `<select data-jmoverfoto="${bi}:${fi}" aria-label="Mover esta foto para outro bloco"><option value="">Mover para…</option>${todosBlocos.map((ob, oi) => oi === bi ? '' : `<option value="${oi}">${oi + 1} · ${ROTULOS_BLOCO[ob.tipo] || ob.tipo}</option>`).join('')}</select>`
    : () => '';
  const linhas = (bloco.fotos || []).map((f, fi) => `<div class="foto-linha">
    <img src="${escHTML(f.src)}" alt="">
    <div class="foto-linha-campos">
      <input type="text" data-jfoto="src" data-caminho="${cam}.${fi}.src" value="${escHTML(f.src)}" aria-label="Endereço da foto">
      <input type="text" data-jfoto="alt" data-caminho="${cam}.${fi}.alt" value="${escHTML(f.alt || '')}" placeholder="Texto alternativo" aria-label="Texto alternativo da foto">
    </div>
    <span class="foto-linha-ops">${moverFoto(fi)}<button class="btn-neutro mini" data-jenq="${cam}.${fi}">Enquadrar</button> <button class="btn-neutro mini" data-jop="subir" data-caminho="${cam}" data-i="${fi}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="${cam}" data-i="${fi}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="${cam}" data-i="${fi}">✕</button></span>
  </div>`).join('');
  return `${linhas}
  <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin:.5rem 0">
    <button class="btn-neutro" data-jlote="${bi}">Adicionar fotos em lote</button>
    <button class="btn-neutro" data-banco-galeria="${bi}">Escolher do banco de mídia…</button>
  </div>
  <label class="campo"><span>Adicionar várias fotos (um endereço por linha)</span><textarea id="lote-${bi}" rows="3" placeholder="fotografia/retrato/22.jpg"></textarea></label>
  <small class="dica" style="display:block;margin-top:.5rem">Endereços relativos à raiz do site, como estão no ar (ex.: fotografia/retrato/22.jpg). <strong>Enquadrar</strong> (Fase 3) ajusta o ponto focal, o zoom e o preto e branco de cada foto — o mesmo enquadramento dos campos de foto, agora dentro das galerias.</small>`;
}
const ROTULOS_BLOCO = { grade: 'Grade de fotos', galeria: 'Galeria', justa: 'Par justo', carrossel: 'Carrossel', mergulhe: 'Mergulhe (convite + fotos)', manifesto: 'Manifesto', fecho: 'Fecho', hero: 'Foto de abertura', citacaoFoto: 'Citação', html: 'Trecho preservado' };

// Resumo da árvore (v21, modo estrutura): a leitura descritiva
// da página (estrutura.js) no topo do Conteúdo da galeria — o que
// a página É, antes dos campos. Nestes formatos, "dividir em
// colunas" e "mudar a direção" são as classes do CSS do site
// (colunas/proporção/recorte por grade); a árvore LIVRE, com
// contêineres de verdade, mora nas páginas do zero.
function grupoEstruturaJonas() {
  // arvoreDaPagina devolve a lista de blocos da galeria, cada um
  // lido como um contêiner de fotos (estrutura.js).
  const arv = arvoreDaPagina(estado());
  if (!Array.isArray(arv) || !arv.length || arv[0].tipo === 'secao') return '';
  const linhas = arv.map(b => {
    const c = b.conteiner || {};
    const det = [c.colunas ? c.colunas + ' colunas' : '', c.proporcao || '', c.recorte ? 'recorte ' + c.recorte : '', c.fileiras ? 'fileiras ' + c.fileiras.join(' + ') : '', (b.itens || 0) + ' foto(s)'].filter(Boolean).join(' · ');
    return `<li>${escHTML(ROTULOS_BLOCO[b.tipo] || b.tipo)}${det ? ' — ' + escHTML(det) : ''}</li>`;
  }).join('');
  return grupo('Estrutura da página', `<p class="sub">A árvore desta página: os blocos abaixo são as seções dela, na ordem em que aparecem — cada bloco de fotos funciona como um contêiner, e as fotos são os blocos dele. Mover fotos entre blocos está em cada foto, em “Mover para…”. Nas páginas do zero, a árvore é editável de verdade: contêineres com direção, colunas, lacuna e comportamento por bloco.</p><ul style="margin:.2rem 0 .6rem 1.1rem">${linhas}</ul>`);
}

// ————————————————— Campanha: fotos e posição (v23) —————————————————
// A página de campanha ganhou a camada de manipulação dos outros
// formatos: as fotos moram em caminhos do estado (conteudo.hero.
// foto, conteudo.espaco.fotos.N, conteudo.sobre.foto) e os
// marcadores da prévia falam 'foto:hero', 'foto:espaco:N' e
// 'foto:sobre' — estas funções traduzem entre os dois mundos.
function caminhoFotoCampanha(chave) {
  if (chave === 'hero') return 'conteudo.hero.foto';
  if (chave === 'sobre') return 'conteudo.sobre.foto';
  const m = /^espaco:(\d+)$/.exec(chave || '');
  return m ? 'conteudo.espaco.fotos.' + m[1] : null;
}
function rotuloFotoCampanha(chave) {
  if (chave === 'hero') return 'Foto da abertura';
  if (chave === 'sobre') return 'Foto da seção Sobre';
  const m = /^espaco:(\d+)$/.exec(chave || '');
  return m ? 'Foto ' + (Number(m[1]) + 1) + ' do espaço' : 'Foto';
}
// Os srcs das fotos dele são relativos à página; a TELA do painel
// resolve contra o endereço dela (o estado guarda o src relativo,
// intacto) — a mesma conta do enquadramento (abrirCropAlvo).
function srcExibicaoCampanha(src) {
  const e = estado();
  if (e && ehJonas(e) && src && !/^(data:|https?:|\/)/i.test(src) && e.pagina && e.pagina.url) {
    try { return new URL(src, e.pagina.url).href; } catch (err) { /* fica o src cru */ }
  }
  return src;
}
// Linha de foto única da campanha (abertura, sobre): miniatura,
// endereço e texto alternativo editáveis + Trocar (endereço ou
// aparelho), Banco de mídia e Enquadrar — os caminhos que já
// existem para as outras fotos do Studio, por caminho do estado.
function fotoCampanhaHTML(caminho, rotulo) {
  const foto = lerCaminho(estado(), caminho) || {};
  return `<div data-foto-campanha-row="${caminho}">
    <div class="foto-campo">
      ${foto.src ? `<img src="${escHTML(srcExibicaoCampanha(foto.src))}" alt="">` : '<div class="sem-foto">Sem foto</div>'}
      <div class="botoes">
        <button type="button" class="btn-neutro" data-trocar-foto="${caminho}" data-rotulo-foto="${escHTML(rotulo)}">Trocar…</button>
        <button type="button" class="btn-neutro" data-banco-foto="${caminho}">Banco de mídia…</button>
        <button type="button" class="btn-neutro" data-enquadrar-foto="${caminho}" data-rotulo-foto="${escHTML(rotulo)}">Enquadrar</button>
      </div>
    </div>
    ${campo(caminho + '.src', rotulo + ' (endereço)')}
    ${campo(caminho + '.alt', 'Texto alternativo')}
  </div>`;
}
// Linha de posição de uma seção do meio da campanha: onde ela está
// na página e os botões de subir/descer — o caminho sem arrasto da
// reordenação (o arrasto mora no trilho). Escreve em
// conteudo.ordem; o gerador e a lista de seções leem dela.
function posicaoCampanhaHTML(id) {
  const ordem = ordemCampanha(estado());
  const i = ordem.indexOf(id);
  if (i < 0) return '';
  return `<div class="posicao-secao"><span>Posição na página: <strong>${i + 1} de ${ordem.length}</strong> — a Abertura e o Convite são fixos nas pontas.</span><span class="posicao-botoes"><button type="button" class="btn-neutro mini" data-pos-campanha="${id}:subir" ${i === 0 ? 'disabled' : ''}>↑ Subir</button> <button type="button" class="btn-neutro mini" data-pos-campanha="${id}:descer" ${i === ordem.length - 1 ? 'disabled' : ''}>↓ Descer</button></span></div>`;
}
// Trocar foto por CAMINHO (a trocarFoto dos clientes é por slot de
// estado.fotos; as fotos das páginas dele moram no conteúdo).
function trocarFotoCaminho(caminho, rotulo) {
  abrirModal('Trocar foto — ' + rotulo, `
    <label class="campo"><span>Endereço da foto (URL)</span><input type="text" id="foto-url" placeholder="https://…"></label>
    <label class="campo"><span>…ou um arquivo deste aparelho</span><input type="file" id="foto-arquivo" accept="image/*"></label>
    <small class="dica">Arquivo vira parte do estado — ao entrar, ele é comprimido automaticamente (no máximo 1600px, JPEG) para a página continuar leve.</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Usar foto', primario: true, acao: () => {
        const url = $('#foto-url').value.trim();
        const arq = $('#foto-arquivo').files[0];
        if (arq) {
          comprimirFoto(arq)
            .then(src => { mudou(caminho + '.src', src); renderPainelLateral(); })
            .catch(() => toast('Não consegui ler esse arquivo de foto. Tente outro arquivo ou use uma URL.'));
        } else if (url) { mudou(caminho + '.src', url); renderPainelLateral(); }
      }
    }]);
}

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
      return grupo('Abertura — frase e textos do túnel',
        campo('conteudo.tunel.fraseHTML', 'Frase do túnel (aceita <em> para itálico)', 'textarea') +
        campo('conteudo.tunel.fundoFrase', 'Frase do fundo (fim do túnel)') +
        campo('conteudo.tunel.dica', 'Dica de rolagem') +
        campo('conteudo.tunel.local', 'Local (canto da abertura)') +
        `<small class="dica" style="display:block;margin:.5rem 0">${escHTML(t.nota || '')}</small>`) +
        grupo('Casos — as frentes no túnel', editorLista('conteudo.tunel.casos', t.casos, (caso, i, cam) =>
          campo(`${cam}.num`, 'Número (ex.: 01 / 04)') +
          campo(`${cam}.meta.0`, 'Meta 1 (ano)') + campo(`${cam}.meta.1`, 'Meta 2 (tipo)') + campo(`${cam}.meta.2`, 'Meta 3 (local)') +
          campo(`${cam}.cliente`, 'Título do caso') +
          campo(`${cam}.resumo`, 'Resumo', 'textarea') +
          campo(`${cam}.foto`, 'Foto (endereço)') + campo(`${cam}.alt`, 'Foto (texto alternativo)') +
          `<label class="campo"><span>Botão do caso — texto (os dois vazios = sem botão)</span><input type="text" data-botao-caso="rotulo" data-i="${i}" value="${escHTML(caso.botao ? caso.botao.rotulo || '' : '')}"></label>` +
          `<label class="campo"><span>Botão do caso — endereço do link</span><input type="text" data-botao-caso="href" data-i="${i}" value="${escHTML(caso.botao ? caso.botao.href || '' : '')}"></label>`,
          { fabrica: 'caso', rotulo: (caso, i) => 'Caso ' + (i + 1) + (caso.cliente ? ' — ' + escHTML(caso.cliente) : '') }));
    }
    case 'estudio':
      return grupo('Estúdio (sobre)',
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
        campo('conteudo.indice.cabecalhoHTML', 'Cabeçalho da seção (HTML preservado)', 'textarea', { dica: 'O cabeçalho do Índice (título e filtros) guarda marcação própria do site; é editável como HTML para a migração não perder nada.' }) +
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
      return grupo('Contato e rodapé',
        campo('conteudo.contato.citacaoHTML', 'Citação do contato (HTML da figura)', 'textarea') +
        `<p style="margin:.5rem 0 .25rem"><strong>Fotos flutuantes do céu do contato</strong></p>` +
        editorLista('conteudo.contato.fotosFlutuantes', c.contato.fotosFlutuantes, (f, i, cam) =>
          campo(`${cam}.src`, 'Foto (endereço)') + campo(`${cam}.alt`, 'Texto alternativo') +
          campo(`${cam}.x`, 'Posição horizontal no céu — x (%)', 'numero') + campo(`${cam}.y`, 'Posição vertical no céu — y (%)', 'numero') +
          campo(`${cam}.w`, 'Largura (unidade do céu)', 'numero') + campo(`${cam}.p`, 'Parallax (profundidade, ex.: 0.95)', 'numero'),
          { fabrica: 'foto-flutuante', rotulo: (f, i) => 'Foto ' + (i + 1) }) +
        `<small class="dica" style="display:block;margin-top:.5rem">O rodapé desta página é o global — edite em Elementos globais. A profundidade do movimento destas fotos (o parallax do céu) se ajusta em Design → Animações.</small>`);
    case 'hero': {
      const h = c.hero;
      return grupo('Abertura da campanha',
        `<div class="prot-box">Página de campanha: o WhatsApp, o valor do FAQ e a tag do Ads moram na seção <strong>Campos protegidos</strong> — confira lá antes de qualquer mudança.</div>` +
        `<label class="campo"><span>Rótulo (as palavras do topo, separadas por espaço)</span><input type="text" data-palavras="conteudo.hero.rotuloPalavras" value="${escHTML((h.rotuloPalavras || []).join(' '))}"></label>` +
        campo('conteudo.hero.titulo', 'Título') +
        campo('conteudo.hero.nome', 'Nome (linha “quem”)') +
        campo('conteudo.hero.profissaoCrp', 'Profissão e CRP (linha “quem”)') +
        campo('conteudo.hero.linhaAbordagem', 'Linha da abordagem (texto corrido)') +
        campo('conteudo.hero.linhaPara', 'Linha “Para:” (sem o “Para:” — ele é fixo)') +
        campo('conteudo.hero.valorExibido', 'Valor exibido na abertura') +
        campo('conteudo.hero.duracaoTexto', 'Texto da duração (ao lado do valor)') +
        campo('conteudo.hero.botaoHero', 'Texto do botão da abertura') +
        fotoCampanhaHTML('conteudo.hero.foto', 'Foto'));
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
        posicaoCampanhaHTML('faq') +
        campo('conteudo.faq.titulo', 'Título da seção') +
        `<small class="dica" style="display:block;margin-bottom:.5rem">A resposta da pergunta 1 (o valor) vem dos Campos protegidos e não se edita aqui — é de propósito.</small>` +
        editorLista('conteudo.faq.itens', c.faq.itens, (it, i, cam) =>
          campo(`${cam}.p`, 'Pergunta') + (i === 0
            ? `<label class="campo"><span>Resposta (linha maior)</span><input type="text" value="${escHTML(c.protegido.valorFaq)}" disabled></label><label class="campo"><span>Complemento (linha menor)</span><input type="text" value="${escHTML(c.protegido.valorFaqComplemento)}" disabled></label>`
            : campo(`${cam}.r`, 'Resposta (linha maior)') + campo(`${cam}.r2`, 'Complemento (linha menor)')),
          { fabrica: 'faq-item', rotulo: (it, i) => 'Pergunta ' + (i + 1) }));
    case 'valor':
      return grupo('Pacotes e valor',
        posicaoCampanhaHTML('valor') +
        campo('conteudo.valor.nota', 'Nota acima do título (linha pequena)') +
        campo('conteudo.valor.titulo', 'Título da seção') +
        campo('conteudo.valor.numero', 'Número em destaque (o valor “solto”)') +
        campo('conteudo.valor.intro', 'Texto de introdução', 'textarea') +
        editorLista('conteudo.valor.pacotes', c.valor.pacotes, (p, i, cam) =>
          campo(`${cam}.qtd`, 'Quantidade (ex.: 5 sessões)') + campo(`${cam}.total`, 'Total do pacote') + campo(`${cam}.porSessao`, 'Valor por sessão'),
          { fabrica: 'pacote', rotulo: (p, i) => 'Pacote ' + (i + 1) }) +
        campo('conteudo.valor.notaFinal', 'Nota final (sob os pacotes)', 'textarea'));
    // Campanha por seção (v23): até a v22, o meio inteiro da
    // página morava num caso só ('secoes') — a prévia não tinha
    // como apontar o controle certo. Agora cada seção do meio tem
    // o seu caso, na mesma ordem em que secoesDaPagina a lista
    // (a ordem do estado), e abre com a linha de posição dela.
    case 'paraQuem':
      return grupo('Para quem é',
        posicaoCampanhaHTML('paraQuem') +
        campo('conteudo.paraQuem.titulo', 'Título da seção') + campo('conteudo.paraQuem.intro', 'Introdução', 'textarea') +
        editorLista('conteudo.paraQuem.cartoes', c.paraQuem.cartoes, (it, i, cam) =>
          campo(`${cam}.frase`, 'Frase de abertura') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'cartao', rotulo: (it, i) => 'Cartão ' + (i + 1), semAdicionar: true }) +
        campo('conteudo.paraQuem.notaFinal', 'Nota final da seção', 'textarea'));
    case 'citacao':
      return grupo('Citação',
        posicaoCampanhaHTML('citacao') +
        `<span style="display:block;font-size:.8rem;color:var(--suave);margin-bottom:.35rem">Frase (uma linha por campo — as linhas saem lado a lado na página)</span>` +
        editorLista('conteudo.citacao.linhas', c.citacao.linhas, (l, i, cam) =>
          campo(cam, 'Linha ' + (i + 1)),
          { fabrica: 'paragrafo', rotulo: (l, i) => 'Linha ' + (i + 1) }) +
        campo('conteudo.citacao.autoria', 'Autoria'));
    case 'comoFunciona':
      return grupo('Como funciona',
        posicaoCampanhaHTML('comoFunciona') +
        campo('conteudo.comoFunciona.titulo', 'Título da seção') +
        editorLista('conteudo.comoFunciona.passos', c.comoFunciona.passos, (p, i, cam) =>
          campo(`${cam}.num`, 'Número') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'passo', rotulo: (p, i) => 'Passo ' + (i + 1), semAdicionar: true }));
    case 'psicanalise':
      return grupo('Psicanálise',
        posicaoCampanhaHTML('psicanalise') +
        campo('conteudo.psicanalise.titulo', 'Título da seção') + campo('conteudo.psicanalise.texto', 'Texto', 'textarea'));
    case 'pilares':
      return grupo('Pilares',
        posicaoCampanhaHTML('pilares') +
        campo('conteudo.pilares.titulo', 'Título da seção') +
        editorLista('conteudo.pilares.itens', c.pilares.itens, (it, i, cam) =>
          campo(`${cam}.num`, 'Numeral') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'cartao', rotulo: (it, i) => 'Pilar ' + (i + 1), semAdicionar: true }));
    case 'espaco':
      return grupo('O espaço',
        posicaoCampanhaHTML('espaco') +
        campo('conteudo.espaco.titulo', 'Título da seção') + campo('conteudo.espaco.texto', 'Texto', 'textarea') +
        `<p style="margin:.75rem 0 .25rem"><strong>Fotos do espaço</strong> — subir/descer muda a ordem na página; Trocar, Banco e Enquadrar valem por foto.</p>` +
        editorLista('conteudo.espaco.fotos', c.espaco.fotos, (f, i, cam) =>
          `<div data-foto-campanha-row="${cam}"><div class="foto-campo">
            ${f.src ? `<img src="${escHTML(srcExibicaoCampanha(f.src))}" alt="">` : '<div class="sem-foto">Sem foto</div>'}
            <div class="botoes">
              <button type="button" class="btn-neutro" data-trocar-foto="${cam}" data-rotulo-foto="Foto ${(i + 1)} do espaço">Trocar…</button>
              <button type="button" class="btn-neutro" data-banco-foto="${cam}">Banco de mídia…</button>
              <button type="button" class="btn-neutro" data-enquadrar-foto="${cam}" data-rotulo-foto="Foto ${(i + 1)} do espaço">Enquadrar</button>
            </div>
          </div></div>` +
          campo(`${cam}.src`, 'Endereço da foto') + campo(`${cam}.alt`, 'Texto alternativo'),
          { fabrica: 'foto-campanha', rotulo: (f, i) => 'Foto ' + (i + 1) }) +
        campo('conteudo.espaco.endereco', 'Linha do endereço'));
    case 'sobre':
      return grupo('Sobre',
        posicaoCampanhaHTML('sobre') +
        campo('conteudo.sobre.titulo', 'Título da seção') +
        (c.sobre.paragrafos || []).map((p, i) => campo(`conteudo.sobre.paragrafos.${i}`, 'Parágrafo ' + (i + 1), 'textarea')).join('') +
        `<button class="btn-neutro" data-jadd="paragrafo" data-caminho="conteudo.sobre.paragrafos">+ Adicionar parágrafo</button>` +
        campo('conteudo.sobre.botao', 'Texto do botão') +
        fotoCampanhaHTML('conteudo.sobre.foto', 'Foto'));
    case 'ajuda':
      return grupo('Ajuda',
        posicaoCampanhaHTML('ajuda') +
        campo('conteudo.ajuda.titulo', 'Título da seção') +
        editorLista('conteudo.ajuda.cartoes', c.ajuda.cartoes, (it, i, cam) =>
          campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'cartao', rotulo: (it, i) => 'Cartão ' + (i + 1), semAdicionar: true }));
    case 'convite':
      return grupo('Convite e rodapé próprio',
          campo('conteudo.convite.titulo', 'Título do convite') +
          campo('conteudo.convite.botao', 'Texto do botão do convite') +
          `<span style="display:block;font-size:.8rem;color:var(--suave);margin:.5rem 0 .35rem">Rodapé da campanha (uma linha por campo, em HTML — esta página tem rodapé próprio, não usa o global)</span>` +
          editorLista('conteudo.rodapeLinhasHTML', c.rodapeLinhasHTML, (l, i, cam) =>
            campo(cam, 'Linha ' + (i + 1) + ' (HTML)', 'textarea'),
            { fabrica: 'paragrafo', rotulo: (l, i) => 'Linha ' + (i + 1) }) +
          campo('conteudo.botaoFixo', 'Texto do botão fixo de WhatsApp')) +
        grupo('Bastidores da página',
          campo('conteudo.cssInline', 'CSS embutido da página', 'textarea', { dica: 'A Psicoterapia é autossuficiente: o CSS mora na própria página. Mexer aqui muda o visual inteiro dela.' }) +
          campo('conteudo.adsHTML', 'HTML da tag do Ads (cabeça)', 'textarea', { dica: 'Os códigos {{ADS_ID}} e {{ROTULO_CONVERSAO}} são preenchidos a partir dos Campos protegidos.' }) +
          campo('conteudo.scriptsFinaisHTML', 'Scripts do fim da página (HTML)', 'textarea', { dica: 'Os scripts que a página carrega antes de fechar (FAQ, animações, conversão). Os códigos {{WHATSAPP}} e {{ROTULO_CONVERSAO}} são preenchidos a partir dos Campos protegidos.' }));
  }
  return htmlConteudoJonas2();
}

function htmlConteudoJonas2() {
  const e = estado(), c = e.conteudo || {};
  switch (secaoAtual) {
    case 'conteudo': { // galeria
      const blocosHTML = (c.blocos || []).map((b, bi) => {
        const cam = `conteudo.blocos.${bi}`;
        // Parâmetros do bloco que a página real tem (rótulo de
        // acessibilidade, grupo do lightbox e, na grade, as classes
        // de colunas/proporção do CSS do site) — v17: antes só as
        // fotos eram editáveis e o resto do bloco ficava invisível.
        const comuns = (b.tipo === 'grade' || b.tipo === 'galeria' || b.tipo === 'justa' || b.tipo === 'carrossel' || b.tipo === 'mergulhe' || b.tipo === 'hero')
          ? campo(`${cam}.rotulo`, 'Rótulo do bloco (acessibilidade)') + campo(`${cam}.grupo`, 'Grupo das fotos (lightbox/navegação)')
          : '';
        let corpo = '';
        if (b.tipo === 'manifesto' || b.tipo === 'fecho') {
          corpo = campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea');
        } else if (b.tipo === 'citacaoFoto') {
          corpo = campo(`${cam}.frase`, 'Frase', 'textarea') + campo(`${cam}.autoria`, 'Autoria') +
            campo(`${cam}.classe`, 'Classe da citação (posição/estilo no CSS do site)');
        } else if (b.tipo === 'html') {
          corpo = campo(`${cam}.html`, 'Trecho (HTML preservado)', 'textarea');
        } else if (b.tipo === 'mergulhe') {
          corpo = comuns + campo(`${cam}.convite`, 'Convite') + campo(`${cam}.titulo`, 'Título (a frase grande)') + editorFotosBloco(bi, b, c.blocos);
        } else if (b.tipo === 'carrossel') {
          corpo = comuns + editorFotosBloco(bi, b, c.blocos);
        } else if (b.tipo === 'grade') {
          corpo = comuns +
            campo(`${cam}.colunas`, 'Colunas (classe do CSS do site, ex.: 4, 6, 7)') +
            campo(`${cam}.proporcao`, 'Proporção (classe do CSS do site, ex.: c45, c23 — vazio = livre)') +
            campo(`${cam}.recorte`, 'Recorte das células (classe do CSS do site — a Moda usa c23)', 'select', { valores: [['', 'Sem recorte'], ['c23', 'c23 — retrato alto'], ['c32', 'c32 — retrato'], ['c45', 'c45 — quase quadrado']] }) +
            editorFotosBloco(bi, b, c.blocos);
        } else if (b.tipo === 'justa') {
          corpo = comuns +
            `<label class="campo"><span>Fileiras do par justo (tamanhos separados por +, ex.: 3 + 5 — vazio = uma fileira só)</span><input type="text" data-jfileiras="${bi}" value="${escHTML((b.fileiras || []).join(' + '))}" placeholder="3 + 5"></label>` +
            editorFotosBloco(bi, b, c.blocos);
        } else {
          corpo = comuns + editorFotosBloco(bi, b, c.blocos);
        }
        return `<div class="faq-item-ed"><div class="topo"><strong>${bi + 1} · ${ROTULOS_BLOCO[b.tipo] || b.tipo}${b.rotulo ? ' — ' + escHTML(b.rotulo) : ''}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="conteudo.blocos" data-i="${bi}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="conteudo.blocos" data-i="${bi}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="conteudo.blocos" data-i="${bi}">Remover</button></span></div>${corpo}</div>`;
      }).join('');
      return grupoEstruturaJonas() + grupo('Galeria — blocos e fotos',
        campo('conteudo.titulo', 'Título da página') +
        blocosHTML +
        `<button class="btn-neutro" data-jadd="bloco-grade" data-caminho="conteudo.blocos">+ Adicionar bloco de grade</button>
         <small class="dica" style="display:block;margin-top:.5rem">Gestão em lote: cole vários endereços de foto de uma vez em qualquer bloco. Reordenar é pelos botões ↑ ↓ de cada foto e de cada bloco.</small>`);
    }
    case 'marcos':
      return grupo('Linha do tempo',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        campo('conteudo.parametros.ordem', 'Ordem dos marcos', 'select', { valores: [['crescente', 'Cronológica — do mais antigo ao mais recente'], ['decrescente', 'Inversa — do mais recente ao mais antigo']] }) +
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
     <small class="dica" style="display:block;margin-top:.5rem">Transições: ${globais.transicoes.ativa ? 'ligadas' : 'desligadas'} · ${globais.transicoes.duracaoMs} ms. O parâmetro fica guardado e emitido nas páginas geradas; o efeito de entrada atual mora no CSS de cada página (divergência conhecida da migração, registrada no Inventário).</small>`)
    + grupoAnimacoesJonas();
}
// Grupo Animações (v18 — caso nomeado do Jonas: "não consigo saber
// onde mexo nas animações"). Regra da casa: SÓ entra aqui o que é
// parâmetro de verdade do estado — controle que não muda a prévia
// é pior que ausência de controle. O que mora cravado no código do
// site é dito com todas as letras, com o caminho, para ele saber
// onde a animação vive e o que este painel NÃO alcança.
function grupoAnimacoesJonas() {
  const formato = estado().pagina.formato;
  if (formato === 'inicio') {
    const par = estado().conteudo.contato ? estado().conteudo.contato.parallax : null;
    return grupo('Animações', `
      <p><strong>O túnel da abertura</strong> (o campo de fotos por onde a página abre) é animado pelo código do próprio site — o módulo <strong>motion/campo.js</strong>, compilado no pacote da página. Velocidade, voo de chegada das fotos e ritmo de nascimento estão <strong>cravados nesse código, sem porta de configuração</strong>: nenhum campo deste painel muda a animação do túnel. Mexer nela é mexer no código do site — ato separado, junto da publicação da página.</p>
      <label class="campo"><span>Parallax do céu de fotos (Contato) — multiplicador da profundidade</span><input type="number" step="0.05" min="0" max="2" data-campo="conteudo.contato.parallax" value="${par ?? ''}"><small class="dica">Este é parâmetro de verdade: escala a profundidade (o --p) de cada foto flutuante do Contato e a prévia muda na hora. 1 = como está no ar; 0 = fotos paradas; 2 = o dobro do deslocamento. Vazio = como está no ar. A profundidade de cada foto, uma a uma, se edita em Conteúdo → Contato e rodapé.</small></label>
      <p class="dica" style="margin-top:.5rem">Efeito do sistema do visitante: quem abre a página com “reduzir movimento” ligado no aparelho vê a página já formada, sem a abertura animada. É o sistema de quem visita que decide — não é parâmetro da página.</p>`);
  }
  if (formato === 'campanha') {
    return grupo('Animações', `
      <p>A entrada escalonada dos blocos desta página (as classes <strong>revelar</strong>) é CSS do próprio site, com os tempos cravados na folha de estilo — <strong>não há parâmetro de animação no estado desta página</strong>, e este painel não finge um. O que se edita da campanha é o conteúdo (Conteúdo) e, com cuidado, o CSS bruto em Bastidores.</p>`);
  }
  if (formato === 'preservada' || formato === 'redirecionamento' || formato === 'servico') {
    return grupo('Animações', `
      <p>Esta página não tem animação parametrizável no estado — o que se move nela mora no CSS/JS do próprio site. Nada de animação se edita por aqui.</p>`);
  }
  return grupo('Animações', `
    <p>As animações de entrada e de passar o mouse desta página moram no CSS/JS do próprio site (os pacotes em assets/) — <strong>não há parâmetro de animação no estado desta página</strong>. O que o Studio edita aqui é o conteúdo; animação nova ou ajuste de tempo é mexer no código do site, ato separado, junto da publicação da página.</p>`);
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
  // Rótulo da campanha em palavras (hero.rotuloPalavras é uma LISTA
  // de palavras no estado; o campo edita a lista como uma linha só).
  corpo.querySelectorAll('[data-palavras]').forEach(el => {
    el.addEventListener('input', () => {
      mudou(el.dataset.palavras, el.value.split(/\s+/).filter(Boolean));
    });
  });
  // Botão dos casos do túnel: objeto {rotulo, href} ou null — os dois
  // campos vazios voltam o caso para "sem botão" (null), como no ar.
  corpo.querySelectorAll('[data-botao-caso]').forEach(el => {
    el.addEventListener('input', () => {
      const i = Number(el.dataset.i);
      const casos = [...(estado().conteudo.tunel.casos || [])];
      const rot = corpo.querySelector(`[data-botao-caso="rotulo"][data-i="${i}"]`);
      const hr = corpo.querySelector(`[data-botao-caso="href"][data-i="${i}"]`);
      const rotulo = (rot && rot.value || '').trim(), href = (hr && hr.value || '').trim();
      casos[i] = { ...casos[i], botao: (rotulo || href) ? { rotulo, href } : null };
      mudou('conteudo.tunel.casos', casos);
    });
  });
  corpo.querySelectorAll('[data-jop]').forEach(b => b.onclick = () => opEmLista(b.dataset.caminho, b.dataset.jop, Number(b.dataset.i)));
  // Mover foto entre blocos (v21): uma escrita só no estado —
  // a foto sai do bloco dela e entra no fim do destino.
  corpo.querySelectorAll('[data-jmoverfoto]').forEach(sel => sel.onchange = () => {
    const [bi, fi] = String(sel.dataset.jmoverfoto).split(':').map(Number);
    const dest = Number(sel.value);
    if (sel.value === '' || Number.isNaN(dest) || dest === bi) { renderPainelLateral(); return; }
    const blocos = clone(estado().conteudo.blocos || []);
    const origem = blocos[bi], alvo = blocos[dest];
    if (!origem || !alvo || !origem.fotos || !origem.fotos[fi]) { renderPainelLateral(); return; }
    const [foto] = origem.fotos.splice(fi, 1);
    alvo.fotos = [...(alvo.fotos || []), foto];
    mudou('conteudo.blocos', blocos);
    renderPainelLateral();
    toast('Foto movida para o bloco ' + (dest + 1) + ' (' + (ROTULOS_BLOCO[alvo.tipo] || alvo.tipo) + ').');
  });
  // Fileiras do par justo (v21): "3 + 5" vira [3, 5] no estado;
  // vazio volta a uma fileira só; texto inválido não grava.
  corpo.querySelectorAll('[data-jfileiras]').forEach(inp => inp.onchange = () => {
    const bi = Number(inp.dataset.jfileiras);
    const bruto = inp.value.trim();
    const tam = bruto ? analisarFileiras(bruto) : null;
    if (bruto && !tam) { toast('Fileiras: use tamanhos como 3 + 5. Nada foi gravado.'); renderPainelLateral(); return; }
    mudou(`conteudo.blocos.${bi}.fileiras`, tam);
    toast(tam ? 'Par justo em fileiras de ' + tam.join(' + ') + '.' : 'Par justo em uma fileira só.');
  });
  corpo.querySelectorAll('[data-jenq]').forEach(b => b.onclick = () => {
    abrirCropCaminho(b.dataset.jenq, 'foto da galeria');
  });
  corpo.querySelectorAll('[data-banco-galeria]').forEach(b => b.onclick = () => {
    const bi = Number(b.dataset.bancoGaleria);
    abrirBancoMidia({
      titulo: 'Banco de mídia — escolher para a galeria',
      aoEscolher: (src) => {
        const arr = [...(lerCaminho(estado(), `conteudo.blocos.${bi}.fotos`) || []),
          { src, alt: '', largura: null, altura: null, razao: null, classeFigura: '', grupo: '', preguicosa: false }];
        mudou(`conteudo.blocos.${bi}.fotos`, arr);
        toast('Foto adicionada à galeria pelo banco.');
      }
    });
  });
  // Fotos da campanha por caminho (v23): trocar (endereço ou
  // aparelho), escolher do banco de mídia, enquadrar — e a posição
  // das seções do meio pelos botões da linha de posição.
  corpo.querySelectorAll('[data-trocar-foto]').forEach(b => b.onclick = () =>
    trocarFotoCaminho(b.dataset.trocarFoto, b.dataset.rotuloFoto || 'Foto'));
  corpo.querySelectorAll('[data-banco-foto]').forEach(b => b.onclick = () => {
    const caminho = b.dataset.bancoFoto;
    abrirBancoMidia({
      titulo: 'Banco de mídia — escolher a foto',
      aoEscolher: (src) => { mudou(caminho + '.src', src); renderPainelLateral(); }
    });
  });
  corpo.querySelectorAll('[data-enquadrar-foto]').forEach(b => b.onclick = () =>
    abrirCropCaminho(b.dataset.enquadrarFoto, b.dataset.rotuloFoto || 'Foto'));
  corpo.querySelectorAll('[data-pos-campanha]').forEach(b => b.onclick = () => {
    const [id, dir] = b.dataset.posCampanha.split(':');
    const ordem = ordemCampanha(estado());
    const i = ordem.indexOf(id);
    const j = dir === 'subir' ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ordem.length) return;
    const nova = [...ordem];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    mudou('conteudo.ordem', nova);
    renderTrilho(); renderPainelLateral();
    toast('Seção movida para a posição ' + (j + 1) + ' da página.');
  });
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
    <small class="dica" style="display:block">${escHTML(g.transicoes.nota || '')}</small>`);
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

// ————————————————— Publicar página do Jonas (v21: LIGADO) —————————————————
// O caminho das páginas dele é diferente do de cliente: um
// repositório só (o dele), várias páginas, caminho dentro do
// repo. O intermediário faz (tipo 'publicar-pagina', desde a
// Fase 2) e o cliente chama publicarPaginaJonas. Publicar é ATO
// DELE no app: este modal é a confirmação forte — nome e endereço
// vivo em destaque, o que muda, e a TRAVA: antes de publicar, o
// programa guarda uma cópia do HTML que está no ar (snapshot
// local, abaixo) para reversão manual. Sem cópia guardada nesta
// abertura, o confirmar não acende. A campanha (Psicoterapia)
// ainda passa pelas proteções verificadas no HTML gerado.
const CHAVE_SNAPSHOTS_PAGINAS = 'studio_snapshots_paginas_v1';
function lerSnapshotsPaginas() {
  try { return JSON.parse(localStorage.getItem(CHAVE_SNAPSHOTS_PAGINAS) || '{}') || {}; } catch { return {}; }
}
function guardarSnapshotPagina(caminho, url, html) {
  const todos = lerSnapshotsPaginas();
  const lista = [{ em: new Date().toISOString(), url, html }, ...(todos[caminho] || [])].slice(0, 3);
  todos[caminho] = lista;
  try {
    localStorage.setItem(CHAVE_SNAPSHOTS_PAGINAS, JSON.stringify(todos));
  } catch {
    // Cota: fica só o snapshot mais novo de cada página; se ainda
    // não couber, guarda os metadados sem o HTML (o registro de
    // que houve cópia, com data e endereço).
    const podado = {};
    for (const [c, l] of Object.entries(todos)) if (l[0]) podado[c] = [l[0]];
    try { localStorage.setItem(CHAVE_SNAPSHOTS_PAGINAS, JSON.stringify(podado)); }
    catch {
      const semHtml = {};
      for (const [c, l] of Object.entries(podado)) semHtml[c] = l.map(s => ({ em: s.em, url: s.url, html: '' }));
      try { localStorage.setItem(CHAVE_SNAPSHOTS_PAGINAS, JSON.stringify(semHtml)); } catch { /* sem espaço: o snapshot desta sessão segue na memória do modal */ }
    }
  }
  return lista[0];
}
function abrirPublicarJonas() {
  const e = estado();
  const { destino, html } = montarPublicacaoPagina(e, globais, { ajustesModelos: ajustesModelos.modelos });
  const itens = checklistPaginaJonas(e);
  const ehCampanha = e.pagina.formato === 'campanha';
  const faltasProt = verificarProtegidosCampanha(e, html);
  const sessao = lerSessao();
  const temEndereco = !!destino.caminho;
  const temAr = temEndereco && !!destino.url;
  const snapsAnteriores = (lerSnapshotsPaginas()[destino.caminho] || []);
  // Estado do modal: a cópia de segurança desta abertura.
  let snapshot = null; // { em, url } quando guardada
  let publicando = false;
  const podeConfirmar = () => temEndereco && !!sessao && faltasProt.length === 0 && !publicando && (!temAr || !!snapshot);
  abrirModal('Publicar página sua', `
    <div style="background:var(--superficie2);border:1px solid var(--destaque);border-radius:12px;padding:1rem;margin-bottom:1rem">
      <small style="letter-spacing:.14em;color:var(--suave)">VOCÊ VAI PUBLICAR</small>
      <p style="font-size:1.25rem;font-weight:800;margin:.2rem 0">${escHTML(nomePaginaJonas(e))}</p>
      <p style="color:var(--suave)">${temAr ? escHTML(destino.url) + ' · ' : ''}repositório ${escHTML(destino.dono)}/${escHTML(destino.repo)}</p>
    </div>
    <p style="margin-bottom:.75rem">O que muda: o Studio gera a página a partir deste estado e o intermediário faz <strong>dois commits</strong> no seu repositório — <strong>${escHTML(destino.caminho || '(sem endereço)')}</strong> (a página, substituindo a que está no ar) e <strong>${escHTML(destino.caminhoEstado || '')}</strong> (o estado, ao lado dela, como espelho). O GitHub Pages serve a página nova em ~1–2 min.</p>
    ${itens.map(i => `<div class="check ${i.ok ? 'ok' : 'aviso'}"><span>${i.ok ? '✅' : '⚠️'}</span><span>${i.rotulo}${i.ok ? '' : `<br><small class="check-dica">${i.dica}</small>`}</span></div>`).join('')}
    ${ehCampanha ? (faltasProt.length
      ? `<div class="check aviso"><span>🛑</span><span><strong>Proteções da campanha NÃO conferem</strong> no HTML gerado — a publicação está travada:<br>${faltasProt.map(f => '• ' + escHTML(f)).join('<br>')}</span></div>`
      : `<div class="check ok"><span>✅</span><span>Proteções da campanha conferidas no HTML gerado: WhatsApp, valor do FAQ e tag do Google Ads presentes.</span></div>`) : ''}
    ${temAr ? `<div class="check ${snapsAnteriores.length ? 'ok' : 'aviso'}"><span>🛟</span><span><strong>Cópia de segurança do que está no ar.</strong> Antes de publicar, o Studio guarda o HTML vivo desta página neste aparelho (as 3 cópias mais recentes ficam guardadas${snapsAnteriores.length ? `; a última é de ${escHTML(new Date(snapsAnteriores[0].em).toLocaleString('pt-BR'))}` : ''}). Reverter é manual: pegar a cópia guardada e republicar o arquivo.
      <br><button type="button" class="btn-neutro mini" id="pubjonas-snapshot" style="margin-top:.5rem">Guardar a cópia de agora</button> <span id="pubjonas-snapshot-estado" class="sub"></span></span></div>`
      : `<p class="pub-avisos" style="margin-top:.75rem">Esta página ainda não está no ar (não há endereço vivo) — não há o que copiar; a publicação a cria.</p>`}
    ${temEndereco ? '' : `<p class="pub-avisos" style="margin-top:.75rem"><strong>Sem endereço:</strong> defina o arquivo da página em Design → Página (“Endereço”) para poder publicar.</p>`}
    ${sessao ? '' : `<p class="pub-avisos" style="margin-top:.75rem"><strong>Sem sessão no intermediário:</strong> entre com a sua senha (Configurações → Intermediário) para publicar. Editar e salvar o rascunho seguem locais.</p>`}
    <p id="pubjonas-erro" class="pub-avisos" style="margin-top:.75rem" hidden></p>`,
    [
      { rotulo: 'Cancelar' },
      {
        rotulo: 'Publicar esta página', primario: true, id: 'pubjonas-confirmar', desabilitado: true, manterAberto: true,
        acao: async () => {
          const btn = document.getElementById('pubjonas-confirmar');
          const erro = document.getElementById('pubjonas-erro');
          if (!podeConfirmar() || publicando) return;
          publicando = true;
          if (btn) { btn.disabled = true; btn.textContent = 'Publicando…'; }
          try {
            const estadoPub = clone(e);
            estadoPub.pagina = { ...estadoPub.pagina, dono: destino.dono, repo: destino.repo, caminho: destino.caminho, url: destino.url || estadoPub.pagina.url };
            const r = await publicarPaginaJonas(estadoPub, html);
            atual.reg.publicado = clone(atual.reg.rascunho);
            atual.reg.publicadoEm = new Date().toISOString();
            // v25: era salvarRegistro() SEM argumentos — a chamada
            // lançava erro DEPOIS da publicação feita e o fluxo
            // caía no "Não publicou", sem gravar o retrato. Agora
            // grava o registro de verdade (é dele que a
            // redefinição e a data da publicação leem).
            salvarRegistro(atual.id, atual.reg);
            fecharModal();
            toast(`“${nomePaginaJonas(e)}” publicada (commit ${String(r.commit || '').slice(0, 7)}). O endereço serve a página nova em ~1–2 min.`);
          } catch (err) {
            publicando = false;
            if (btn) { btn.disabled = false; btn.textContent = 'Publicar esta página'; }
            if (erro) { erro.hidden = false; erro.textContent = 'Não publicou: ' + explicarErro(err); }
          }
        }
      }
    ]);
  const btnConf = document.getElementById('pubjonas-confirmar');
  const refrescar = () => { if (btnConf) btnConf.disabled = !podeConfirmar(); };
  refrescar();
  const btnSnap = document.getElementById('pubjonas-snapshot');
  if (btnSnap) btnSnap.onclick = async () => {
    const est = document.getElementById('pubjonas-snapshot-estado');
    btnSnap.disabled = true;
    if (est) est.textContent = 'Buscando a página no ar…';
    try {
      const resp = await fetch(destino.url, { cache: 'no-store' });
      if (resp.status === 404) {
        // Página nova: o endereço existe no estado, mas nada
        // está no ar ainda — não há o que copiar; registra-se o
        // "nada no ar" e a publicação segue (ela CRIA a página).
        snapshot = guardarSnapshotPagina(destino.caminho, destino.url, '');
        if (est) est.textContent = 'Nada no ar neste endereço ainda — a publicação cria a página. Pode publicar.';
        refrescar();
        return;
      }
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const htmlVivo = await resp.text();
      if (!htmlVivo || htmlVivo.length < 200) throw new Error('resposta vazia');
      snapshot = guardarSnapshotPagina(destino.caminho, destino.url, htmlVivo);
      if (est) est.textContent = `Cópia guardada agora (${Math.round(htmlVivo.length / 1024)} KB). Pode publicar.`;
      toast('Cópia de segurança da página no ar guardada neste aparelho.');
    } catch (err) {
      if (est) est.textContent = 'Não consegui buscar a página no ar (' + (err && err.message ? err.message : 'erro de rede') + '). Sem a cópia, a publicação fica travada — tente de novo.';
      btnSnap.disabled = false;
    }
    refrescar();
  };
}
function abrirPublicarQualquer() {
  if (atual && ehJonas(estado())) abrirPublicarJonas();
  else abrirPublicar();
}

$('#btn-globais')?.addEventListener('click', () => abrirGlobais());
// Fechar as folhas inferiores do mobile (v17): qualquer botão
// [data-fechar-folha] — no painel de abas ou no trilho de seções —
// recolhe as duas folhas e devolve a tela ao canvas.
document.addEventListener('click', e => {
  if (e.target.closest('[data-fechar-folha]')) {
    $('#trilho-secoes')?.classList.remove('aberto');
    $('#painel')?.classList.remove('aberto');
  }
});
// Deslizar a folha para baixo fecha (v18): a alça no topo da folha
// era só desenho — prometer o gesto sem ele existir é o mesmo
// defeito da "pinça" do enquadramento. Arrastar a faixa do
// cabeçalho da folha para baixo acompanha o dedo; passou de 80px,
// fecha; senão, volta (a transição da folha anima). Só no modo
// folha (≤900px) e só a partir da faixa — o conteúdo rola normal.
document.addEventListener('pointerdown', e => {
  const cab = e.target.closest('.folha-cab');
  if (!cab || e.target.closest('button')) return;
  const folha = cab.closest('#painel, #trilho-secoes');
  if (!folha || !folha.classList.contains('aberto')) return;
  if (!window.matchMedia('(max-width: 900px)').matches) return;
  const y0 = e.clientY;
  let dy = 0;
  try { cab.setPointerCapture(e.pointerId); } catch (err) { /* ponteiro sem captura disponível: o gesto segue pelos eventos que borbulham */ }
  const mover = ev => {
    dy = Math.max(0, ev.clientY - y0);
    if (dy > 0) folha.style.transform = `translateY(${dy}px)`;
  };
  const soltar = () => {
    cab.removeEventListener('pointermove', mover);
    cab.removeEventListener('pointerup', soltar);
    cab.removeEventListener('pointercancel', soltar);
    folha.style.transform = '';
    if (dy > 80) folha.classList.remove('aberto');
  };
  cab.addEventListener('pointermove', mover);
  cab.addEventListener('pointerup', soltar);
  cab.addEventListener('pointercancel', soltar);
});
// Entrar (faixa de sessão do Painel, v17): limpa a sessão guardada
// e recarrega — o portão de entrada (gate.js) assume daí.
$('#btn-entrar-sessao')?.addEventListener('click', () => {
  try { localStorage.removeItem('studio_sessao'); } catch (e) { /* sem storage */ }
  try { sessionStorage.removeItem('studio_sessao'); } catch (e) { /* idem */ }
  location.reload();
});

// ————————————————— Início —————————————————
aplicarTema();
semearSeVazio();
// Correções de abertura (v23): registros que já moram neste
// aparelho num formato antigo são corrigidos aqui — cada correção
// só age sobre a metade do registro idêntica à semente antiga
// (js/correcoes.js); o que o Jonas editou além da semente não é
// tocado. Roda antes das semeaduras de propósito: registro que
// ainda não existe entra já no formato novo pela semente nova.
try {
  const feitas = aplicarCorrecoesDeAbertura(carregarRegistro, salvarRegistro);
  if (feitas.length) console.info('Studio: correções de abertura aplicadas —', feitas.map(f => f.correcao + ' (' + f.partes.join(' + ') + ')').join('; '));
} catch (e) { console.warn('Studio: correções de abertura falharam (o programa segue sem elas):', e); }
semearJonas();
semearClientes();
semearServico();
sincronizarAjustesModelos();
sincronizarModelosDocumentos();
sincronizarGlobais();
renderPainel();
