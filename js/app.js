// Studio — aplicação (Fase 1).
// Sem IA no uso: tudo aqui é código determinístico sobre o arquivo de
// estado. A prévia é o HTML gerado pelo mesmo gerador da publicação.
import { MODELOS, modeloPorId, registrarModelosPersonalizados, registrarNomesModelos, modelosPersonalizados, todosOsModelos, CLIMAS, PUBLICOS, ALTURAS_FOTO, PARADAS_BOTAO, GALERIA_MODELO } from './presets.js';
import { converterLivreParaModelo, converterCongeladoParaModelo, desvincularDoModelo, modeloAPartirDoSite, registroComRascunhoNovo, temHtmlCongelado } from './conversor.js';
import { estadoNovo, estadoDemoBeatriz, nomeExibicao, checklistPublicacao, DOCUMENTOS_SERVICO, documentosDoEstado, midiaBancoDoEstado, estadoLivreNovo, estadoLivreJonas, blocoLivreNovo, TIPOS_BLOCO_LIVRE, PARADAS_TAMANHO_LIVRE, moverNaLista } from './estado.js';
import { gerarSiteHTML } from './gerador.js';
import { gerarPaginaLivreHTML } from './gerador-livre.js';
import { publicarSite, repoDoSite, lerSessao, buscarEstadoPublicado, buscarEstadoPublicadoCandidatos, buscarRascunhos, gravarRascunhos, buscarAjustesModelos, gravarAjustesModelos, buscarGlobais, gravarGlobais, buscarModelosDocumentos, gravarModelosDocumentos, apagarRepoSite, pingIntermediario, buscarPedidos, gravarPedidos, buscarOpcoesCliente, gravarOpcoesCliente, publicarPaginaJonas, enviarDocumentoEmail } from './intermediario.js';
import { estagioDoSite, historicoDeEnvios, registroAposEnvio, assuntoPadraoEnvio, corpoPadraoEnvio, nomeAnexoEnvio } from './gestao.js';
import { analisarEnderecoLivre, caminhoListaLivre, caminhoBlocoLivre, caminhoListaDestinoLivre, destinoValidoLivre, moverEntreListas, analisarFileiras, arvoreDaPagina, COMPORTAMENTOS_BLOCO } from './estrutura.js';
import { destinoPublicacao, montarPublicacaoPagina, verificarProtegidosCampanha } from './publicar-jonas.js';
import { normalizarOpcoesCliente, cardapioDoModelo, estadoDoPedido, resumoEscolhas, MODOS_PUBLICOS, ROTULOS_FORMA_FOTO, ROTULOS_CANTOS, idModeloDoFormulario, mesclarPedidosDoc } from './pedidos.js';
import { tipoDeMidia, nomeDeMidia, coletarMidiasDoSite, coletarMidiasDaPaginaJonas, juntarBanco } from './midia.js';
import { gerarPaginaJonasHTML } from './gerador-jonas.js';
import { GLOBAIS_RESERVA, secoesDaPagina, nomePaginaJonas, rotuloFormato, checklistPaginaJonas, ordemCampanha, ordemInicio } from './estado-jonas.js';
import { variaveisDoCSS, aplicarVariavelCSS } from './cores-campanha.js';
import { OPCOES_FORMA_CAMPANHA } from './forma-campanha.js';
import { explicarErro, ehErroCota, erroDeSessao } from './mensagens.js';
import { aplicarCorrecoesDeAbertura } from './correcoes.js';
import { carimbarDatasOriginais, rotuloDataCriacao } from './datas-criacao.js';
import { temPublicado, dataPublicacao, origemDaBase, registroRedefinido } from './redefinir.js';
import {
  gruposPadrao, normalizarGrupos, grupoPorId, grupoDoSite, arvoreDoUniverso,
  renomearGrupo, renomearSecao, criarGrupo, excluirGrupo, moverSite
} from './grupos.js';
import { FLUXOS, FLUXOS_RETRATO } from './fluxos.js';
import { limiteDoCampo } from './limites.js';
import { problemaCRP, problemaWhatsApp } from './validacao.js';
import { otimizarEstadoParaPublicacao } from './otimizar.js';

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
      // Organização (v26): o documento de grupos viaja como
      // chave-irmã deste documento. A versão mais nova (pelo
      // carimbo) vence; a local mais nova é anexada e sobe no
      // próximo envio (enviarRascunhos reenvia o documento
      // inteiro, sem forma fixa no intermediário v6).
      if (doc.organizacao) {
        const remoto = normalizarGrupos(doc.organizacao);
        if ((remoto.atualizadoEm || '') > (gruposDoc.atualizadoEm || '')) {
          gruposDoc = remoto;
          try { localStorage.setItem(CHAVE_GRUPOS, JSON.stringify(gruposDoc)); } catch (e) { /* sem espaço: vale em memória */ }
        }
      }
      if (!doc.organizacao || (gruposDoc.atualizadoEm || '') > (doc.organizacao.atualizadoEm || '')) doc.organizacao = gruposDoc;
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
// ————— Grupos como dados (v26) —————
// A organização do Painel (grupos, subgrupos, títulos das seções
// e a atribuição de cada site a um grupo) é um DOCUMENTO — módulo
// puro js/grupos.js. Mora neste aparelho (localStorage) e
// sincroniza entre aparelhos como chave-irmã do documento de
// rascunhos (ver reconciliarComIntermediario e salvarGrupos): a
// implantação v6 do intermediário grava o documento inteiro, sem
// forma fixa, então nenhum canal novo foi preciso. Sem sessão ou
// sem intermediário, vale o documento local, em silêncio — a
// mesma degradação do resto do programa.
const CHAVE_GRUPOS = 'editor-sites:grupos';
let gruposDoc = (() => {
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE_GRUPOS));
    if (j) return normalizarGrupos(j);
  } catch (e) { /* primeiro uso ou JSON quebrado: nasce a semente */ }
  const d = gruposPadrao();
  try { localStorage.setItem(CHAVE_GRUPOS, JSON.stringify(d)); } catch (e) { /* vale em memória */ }
  return d;
})();

function salvarGrupos() {
  try { localStorage.setItem(CHAVE_GRUPOS, JSON.stringify(gruposDoc)); }
  catch (e) { toast(explicarErro(e)); }
  // Anexa ao documento de rascunhos e agenda o envio — o
  // documento inteiro sobe junto na próxima sincronização.
  if (rascunhosDoc) { rascunhosDoc.organizacao = gruposDoc; agendarSyncRascunho(); }
}

// A reserva (fallback) de um site de cliente: a situação decide —
// publicado mora no grupo-semente Publicados; o resto, em Em
// edição. A atribuição explícita dele vence a reserva
// (grupoDoSite, no módulo puro).
const reservaCliente = reg => (reg && reg.publicado ? 'g-cli-publicados' : 'g-cli-edicao');
// A reserva de uma página dele: o grupo de origem da migração
// (grupoDaPagina devolve a chave curta; o id do grupo-semente é
// 'g-pag-' + chave).
const reservaPagina = e => 'g-pag-' + grupoDaPagina(e);
const grupoEfetivoDoSite = (reg, e) => grupoDoSite(gruposDoc, e && e.id, ehJonas(e) ? reservaPagina(e) : reservaCliente(reg));

const CHAVE_AJUSTES_MODELOS = 'editor-sites:ajustes-modelos';
let ajustesModelos = carregarAjustesModelos();
// Modelos personalizados (v29): moram no MESMO documento dos
// ajustes (ajustesModelos.personalizados) e são registrados no
// módulo de presets a cada carga/sincronização — é o registro que
// modeloPorId e os geradores consultam. Documento antigo, sem a
// lista, vale como lista vazia (degradação silenciosa, régua da
// casa): a biblioteca fica com os 8 de fábrica.
registrarModelosPersonalizados(ajustesModelos.personalizados);
// Nomes de exibição dos modelos de fábrica (v35): o documento de
// ajustes carrega também `nomes: { [id]: nome }` — o registro que
// presets.js consulta para devolver o nome novo sem tocar no
// preset canônico (a amarração do briefing é pelo número).
registrarNomesModelos(ajustesModelos.nomes);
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
      registrarModelosPersonalizados(ajustesModelos.personalizados);
      registrarNomesModelos(ajustesModelos.nomes);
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
    if (j && Array.isArray(j.pedidos)) return { versao: 1, atualizadoEm: j.atualizadoEm || null, pedidos: j.pedidos, apagados: Array.isArray(j.apagados) ? j.apagados : [] };
  } catch (e) { /* cai no vazio */ }
  return { versao: 1, atualizadoEm: null, pedidos: [], apagados: [] };
}
function salvarPedidosLocais() {
  pedidosDoc.atualizadoEm = new Date().toISOString();
  try { localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(pedidosDoc)); } catch (e) { /* cota: vale em memória */ }
}
// A mescla mora em js/pedidos.js (pura, testada): união por id com
// o local mandando — e, desde a v35, LÁPIDES: o documento carrega
// `apagados: [ids]` e id com lápide não volta de nenhum dos lados
// (sem ela, o apagar de verdade era mentira: a cópia desatualizada
// de outro aparelho ressuscitava o pedido na sincronização).
function mesclarPedidos(local, remoto) {
  return mesclarPedidosDoc(local, remoto);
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
    const assinatura = d => JSON.stringify((d.pedidos || []).map(p => p.id + ':' + p.situacao + (p.lixeira ? ':lix' : ''))) + '|' + ((d.apagados || []).length);
    const antes = assinatura(pedidosDoc);
    if (r && r.documento && Array.isArray(r.documento.pedidos)) {
      pedidosDoc = mesclarPedidos(pedidosDoc, r.documento);
    } else {
      // Sem documento remoto (intermediário antigo/sem rede): a
      // mescla roda contra o próprio documento — é ela que aplica
      // as lápides ao que mora neste aparelho (um pedido apagado
      // que reentre por uma cópia local velha sai na abertura).
      pedidosDoc = mesclarPedidos(pedidosDoc, null);
    }
    salvarPedidosLocais();
    mudou = assinatura(pedidosDoc) !== antes;
  } catch (e) { /* intermediário antigo ou sem rede: segue o local */ }
  syncPedidosEmCurso = false;
  if (mudou && !atual) renderPainel();
}
const pedidoPorId = id => (pedidosDoc.pedidos || []).find(p => p.id === id);
// Pedido na lixeira não é pendência: fora da faixa "Precisa de você".
const pedidosNovos = () => (pedidosDoc.pedidos || []).filter(p => p.situacao === 'novo' && !p.lixeira);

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
// Nome de EXIBIÇÃO (v35): o rótulo do Studio (rotuloStudio),
// quando existe, manda — é o nome que o Renomear do Painel troca.
// Ele NUNCA é o nome natural (ficha/página) nem toca o endereço:
// mora no estado como metadado do Studio, gravado nas duas
// metades do registro sem passar pela pilha de desfazer (como as
// marcas do ciclo de vida) e REMOVIDO da cópia que vai ao
// repositório na publicação (estadoParaPublicar, intermediario).
const nomeQualquer = e => (e && e.rotuloStudio) ? e.rotuloStudio : (ehJonas(e) ? nomePaginaJonas(e) : nomeExibicao(e));
const nomeNaturalDoEstado = e => ehJonas(e) ? nomePaginaJonas(e) : nomeExibicao(e);
// Renomear (v35): muda o nome de exibição, nunca a URL. Esvaziar
// o campo (ou repetir o nome natural) remove o rótulo e a página
// volta a se chamar pelo nome dela.
function abrirRenomearRegistro(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  const e = reg.rascunho;
  const natural = nomeNaturalDoEstado(e);
  const atual = nomeQualquer(e);
  const endereco = ehJonas(e) ? ('jonasaraujo.com/' + (e.pagina.caminho || '')) : (e.ficha.dominio || e.publicacao.endereco || 'sem domínio');
  abrirModal('Renomear — ' + atual, `
    <label class="campo"><span>Nome de exibição no Studio</span><input type="text" id="ren-nome" value="${escHTML(atual)}" autocomplete="off"></label>
    <small class="dica">É só o nome que o Studio mostra — o endereço <strong>${escHTML(endereco)}</strong> não muda, e o nome ${ehJonas(e) ? 'da página' : 'da ficha'} continua sendo <strong>${escHTML(natural)}</strong>. Deixe o campo vazio (ou repita o nome ${ehJonas(e) ? 'da página' : 'da ficha'}) para voltar a ele.</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Salvar nome', primario: true, acao: () => {
        const valor = document.getElementById('ren-nome').value.trim();
        for (const metade of ['rascunho', 'publicado']) {
          const m = reg[metade];
          if (!m) continue;
          if (valor && valor !== nomeNaturalDoEstado(m)) m.rotuloStudio = valor;
          else delete m.rotuloStudio;
        }
        salvarRegistro(id, reg);
        renderPainel();
        toast('Nome de exibição atualizado: ' + (valor && valor !== natural ? valor : natural) + ' — o endereço não mudou.');
      }
    }]);
}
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
function restaurarRegistro(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  reg.arquivado = false; delete reg.arquivadoEm;
  salvarRegistro(id, reg);
  renderPainel();
  toast('Restaurado: ' + nomeQualquer(reg.rascunho) + ' — de volta à lista.');
}

// ————— Lixeira (v26) —————
// O passo antes do fim: mover para a lixeira NÃO apaga nada e
// não tem prazo automático. Da lixeira se restaura (de volta ao
// lugar de onde o item veio: listas ou Arquivados) ou se exclui
// permanentemente — e a exclusão permanente só existe AQUI.
const regLixeira = reg => !!(reg && reg.lixeira);
function moverParaLixeira(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  reg.lixeira = true;
  reg.lixeiraEm = new Date().toISOString();
  reg.lixeiraOrigem = regArquivado(reg) ? 'arquivado' : 'ativo';
  salvarRegistro(id, reg);
  renderPainel();
  toast('Na Lixeira: ' + nomeQualquer(reg.rascunho) + ' — de lá você restaura ou exclui de vez. Nada some sozinho.');
}
function restaurarDaLixeira(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  const origem = reg.lixeiraOrigem;
  reg.lixeira = false; delete reg.lixeiraEm; delete reg.lixeiraOrigem;
  if (origem !== 'arquivado') { reg.arquivado = false; delete reg.arquivadoEm; }
  salvarRegistro(id, reg);
  renderPainel();
  toast(origem === 'arquivado'
    ? 'Restaurado: ' + nomeQualquer(reg.rascunho) + ' — de volta a Arquivados.'
    : 'Restaurado: ' + nomeQualquer(reg.rascunho) + ' — de volta à lista.');
}
// Excluir permanentemente: despacha para a confirmação certa —
// site de cliente com versão publicada apaga o repositório no
// GitHub (intermediário); o resto apaga só o registro deste
// aparelho (o modal diz exatamente isso).
function abrirExcluirPermanente(id) {
  const reg = carregarRegistro(id); if (!reg) return;
  if (!ehJonas(reg.rascunho) && reg.publicado) abrirApagarPublicado(id);
  else abrirExcluirLocal(id);
}
// Na v35 a lixeira é aba de cada pasta: esvaziar vale para o
// universo da pasta ('clientes' ou 'paginas') — o outro universo
// não é tocado. Sem argumento, esvazia os dois (compatibilidade).
function abrirEsvaziarLixeira(universo) {
  const itens = [];
  for (const id of carregarIndice() || []) {
    const reg = carregarRegistro(id);
    if (reg && regLixeira(reg) && (!universo || ehJonas(reg.rascunho) === (universo === 'paginas'))) itens.push({ id, reg });
  }
  if (!itens.length) return;
  const nomes = itens.map(({ reg }) => nomeQualquer(reg.rascunho)).join(', ');
  const algumPublicado = itens.some(({ reg }) => !ehJonas(reg.rascunho) && reg.publicado);
  abrirModal('Esvaziar a lixeira?', `
    <p>Excluir <strong>permanentemente</strong> ${itens.length} ${itens.length === 1 ? 'item' : 'itens'}: ${escHTML(nomes)}.</p>
    <p class="dica">${algumPublicado
      ? 'Site de cliente com versão publicada tem o repositório apagado no GitHub — o site sai do ar. Página dele perde só a cópia do Studio (o que está no ar não é tocado).'
      : 'Some o registro deste aparelho. O que estiver publicado continua no ar — aqui nada foi publicado pelo Studio a partir destes itens.'} Não há desfazer.</p>`,
    [
      { rotulo: 'Cancelar' },
      {
        rotulo: 'Esvaziar a lixeira', perigo: true, acao: async () => {
          const falhas = [];
          for (const { id, reg } of itens) {
            if (!ehJonas(reg.rascunho) && reg.publicado) {
              if (!podeApagarRepo()) { falhas.push(nomeQualquer(reg.rascunho)); continue; }
              try { await apagarRepoSite(reg.rascunho); }
              catch (e) { falhas.push(nomeQualquer(reg.rascunho)); continue; }
            }
            removerRegistroLocal(id);
          }
          renderPainel();
          toast(falhas.length
            ? `Lixeira esvaziada, menos ${falhas.length} ${falhas.length === 1 ? 'item que ficou' : 'itens que ficaram'}: ${falhas.join(', ')} — a exclusão do repositório não foi confirmada; tente de novo pelo cartão.`
            : 'Lixeira esvaziada.');
        }
      }
    ]);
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

// Enviar documento por e-mail (v30): o envio de verdade mora no
// intermediário (tipo 'enviar-documento', versão 7 dele). Enquanto
// a implantação no ar não tiver o recurso, o botão nasce
// DESABILITADO com o motivo ao lado — o mesmo desenho do
// 'apagar-repo'. O motivo distingue os dois casos: implantação
// antiga (chega com a próxima atualização) × ping ainda não
// confirmado neste aparelho (conexão/sessão).
const podeEnviarDocumento = () => !!(infoIntermediario && infoIntermediario.recursos.includes('enviar-documento'));
function motivoSemEnvio() {
  if (!infoIntermediario) return 'O envio por e-mail libera quando o intermediário for confirmado neste aparelho (conexão e sessão).';
  return 'O envio por e-mail chega com a próxima atualização do intermediário. Por enquanto, “Ver documento” gera o PDF para enviar pelo seu e-mail.';
}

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

// Grupo de ORIGEM de uma página dele (v17): de onde a migração
// a trouxe — Psicologia (endereço antigo) e Lente (teste) moram
// no grupo próprio; Links fica mesmo com uma página só. Na v26
// isto virou a RESERVA (fallback) da organização: os grupos são
// dados (js/grupos.js) e a atribuição dele vence a reserva; a
// reserva aponta para o grupo-semente 'g-pag-' + esta chave.
function grupoDaPagina(e) {
  if (ehServico(e)) return 'servico';
  const cam = e.pagina.caminho;
  if (cam === 'psicologia.html' || cam === 'lente.html') return 'antigos';
  if (e.pagina.familia === 'fotografia') return 'fotografia';
  if (cam === 'links.html') return 'links';
  return 'principais';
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
    est.ficha.nomeCompleto = M.demo || M.nome;
    est.ficha.nomeProfissional = M.demo || M.nome;
    est.ficha.profissao = 'Psicóloga';
    salvarRegistro(id, { rascunho: est, publicado: null, historico: [], histIdx: -1 });
  }
  abrirEditor(id);
  if (comAjustes) setTimeout(() => abrirAjustesModelo(), 350);
}
function pintarModelos() {
  const cont = $('#lista-modelos'); if (!cont) return;
  cont.innerHTML = '';
  // v35: a pasta Modelos tem duas abas — De fábrica e
  // Personalizados — e a lista pinta só a da aba corrente.
  const aba = abaDaPasta.modelos;
  const intro = document.createElement('p');
  intro.className = 'sub';
  intro.style.cssText = 'margin:0 0 1rem';
  intro.textContent = aba === 'personalizados'
    ? 'Os modelos que você criou — a partir de um site ou de outro modelo. A demonstração deles é local: eles não entram sozinhos no cardápio que a cliente vê no briefing.'
    : 'Os 8 modelos do serviço, para trabalhar neles direto — sem passar pelo fluxo de Novo site. Abrir mostra uma demonstração com persona fictícia; os Ajustes do modelo valem para todos os sites com aquele modelo.';
  cont.appendChild(intro);
  const daAba = todosOsModelos().filter(m => aba === 'personalizados' ? !!m.personalizado : !m.personalizado);
  if (!daAba.length) {
    const vazio = document.createElement('p');
    vazio.className = 'sub';
    vazio.textContent = 'Nenhum modelo personalizado ainda. Um nasce pelo cabeçalho, em "+ Novo site" → Novo modelo, ou do menu ⋯ de um site ("Criar um modelo novo a partir deste site").';
    cont.appendChild(vazio);
    return;
  }
  const grade = document.createElement('div');
  grade.className = 'lista-sites';
  cont.appendChild(grade);
  for (const M of daAba) {
    // Cartão na anatomia v26: a primária abre a demonstração; os
    // Ajustes e a restauração moram no menu ⋯ (a restauração
    // segue com a mesma confirmação de sempre, v22). Os
    // personalizados (v29) entram na mesma lista: sem persona
    // nem página de demonstração no site do serviço (a vitrine é
    // frente separada) — a demonstração deles é local, e o menu
    // troca a restauração (não há "original" de fábrica) pela
    // exclusão guardada.
    const card = montarCartao({
      nome: M.personalizado ? `Modelo personalizado · ${M.nome}` : `Modelo ${M.id} · ${M.nome}`,
      meta: `${M.personalizado
        ? 'Criado por você — mora na biblioteca deste Studio'
        : `${M.nomeCanonico ? `Nome de fábrica: ${escHTML(M.nomeCanonico)} · ` : ''}Demonstração com ${escHTML(M.demo)} (persona fictícia)`}<br><span class="amostra-cores" aria-hidden="true"><span style="background:${M.papel}"></span><span style="background:${M.tinta}"></span><span style="background:${M.destaque}"></span></span>`,
      estado: '',
      primaria: { rotulo: 'Abrir demonstração', acao: () => abrirDemoModelo(M.id, false) },
      icones: M.personalizado ? [] : [
        { rotulo: 'Abrir a demonstração no navegador', svg: ICO.navegador, href: `https://sites.jonasaraujo.com/${DEMO_SLUG_MODELO[M.id]}` }
      ],
      menu: M.personalizado ? [
        { rotulo: 'Abrir demonstração', acao: () => abrirDemoModelo(M.id, false) },
        { rotulo: 'Ajustes do modelo', acao: () => abrirDemoModelo(M.id, true) },
        { rotulo: 'Renomear…', acao: () => abrirRenomearModelo(M) },
        { rotulo: 'Excluir modelo personalizado…', perigo: true, acao: () => abrirExcluirModeloPersonalizado(M) }
      ] : [
        { rotulo: 'Abrir demonstração', acao: () => abrirDemoModelo(M.id, false) },
        { rotulo: 'Ajustes do modelo', acao: () => abrirDemoModelo(M.id, true) },
        { rotulo: 'Renomear…', acao: () => abrirRenomearModelo(M) },
        { rotulo: 'Restaurar modelo original', acao: () => confirmarRestaurarModelo(M, 'painel') }
      ]
    });
    grade.appendChild(card);
  }
}

// ————————————————— v35: o Painel em PASTAS —————————————————
// Diretriz dele de 2026-12-30 (13:20): o Painel abre em PASTAS —
// cartões retangulares em grade (nome + contagem + estado); tocar
// numa pasta entra nela; UMA vista por vez, com volta. Dentro de
// cada pasta, ABAS carregam as divisões que a v26 criou como
// seções (em Sites: Ativos · Arquivados · Lixeira; nas outras
// áreas, as equivalentes). As abas de topo/acordeão da v18–v34
// deixam de ser a navegação principal. Arquivados e Lixeira NÃO
// são pastas próprias (seria via duplicada): são abas dentro de
// Sites e de Minhas páginas, filtradas por universo — cada item
// mora num universo só. O estado (pasta aberta + aba de cada
// pasta) vive só na memória da sessão: o programa nasce na
// página inicial das pastas a cada abertura, como ele pediu
// para os blocos na v17.
let pastaAbertaPainel = null;
const abaDaPasta = { clientes: 'ativos', pedidos: 'ativos', paginas: 'ativas', modelos: 'fabrica' };
const ABAS_DA_PASTA = {
  clientes: [['ativos', 'Ativos'], ['arquivados', 'Arquivados'], ['lixeira', 'Lixeira']],
  pedidos: [['ativos', 'Ativos'], ['arquivados', 'Arquivados'], ['lixeira', 'Lixeira']],
  paginas: [['ativas', 'Ativas'], ['arquivadas', 'Arquivadas'], ['lixeira', 'Lixeira']],
  modelos: [['fabrica', 'De fábrica'], ['personalizados', 'Personalizados']]
};
// Qual contêiner de lista cada (pasta, aba) mostra. Pedidos e
// Modelos têm UM contêiner repintado conforme a aba; Sites e
// Minhas páginas têm um contêiner por aba (grupos × ciclo).
const CONTAINER_DA_ABA = {
  'clientes:ativos': '#lista-sites', 'clientes:arquivados': '#lista-arquivados-clientes', 'clientes:lixeira': '#lista-lixeira-clientes',
  'paginas:ativas': '#lista-jonas', 'paginas:arquivadas': '#lista-arquivados-paginas', 'paginas:lixeira': '#lista-lixeira-paginas',
  'pedidos:ativos': '#lista-pedidos', 'pedidos:arquivados': '#lista-pedidos', 'pedidos:lixeira': '#lista-pedidos',
  'modelos:fabrica': '#lista-modelos', 'modelos:personalizados': '#lista-modelos'
};
const TODOS_CONTAINERS_PASTA = ['#lista-sites', '#lista-jonas', '#lista-pedidos', '#lista-modelos', '#lista-arquivados-clientes', '#lista-lixeira-clientes', '#lista-arquivados-paginas', '#lista-lixeira-paginas'];
function entrarNaPasta(pasta) {
  pastaAbertaPainel = pasta;
  renderPainel();
  window.scrollTo(0, 0);
}
function voltarDasPastas() {
  pastaAbertaPainel = null;
  renderPainel();
  window.scrollTo(0, 0);
}
function trocarAbaDaPasta(aba) {
  if (!pastaAbertaPainel) return;
  abaDaPasta[pastaAbertaPainel] = aba;
  renderPainel();
}
// Pinta a casca da navegação: na página inicial, os cartões das
// pastas (nome dos dados + contagem + estado); dentro de uma
// pasta, o título, as abas com contagens e a visibilidade dos
// contêineres. `pastas` = o retrato calculado por renderPainel.
function pintarNavegacaoPainel(pastas) {
  const painel = $('#view-painel');
  const casa = $('#painel-casa');
  const vista = $('#pasta-vista');
  if (!casa || !vista) return;
  painel.dataset.vista = pastaAbertaPainel ? 'pasta' : 'casa';
  if (!pastaAbertaPainel) {
    casa.hidden = false;
    vista.hidden = true;
    vista.dataset.pastaAberta = '';
    const grade = $('#pastas-grade');
    grade.innerHTML = '';
    for (const p of pastas) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pasta-cartao';
      b.dataset.pasta = p.chave;
      b.innerHTML = `<span class="pasta-topo-linha"><strong class="pasta-nome">${escHTML(p.titulo)}</strong><span class="pasta-seta" aria-hidden="true">›</span></span><span class="pasta-conta">${escHTML(p.conta)}</span><span class="pasta-estado">${escHTML(p.estado)}</span>`;
      b.addEventListener('click', () => entrarNaPasta(p.chave));
      grade.appendChild(b);
    }
    return;
  }
  casa.hidden = true;
  vista.hidden = false;
  const retrato = pastas.find(p => p.chave === pastaAbertaPainel);
  vista.dataset.pastaAberta = pastaAbertaPainel;
  $('#pasta-titulo').textContent = retrato ? retrato.titulo : '';
  const menuBtn = $('#pasta-menu-btn');
  if (menuBtn) {
    const temMenu = pastaAbertaPainel === 'clientes' || pastaAbertaPainel === 'paginas';
    menuBtn.hidden = !temMenu;
    if (temMenu) menuBtn.setAttribute('data-secao-menu', pastaAbertaPainel);
    else menuBtn.removeAttribute('data-secao-menu');
  }
  const abasEl = $('#pasta-abas');
  abasEl.innerHTML = '';
  for (const [chave, rotulo] of ABAS_DA_PASTA[pastaAbertaPainel]) {
    const n = (retrato && retrato.abas && retrato.abas[chave]) || 0;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'aba-painel' + (abaDaPasta[pastaAbertaPainel] === chave ? ' ativa' : '');
    b.dataset.aba = chave;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', abaDaPasta[pastaAbertaPainel] === chave ? 'true' : 'false');
    b.innerHTML = `${escHTML(rotulo)} <span class="aba-conta">${n}</span>`;
    b.addEventListener('click', () => trocarAbaDaPasta(chave));
    abasEl.appendChild(b);
  }
  const visivel = CONTAINER_DA_ABA[pastaAbertaPainel + ':' + abaDaPasta[pastaAbertaPainel]];
  for (const sel of TODOS_CONTAINERS_PASTA) {
    const el = $(sel);
    if (el) el.hidden = sel !== visivel;
  }
  // As barras de esvaziar acompanham a aba Lixeira do universo.
  const esvC = document.querySelector('.lixeira-acoes-clientes');
  if (esvC) esvC.hidden = !(pastaAbertaPainel === 'clientes' && abaDaPasta.clientes === 'lixeira');
  const esvP = document.querySelector('.lixeira-acoes-paginas');
  if (esvP) esvP.hidden = !(pastaAbertaPainel === 'paginas' && abaDaPasta.paginas === 'lixeira');
}
// Menus ⋯ das seções (v26): organizar a seção (renomear) — na
// v35 o botão mora no cabeçalho da vista da pasta.
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-secao-menu]');
  if (!btn) return;
  menuDaSecao(btn, btn.getAttribute('data-secao-menu'));
});
$('#btn-pasta-voltar')?.addEventListener('click', voltarDasPastas);

// (v26: os subgrupos por situação de Sites de cliente viraram
// GRUPOS DE DADOS — os grupos-semente Publicados/Em edição de
// js/grupos.js, com a situação como reserva. A pintura é a de
// pintarGruposUniverso, compartilhada com Minhas páginas.)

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
// ——— Ciclo de vida dos pedidos (v35): o mesmo dos sites ———
// Pedido dele de 2026-12-30: ativo → arquivado → lixeira →
// apagar de verdade. Arquivar segue pela `situacao` (como sempre);
// a lixeira é marca própria (lixeira/lixeiraEm/lixeiraOrigem),
// espelhando as dos registros; apagar de verdade remove o pedido
// do documento E grava a lápide (`apagados`) que a mescla honra —
// sem lápide, a união da sincronização o ressuscitaria. O apagar
// usa o recurso EXISTENTE do intermediário v6 (gravar-pedidos
// regrava o documento inteiro): nenhum recurso novo foi preciso.
function arquivarPedidoPorId(id) {
  const p = pedidoPorId(id); if (!p) return;
  p.situacao = 'arquivado'; agendarSyncPedidos(); renderPainel();
  toast('Pedido arquivado: ' + nomeDoPedido(p) + '.');
}
function restaurarPedidoPorId(id) {
  const p = pedidoPorId(id); if (!p) return;
  p.situacao = p.siteId ? 'aprovado' : 'novo'; agendarSyncPedidos(); renderPainel();
}
function moverPedidoParaLixeira(id) {
  const p = pedidoPorId(id); if (!p) return;
  p.lixeira = true;
  p.lixeiraEm = new Date().toISOString();
  p.lixeiraOrigem = p.situacao;
  agendarSyncPedidos(); renderPainel();
  toast('Pedido na lixeira: ' + nomeDoPedido(p) + ' — de lá você restaura ou apaga de vez. Nada some sozinho.');
}
function restaurarPedidoDaLixeira(id) {
  const p = pedidoPorId(id); if (!p) return;
  delete p.lixeira; delete p.lixeiraEm; delete p.lixeiraOrigem;
  agendarSyncPedidos(); renderPainel();
  toast('Pedido restaurado: ' + nomeDoPedido(p) + '.');
}
// Apagar de verdade: confirmação FORTE, digitando o nome da
// cliente (o mesmo padrão da exclusão de registros) — gesto
// ambíguo nenhum apaga pedido. Irreversível: sai do pedidos.json
// pela gravação do documento inteiro, com a lápide junto.
function abrirApagarPedido(id) {
  const p = pedidoPorId(id); if (!p) return;
  const nome = nomeDoPedido(p);
  abrirModal('Apagar o pedido de vez — ' + nome, `
    <p>Você está prestes a apagar <strong>permanentemente</strong> o pedido de <strong>${escHTML(nome)}</strong>.</p>
    <p style="margin-top:.5rem">O registro sai do arquivo de pedidos e <strong>não há desfazer</strong>. O site criado a partir dele, se existir, não é tocado — só o pedido some.</p>
    <label class="campo" style="margin-top:1rem"><span>Para confirmar, digite o nome exatamente como ele aparece: <strong>${escHTML(nome)}</strong></span><input type="text" id="apg-pedido-nome" autocomplete="off"></label>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Apagar para sempre', primario: true, desabilitado: true, id: 'apg-pedido-confirmar',
      acao: () => {
        pedidosDoc.pedidos = (pedidosDoc.pedidos || []).filter(x => x.id !== id);
        pedidosDoc.apagados = [...new Set([...(pedidosDoc.apagados || []), id])];
        agendarSyncPedidos(); renderPainel();
        toast('Pedido apagado de vez: ' + nome + '.');
      }
    }]);
  const inp = document.getElementById('apg-pedido-nome');
  const btn = document.getElementById('apg-pedido-confirmar');
  if (inp && btn) inp.addEventListener('input', () => { btn.disabled = inp.value.trim() !== nome; });
}
function abrirEsvaziarLixeiraPedidos() {
  const itens = (pedidosDoc.pedidos || []).filter(p => p.lixeira);
  if (!itens.length) return;
  const nomes = itens.map(p => nomeDoPedido(p)).join(', ');
  abrirModal('Esvaziar a lixeira de pedidos?', `
    <p>Apagar <strong>permanentemente</strong> ${itens.length} ${itens.length === 1 ? 'pedido' : 'pedidos'}: ${escHTML(nomes)}.</p>
    <p class="dica">Os registros saem do arquivo de pedidos e não há desfazer. Os sites criados a partir deles não são tocados.</p>`,
    [
      { rotulo: 'Cancelar' },
      {
        rotulo: 'Esvaziar a lixeira', perigo: true, acao: () => {
          const ids = itens.map(p => p.id);
          pedidosDoc.pedidos = (pedidosDoc.pedidos || []).filter(p => !p.lixeira);
          pedidosDoc.apagados = [...new Set([...(pedidosDoc.apagados || []), ...ids])];
          agendarSyncPedidos(); renderPainel();
          toast('Lixeira de pedidos esvaziada.');
        }
      }
    ]);
}
// Na v35 a lista de pedidos pinta SÓ a aba corrente da pasta
// (Ativos · Arquivados · Lixeira) — a divisão que o acordeão
// fazia por situação, agora por aba, como nas outras pastas.
function pintarPedidos() {
  const cont = $('#lista-pedidos'); if (!cont) return;
  const aba = abaDaPasta.pedidos;
  cont.innerHTML = '';
  if (infoIntermediario && !infoIntermediario.recursos.includes('pedidos')) {
    cont.innerHTML = '<p class="sub">A lista de pedidos espera a nova versão do intermediário (a que traz os pedidos) ser publicada por você. Até lá, os pedidos seguem chegando pelo e-mail e pela planilha, como hoje — nada se perde.</p>';
    return;
  }
  const todos = pedidosDoc.pedidos || [];
  const daAba = todos.filter(p =>
    aba === 'lixeira' ? !!p.lixeira
    : aba === 'arquivados' ? (!p.lixeira && p.situacao === 'arquivado')
    : (!p.lixeira && p.situacao !== 'arquivado'));
  if (aba === 'ativos') {
    const intro = document.createElement('p');
    intro.className = 'sub';
    intro.style.cssText = 'margin:0 0 1rem';
    intro.textContent = 'Os briefings que chegaram pelo site do serviço, já montados: abrir um pedido mostra o site pronto na prévia — aprovar cria o rascunho editável; arquivar tira da frente sem apagar o registro.';
    cont.appendChild(intro);
  }
  if (aba === 'lixeira' && daAba.length) {
    const acoes = document.createElement('div');
    acoes.className = 'lixeira-acoes';
    acoes.innerHTML = '<button type="button" class="btn-neutro perigo" id="btn-esvaziar-lixeira-pedidos">Esvaziar lixeira</button>';
    acoes.querySelector('#btn-esvaziar-lixeira-pedidos').addEventListener('click', abrirEsvaziarLixeiraPedidos);
    cont.appendChild(acoes);
  }
  if (!daAba.length) {
    const vazio = document.createElement('p');
    vazio.className = 'sub';
    vazio.textContent = aba === 'lixeira'
      ? 'A lixeira de pedidos está vazia — nada some daqui sozinho: apagar de vez é um ato seu, com confirmação.'
      : aba === 'arquivados'
        ? 'Nenhum pedido arquivado. Arquivar tira o pedido da frente sem apagar o registro.'
        : 'Nenhum pedido por aqui ainda. Quando uma cliente enviar o briefing pelo site do serviço, o pedido aparece aqui sozinho, já montado — é só abrir, conferir e aprovar.';
    cont.appendChild(vazio);
    return;
  }
  const ordem = { novo: 0, aprovado: 1, arquivado: 2 };
  const lista = [...daAba].sort((a, b) =>
    (ordem[a.situacao] - ordem[b.situacao]) || String(b.recebidoEm || '').localeCompare(String(a.recebidoEm || '')));
  const grade = document.createElement('div');
  grade.className = 'lista-sites';
  for (const p of lista) {
    const r = p.respostas || {};
    const naLixeira = !!p.lixeira;
    const card = montarCartao({
      nome: nomeDoPedido(p),
      meta: `${escHTML(r.modelo || 'Modelo a definir')} · ${escHTML(r.pacote || '')}<br>recebido ${p.recebidoEm ? new Date(p.recebidoEm).toLocaleString('pt-BR') : ''}`,
      estado: naLixeira
        ? [seg('neutro', 'na lixeira desde ' + (p.lixeiraEm ? new Date(p.lixeiraEm).toLocaleDateString('pt-BR') : '')),
           seg('neutro', 'veio de ' + (SITUACOES_PEDIDO[p.lixeiraOrigem] || 'Ativos'))].join('<span class="el-sep" aria-hidden="true">·</span>')
        : [seg(p.situacao === 'novo' ? 'alerta' : 'ok', SITUACOES_PEDIDO[p.situacao] || p.situacao),
           seg('neutro', p.escolhas ? 'com as escolhas do visual' : 'sem escolhas do visual (envio anterior)')].join('<span class="el-sep" aria-hidden="true">·</span>'),
      primaria: naLixeira
        ? { rotulo: 'Restaurar', acao: () => restaurarPedidoDaLixeira(p.id) }
        : { rotulo: 'Abrir pedido', acao: () => abrirPedido(p.id) },
      icones: naLixeira
        ? [{ rotulo: 'Apagar para sempre…', svg: ICO.lixeira, perigo: true, acao: () => abrirApagarPedido(p.id) }]
        : (p.situacao !== 'arquivado'
          ? [{ rotulo: 'Arquivar pedido', svg: ICO.arquivar, acao: () => arquivarPedidoPorId(p.id) }]
          : [{ rotulo: 'Restaurar pedido', svg: ICO.restaurar, acao: () => restaurarPedidoPorId(p.id) }]),
      menu: naLixeira
        ? [
          { rotulo: 'Restaurar', acao: () => restaurarPedidoDaLixeira(p.id) },
          { rotulo: 'Apagar para sempre…', perigo: true, acao: () => abrirApagarPedido(p.id) }
        ]
        : [
          { rotulo: 'Abrir pedido', acao: () => abrirPedido(p.id) },
          ...(p.situacao === 'aprovado' && p.siteId && carregarRegistro(p.siteId)
            ? [{ rotulo: 'Abrir o site criado', acao: () => abrirEditor(p.siteId) }] : []),
          ...(p.situacao === 'novo'
            ? [{
              rotulo: 'Mover para Sites de clientes — criar o site', acao: () => {
                criarSiteDoPedido(p);
                renderPainel();
                toast('Site criado do pedido de ' + nomeDoPedido(p) + ' — está em Sites de cliente, pronto para revisar.');
              }
            }] : []),
          ...(p.situacao !== 'arquivado'
            ? [{ rotulo: 'Arquivar pedido', acao: () => arquivarPedidoPorId(p.id) }]
            : [{ rotulo: 'Restaurar pedido', acao: () => restaurarPedidoPorId(p.id) }]),
          { rotulo: 'Mover para a lixeira', perigo: true, acao: () => moverPedidoParaLixeira(p.id) }
        ]
    });
    if (naLixeira) card.classList.add('arquivado');
    grade.appendChild(card);
  }
  cont.appendChild(grade);
}

// Criar o site de um pedido (v26: extraído do botão do modal —
// o menu ⋯ do cartão de pedido chama a MESMA função: "mover para
// Sites de clientes" é aprovar o pedido virando site). A
// conversão pode ser reaproveitada (a do modal, já calculada
// para a prévia) ou nascer aqui.
function criarSiteDoPedido(p, convPrevia) {
  const r = p.respostas || {};
  const conv = convPrevia || estadoDoPedido(p, modeloEfetivo(idModeloDoFormulario(r.modelo) || 3));
  salvarRegistro(conv.estado.id, { rascunho: conv.estado, publicado: null, historico: [], histIdx: -1 });
  p.situacao = 'aprovado'; p.siteId = conv.estado.id;
  agendarSyncPedidos();
  return conv;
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
    <p class="meta" style="margin-bottom:.75rem">Recebido ${p.recebidoEm ? new Date(p.recebidoEm).toLocaleString('pt-BR') : ''} · Situação: ${p.lixeira ? 'Na lixeira desde ' + (p.lixeiraEm ? new Date(p.lixeiraEm).toLocaleDateString('pt-BR') : '') : (SITUACOES_PEDIDO[p.situacao] || p.situacao)}${p.situacao === 'aprovado' ? ' — o rascunho já foi criado a partir dele' : ''}</p>
    <table class="pedido-tabela"><tbody>
      ${campos.map(([rotulo, v]) => `<tr><td>${escHTML(rotulo)}</td><td>${escHTML(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}
    </tbody></table>
    ${escolhas.length ? `<p style="margin:.9rem 0 .35rem"><strong>Escolhas do visual</strong> (dentro do cardápio do modelo)</p>
    <table class="pedido-tabela"><tbody>${escolhas.map(([rotulo, v]) => `<tr><td>${escHTML(rotulo)}</td><td>${escHTML(v)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${conv.avisos.length ? `<p style="margin:.9rem 0 .35rem"><strong>Na montagem automática</strong></p>${conv.avisos.map(a => `<p class="meta" style="margin:.15rem 0">• ${escHTML(a)}</p>`).join('')}` : ''}
    <p style="margin:1rem 0 .4rem"><strong>Prévia do site montado</strong> — é assim que o rascunho nasce; você ajusta o que quiser no editor antes de publicar.</p>
    <iframe id="pedido-previa" title="Prévia do site montado do pedido" style="width:100%;height:430px;border:1px solid var(--linha);border-radius:12px;background:#fff"></iframe>`,
    [
      ...(p.lixeira ? [
        { rotulo: 'Apagar para sempre…', acao: () => abrirApagarPedido(p.id) },
        { rotulo: 'Restaurar pedido', primario: true, acao: () => restaurarPedidoDaLixeira(p.id) }
      ] : []),
      ...(!p.lixeira && p.situacao === 'novo' ? [{ rotulo: 'Arquivar pedido', acao: () => arquivarPedidoPorId(p.id) }] : []),
      ...(!p.lixeira && p.situacao === 'arquivado' ? [{ rotulo: 'Restaurar pedido', acao: () => restaurarPedidoPorId(p.id) }] : []),
      ...(!p.lixeira && p.situacao !== 'arquivado' ? [{ rotulo: 'Mover para a lixeira', acao: () => moverPedidoParaLixeira(p.id) }] : []),
      ...(!p.lixeira && p.situacao === 'novo' ? [{
        rotulo: 'Criar o site deste pedido', primario: true, acao: () => {
          const criado = criarSiteDoPedido(p, conv);
          renderPainel(); abrirEditor(criado.estado.id);
          toast('Site criado do pedido de ' + nomeDoPedido(p) + ' — rascunho pronto para revisar.');
        }
      }] : []),
      ...(!p.lixeira && p.situacao === 'aprovado' && p.siteId && carregarRegistro(p.siteId) ? [{
        rotulo: 'Abrir o site criado', primario: true, acao: () => abrirEditor(p.siteId)
      }] : [])
    ]);
  const ifr = document.getElementById('pedido-previa');
  if (ifr) ifr.srcdoc = gerarSiteHTML(conv.estado, { ajustesModelos: ajustesModelos.modelos });
}

// Como nomear um modelo nas frases ao Jonas: os de fábrica pelo
// número ("3 · Claro e acolhedor"); os personalizados (v29), que
// não têm número, pelo nome marcado como personalizado.
function rotuloModelo(id) {
  const M = modeloPorId(id);
  return M.personalizado ? `“${M.nome}” (personalizado)` : `${M.id} · ${M.nome}`;
}

// Natureza do site (v23): de onde vem a forma dele — um modelo
// (e qual) ou fora de modelo. O selo aparece no cartão do Painel
// e no cabeçalho do editor. Páginas dele (e as do serviço) são
// fora de modelo por desenho: cada uma tem o formato próprio —
// a campanha NÃO entra em modelo nenhum (decisão dele, 2026-12-26).
// Site de cliente de estrutura livre também é fora de modelo: a
// base só empresta as cores de partida. Desde a v29 o menu
// genérico existe (Transformar em modelo / Desvincular do
// modelo, js/conversor.js) e o selo reflete a conversão de
// verdade: congelado diz que está congelado e de onde veio;
// modelo personalizado diz que é personalizado.
function naturezaDoEstado(e) {
  if (ehJonas(e)) return 'Fora de modelo';
  if (e.formato === 'livre') {
    if (temHtmlCongelado(e)) {
      const de = e.congeladoDe && e.congeladoDe.modelo != null ? ` — veio do modelo ${rotuloModelo(e.congeladoDe.modelo)}` : '';
      return `Fora de modelo — página congelada${de}`;
    }
    const M = modeloPorId(e.modelo);
    return `Fora de modelo — estrutura livre (base: ${M.nome})`;
  }
  const M = modeloPorId(e.modelo);
  return M.personalizado ? `Modelo personalizado — ${M.nome}` : `Modelo ${M.id} — ${M.nome}`;
}

// Id de modelo vindo de um controle: os de fábrica são números;
// os personalizados (v29) são texto ('p1', 'p2', …). Converter
// com Number() cego transformaria um personalizado em NaN.
const idDeValorModelo = v => /^\d+$/.test(String(v)) ? Number(v) : v;

// ————————————————— v29: o menu genérico de conversão —————————————————
// "Transformar em modelo" e "Desvincular do modelo" — o desenho
// da natureza (2026-12-26) com as salvaguardas dele: a conversão
// NUNCA é por cima (nasce um rascunho novo; o rascunho anterior
// entra na pilha de Desfazer; o PUBLICADO não se toca), o que não
// tem correspondência é nomeado no relatório, e a desvinculação
// não muda um byte do que está no ar. A maquinaria pura mora em
// js/conversor.js; aqui moram as telas e a aplicação. Entradas:
// o menu ⋯ do cartão do site e o botão na faixa de natureza do
// editor — os dois chamam estas mesmas funções (uma ação, uma via).

// Aplica a troca de rascunho de uma conversão/desvinculação.
// No editor aberto, vale o caminho da sessão (commit + repintar
// tudo, como a Redefinição da v25); do Painel, a troca grava o
// registro com a pilha no mesmo estado final e repinta o Painel.
function aplicarTrocaDeNatureza(id, novoEstado) {
  const noEditor = atual && atual.id === id;
  let reg = noEditor ? atual.reg : carregarRegistro(id);
  if (!reg) return false;
  reg = registroComRascunhoNovo(reg, novoEstado, new Date().toISOString());
  if (!reg) return false;
  if (noEditor) {
    atual.reg = reg;
    commit();
    // Congelado: a seção corrente fica a do painel do congelado
    // ('livre-pagina', no regime congelado, é a seção dos dados
    // da página/ficha — quem a escolhe é o botão do painel).
    if (ehLivre(reg.rascunho)) secaoAtual = 'livre:0';
    else secaoAtual = 'ficha';
    abaAtual = 'conteudo';
    document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
    depoisDeTrocarEstado('Natureza trocada');
  } else {
    reg.historico.push(JSON.stringify(reg.rascunho));
    reg.histIdx = reg.historico.length - 1;
    salvarRegistro(id, reg);
    renderPainel();
  }
  return true;
}

// A identidade RESOLVIDA de um site — o que "criar um modelo a
// partir deste site" captura: a cascata inteira resolvida (preset
// → ajustes do modelo → design → Seus ajustes), como o gerador a
// lê. Para página livre de cliente, a base é o modelo-base dela.
function resolvidoDoSite(e) {
  const M = modeloEfetivo(e.modelo);
  const livre = (e.design && e.design.livre) || {};
  const par = livre.parTipografico ? modeloPorId(livre.parTipografico) : M;
  return {
    papel: livre.papel || M.papel, tinta: livre.tinta || M.tinta,
    suave: livre.suave || M.suave, linha: livre.linha || M.linha,
    cartao: livre.cartao || M.cartao,
    destaque: livre.destaque || (e.design && e.design.destaque) || M.destaque,
    fonteTitulo: par.fonteTitulo, fonteTexto: par.fonteTexto, fontesUrl: par.fontesUrl,
    cantos: livre.cantos || M.cantos,
    fotoHero: livre.formaFoto || M.fotoHero
  };
}

function listaRelatorioHTML(rel) {
  const itens = (titulo, lista, vazio) => `
    <p style="margin:.8rem 0 .3rem"><strong>${titulo}</strong></p>
    ${lista.length
      ? `<ul style="margin:.2rem 0 .2rem 1.1rem;padding:0">${lista.map(t => `<li style="margin:.25rem 0">${escHTML(t)}</li>`).join('')}</ul>`
      : `<p class="sub">${vazio}</p>`}`;
  return itens('O que entrou no modelo', rel.entrou, 'Nada entrou — a árvore estava vazia.')
    + itens('O que não tem correspondência nos modelos', rel.fora, 'Nada ficou de fora: tudo o que a página tinha tem casa no modelo.');
}

// O relatório de conversão, mostrado DEPOIS da troca (o mesmo
// relatório, resumido, já aparece antes do clique final, na tela
// de escolha do modelo — nada aqui é surpresa).
function mostrarRelatorioConversao(id, relatorio) {
  abrirModal('Relatório da conversão', `
    <p>O rascunho de <strong>${escHTML(nomeExibicao(carregarRegistro(id)?.rascunho || {}))}</strong> agora é de modelo. O site publicado <strong>não mudou</strong> — ele só muda quando você publicar este rascunho.</p>
    ${listaRelatorioHTML(relatorio)}
    <p class="sub" style="margin-top:.8rem">O rascunho anterior ficou no Desfazer (⌘Z) desta sessão — e o relatório resumido fica guardado no próprio rascunho convertido.</p>`,
    [{ rotulo: 'Abrir no editor', primario: true, acao: () => abrirEditor(id) }, { rotulo: 'Ficar no Painel' }]);
}

// "Transformar em modelo": escolher vendo — a lista de modelos,
// a prévia do CONTEÚDO DESTE SITE gerado no modelo escolhido e o
// relatório daquele modelo, tudo antes do clique final.
function abrirConversaoNatureza(id, modeloInicial) {
  const reg = carregarRegistro(id); if (!reg) return;
  const e = reg.rascunho;
  if (ehJonas(e) || !ehLivre(e)) return;
  const congelado = temHtmlCongelado(e);
  const nome = nomeExibicao(e);
  let escolhido = modeloInicial != null ? modeloInicial
    : (congelado && e.congeladoDe && e.congeladoDe.modelo != null ? e.congeladoDe.modelo : e.modelo);
  let conversaoAtual = null;
  const linhaModelo = m => `
    <button type="button" class="novo-modelo-linha${String(m.id) === String(escolhido) ? ' sel' : ''}" data-conv-modelo="${m.id}" role="radio" aria-checked="${String(m.id) === String(escolhido)}">
      <span class="nm-num" aria-hidden="true">${m.personalizado ? '✦' : m.id}</span>
      <span class="nm-texto"><strong>${escHTML(m.nome)}</strong><small>${escHTML(fontesCurtasDoModelo(m))}</small></span>
      <span class="nm-cores" aria-hidden="true"><span style="background:${m.papel}"></span><span style="background:${m.tinta}"></span><span style="background:${m.destaque}"></span></span>
      <span class="nm-marca" aria-hidden="true">✓</span>
    </button>`;
  abrirModal('Transformar em modelo — ' + nome, `
    <p>Hoje este site é <strong>${escHTML(naturezaDoEstado(e).toLowerCase())}</strong>: ${congelado
      ? 'a página publicada é a fonte da verdade, congelada como está. Transformar em modelo devolve a edição por campos e seções — o conteúdo guardado no congelamento volta inteiro.'
      : 'a forma dele é uma árvore de blocos montada por você. Transformar em modelo leva o conteúdo para a espinha dos modelos (abertura, para quem é, citação, como funciona, o espaço, sobre, perguntas e convite), onde a edição é por campos e seções.'}</p>
    <p style="margin-top:.5rem"><strong>Como a troca acontece:</strong> nasce um <strong>rascunho novo</strong> neste site, no modelo escolhido. O site <strong>publicado não muda</strong> — só muda quando você publicar o rascunho convertido. O rascunho atual fica no Desfazer. E o que não tiver correspondência no modelo é <strong>nomeado no relatório</strong> — nada some em silêncio.</p>
    <span class="campo-rotulo">Escolha o modelo — a prévia e o relatório são deste site, neste modelo</span>
    <div class="novo-modelos" id="conv-modelos" role="radiogroup" aria-label="Modelo de destino">
      ${todosOsModelos().map(linhaModelo).join('')}
    </div>
    <p style="margin:.2rem 0 .4rem"><strong>Prévia do site montado</strong> — é assim que o rascunho convertido nasce; você ajusta o que quiser no editor antes de publicar.</p>
    <iframe id="conv-previa" title="Prévia do site convertido" style="width:100%;height:380px;border:1px solid var(--linha);border-radius:12px;background:#fff"></iframe>
    <div id="conv-relatorio"></div>`,
    [{ rotulo: 'Cancelar' },
     { rotulo: 'Criar um modelo novo a partir deste site…', manterAberto: true, acao: () => abrirCriarModeloDoSite(id, novoId => abrirConversaoNatureza(id, novoId)) },
     { rotulo: 'Converter para este modelo', primario: true, manterAberto: true, acao: () => {
        if (!conversaoAtual) return;
        const rel = conversaoAtual.relatorio;
        if (aplicarTrocaDeNatureza(id, conversaoAtual.estado)) {
          toast('Site convertido para o modelo ' + rotuloModelo(escolhido) + ' — rascunho novo; o publicado não mudou.');
          mostrarRelatorioConversao(id, rel);
        }
     } }]);
  const pintarEscolha = () => {
    conversaoAtual = congelado
      ? converterCongeladoParaModelo(e, escolhido)
      : converterLivreParaModelo(e, escolhido);
    const ifr = document.getElementById('conv-previa');
    if (ifr) ifr.srcdoc = gerarSiteHTML(conversaoAtual.estado, { ajustesModelos: ajustesModelos.modelos });
    const rel = document.getElementById('conv-relatorio');
    if (rel) rel.innerHTML = `<p style="margin-top:.8rem"><strong>Relatório desta conversão</strong> — ${conversaoAtual.relatorio.entrou.length} ${conversaoAtual.relatorio.entrou.length === 1 ? 'item entrou' : 'itens entraram'}, ${conversaoAtual.relatorio.fora.length} sem correspondência:</p>` + listaRelatorioHTML(conversaoAtual.relatorio);
    document.querySelectorAll('[data-conv-modelo]').forEach(b => {
      const sel = b.dataset.convModelo === String(escolhido);
      b.classList.toggle('sel', sel);
      b.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
  };
  document.querySelectorAll('[data-conv-modelo]').forEach(b => b.addEventListener('click', () => {
    escolhido = idDeValorModelo(b.dataset.convModelo);
    pintarEscolha();
  }));
  pintarEscolha();
}

// "Criar um modelo novo a partir deste site": a identidade
// resolvida do site (cores, fontes e forma) vira um modelo da
// biblioteca, com o nome que o Jonas der. O modelo mora no
// documento de ajustes (sincroniza como eles) — não é código.
// Ao criar a partir da tela de conversão, o fluxo volta para ela
// com o modelo novo já escolhido (aoCriar recebe o id).
function abrirCriarModeloDoSite(id, aoCriar) {
  const reg = id ? carregarRegistro(id) : null;
  const e = reg ? reg.rascunho : estado();
  if (!e || ehJonas(e)) return;
  const r = resolvidoDoSite(e);
  const fontes = [r.fonteTitulo, r.fonteTexto].map(f => String(f || '').split(',')[0].replace(/["']/g, '').trim()).filter(Boolean).join(' · ');
  abrirModal('Criar um modelo novo a partir deste site', `
    <p>As cores, as fontes e a forma <strong>deste site, como ele está resolvido agora</strong>, viram um modelo reutilizável na biblioteca — para escolher no nascimento de sites novos e nas conversões. A estrutura dos sites de cliente é a espinha comum a todos os modelos; o que um modelo guarda é a identidade visual.</p>
    <div style="display:flex;gap:.5rem;align-items:center;margin:.8rem 0">
      <span class="amostra-cores" aria-hidden="true"><span style="background:${r.papel}"></span><span style="background:${r.tinta}"></span><span style="background:${r.destaque}"></span><span style="background:${r.cartao}"></span></span>
      <small class="dica">${escHTML(fontes)} · cantos ${r.cantos === 'reto' ? 'retos' : 'curvados'} · foto principal em ${escHTML(r.fotoHero)}</small>
    </div>
    <label class="campo"><span>Nome do modelo</span><input type="text" id="novo-modelo-nome" placeholder="Ex.: Terracota da Raiza"></label>
    <small class="dica">O modelo novo NÃO entra sozinho no cardápio que a cliente vê no briefing — a vitrine do site do serviço é uma frente separada. Ele vale dentro do Studio.</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Criar modelo', primario: true, manterAberto: true, acao: () => {
        const nome = document.getElementById('novo-modelo-nome')?.value.trim();
        if (!nome) { toast('Dê um nome ao modelo.'); return; }
        const existentes = modelosPersonalizados().map(m => Number(String(m.id).replace(/\D/g, '')) || 0);
        const novoId = 'p' + (Math.max(0, ...existentes) + 1);
        const novoModelo = modeloAPartirDoSite(r, nome, novoId);
        ajustesModelos.personalizados = [...(ajustesModelos.personalizados || []), novoModelo];
        registrarModelosPersonalizados(ajustesModelos.personalizados);
        salvarAjustesModelos();
        toast('Modelo “' + nome + '” criado e guardado na biblioteca.');
        if (aoCriar) aoCriar(novoId);
        else { fecharModal(); renderPainel(); }
      }
    }]);
}

// Excluir um modelo personalizado: só quando nenhum site o usa
// (nem como base de um livre) — excluir um modelo em uso deixaria
// o site apontando para o vazio, e modeloPorId cairia no primeiro
// da fábrica em silêncio. Em uso, a tela diz quem usa.
function abrirExcluirModeloPersonalizado(M) {
  const emUso = [];
  for (const idSite of carregarIndice() || []) {
    const r = carregarRegistro(idSite); if (!r) continue;
    if (String(r.rascunho.modelo) === String(M.id)) emUso.push(nomeQualquer(r.rascunho));
  }
  if (emUso.length) {
    abrirModal('Excluir o modelo “' + M.nome + '”', `<p>Este modelo está em uso por: <strong>${emUso.map(escHTML).join(', ')}</strong>. Troque o modelo desses sites antes de excluir — excluir um modelo em uso deixaria os sites sem a base deles.</p>`);
    return;
  }
  abrirModal('Excluir o modelo “' + M.nome + '”', `
    <p>O modelo personalizado <strong>${escHTML(M.nome)}</strong> sai da biblioteca. Nenhum site o usa. Os 8 modelos de fábrica não se excluem.</p>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Excluir modelo', primario: true, acao: () => {
        ajustesModelos.personalizados = (ajustesModelos.personalizados || []).filter(m => String(m.id) !== String(M.id));
        registrarModelosPersonalizados(ajustesModelos.personalizados);
        salvarAjustesModelos();
        renderPainel();
        toast('Modelo “' + M.nome + '” excluído da biblioteca.');
      }
    }]);
}

// Renomear modelo (v35): muda o nome de EXIBIÇÃO, nunca a
// identidade. Nos de fábrica, o nome novo mora no documento de
// ajustes (`nomes: { [id]: nome }`, que sincroniza) e presets.js
// o aplica por cima do preset canônico — o briefing referencia os
// modelos pelo NÚMERO (idModeloDoFormulario lê o número de
// "3 — Claro e acolhedor"), então renomear não dessincroniza o
// configurador nem os sites, que guardam o id. Nos
// personalizados, renomear edita o nome no próprio documento.
function abrirRenomearModelo(M) {
  const canonico = M.personalizado ? null : (MODELOS.find(x => x.id === M.id) || {}).nome;
  abrirModal('Renomear modelo — ' + M.nome, `
    <label class="campo"><span>Nome de exibição do modelo</span><input type="text" id="ren-modelo-nome" value="${escHTML(M.nome)}" autocomplete="off"></label>
    <small class="dica">${M.personalizado
      ? 'O nome novo vale na biblioteca inteira. Os sites que usam este modelo guardam o id dele — nada se dessincroniza.'
      : `É só o nome que a biblioteca mostra: o modelo continua sendo o <strong>${M.id}</strong>, e é pelo número que o briefing e os sites o referenciam — renomear não dessincroniza nada. Deixe vazio (ou repita <strong>${escHTML(canonico || '')}</strong>) para voltar ao nome de fábrica.`}</small>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Salvar nome', primario: true, acao: () => {
        const valor = document.getElementById('ren-modelo-nome').value.trim();
        if (M.personalizado) {
          const alvo = (ajustesModelos.personalizados || []).find(x => String(x.id) === String(M.id));
          if (alvo) {
            alvo.nome = valor || alvo.nome;
            registrarModelosPersonalizados(ajustesModelos.personalizados);
            salvarAjustesModelos();
          }
        } else {
          ajustesModelos.nomes = ajustesModelos.nomes || {};
          if (valor && valor !== canonico) ajustesModelos.nomes[M.id] = valor;
          else delete ajustesModelos.nomes[M.id];
          registrarNomesModelos(ajustesModelos.nomes);
          salvarAjustesModelos();
        }
        renderPainel();
        toast('Modelo renomeado: ' + (valor || canonico || M.nome) + '.');
      }
    }]);
}

// Novo modelo a partir de um modelo (v35): o caminho do cabeçalho
// ("+ Novo site" → Novo modelo). Nasce um personalizado clonando
// a identidade do modelo-base — a mesma forma que
// abrirCriarModeloDoSite produz a partir de um site.
function criarModeloAPartirDeModelo(baseId, nome) {
  const base = modeloPorId(baseId);
  if (!base) return null;
  const existentes = modelosPersonalizados().map(m => Number(String(m.id).replace(/\D/g, '')) || 0);
  const novoId = 'p' + (Math.max(0, ...existentes) + 1);
  const clone = JSON.parse(JSON.stringify(base));
  delete clone.nomeCanonico;
  clone.id = novoId;
  clone.nome = nome;
  clone.demo = '';
  ajustesModelos.personalizados = [...(ajustesModelos.personalizados || []), clone];
  registrarModelosPersonalizados(ajustesModelos.personalizados);
  salvarAjustesModelos();
  return novoId;
}

// "Desvincular do modelo": congela a página como ela está. A
// confirmação diz a consequência ANTES do clique final — o que se
// ganha (a página vira a fonte da verdade, intocável por
// regeneração), o que se perde (a edição por campos, até
// converter de volta) e o que não muda (o ar, byte a byte).
function abrirDesvincular(id) {
  const reg = (atual && atual.id === id) ? atual.reg : carregarRegistro(id);
  if (!reg) return;
  const e = reg.rascunho;
  if (ehJonas(e) || ehLivre(e)) return;
  const nome = nomeExibicao(e);
  abrirModal('Desvincular do modelo — ' + nome, `
    <p>Este site sai do modelo <strong>${escHTML(rotuloModelo(e.modelo))}</strong> e a página, <strong>exatamente como está agora</strong>, vira a fonte da verdade — congelada.</p>
    <p style="margin-top:.5rem"><strong>O site no ar não muda um byte</strong>: o congelamento guarda a página como o gerador a produz deste rascunho, e publicar um site congelado envia essa página como ela é — nada é regenerado.</p>
    <p style="margin-top:.5rem"><strong>O que muda para você:</strong> a edição por campos e seções acaba neste site — a página congelada se mostra fiel na prévia, mas não se edita por dentro (editar o HTML congelado é uma fase posterior, se você quiser). Os campos do modelo ficam <strong>guardados</strong> no rascunho: se um dia você transformar em modelo de novo, o conteúdo volta inteiro, sem mapear nada.</p>
    <p style="margin-top:.5rem">A troca é um rascunho novo: o rascunho atual fica no Desfazer (⌘Z) e o publicado segue intocado.</p>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Desvincular e congelar', primario: true, manterAberto: true, acao: () => {
        const html = gerarSiteHTML(e, { ajustesModelos: ajustesModelos.modelos });
        const novo = desvincularDoModelo(e, html, new Date().toISOString());
        if (aplicarTrocaDeNatureza(id, novo)) {
          fecharModal();
          toast('Site desvinculado — a página está congelada como estava. O site no ar não mudou.');
        }
      }
    }]);
}

// O painel de um site CONGELADO: não há árvore para editar — há a
// verdade (a página congelada na prévia) e o caminho de volta.
function htmlCongeladoPainel() {
  const e = estado();
  const de = e.congeladoDe && e.congeladoDe.modelo != null ? rotuloModelo(e.congeladoDe.modelo) : null;
  return grupo('Página congelada', `
    <p class="sub" style="margin-bottom:.6rem">Este site foi desvinculado${de ? ` do modelo ${escHTML(de)}` : ''} e a página está <strong>congelada</strong>: o que a prévia mostra é a página como ela é, e o Publicar envia exatamente ela — nada é regenerado.</p>
    <p class="sub" style="margin-bottom:.6rem">Editar por dentro do HTML congelado é uma fase posterior. Para voltar a editar por campos e seções, transforme o site em modelo — o conteúdo guardado no congelamento volta inteiro.</p>
    <button type="button" class="btn-laranja" data-natureza-converter>Transformar em modelo…</button>
    <p style="margin-top:.9rem"><button type="button" class="btn-neutro" data-natureza-pagina>Dados da página e da ficha</button></p>
    <small class="dica">Nome, domínio e endereço de publicação continuam editáveis nos dados da página — eles são do site, não da forma.</small>`, true);
}
function ligarEventosCongelado() {
  const corpo = $('#painel-corpo');
  corpo.querySelectorAll('.grupo > .cab').forEach(cab => cab.onclick = () => {
    const c = cab.nextElementSibling; c.style.display = c.style.display === 'none' ? '' : 'none';
    cab.setAttribute('aria-expanded', c.style.display === 'none' ? 'false' : 'true');
  });
  const conv = corpo.querySelector('[data-natureza-converter]');
  if (conv) conv.onclick = () => abrirConversaoNatureza(atual.id);
  const pag = corpo.querySelector('[data-natureza-pagina]');
  if (pag) pag.onclick = () => { secaoAtual = 'livre-pagina'; renderTrilho(); renderPainelLateral(); };
}

// O rascunho difere da última publicação? (a comparação que os
// cartões faziam solta, agora num lugar só — v26.)
const estadoAlterado = reg => !!reg.publicado && JSON.stringify(reg.rascunho) !== JSON.stringify(reg.publicado);

// ————— Menu ancorado (v26) —————
// Um menu flutuante só por vez, aberto pelo botão ⋯ de um cartão
// ou de um cabeçalho: fecha ao clicar fora, no Esc ou ao escolher
// um item. É a via completa das ações de um cartão — a fileira de
// ícones do cartão é o atalho das frequentes (o mesmo desenho da
// barra flutuante da v25: atalho visível + lista completa).
let menuFlutuanteAberto = null;
function fecharMenuFlutuante() {
  if (!menuFlutuanteAberto) return;
  menuFlutuanteAberto.el.remove();
  if (menuFlutuanteAberto.botao) menuFlutuanteAberto.botao.setAttribute('aria-expanded', 'false');
  menuFlutuanteAberto = null;
  document.removeEventListener('pointerdown', menuFora, true);
  document.removeEventListener('keydown', menuEsc, true);
}
function menuFora(ev) {
  if (menuFlutuanteAberto && !menuFlutuanteAberto.el.contains(ev.target) && ev.target !== menuFlutuanteAberto.botao && !menuFlutuanteAberto.botao.contains(ev.target)) fecharMenuFlutuante();
}
function menuEsc(ev) { if (ev.key === 'Escape') fecharMenuFlutuante(); }
function abrirMenuAncora(botao, itens) {
  if (menuFlutuanteAberto && menuFlutuanteAberto.botao === botao) { fecharMenuFlutuante(); return; }
  fecharMenuFlutuante();
  const el = document.createElement('div');
  el.className = 'menu-flutuante';
  el.setAttribute('role', 'menu');
  for (const item of itens) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu-flutuante-item' + (item.perigo ? ' perigo' : '');
    b.textContent = item.rotulo;
    b.addEventListener('click', () => { fecharMenuFlutuante(); item.acao(); });
    el.appendChild(b);
  }
  document.body.appendChild(el);
  const r = botao.getBoundingClientRect();
  const largura = Math.min(260, window.innerWidth - 16);
  el.style.width = largura + 'px';
  el.style.left = Math.max(8, Math.min(r.right - largura, window.innerWidth - largura - 8)) + 'px';
  const altura = el.offsetHeight;
  el.style.top = (r.bottom + altura + 10 <= window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - altura - 6)) + 'px';
  botao.setAttribute('aria-expanded', 'true');
  menuFlutuanteAberto = { el, botao };
  document.addEventListener('pointerdown', menuFora, true);
  document.addEventListener('keydown', menuEsc, true);
}

// ————— Cartões do Painel (v26) —————
// Anatomia nova, enxuta (print dele): nome + ⋯, meta curta, UMA
// linha de estado (as pílulas de antes, condensadas — texto, não
// só cor) e a fileira de ações: a primária em botão e as
// frequentes em ícone de 44px com rótulo acessível. Os textos
// explicativos (arquivar × apagar) NÃO moram mais no cartão —
// vivem nas confirmações. O contrato com a suíte de QA se
// mantém: article.cartao-site, h3 com o nome e a primária com
// data-acao="abrir".
const ICO = {
  navegador: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4L11 13"/><path d="M19 14v5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5H10"/></svg>',
  exportar: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M4.5 20h15"/></svg>',
  arquivar: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1"/><path d="M5.5 9v9A1.5 1.5 0 0 0 7 19.5h10a1.5 1.5 0 0 0 1.5-1.5V9"/><path d="M10 13.5h4"/></svg>',
  lixeira: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.5h15"/><path d="M9.5 6V5A1.5 1.5 0 0 1 11 3.5h2A1.5 1.5 0 0 1 14.5 5v1"/><path d="M6.5 6.5l1 12A1.5 1.5 0 0 0 9 19.7h6a1.5 1.5 0 0 0 1.5-1.2l1-12"/><path d="M10 10.5v6M14 10.5v6"/></svg>',
  restaurar: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 9.5A8.5 8.5 0 1 1 3.6 15"/><path d="M4 4.5v5h5"/></svg>'
};
function montarCartao({ nome, meta, estado, primaria, icones = [], menu = [] }) {
  const art = document.createElement('article');
  art.className = 'cartao-site';
  const iconesHTML = icones.map((ic, i) => ic.href
    ? `<a class="btn-icone-acao${ic.perigo ? ' perigo' : ''}" href="${escHTML(ic.href)}" target="_blank" rel="noopener" data-icone="${i}" aria-label="${escHTML(ic.rotulo)}" title="${escHTML(ic.rotulo)}">${ic.svg}</a>`
    : `<button type="button" class="btn-icone-acao${ic.perigo ? ' perigo' : ''}" data-icone="${i}" aria-label="${escHTML(ic.rotulo)}" title="${escHTML(ic.rotulo)}">${ic.svg}</button>`).join('');
  art.innerHTML = `
    <div class="cartao-topo">
      <h3>${escHTML(nome)}</h3>
      ${menu.length ? `<button type="button" class="btn-icone cartao-menu-btn" aria-label="Ações de ${escHTML(nome)}" aria-haspopup="true" aria-expanded="false" title="Ações">⋯</button>` : ''}
    </div>
    ${meta ? `<p class="meta">${meta}</p>` : ''}
    ${estado ? `<p class="estado-linha">${estado}</p>` : ''}
    <div class="acoes-icones">
      <button type="button" class="btn-laranja" data-acao="abrir">${escHTML(primaria.rotulo)}</button>
      ${iconesHTML}
    </div>`;
  art.querySelector('[data-acao="abrir"]').addEventListener('click', primaria.acao);
  icones.forEach((ic, i) => {
    if (ic.href) return;
    art.querySelector(`[data-icone="${i}"]`).addEventListener('click', ic.acao);
  });
  if (menu.length) {
    art.querySelector('.cartao-menu-btn').addEventListener('click', ev => {
      abrirMenuAncora(ev.currentTarget, menu);
    });
  }
  return art;
}
const seg = (classe, texto) => `<span class="el-item ${classe}">● ${escHTML(texto)}</span>`;
function estadoLinhaCliente(reg, e) {
  const segs = [];
  const alterado = reg.publicado && estadoAlterado(reg);
  if (reg.publicado) {
    segs.push(seg('ok', 'Publicado'));
    if (alterado) segs.push(seg('alerta', 'rascunho com alterações'));
  } else segs.push(seg('neutro', 'Não publicado'));
  const sit = (e.aprovacao && e.aprovacao.status) || 'aguardando';
  if (sit !== 'aprovado') segs.push(seg('alerta', 'aprovação ' + ({ aguardando: 'aguardando', alteracoes: 'pediu alterações' }[sit] || sit)));
  const saude = e.saude || {};
  segs.push(seg(saude.dominioConectado ? 'ok' : 'alerta', saude.dominioConectado ? ('Saúde: domínio ok' + (saude.https ? ' · HTTPS' : '')) : 'Saúde: domínio pendente'));
  return segs.join('<span class="el-sep" aria-hidden="true">·</span>');
}
function estadoLinhaJonas(reg, e) {
  const segs = [];
  if (reg.publicado) segs.push(seg('ok', 'Publicada pelo Studio'));
  else if (e.origem && e.origem.tipo === 'migrada') segs.push(seg('neutro', 'No ar — cópia editável'));
  else segs.push(seg('neutro', 'Rascunho — não publicada'));
  if (reg.publicado && estadoAlterado(reg)) segs.push(seg('alerta', 'alterações não publicadas'));
  if (!reg.publicado && e.origem && e.origem.tipo === 'migrada') segs.push(seg('neutro', 'nada republicado pelo Studio'));
  return segs.join('<span class="el-sep" aria-hidden="true">·</span>');
}

// ————— Mover para… (v26) —————
// A lista de destinos do universo do site, com o grupo atual
// marcado; escolher grava a atribuição no documento de grupos
// (sincroniza entre aparelhos). "Voltar ao grupo da situação"
// remove a atribuição e devolve o site à reserva.
function abrirMoverPara(id, universo) {
  const reg = carregarRegistro(id); if (!reg) return;
  const e = reg.rascunho;
  const atual = grupoEfetivoDoSite(reg, e);
  const arvore = arvoreDoUniverso(gruposDoc, universo);
  const linhas = arvore.map(({ grupo, nivel }) => `
    <button type="button" class="mover-linha" data-mover-grupo="${escHTML(grupo.id)}" style="padding-left:${0.9 + nivel * 1.1}rem">
      <span>${escHTML(grupo.nome)}</span>${grupo.id === atual ? '<span class="mover-atual">grupo atual</span>' : ''}
    </button>`).join('');
  abrirModal(`Mover “${nomeExibicao(e)}” para…`, `
    <div class="mover-lista">${linhas || '<p class="dica">Nenhum grupo neste universo ainda — crie um pelo botão “+ Novo grupo”, no fim da lista da seção.</p>'}</div>
    <div class="modal-acoes" style="margin-top:1rem">
      <button type="button" class="btn-neutro" id="mover-reserva">Voltar ao grupo da situação</button>
    </div>`,
    [{ rotulo: 'Cancelar' }]);
  document.querySelectorAll('[data-mover-grupo]').forEach(b => b.addEventListener('click', () => {
    gruposDoc = moverSite(gruposDoc, id, b.dataset.moverGrupo);
    salvarGrupos();
    fecharModal();
    renderPainel();
    const g = grupoPorId(gruposDoc, b.dataset.moverGrupo);
    toast(`Movido para ${g ? g.nome : 'o grupo'} — a organização sincroniza entre os seus aparelhos.`);
  }));
  const res = document.getElementById('mover-reserva');
  if (res) res.addEventListener('click', () => {
    gruposDoc = moverSite(gruposDoc, id, null);
    salvarGrupos();
    fecharModal();
    renderPainel();
    toast('De volta ao grupo da situação do site.');
  });
}

// ————— Organizar seções e grupos (v26) —————
const novoIdGrupo = () => 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
function modalNomeGrupo(titulo, valorAtual, rotuloBotao, aoSalvar) {
  abrirModal(titulo, `
    <div class="campo"><label for="grupo-nome">Nome</label>
    <input type="text" id="grupo-nome" value="${escHTML(valorAtual || '')}" autocomplete="off"></div>`,
    [
      { rotulo: 'Cancelar' },
      {
        // manterAberto + fechar manual: nome vazio segura o modal
        // aberto com o aviso (o fechar automático do abrirModal
        // fecharia antes da correção).
        rotulo: rotuloBotao, manterAberto: true, acao: () => {
          const nome = document.getElementById('grupo-nome').value.trim();
          if (!nome) { toast('Dê um nome ao grupo.'); return; }
          fecharModal();
          aoSalvar(nome);
        }
      }
    ]);
  const inp = document.getElementById('grupo-nome');
  if (inp) { inp.focus(); inp.select(); }
}
function abrirRenomearSecao(chave) {
  modalNomeGrupo('Renomear a seção', gruposDoc.secoes[chave], 'Renomear', nome => {
    gruposDoc = renomearSecao(gruposDoc, chave, nome);
    salvarGrupos();
    renderPainel();
    toast('Seção renomeada.');
  });
}
function abrirNovoGrupo(universo, pai) {
  modalNomeGrupo(pai ? 'Novo subgrupo' : 'Novo grupo', '', 'Criar', nome => {
    gruposDoc = criarGrupo(gruposDoc, { id: novoIdGrupo(), universo, nome, pai: pai || null });
    salvarGrupos();
    renderPainel();
    toast(pai ? 'Subgrupo criado — mova sites para ele pelo menu ⋯ dos cartões.' : 'Grupo criado — mova sites para ele pelo menu ⋯ dos cartões.');
  });
}
function abrirRenomearGrupo(id) {
  const g = grupoPorId(gruposDoc, id); if (!g) return;
  modalNomeGrupo('Renomear o grupo', g.nome, 'Renomear', nome => {
    gruposDoc = renomearGrupo(gruposDoc, id, nome);
    salvarGrupos();
    renderPainel();
    toast('Grupo renomeado.');
  });
}
function abrirExcluirGrupo(id) {
  const g = grupoPorId(gruposDoc, id); if (!g) return;
  abrirModal(`Excluir o grupo “${g.nome}”?`, `
    <p>Nenhum site é apagado: os sites deste grupo voltam ao grupo da situação deles${g.pai ? '' : ' e os subgrupos sobem para a lista principal'}.</p>`,
    [
      { rotulo: 'Cancelar' },
      {
        rotulo: 'Excluir o grupo', perigo: true, acao: () => {
          gruposDoc = excluirGrupo(gruposDoc, id);
          salvarGrupos();
          renderPainel();
          toast('Grupo excluído — os sites voltaram ao grupo da situação.');
        }
      }
    ]);
}
function menuDaSecao(botao, chave) {
  abrirMenuAncora(botao, [
    { rotulo: 'Renomear a seção…', acao: () => abrirRenomearSecao(chave) }
  ]);
}
function menuDoGrupo(botao, grupo) {
  abrirMenuAncora(botao, [
    { rotulo: 'Renomear o grupo…', acao: () => abrirRenomearGrupo(grupo.id) },
    { rotulo: 'Novo subgrupo…', acao: () => abrirNovoGrupo(grupo.universo, grupo.id) },
    { rotulo: 'Excluir o grupo…', perigo: true, acao: () => abrirExcluirGrupo(grupo.id) }
  ]);
}

// Pinta os grupos de um universo (clientes/páginas) como
// subseções recolhíveis, na ordem da árvore, com os cartões de
// cada grupo; no fim, o balde "Sem grupo" (se houver) e o botão
// "+ Novo grupo". ACRESCENTA ao contêiner — quem chama limpa
// antes e compõe o resto (globais, nova página).
function gruposFechadosIds() {
  try { return new Set(JSON.parse(localStorage.getItem('editor-sites:grupos-fechados') || '[]')); }
  catch (e) { return new Set(); }
}
function pintarGruposUniverso(universo, cont, porGrupo) {
  const fechados = gruposFechadosIds();
  const arvore = arvoreDoUniverso(gruposDoc, universo);
  for (const { grupo, nivel } of arvore) {
    const itens = porGrupo.get(grupo.id) || [];
    const sec = document.createElement('section');
    sec.className = 'grupo-paginas';
    const fechado = fechados.has(grupo.id);
    sec.innerHTML = `
      <div class="grupo-cab-linha" style="margin-left:${nivel * 1.25}rem">
        <h3 class="grupo-titulo"><button type="button" class="grupo-cab" data-grupo-id="${escHTML(grupo.id)}" aria-expanded="${fechado ? 'false' : 'true'}"><span>${escHTML(grupo.nome)}</span><span class="grupo-meta">${itens.length} ${itens.length === 1 ? 'site' : 'sites'} <span class="grupo-seta" aria-hidden="true">${fechado ? '▸' : '▾'}</span></span></button></h3>
        <button type="button" class="btn-icone grupo-menu-btn" aria-label="Organizar o grupo ${escHTML(grupo.nome)}" aria-haspopup="true" title="Organizar o grupo">⋯</button>
      </div>
      <div class="grupo-corpo"${fechado ? ' hidden' : ''}>
        ${itens.length ? '<div class="lista-sites"></div>' : '<p class="sub grupo-vazio">Nenhum site aqui — mova sites para este grupo pelo menu ⋯ dos cartões.</p>'}
      </div>`;
    const grade = sec.querySelector('.lista-sites');
    if (grade) for (const cartao of itens) grade.appendChild(cartao);
    sec.querySelector('.grupo-cab').addEventListener('click', ev => {
      const corpo = sec.querySelector('.grupo-corpo');
      const abre = corpo.hidden;
      corpo.hidden = !abre;
      ev.currentTarget.setAttribute('aria-expanded', String(abre));
      ev.currentTarget.querySelector('.grupo-seta').textContent = abre ? '▾' : '▸';
      const f = gruposFechadosIds();
      if (abre) f.delete(grupo.id); else f.add(grupo.id);
      try { localStorage.setItem('editor-sites:grupos-fechados', JSON.stringify([...f])); } catch (e) { /* vale na sessão */ }
    });
    sec.querySelector('.grupo-menu-btn').addEventListener('click', ev => menuDoGrupo(ev.currentTarget, grupo));
    cont.appendChild(sec);
  }
  const sem = porGrupo.get(null) || [];
  if (sem.length) {
    const sec = document.createElement('section');
    sec.className = 'grupo-paginas';
    sec.innerHTML = `
      <div class="grupo-cab-linha">
        <h3 class="grupo-titulo"><span class="grupo-cab-simples">Sem grupo <span class="grupo-meta">${sem.length} ${sem.length === 1 ? 'site' : 'sites'}</span></span></h3>
      </div>
      <div class="grupo-corpo"><div class="lista-sites"></div></div>`;
    const grade = sec.querySelector('.lista-sites');
    for (const cartao of sem) grade.appendChild(cartao);
    cont.appendChild(sec);
  }
  // (v35: o botão "+ Novo grupo" que morava no fim de cada lista
  // saiu — criar grupo é ato do cabeçalho, pelo botão "Novo
  // grupo" junto do nome Studio. Uma via só, sem duplicar.)
}

function renderPainel() {
  $('#view-editor').hidden = true; $('#view-painel').hidden = false; const fv = $('#view-fluxos'); if (fv) fv.hidden = true;
  const idx = carregarIndice() || [];
  const lista = $('#lista-sites'); lista.innerHTML = '';
  const listaJ0 = $('#lista-jonas'); if (listaJ0) listaJ0.innerHTML = '';
  const listaArqC = $('#lista-arquivados-clientes'); if (listaArqC) listaArqC.innerHTML = '';
  const listaLixC = $('#lista-lixeira-clientes'); if (listaLixC) listaLixC.innerHTML = '';
  const listaArqP = $('#lista-arquivados-paginas'); if (listaArqP) listaArqP.innerHTML = '';
  const listaLixP = $('#lista-lixeira-paginas'); if (listaLixP) listaLixP.innerHTML = '';
  // Organização (v26): os cartões ativos vão para o mapa
  // grupo → cartões do universo deles (clientes/páginas), e a
  // pintura dos grupos lê a árvore de dados (pintarGruposUniverso).
  // Na v35, Arquivados e Lixeira são ABAS dentro de cada pasta,
  // filtradas por universo (até a v34 eram seções únicas mistas).
  const porGrupoClientes = new Map();
  const porGrupoPaginas = new Map();
  const empurrar = (mapa, grupoId, cartao) => {
    if (!mapa.has(grupoId)) mapa.set(grupoId, []);
    mapa.get(grupoId).push(cartao);
  };
  const cartoesArquivadosClientes = [];
  const cartoesLixeiraClientes = [];
  const cartoesArquivadosPaginas = [];
  const cartoesLixeiraPaginas = [];
  let totalClientes = 0;
  let totalPaginas = 0;
  let clientesPublicados = 0;
  let paginasPublicadas = 0;
  // Pendências agrupadas por página/site (v16): uma entrada por
  // item, com as pendências dele juntas. Na v26 cada entrada
  // carrega o ALVO (site ou pedido): a faixa "Precisa de você"
  // virou lista de linhas tocáveis que levam até a coisa.
  const pendentes = new Map();
  const anotarPendencia = (nome, texto, alvo) => {
    if (!pendentes.has(nome)) pendentes.set(nome, { textos: [], alvo: alvo || null });
    pendentes.get(nome).textos.push(texto);
    if (alvo && !pendentes.get(nome).alvo) pendentes.get(nome).alvo = alvo;
  };
  idx.forEach(id => {
    const reg = carregarRegistro(id); if (!reg) return;
    const e = reg.rascunho;
    // Ciclo de vida (v26): lixeira primeiro, depois arquivado,
    // depois as listas. Arquivados e Lixeira são seções ÚNICAS —
    // sites de cliente e páginas dele moram juntos nelas.
    const ehJ = ehJonas(e);
    // Data de criação (v35): a linha curta do rótulo — original
    // pesquisada, migração rotulada ou nascimento no Studio
    // (js/datas-criacao.js). Entra na meta de TODOS os cartões.
    const rotData = rotuloDataCriacao(e);
    const metaBase = ehJ
      ? `${rotuloFormato(e.pagina.formato)} · ${naturezaDoEstado(e)} · ${ehServico(e) ? 'sites.jonasaraujo.com' : 'jonasaraujo.com'}${rotData ? '<br>' + escHTML(rotData.curto) : ''}`
      : `${naturezaDoEstado(e)}<br>${escHTML(e.ficha.dominio || e.publicacao.endereco || 'sem domínio')} · editado ${new Date(e.atualizadoEm).toLocaleDateString('pt-BR')}${rotData ? '<br>' + escHTML(rotData.curto) : ''}`;
    const urlNav = ehJ
      ? (e.pagina.formato === 'livre' && !reg.publicado ? null : e.pagina.url)
      : enderecoPublicoDoRegistro(reg);
    if (regLixeira(reg)) {
      const cardL = montarCartao({
        nome: nomeQualquer(e),
        meta: metaBase,
        estado: [
          seg('neutro', 'na lixeira desde ' + (reg.lixeiraEm ? new Date(reg.lixeiraEm).toLocaleDateString('pt-BR') : '')),
          seg('neutro', reg.lixeiraOrigem === 'arquivado' ? 'veio de Arquivados' : 'veio das listas'),
          reg.publicado ? seg('alerta', 'tem versão publicada') : seg('neutro', 'nunca publicado pelo Studio')
        ].join('<span class="el-sep" aria-hidden="true">·</span>'),
        primaria: { rotulo: 'Restaurar', acao: () => restaurarDaLixeira(id) },
        icones: urlNav ? [{ rotulo: 'Abrir no navegador', svg: ICO.navegador, href: urlNav }] : [],
        menu: [
          { rotulo: 'Restaurar', acao: () => restaurarDaLixeira(id) },
          { rotulo: 'Excluir permanentemente…', perigo: true, acao: () => abrirExcluirPermanente(id) }
        ]
      });
      cardL.classList.add('arquivado');
      (ehJ ? cartoesLixeiraPaginas : cartoesLixeiraClientes).push(cardL);
      return;
    }
    if (regArquivado(reg)) {
      const cardA = montarCartao({
        nome: nomeQualquer(e),
        meta: metaBase,
        estado: [
          seg('neutro', 'arquivado em ' + (reg.arquivadoEm ? new Date(reg.arquivadoEm).toLocaleDateString('pt-BR') : '')),
          reg.publicado ? seg('ok', 'tem versão publicada') : seg('neutro', 'nunca publicado pelo Studio')
        ].join('<span class="el-sep" aria-hidden="true">·</span>'),
        primaria: { rotulo: 'Restaurar', acao: () => restaurarRegistro(id) },
        icones: [
          ...(urlNav ? [{ rotulo: 'Abrir no navegador', svg: ICO.navegador, href: urlNav }] : []),
          { rotulo: 'Mover para a lixeira', svg: ICO.lixeira, perigo: true, acao: () => moverParaLixeira(id) }
        ],
        menu: [
          { rotulo: 'Restaurar', acao: () => restaurarRegistro(id) },
          { rotulo: 'Renomear…', acao: () => abrirRenomearRegistro(id) },
          { rotulo: 'Mover para a lixeira', perigo: true, acao: () => moverParaLixeira(id) }
        ]
      });
      cardA.classList.add('arquivado');
      (ehJ ? cartoesArquivadosPaginas : cartoesArquivadosClientes).push(cardA);
      return;
    }
    if (ehJonas(e)) {
      // Cartão de página do próprio Jonas (Fase 2) ou do serviço
      // (Bloco 5): entra no GRUPO dela — na v26 o grupo é dado
      // (atribuição dele ou a reserva da origem), pintado depois
      // do laço por pintarGruposUniverso.
      // Pendências de cabeça só onde a cabeça é editável de fato:
      // página preservada e redirecionamento trazem a cabeça do ar
      // como ela é — apontar "falta" nelas é ruído (v17).
      if (e.pagina.formato !== 'preservada' && e.pagina.formato !== 'redirecionamento') {
        if (!e.cabeca.ogImagem) anotarPendencia(nomePaginaJonas(e), 'falta a imagem de compartilhamento', { tipo: 'site', id });
        if (!e.cabeca.descricao) anotarPendencia(nomePaginaJonas(e), 'falta a descrição (meta)', { tipo: 'site', id });
      }
      const dominioPagina = ehServico(e) ? 'sites.jonasaraujo.com' : 'jonasaraujo.com';
      const ehLivreJonas = e.pagina.formato === 'livre';
      const cardJ = montarCartao({
        nome: nomeQualquer(e),
        meta: `${rotuloFormato(e.pagina.formato)} · ${naturezaDoEstado(e)} · ${dominioPagina}/${escHTML(e.pagina.caminho)}<br>${ehLivreJonas ? 'criada no Studio' : 'migrada do site no ar'} · editada ${new Date(e.atualizadoEm).toLocaleDateString('pt-BR')}${rotData ? '<br>' + escHTML(rotData.curto) : ''}`,
        estado: estadoLinhaJonas(reg, e),
        primaria: { rotulo: 'Abrir no editor', acao: () => abrirEditor(id) },
        icones: [
          ...(urlNav ? [{ rotulo: 'Abrir no navegador', svg: ICO.navegador, href: urlNav }] : []),
          { rotulo: 'Exportar estado', svg: ICO.exportar, acao: () => baixarJSON(e, 'estado-' + id + '.json') },
          { rotulo: 'Arquivar', svg: ICO.arquivar, acao: () => arquivarRegistro(id) },
          { rotulo: 'Mover para a lixeira', svg: ICO.lixeira, perigo: true, acao: () => moverParaLixeira(id) }
        ],
        menu: [
          { rotulo: 'Abrir no editor', acao: () => abrirEditor(id) },
          { rotulo: 'Renomear…', acao: () => abrirRenomearRegistro(id) },
          { rotulo: 'Mover para…', acao: () => abrirMoverPara(id, 'paginas') },
          { rotulo: 'Arquivar', acao: () => arquivarRegistro(id) },
          { rotulo: 'Mover para a lixeira', perigo: true, acao: () => moverParaLixeira(id) }
        ]
      });
      empurrar(porGrupoPaginas, grupoEfetivoDoSite(reg, e), cardJ);
      totalPaginas++;
      if (reg.publicado) paginasPublicadas++;
      return;
    }
    // Demonstrações de modelo (seção própria abaixo) não são sites
    // de cliente: fora desta lista.
    if (e.demonstracao === 'modelo') return;
    const publicado = !!reg.publicado;
    if (e.aprovacao.status === 'aguardando' && publicado) anotarPendencia(nomeExibicao(e), 'aprovação da cliente aguardando', { tipo: 'site', id });
    if (e.aprovacao.status === 'alteracoes') anotarPendencia(nomeExibicao(e), 'cliente pediu alterações', { tipo: 'site', id });
    if (!e.fotos.og.src) anotarPendencia(nomeExibicao(e), 'falta a imagem de compartilhamento', { tipo: 'site', id });
    const card = montarCartao({
      nome: nomeQualquer(e),
      meta: metaBase,
      estado: estadoLinhaCliente(reg, e),
      primaria: { rotulo: 'Abrir no editor', acao: () => abrirEditor(id) },
      icones: [
        ...(urlNav ? [{ rotulo: 'Abrir no navegador', svg: ICO.navegador, href: urlNav }] : []),
        { rotulo: 'Exportar estado', svg: ICO.exportar, acao: () => baixarJSON(e, 'estado-' + id + '.json') },
        { rotulo: 'Arquivar', svg: ICO.arquivar, acao: () => arquivarRegistro(id) },
        { rotulo: 'Mover para a lixeira', svg: ICO.lixeira, perigo: true, acao: () => moverParaLixeira(id) }
      ],
      menu: [
        { rotulo: 'Abrir no editor', acao: () => abrirEditor(id) },
        { rotulo: 'Renomear…', acao: () => abrirRenomearRegistro(id) },
        { rotulo: 'Mover para…', acao: () => abrirMoverPara(id, 'clientes') },
        // Natureza (v29): o menu genérico de conversão — a mesma
        // ação do botão na faixa de natureza do editor.
        ...(ehLivre(e)
          ? [{ rotulo: 'Transformar em modelo…', acao: () => abrirConversaoNatureza(id) }]
          : [{ rotulo: 'Desvincular do modelo…', acao: () => abrirDesvincular(id) },
             { rotulo: 'Criar um modelo novo a partir deste site…', acao: () => abrirCriarModeloDoSite(id) }]),
        { rotulo: 'Arquivar', acao: () => arquivarRegistro(id) },
        { rotulo: 'Mover para a lixeira', perigo: true, acao: () => moverParaLixeira(id) }
      ]
    });
    totalClientes++;
    if (publicado) clientesPublicados++;
    empurrar(porGrupoClientes, grupoEfetivoDoSite(reg, e), card);
  });
  // Pedidos novos também são "precisa de você" (v20): um por
  // cliente, na mesma lista agrupada das pendências dos sites —
  // na v26 a linha leva ao pedido (alvo).
  for (const p of pedidosNovos()) anotarPendencia(nomeDoPedido(p), 'novo pedido pelo briefing — aguardando você abrir e aprovar', { tipo: 'pedido', id: p.id });
  pintarGruposUniverso('clientes', lista, porGrupoClientes);
  // Elementos globais (v26): item FIXO no topo de Minhas páginas —
  // é conteúdo dos sites dele, não ajuste do programa (decisão
  // dele, 2026-12-26). O botão mantém o id btn-globais.
  if (listaJ0) {
    const introJ = document.createElement('p');
    introJ.className = 'sub';
    introJ.style.cssText = 'margin:0 0 1rem';
    introJ.textContent = 'As suas páginas, migradas dos sites no ar como cópias editáveis, em grupos. Editar aqui não muda nada no ar — publicar uma página sua é ato separado, só com a sua ordem.';
    listaJ0.appendChild(introJ);
    const globaisItem = document.createElement('div');
    globaisItem.className = 'globais-item';
    globaisItem.innerHTML = `
      <div class="globais-texto"><strong>Elementos globais</strong><small>O menu, o rodapé e as redes que as suas páginas compartilham — valem para todas de uma vez.</small></div>
      <button type="button" class="btn-neutro" id="btn-globais">Abrir</button>`;
    globaisItem.querySelector('#btn-globais').addEventListener('click', () => abrirGlobais());
    listaJ0.appendChild(globaisItem);
  }
  pintarGruposUniverso('paginas', listaJ0, porGrupoPaginas);
  // Arquivados/Lixeira por universo (v35): textos de abertura e
  // os cartões de cada aba, nos contêineres próprios da pasta.
  const pintarCiclo = (contArq, cartoesArq, contLix, cartoesLix, universo) => {
    if (contArq) {
      const intro = document.createElement('p');
      intro.className = 'sub'; intro.style.cssText = 'margin:0 0 1rem';
      intro.textContent = 'Fora das listas, com o rascunho intacto — arquivar não apaga nada. Restaurar devolve o item à lista dele; o passo antes do fim é a Lixeira.';
      contArq.appendChild(intro);
      if (!cartoesArq.length) { const v = document.createElement('p'); v.className = 'sub'; v.textContent = 'Nada arquivado por aqui.'; contArq.appendChild(v); }
      const grade = document.createElement('div'); grade.className = 'lista-sites';
      for (const c of cartoesArq) grade.appendChild(c);
      contArq.appendChild(grade);
    }
    if (contLix) {
      const intro = document.createElement('p');
      intro.className = 'sub'; intro.style.cssText = 'margin:0 0 1rem';
      intro.textContent = 'O passo antes do fim — e nada sai daqui sozinho: a lixeira não tem prazo automático. Restaurar devolve o item ao lugar de onde ele veio; excluir é permanente.';
      contLix.appendChild(intro);
      if (!cartoesLix.length) { const v = document.createElement('p'); v.className = 'sub'; v.textContent = 'A lixeira está vazia.'; contLix.appendChild(v); }
      const grade = document.createElement('div'); grade.className = 'lista-sites';
      for (const c of cartoesLix) grade.appendChild(c);
      contLix.appendChild(grade);
    }
    void universo;
  };
  pintarCiclo(listaArqC, cartoesArquivadosClientes, listaLixC, cartoesLixeiraClientes, 'clientes');
  pintarCiclo(listaArqP, cartoesArquivadosPaginas, listaLixP, cartoesLixeiraPaginas, 'paginas');
  const btnEsvaziar = $('#btn-esvaziar-lixeira');
  if (btnEsvaziar) { btnEsvaziar.hidden = !cartoesLixeiraClientes.length; btnEsvaziar.onclick = () => abrirEsvaziarLixeira('clientes'); }
  const btnEsvaziarP = $('#btn-esvaziar-lixeira-paginas');
  if (btnEsvaziarP) { btnEsvaziarP.hidden = !cartoesLixeiraPaginas.length; btnEsvaziarP.onclick = () => abrirEsvaziarLixeira('paginas'); }
  // (v35: o bloco "+ Nova página do zero" que morava no fim de
  // Minhas páginas saiu — a criação mora no cabeçalho, em
  // "+ Novo site" → Do zero → Minha página. Uma via só.)
  pintarModelos();
  pintarPedidos();
  sincronizarPedidos();
  sincronizarOpcoesCliente();
  // O retrato das pastas (v35): nome dos dados (gruposDoc.secoes),
  // contagem e uma linha de estado derivada dos dados — é o que a
  // página inicial mostra e o que as abas contam.
  const pedidosTodos = pedidosDoc.pedidos || [];
  const pedidosAtivos = pedidosTodos.filter(p => !p.lixeira && p.situacao !== 'arquivado');
  const pedidosArq = pedidosTodos.filter(p => !p.lixeira && p.situacao === 'arquivado');
  const pedidosLix = pedidosTodos.filter(p => p.lixeira);
  const pedidosNovosN = pedidosTodos.filter(p => !p.lixeira && p.situacao === 'novo').length;
  const modelosTodos = todosOsModelos();
  const modelosPers = modelosTodos.filter(m => m.personalizado).length;
  const pastas = [
    {
      chave: 'clientes', titulo: gruposDoc.secoes.clientes || 'Sites de cliente',
      conta: totalClientes + (totalClientes === 1 ? ' site' : ' sites'),
      estado: totalClientes ? `${clientesPublicados} ${clientesPublicados === 1 ? 'publicado' : 'publicados'} · ${totalClientes - clientesPublicados} em edição` : 'nenhum site ainda',
      abas: { ativos: totalClientes, arquivados: cartoesArquivadosClientes.length, lixeira: cartoesLixeiraClientes.length }
    },
    {
      chave: 'pedidos', titulo: gruposDoc.secoes.pedidos || 'Pedidos',
      conta: pedidosTodos.length + (pedidosTodos.length === 1 ? ' pedido' : ' pedidos'),
      estado: pedidosNovosN ? `${pedidosNovosN} ${pedidosNovosN === 1 ? 'novo aguardando' : 'novos aguardando'}` : 'nenhum novo aguardando',
      abas: { ativos: pedidosAtivos.length, arquivados: pedidosArq.length, lixeira: pedidosLix.length }
    },
    {
      chave: 'paginas', titulo: gruposDoc.secoes.paginas || 'Minhas páginas',
      conta: totalPaginas + (totalPaginas === 1 ? ' página' : ' páginas'),
      estado: totalPaginas ? `${paginasPublicadas} com versão publicada` : 'nenhuma página ainda',
      abas: { ativas: totalPaginas, arquivadas: cartoesArquivadosPaginas.length, lixeira: cartoesLixeiraPaginas.length }
    },
    {
      chave: 'modelos', titulo: gruposDoc.secoes.modelos || 'Modelos',
      conta: modelosTodos.length + ' modelos',
      estado: modelosPers ? `${MODELOS.length} de fábrica · ${modelosPers} ${modelosPers === 1 ? 'personalizado' : 'personalizados'}` : `os ${MODELOS.length} de fábrica`,
      abas: { fabrica: MODELOS.length, personalizados: modelosPers }
    }
  ];
  pintarNavegacaoPainel(pastas);
  // Faixa de sessão (v17): visível quando NÃO há sessão neste
  // aparelho — o rodapé em microcópia não bastava (ele não viu no
  // iPhone). Entrar = limpar a sessão guardada e recarregar: o
  // portão de entrada aparece.
  const faixaSessao = $('#faixa-sessao');
  if (faixaSessao) faixaSessao.hidden = !!lerSessao();
  reconciliarComIntermediario();
  // "Precisa de você" como LISTA (v26): um item por linha, cada
  // linha um botão que leva até a coisa (o site no editor, o
  // pedido aberto). A seção SOME quando não há nada pendente.
  const faixa = $('#faixa-precisa');
  const listaPrecisa = $('#precisa-lista');
  if (pendentes.size && listaPrecisa) {
    faixa.hidden = false;
    listaPrecisa.innerHTML = '';
    // As pendências do mesmo item viram uma frase só — "falta X e
    // Y": quando a frase já abriu com "falta", o segundo cai.
    const frasePendencias = itens => {
      const partes = itens.map((t, i) => (i > 0 && itens[0].startsWith('falta ') && t.startsWith('falta ')) ? t.slice('falta '.length) : t);
      return partes.length === 1 ? partes[0] : partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1];
    };
    for (const [nome, entrada] of pendentes.entries()) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'precisa-item';
      b.innerHTML = `<span class="precisa-texto"><strong>${escHTML(nome)}</strong> — ${escHTML(frasePendencias(entrada.textos))}</span><span class="precisa-seta" aria-hidden="true">›</span>`;
      b.addEventListener('click', () => {
        const alvo = entrada.alvo;
        if (!alvo) return;
        if (alvo.tipo === 'pedido') {
          // v35: o alvo mora na pasta Pedidos, aba Ativos.
          pastaAbertaPainel = 'pedidos';
          abaDaPasta.pedidos = 'ativos';
          renderPainel();
          abrirPedido(alvo.id);
        } else abrirEditor(alvo.id);
      });
      li.appendChild(b);
      listaPrecisa.appendChild(li);
    }
  } else { faixa.hidden = true; if (listaPrecisa) listaPrecisa.innerHTML = ''; }
  pintarRodapePainel();
  verificarIntermediario();
}

// Estado do intermediário (v26): o rodapé técnico do Painel
// virou o PONTO na barra superior — cor + título dizem o estado
// (atualizado / desatualizado / não confirmado / sem sessão) — e
// o texto completo mora nas Configurações ("Sobre o Studio"),
// pintado por textoIntermediario(). A função segue chamando
// pintarRodapePainel por compatibilidade com os chamadores.
let infoIntermediario = null;   // null = ainda não verificado
let pingEmAndamento = false;
function textoIntermediario() {
  let texto = 'Studio v35 · ' + (lerSessao()
    ? 'Intermediário conectado com a sua sessão: publicação e sincronização ativas.'
    : 'Intermediário conectado. Sem sessão neste aparelho — bloquear e entrar de novo com a senha reativa a publicação.');
  if (infoIntermediario) {
    if (infoIntermediario.estado === 'atualizado') texto += ' Intermediário atualizado.';
    else if (infoIntermediario.estado === 'desatualizado') texto += ' Intermediário desatualizado — sincronizações novas em espera (elas valem neste aparelho; publicar a nova versão da implantação as ativa).';
    else texto += ' Versão do intermediário não confirmada.';
  }
  return texto;
}
function pintarRodapePainel() {
  const ponto = $('#ponto-intermediario');
  if (ponto) {
    const semSessao = !lerSessao();
    const estado = semSessao ? 'sem sessão'
      : !infoIntermediario ? 'não confirmado'
      : infoIntermediario.estado === 'atualizado' ? 'atualizado'
      : infoIntermediario.estado === 'desatualizado' ? 'desatualizado' : 'não confirmado';
    ponto.className = 'ponto-intermediario ' + (estado === 'atualizado' ? 'ok' : estado === 'desatualizado' ? 'alerta' : 'neutro');
    ponto.title = 'Studio v35 · Intermediário: ' + estado + ' — o detalhe está nas Configurações.';
    ponto.setAttribute('aria-label', 'Estado do intermediário: ' + estado);
  }
  const cfg = document.getElementById('cfg-intermediario');
  if (cfg) cfg.textContent = textoIntermediario();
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
    // O mesmo vale para o "Enviar por e-mail" dos documentos (v30):
    // sem o recurso no ping, ele nasce desabilitado com o motivo.
    if (info.recursos.includes('apagar-repo') || info.recursos.includes('enviar-documento')) renderPainel();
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
  $('#view-painel').hidden = true; $('#view-editor').hidden = false; const fv2 = $('#view-fluxos'); if (fv2) fv2.hidden = true;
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
  // A ação da natureza (v29): mora na faixa que a anuncia — o
  // mesmo menu genérico do ⋯ do cartão (uma ação, uma via).
  // Páginas dele não têm o botão: são fora de modelo por desenho.
  const btnNat = $('#btn-natureza');
  if (btnNat) {
    if (ehJonas(e)) btnNat.hidden = true;
    else {
      btnNat.hidden = false;
      btnNat.textContent = ehLivre(e) ? 'Transformar em modelo…' : 'Desvincular do modelo…';
      btnNat.onclick = () => { if (ehLivre(estado())) abrirConversaoNatureza(atual.id); else abrirDesvincular(atual.id); };
    }
  }
  if (ehJonas(e)) {
    $('#barra-nome').textContent = nomeQualquer(e);
    $('#barra-endereco').textContent = e.pagina.url || '';
    const ponto = $('#ponto-saude');
    ponto.className = 'ponto-saude ok';
    ponto.title = 'Página do jonasaraujo.com migrada do site no ar. Editar aqui não muda nada no ar — publicar uma página sua é ato separado, só com a sua ordem.';
    if (!atual.reg.publicado) { selo.hidden = false; selo.textContent = 'Cópia editável — o site no ar não foi tocado'; }
    else if (sujo()) { selo.hidden = false; selo.textContent = 'Rascunho · alterações não publicadas'; }
    else selo.hidden = true;
    return;
  }
  $('#barra-nome').textContent = nomeQualquer(e);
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
  if (ehLivre(estado()) && temHtmlCongelado(estado())) {
    // Congelado (v29): não há árvore — uma entrada só, a página.
    trilho.innerHTML = folhaCab + '<h4>Página</h4>' +
      `<button data-secao="livre-pagina" class="${secaoAtual === 'livre-pagina' ? 'ativo' : ''}">Página congelada</button>`;
    trilho.querySelectorAll('button[data-secao]').forEach(b => b.onclick = () => {
      secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      $('#trilho-secoes').classList.remove('aberto');
    });
    return;
  }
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
    // Início (v28): a mesma receita, com a ordem dela.
    const formatoTrilho = estado().pagina.formato;
    const meioOrdenavel = formatoTrilho === 'campanha' ? ordemCampanha(estado())
      : formatoTrilho === 'inicio' ? ordemInicio(estado()) : [];
    trilho.innerHTML = folhaCab + '<h4>Seções da página</h4>' + secoesDaPagina(estado())
      .map(s => `<button data-secao="${s.id}" class="${secaoAtual === s.id ? 'ativo' : ''}">${meioOrdenavel.includes(s.id) ? '<span class="trilho-alca" data-alca-trilho title="Arrastar para mudar a posição da seção na página">⠿</span>' : ''}${s.nome}</button>`).join('');
    trilho.querySelectorAll('button[data-secao]').forEach(b => b.onclick = () => {
      if (Date.now() - ultimoArrastoTrilho < 300) return; // foi arrasto, não clique
      secaoAtual = b.dataset.secao; abaAtual = 'conteudo';
      document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
      renderTrilho(); renderPainelLateral();
      $('#trilho-secoes').classList.remove('aberto');
    });
    if (formatoTrilho === 'campanha' && meioOrdenavel.length) ligarArrastoTrilhoCampanha();
    if (formatoTrilho === 'inicio' && meioOrdenavel.length) ligarArrastoTrilhoInicio();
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
// Arrasto no trilho da INÍCIO (v28): a mesma máquina da campanha,
// escrevendo em conteudo.ordemSecoes — a ordem que o gerador da
// Início emite e que secoesDaPagina lê.
function ligarArrastoTrilhoInicio() {
  const itens = [];
  document.querySelectorAll('#trilho-secoes button[data-secao]').forEach(b => {
    const alca = b.querySelector('[data-alca-trilho]');
    if (alca) itens.push({ el: b, alca, de: ordemInicio(estado()).indexOf(b.dataset.secao) });
  });
  ligarArrastoTrilho(itens, (de, alvoEl) => {
    const ordem = ordemInicio(estado());
    const para = ordem.indexOf(alvoEl.dataset.secao);
    if (para < 0 || para === de) return;
    mudou('conteudo.ordemSecoes', moverNaLista([...ordem], de, para));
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
  // Itens endereçáveis (v28): o clique na prévia navega ao item —
  // a etiqueta diz o item e o grupo do painel onde ele se edita.
  mapa['foto:'] = 'Foto {m} do bloco {n} · Conteúdo → Galeria';
  mapa['caso:'] = 'Caso {n} do túnel · Conteúdo → Abertura';
  mapa['indice:'] = 'Item {n} do Índice · Conteúdo → Índice';
  mapa['marco:'] = 'Marco {n} · Conteúdo → Linha do tempo';
  mapa['capitulo:'] = 'Capítulo {n} · Conteúdo → Capítulos';
  mapa['painel:'] = 'Painel {n} · Conteúdo → Os três painéis';
  mapa['ato:'] = 'Ato {n} · Conteúdo → Os dois atos';
  mapa['botao:'] = 'Botão {n} · Conteúdo → Botões';
  mapa['flutuante:'] = 'Foto {n} do céu do Contato · Conteúdo → Contato';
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
    // Itens endereçáveis (v31): o clique no item da prévia
    // seleciona e navega ao cartão dele no painel — a etiqueta
    // diz o item e a seção onde ele se edita.
    mapa['camp:paraQuem:'] = 'Cartão {n} · Conteúdo → Para quem é';
    mapa['camp:comoFunciona:'] = 'Passo {n} · Conteúdo → Como funciona';
    mapa['camp:pilares:'] = 'Pilar {n} · Conteúdo → Pilares';
    mapa['camp:ajuda:'] = 'Cartão {n} · Conteúdo → Ajuda';
    mapa['camp:faq:'] = 'Pergunta {n} · Conteúdo → Perguntas frequentes';
    mapa['camp:pacotes:'] = 'Pacote {n} · Conteúdo → Pacotes e valor';
    mapa['camp:citacao:'] = 'Linha {n} da citação · Conteúdo → Citação';
    mapa['camp:sobre:'] = 'Parágrafo {n} · Conteúdo → Sobre';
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
    ajustarPalcoPrevia();
  };
  if (imediato) montar(); else timerPreview = setTimeout(montar, 250);
}

// ————————————————— Espaço de trabalho (v33) —————————————————
// Peça 1 — PRÉVIA FIEL. A medição da rodada (prévia × página
// avulsa publicada, mesmo estado) achou a infidelidade: no
// desktop, a moldura tinha a largura que SOBRAVA no canvas
// (868px numa janela de 1440; 708px numa de 1280 — abaixo do
// breakpoint de 760px das páginas, a prévia "desktop" renderizava
// o regime mobile dos sites). Tablet (768) e mobile (390) já
// batiam. Agora cada breakpoint tem a sua largura de LAYOUT fixa
// — 1440 é o centro do platô medido (1280–1600 produzem o mesmo
// layout nas páginas) — e o encaixe no canvas é só escala visual
// (transform): o documento embutido nunca sabe que foi escalado,
// então quebras, proporções e respiros são os do publicado em
// qualquer zoom. O zoom é honesto: "Encaixar" mostra a escala
// efetiva no rótulo; "100%" é o tamanho real, com rolagem.
const LARGURA_LAYOUT_PREVIA = { desktop: 1440, tablet: 768, mobile: 390 };
let zoomPrevia = 'encaixar';
function ajustarPalcoPrevia() {
  const wrap = $('#canvas-wrap'), palco = $('#canvas-palco'), moldura = $('#canvas-moldura');
  if (!wrap || !palco || !moldura || !atual) return;
  if (wrap.clientWidth < 60 || wrap.clientHeight < 60) return; // vista/canvas ocultos
  const estilo = getComputedStyle(wrap);
  const dispW = Math.max(200, wrap.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight));
  const dispH = Math.max(200, wrap.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom));
  const layoutW = LARGURA_LAYOUT_PREVIA[aparelho] || 1440;
  const s = zoomPrevia === 'real' ? 1 : Math.min(1, dispW / layoutW);
  const layoutH = Math.max(320, Math.ceil(dispH / s));
  moldura.style.width = layoutW + 'px';
  moldura.style.height = layoutH + 'px';
  moldura.style.transform = s !== 1 ? `scale(${s})` : '';
  palco.style.width = Math.round(layoutW * s) + 'px';
  palco.style.height = Math.round(layoutH * s) + 'px';
  const rotulo = $('#zoom-rotulo');
  if (rotulo) rotulo.textContent = layoutW + ' px · ' + Math.round(s * 100) + '%';
}

// Peça 4 — PAINEL FLUTUANTE E REDIMENSIONÁVEL. Padrão: flutuando
// sobre a prévia (o layout dela não se move); "Fixar" encaixa ao
// lado, como era até a v32. Largura e modo lembrados por aparelho.
let painelFixado = false, painelLargura = 320;
try {
  painelFixado = localStorage.getItem('studio_painel_fixado') === '1';
  const wSalva = parseInt(localStorage.getItem('studio_painel_largura'), 10);
  if (wSalva >= 280 && wSalva <= 620) painelLargura = wSalva;
} catch (e) { /* sem armazenamento: valem os padrões */ }
function aplicarPainel() {
  const view = $('#view-editor'); if (!view) return;
  view.style.setProperty('--painel-w', painelLargura + 'px');
  view.classList.toggle('painel-flutuante', !painelFixado);
  view.classList.toggle('painel-fixado', painelFixado);
  const btn = $('#btn-fixar-painel');
  if (btn) {
    btn.textContent = painelFixado ? 'Desafixar' : 'Fixar';
    btn.title = painelFixado
      ? 'Desafixar: o painel volta a flutuar sobre a prévia'
      : 'Fixar o painel ao lado da prévia (a prévia encolhe)';
  }
  ajustarPalcoPrevia();
}

// Peça 3 — DOIS MODOS. Seções de GESTÃO (Ficha, Documentos,
// Publicação; nas páginas dele, Página e Campos protegidos; nas
// livres, a Página) abrem SEM a prévia, na largura inteira de
// trabalho. As visuais abrem a prévia. O nome do site mora na
// barra superior, sempre visível; a volta é o botão da faixa.
const SECOES_GESTAO_CLIENTE = ['ficha', 'documentos', 'publicacao'];
function secaoEhGestao() {
  if (!atual) return false;
  const e = estado();
  if (ehLivre(e)) return secaoAtual === 'livre-pagina';
  if (ehJonas(e)) return secaoAtual === 'pagina' || secaoAtual === 'protegido';
  return SECOES_GESTAO_CLIENTE.includes(secaoAtual);
}
function primeiraSecaoVisual() {
  const e = estado();
  if (ehLivre(e)) return 'livre:0';
  if (ehJonas(e)) {
    const ids = secoesDaPagina(e).map(s => s.id).filter(id => id !== 'pagina' && id !== 'protegido');
    return ids[0] || 'pagina';
  }
  return 'abertura';
}
function aplicarModoEditor() {
  const view = $('#view-editor'); if (!view) return;
  const gestao = secaoEhGestao();
  view.classList.toggle('modo-gestao', gestao);
  const barra = $('#gestao-barra');
  if (barra) barra.hidden = !gestao;
  if (gestao) {
    const titulo = $('#gestao-titulo');
    if (titulo) titulo.textContent = nomeSecaoExibicao(secaoAtual);
  }
  ajustarPalcoPrevia();
}

// Fiação do espaço de trabalho (elementos fixos do index.html).
document.querySelectorAll('#seg-zoom button').forEach(b => b.addEventListener('click', () => {
  zoomPrevia = b.dataset.zoom;
  document.querySelectorAll('#seg-zoom button').forEach(x => x.classList.toggle('ativo', x === b));
  ajustarPalcoPrevia();
}));
if (window.ResizeObserver) {
  const wrapObs = $('#canvas-wrap');
  if (wrapObs) new ResizeObserver(() => ajustarPalcoPrevia()).observe(wrapObs);
}
{
  const btnFixar = $('#btn-fixar-painel');
  if (btnFixar) btnFixar.addEventListener('click', () => {
    painelFixado = !painelFixado;
    try { localStorage.setItem('studio_painel_fixado', painelFixado ? '1' : '0'); } catch (e) {}
    aplicarPainel();
  });
  const btnVoltar = $('#btn-voltar-pagina');
  if (btnVoltar) btnVoltar.addEventListener('click', () => {
    secaoAtual = primeiraSecaoVisual(); abaAtual = 'conteudo';
    document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
    renderTrilho(); renderPainelLateral();
  });
  const alca = $('#painel-alca-largura');
  if (alca) alca.addEventListener('pointerdown', ev => {
    if (window.innerWidth <= 900) return;
    ev.preventDefault();
    // Captura do ponteiro na alça: arrastar para a esquerda cruza
    // a prévia (um iframe — eventos de ponteiro dentro dele não
    // sobem para esta janela); com a captura, o gesto inteiro
    // continua chegando à alça até o pointerup.
    try { alca.setPointerCapture(ev.pointerId); } catch (e) { /* navegadores sem captura: o arrasto vale na área do painel */ }
    const x0 = ev.clientX, w0 = painelLargura;
    const mover = e2 => {
      painelLargura = Math.min(620, Math.max(280, w0 + (x0 - e2.clientX)));
      const view = $('#view-editor');
      if (view) view.style.setProperty('--painel-w', painelLargura + 'px');
      ajustarPalcoPrevia();
    };
    const fim = () => {
      alca.removeEventListener('pointermove', mover);
      alca.removeEventListener('pointerup', fim);
      try { localStorage.setItem('studio_painel_largura', String(painelLargura)); } catch (e) {}
    };
    alca.addEventListener('pointermove', mover);
    alca.addEventListener('pointerup', fim);
  });
  aplicarPainel();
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
// Contador de caracteres (v27): os campos com limite na tabela de
// js/limites.js anunciam o limite junto do campo e avisam ao
// exceder — o texto NUNCA é cortado (quem decide é o Jonas).
function contadorHTML(caminho, valor) {
  const lim = limiteDoCampo(caminho);
  if (!lim) return '';
  const n = String(valor ?? '').length;
  const excedido = n > lim;
  return `<small class="contador${excedido ? ' excedido' : ''}" data-contador>${n}/${lim}${excedido ? ' — acima do limite: nada é cortado, mas o texto pode apertar o desenho da página' : ''}</small>`;
}
function atualizarContador(el) {
  const lim = limiteDoCampo(el.dataset.campo);
  if (!lim) return;
  const rot = el.closest('.campo')?.querySelector('[data-contador]');
  if (!rot) return;
  const n = el.value.length;
  rot.textContent = `${n}/${lim}` + (n > lim ? ' — acima do limite: nada é cortado, mas o texto pode apertar o desenho da página' : '');
  rot.classList.toggle('excedido', n > lim);
}
// Dica de validação da Ficha (v27): o problema ESPECÍFICO (do
// js/validacao.js) debaixo do campo — só quando há conteúdo
// malformado; campo vazio não ganha ruído (a presença é do
// checklist pré-publicar). Avisa, não trava.
function dicaValidacaoHTML(caminho) {
  const e = estado();
  const valor = lerCaminho(e, caminho);
  if (!String(valor ?? '').trim()) return '';
  const problema = caminho === 'ficha.crp' ? problemaCRP(valor) : caminho === 'ficha.whatsapp' ? problemaWhatsApp(valor) : null;
  return problema ? `<small class="dica alerta" data-dica-validacao="${caminho}">⚠ ${escHTML(problema)}.</small>` : '';
}
function atualizarDicaValidacao(el) {
  const c = el.dataset.campo;
  if (c !== 'ficha.crp' && c !== 'ficha.whatsapp') return;
  const problema = c === 'ficha.crp' ? problemaCRP(el.value) : problemaWhatsApp(el.value);
  const mostrar = !!problema && !!String(el.value || '').trim();
  let rot = $('#painel-corpo')?.querySelector(`[data-dica-validacao="${c}"]`);
  if (!mostrar) { if (rot) rot.remove(); return; }
  if (!rot) {
    rot = document.createElement('small');
    rot.className = 'dica alerta';
    rot.dataset.dicaValidacao = c;
    el.closest('.campo')?.after(rot);
  }
  rot.textContent = '⚠ ' + problema + '.';
}
function campo(caminho, rotulo, tipo = 'text', opcoes = {}) {
  const v = lerCaminho(estado(), caminho);
  const id = 'f-' + caminho.replace(/\./g, '-');
  const alerta = opcoes.dicaAlerta ? `<small class="dica alerta">${opcoes.dicaAlerta}</small>` : '';
  if (tipo === 'textarea') return `<label class="campo"><span>${rotulo}</span><textarea data-campo="${caminho}" id="${id}"${opcoes.curto ? ' class="curto" rows="2"' : ''}>${v ?? ''}</textarea>${contadorHTML(caminho, v)}${alerta}${opcoes.dica ? `<small class="dica">${opcoes.dica}</small>` : ''}</label>`;
  if (tipo === 'select') return `<label class="campo"><span>${rotulo}</span><select data-campo="${caminho}" id="${id}">${opcoes.valores.map(([val, rot]) => `<option value="${val}" ${String(v) === String(val) ? 'selected' : ''}>${rot}</option>`).join('')}</select></label>`;
  if (tipo === 'numero') return `<label class="campo"><span>${rotulo}</span><input type="number" data-campo="${caminho}" id="${id}" value="${v ?? ''}"></label>`;
  return `<label class="campo"><span>${rotulo}</span><input type="text" data-campo="${caminho}" id="${id}" value="${String(v ?? '').replace(/"/g, '&quot;')}">${contadorHTML(caminho, v)}${alerta}${opcoes.dica ? `<small class="dica">${opcoes.dica}</small>` : ''}</label>`;
}
// Seletor de classe do CSS do site (v28): os parâmetros que eram
// TEXTO LIVRE com nome de classe (colunas/proporção/recorte da
// grade, posição da citação) viram escolha entre as classes que
// o CSS do site realmente tem — digitar errado não é mais um
// caminho. Valor atual fora da lista (veio de fora do Studio)
// entra como opção extra, para a abertura nunca o esconder.
function campoClasseCSS(caminho, rotulo, opcoes) {
  const v = lerCaminho(estado(), caminho);
  const lista = [...opcoes];
  if (v && !lista.some(([val]) => String(val) === String(v))) lista.push([v, v + ' (como está hoje)']);
  return `<label class="campo"><span>${rotulo}</span><select data-campo="${caminho}">${lista.map(([val, rot]) => `<option value="${escHTML(val)}" ${String(v ?? '') === String(val) ? 'selected' : ''}>${rot}</option>`).join('')}</select></label>`;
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
      <label class="campo"><span>Modelo-base (cores e tipografia)</span><select data-campo="pagina.modeloBase">${todosOsModelos().map(m => `<option value="${m.id}" ${String(e.pagina.modeloBase || 3) === String(m.id) ? 'selected' : ''}>${m.personalizado ? escHTML(m.nome) + ' (personalizado)' : m.id + ' · ' + escHTML(m.nome)}</option>`).join('')}</select></label>
      <small class="dica">Página sua em estrutura livre: nasce rascunho no Studio. O botão Publicar, no topo, publica esta página no seu site — com a confirmação forte e a cópia de segurança do que está no ar.</small>`, true);
  }
  return grupo('Página e ficha', `
    <label class="campo"><span>Modelo-base (cores e tipografia)</span><select data-campo="modelo">${todosOsModelos().map(m => `<option value="${m.id}" ${String(e.modelo || 3) === String(m.id) ? 'selected' : ''}>${m.personalizado ? escHTML(m.nome) + ' (personalizado)' : m.id + ' · ' + escHTML(m.nome)}</option>`).join('')}</select></label>
    ${campo('ficha.nomeCompleto', 'Nome completo')}
    ${campo('ficha.nomeProfissional', 'Nome profissional (cabeçalho e rodapé)')}
    ${campo('ficha.crp', 'CRP')}
    ${dicaValidacaoHTML('ficha.crp')}
    ${campo('ficha.whatsapp', 'WhatsApp (só números, com DDI)')}
    ${dicaValidacaoHTML('ficha.whatsapp')}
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
      if (el.dataset.campo === 'pagina.modeloBase' || el.dataset.campo === 'modelo') v = idDeValorModelo(v);
      mudou(el.dataset.campo, v);
      atualizarContador(el); atualizarDicaValidacao(el);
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
  aplicarModoEditor();
  const corpo = $('#painel-corpo');
  document.querySelectorAll('.painel-abas button').forEach(x => x.setAttribute('aria-selected', x.dataset.aba === abaAtual ? 'true' : 'false'));
  const trilhoNomes = { conteudo: 'Conteúdo', design: 'Design', ajustes: 'Seus ajustes' };
  if (ehLivre(estado()) && temHtmlCongelado(estado())) {
    // Painel do congelado (v29): Conteúdo = a página congelada e
    // o caminho de volta; os dados da página/ficha seguem na
    // seção Página (são do site, não da forma).
    $('#painel-trilha').textContent = abaAtual === 'conteudo' ? 'Página congelada' : trilhoNomes[abaAtual];
    if (abaAtual === 'conteudo' && secaoAtual !== 'livre-pagina') { corpo.innerHTML = htmlCongeladoPainel(); ligarEventosCongelado(); }
    else { corpo.innerHTML = htmlLivrePagina(); ligarEventosLivre(); }
    return;
  }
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

// ————————————————— Gestão (v30): andamento, envio e histórico —————————————————
// O retrato calculado do trabalho com esta cliente (módulo puro
// js/gestao.js): os passos, o que falta e o próximo passo em
// destaque. Nada aqui é campo: muda quando o trabalho anda.
function htmlAndamento() {
  const est = estagioDoSite(estado(), atual.reg);
  const linhas = est.passos.map(p => `<li class="gestao-passo${p.feito ? ' feito' : ''}"><span class="gestao-marca" aria-hidden="true">${p.feito ? '✓' : '○'}</span><span>${escHTML(p.rotulo)}${p.detalhe ? ` <span class="meta">— ${escHTML(p.detalhe)}</span>` : ''}</span></li>`).join('');
  return grupo('Andamento do trabalho', `
    <p class="meta" style="margin-bottom:.6rem">${est.feitos} de ${est.total} passos feitos — calculado do pedido, dos documentos, da publicação e do domínio.</p>
    ${est.proximoPasso
      ? `<p class="gestao-proximo">Próximo passo: <strong>${escHTML(est.proximoPasso)}</strong></p>
         ${est.faltam.length > 1 ? `<p class="meta" style="margin-bottom:.6rem">Depois disso: ${est.faltam.slice(1).map(escHTML).join(' · ')}</p>` : ''}`
      : `<p class="gestao-proximo">Tudo feito — o trabalho com esta cliente está completo.</p>`}
    <ul class="gestao-passos">${linhas}</ul>`);
}

// A linha do tempo dos e-mails que o SISTEMA enviou a esta cliente
// (só os envios pelo botão "Enviar por e-mail" — a fonte é o que o
// próprio sistema gravou no ato; marcação manual não vira histórico).
function htmlHistoricoEnvios() {
  const lista = historicoDeEnvios(estado());
  const corpo = lista.length
    ? lista.map(env => `<p class="gestao-envio"><strong>${escHTML(env.documentoNome)}</strong> — ${new Date(env.em).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}${env.para ? ` · para ${escHTML(env.para)}` : ''}</p>`).join('')
    : `<p class="meta">Nenhum e-mail enviado pelo Studio ainda. Quando um documento sair pelo botão “Enviar por e-mail”, o envio aparece aqui, com a data e o destinatário — gravado pelo próprio sistema, na hora.</p>`;
  return grupo('E-mails enviados', corpo);
}

// O botão de enviar DE VERDADE no cartão de cada documento. Some
// quando o ciclo do documento já fechou (assinado / não se aplica);
// sem o recurso no intermediário, nasce desabilitado com o motivo.
function botaoEnviarDoc(d, reg) {
  if (reg.situacao === 'assinado' || reg.situacao === 'nao-se-aplica') return '';
  if (podeEnviarDocumento()) {
    return `<button type="button" class="btn-laranja" data-doc-enviar="${d.id}">${reg.situacao === 'enviado' ? 'Reenviar por e-mail' : 'Enviar por e-mail'}</button>`;
  }
  return `<span class="doc-envio-off"><button type="button" class="btn-laranja" disabled>Enviar por e-mail</button><small class="dica">${motivoSemEnvio()}</small></span>`;
}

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
        ${d.id === 'contrato' ? `<button type="button" class="btn-neutro" data-doc-gerar="${d.id}">Gerar preenchido</button>` : ''}
        ${botaoEnviarDoc(d, reg)}
        ${reg.situacao === 'para-enviar' ? `<button type="button" class="btn-neutro" data-doc-enviado="${d.id}">Marcar como enviado</button>` : ''}
        ${arq && !arq.local ? `<button type="button" class="btn-neutro" data-doc-baixar="${d.id}">Baixar versão assinada</button>` : ''}
        <button type="button" class="btn-neutro" data-doc-anexar="${d.id}">${arq ? 'Trocar versão assinada' : 'Anexar versão assinada'}</button>
        ${arq ? `<button type="button" class="btn-neutro perigo" data-doc-desanexar="${d.id}">Remover arquivo</button>` : ''}
      </div>
      <input type="file" id="doc-arquivo-${d.id}" accept="application/pdf,image/*" hidden>
    </div>`;
  }).join('');
  return htmlAndamento() + grupo('Documentos do serviço',
    `<small class="dica" style="display:block;margin-bottom:.75rem">Os quatro documentos desta cliente. “Ver documento” e “Gerar preenchido” montam o documento a partir do modelo-mestre (Configurações → Modelos de documentos) com os dados da ficha — o que faltar, o Studio pede na hora ou mostra marcado no documento. “Enviar por e-mail” manda o documento de verdade, em PDF, da sua conta Google — e o envio se grava sozinho, sem marcar nada à mão. A versão assinada anexada fica guardada <strong>somente neste aparelho</strong> (ela não vai para o repositório público do site).</small>` + cartoes) + htmlHistoricoEnvios();
}

// Prepara o documento desta cliente (modelo-mestre preenchido com
// os dados da ficha e do registro): resolve os campos que faltam
// pelo modal curto de sempre e entrega o HTML pronto a quem chamou
// — "Ver documento" abre a janela de impressão; "Enviar por e-mail"
// (v30) usa o MESMO HTML como anexo. O que for digitado no modal
// vale só para esta geração, como sempre foi.
async function prepararDocumentoCliente(docId, rotuloContinuar, aoPronto) {
  const DOCS = await carregarModuloDocumentos();
  if (!DOCS) return;
  const e = estado();
  const mestre = modelosDocumentos.modelos[docId];
  if (!mestre) { toast('Modelo deste documento não encontrado.'); return; }
  // Extras do REGISTRO da cliente (v27, F5/F6): o e-mail e os
  // adicionais moram no pedido do briefing, não no estado público
  // do site — os documentos leem da fonte certa, sem gravar nada
  // no estado.
  const extrasDoc = {};
  const pedLigado = e.pedidoOrigem && e.pedidoOrigem.id ? pedidoPorId(e.pedidoOrigem.id) : null;
  if (pedLigado) {
    const r = pedLigado.respostas || {};
    extrasDoc.temPedido = true;
    if (r.email) extrasDoc.email = String(r.email).trim();
    extrasDoc.adicional = String(r.adicionais || '').trim();
    extrasDoc.ensaio = /ensaio/i.test(extrasDoc.adicional);
  }
  const valores = DOCS.valoresDoEstado(e, extrasDoc);
  const faltam = DOCS.camposFaltantes(mestre.blocos, valores);
  const nomeDoc = (DOCUMENTOS_SERVICO.find(d => d.id === docId) || {}).nome || 'Documento';
  const gerar = (manuais) => {
    const html = DOCS.gerarDocumentoHTML({ nome: nomeDoc, blocos: mestre.blocos }, valores, manuais);
    aoPronto({ html, valores, nomeDoc });
  };
  if (!faltam.length) { gerar({}); return; }
  abrirModal('Antes de gerar — falta pouco', `
    <p>O documento usa campos que ainda não têm valor para esta cliente. Preencha o que quiser agora (vale só para esta geração e <strong>não</strong> é salvo na ficha); o que ficar vazio aparece marcado no documento.</p>
    ${faltam.map((f, i) => f.tipo === 'manual'
      ? `<label class="campo"><span>${escHTML(f.rotulo)} (o documento pede na hora)</span><input type="text" data-falta-manual="${escHTML(f.rotulo)}"></label>`
      : `<label class="campo"><span>${escHTML(f.rotulo)} — vem de: ${escHTML(f.origem)}</span><input type="text" data-falta-campo="${f.chave}" placeholder="Vazio na ficha — digite para esta geração"></label>`).join('')}`,
    [{ rotulo: 'Cancelar' }, {
      // manterAberto + fecharModal() explícito ANTES de gerar: quem
      // recebe o documento pode abrir OUTRO modal (o envio, v30) —
      // se o fechar automático do botão rodasse depois da ação, ele
      // fecharia o modal novo que a ação acabou de abrir (defeito
      // achado pelo cenário v30: a conferência de envio nascia e
      // morria no mesmo clique, quando o documento tinha faltantes).
      rotulo: rotuloContinuar, primario: true, manterAberto: true, acao: () => {
        const manuais = {};
        document.querySelectorAll('[data-falta-manual]').forEach(inp => { if (inp.value.trim()) manuais[inp.dataset.faltaManual] = inp.value.trim(); });
        document.querySelectorAll('[data-falta-campo]').forEach(inp => { if (inp.value.trim()) valores[inp.dataset.faltaCampo] = inp.value.trim(); });
        fecharModal();
        gerar(manuais);
      }
    }]);
}

// Abre o documento numa janela pronta para imprimir/salvar em PDF.
async function abrirDocumentoDaCliente(docId) {
  prepararDocumentoCliente(docId, 'Gerar documento', ({ html }) => {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank');
    toast('Documento aberto numa nova janela — imprimir ou salvar em PDF é pelo navegador (Ctrl+P).');
  });
}

// ————————————————— Envio de verdade (v30) —————————————————
// O clique em "Enviar por e-mail" monta o documento (pelo mesmo
// caminho do "Ver documento", com o modal de campos faltantes se
// precisar) e abre a conferência: destinatário, assunto, mensagem
// e o anexo nomeado — tudo editável, tudo visível ANTES do clique
// que envia. O envio é dele, dentro do programa dele; a falha
// aparece no próprio modal, com a causa — nunca sucesso fingido.
async function abrirEnvioDocumento(docId) {
  prepararDocumentoCliente(docId, 'Continuar para o envio', ({ html, valores, nomeDoc }) => {
    const e = estado();
    const anexo = nomeAnexoEnvio(docId, e);
    abrirModal('Enviar ' + nomeDoc + ' por e-mail', `
      <p>O e-mail sai da sua conta Google, com o documento anexado em PDF. Confira antes de enviar:</p>
      <label class="campo"><span>Para (e-mail da cliente)</span><input type="email" id="envio-para" value="${escHTML(String(valores.email || '').trim())}" autocomplete="off"></label>
      <label class="campo"><span>Assunto</span><input type="text" id="envio-assunto" value="${escHTML(assuntoPadraoEnvio(docId))}"></label>
      <label class="campo"><span>Mensagem</span><textarea id="envio-corpo" rows="7">${escHTML(corpoPadraoEnvio(docId, e))}</textarea></label>
      <p class="meta" style="margin:.25rem 0 .5rem">Anexo: <strong>${escHTML(anexo)}</strong> — gerado agora, do modelo atual com os dados desta ficha. <button type="button" class="btn-neutro mini" id="envio-ver">Ver o documento</button></p>
      <p class="envio-erro" id="envio-erro" role="alert" hidden></p>`,
    [{ rotulo: 'Cancelar' }, {
      rotulo: 'Enviar agora', primario: true, manterAberto: true, id: 'envio-confirmar',
      acao: () => { confirmarEnvioDocumento(docId, html); }
    }]);
    const ver = document.getElementById('envio-ver');
    if (ver) ver.onclick = () => {
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      window.open(url, '_blank');
    };
  });
}

async function confirmarEnvioDocumento(docId, html) {
  const para = ((document.getElementById('envio-para') || {}).value || '').trim();
  const assunto = ((document.getElementById('envio-assunto') || {}).value || '').trim();
  const corpo = (document.getElementById('envio-corpo') || {}).value || '';
  const erroEl = document.getElementById('envio-erro');
  const mostrarErro = (msg) => { if (erroEl) { erroEl.textContent = msg; erroEl.hidden = false; } };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(para)) { mostrarErro('O e-mail da cliente está vazio ou não parece um e-mail válido — confira o endereço antes de enviar.'); return; }
  if (!assunto) { mostrarErro('Falta o assunto do e-mail.'); return; }
  const btn = document.getElementById('envio-confirmar');
  const botoes = document.querySelectorAll('#modal-rodape button');
  botoes.forEach(b => { b.disabled = true; });
  if (btn) btn.textContent = 'Enviando…';
  if (erroEl) erroEl.hidden = true;
  try {
    const r = await enviarDocumentoEmail({
      para, assunto, corpo, htmlDocumento: html,
      nomeAnexo: nomeAnexoEnvio(docId, estado())
    });
    // Enviou: o sistema grava sozinho — situação, data (a que o
    // intermediário devolveu) e a entrada no histórico de envios.
    const em = (r && r.enviadoEm) || new Date().toISOString();
    const novo = registroAposEnvio(documentosDoEstado(estado())[docId], { em, para, assunto });
    gravarCaminho(estado(), `documentos.${docId}`, novo);
    commit();
    fecharModal();
    renderPainelLateral();
    toast('Enviado para ' + para + ' — registrado no documento e em “E-mails enviados”.');
  } catch (err) {
    botoes.forEach(b => { b.disabled = false; });
    if (btn) btn.textContent = 'Enviar agora';
    mostrarErro(explicarErro(err));
  }
}

function ligarEventosDocumentos(corpo) {
  corpo.querySelectorAll('[data-doc-ver]').forEach(b => b.onclick = () => abrirDocumentoDaCliente(b.dataset.docVer));
  corpo.querySelectorAll('[data-doc-gerar]').forEach(b => b.onclick = () => abrirDocumentoDaCliente(b.dataset.docGerar));
  corpo.querySelectorAll('[data-doc-enviar]').forEach(b => b.onclick = () => abrirEnvioDocumento(b.dataset.docEnviar));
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
      // Data de criação (v35): leitura só — o fato e a fonte dele.
      (rotuloDataCriacao(e) ? `<p class="meta" style="margin-bottom:.75rem">${escHTML(rotuloDataCriacao(e).longo)}</p>` : '') +
      campo('ficha.nomeCompleto', 'Nome completo (o do CRP)') +
      campo('ficha.nomeProfissional', 'Nome profissional (opcional)', 'text', { dica: 'Como o nome aparece no site; vazio = nome completo.' }) +
      campo('ficha.crp', 'CRP') + dicaValidacaoHTML('ficha.crp') +
      campo('ficha.genero', 'Gênero', 'select', { valores: [['a', 'Psicóloga'], ['o', 'Psicólogo']] }) +
      campo('ficha.profissao', 'Profissão exibida', 'text', { dica: 'Como a profissão aparece no site. Vazio = automática pelo gênero (“Psicóloga clínica” / “Psicólogo clínico”).' }) +
      campo('ficha.whatsapp', 'WhatsApp (com DDI, só números)') + dicaValidacaoHTML('ficha.whatsapp') +
      campo('ficha.email', 'E-mail') +
      campo('ficha.modalidade', 'Modalidade', 'select', { valores: [['online', 'On-line'], ['presencial', 'Presencial'], ['ambos', 'On-line e presencial']] }) +
      campo('ficha.cidade', 'Cidade') +
      campo('ficha.endereco', 'Endereço do consultório') +
      campo('ficha.dominio', 'Domínio') +
      campo('ficha.pacote', 'Pacote', 'select', { valores: [['so-pagina', 'Só a página'], ['pagina-ads', 'Página + Google Ads'], ['acompanhamento', 'Acompanhamento'], ['gestao', 'Site + gestão de Ads']] }));
    case 'abertura': return grupo('Abertura',
      campo('abertura.rotulo', 'Rótulo (modalidade + cidade)') +
      // Estado vazio que ensina (v27, F1): a frase de abertura vazia
      // nasce destacada — é o título grande do topo da página.
      campo('abertura.titulo', 'Título (a promessa)', 'textarea', String(e.abertura.titulo || '').trim() ? {} : { dicaAlerta: '⚠ Vazia: é o título grande do topo da página — sem ela, o site nasce com o topo oco. Escreva a promessa em uma frase.' }) +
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
      campo('paraQuem.tituloSecao', 'Título da seção', 'textarea', { curto: true }) +
      campo('paraQuem.intro', 'Texto de introdução', 'textarea') +
      e.paraQuem.cartoes.map((c, i) => `<div class="faq-item-ed" data-item-painel="paraQuem.cartoes:${i}"><div class="topo"><strong>Cartão ${i + 1}</strong><span><button class="btn-neutro mini" data-listaop="paraQuem.cartoes" data-op="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-listaop="paraQuem.cartoes" data-op="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-listaop="paraQuem.cartoes" data-op="remover" data-i="${i}">Remover</button></span></div>${campo(`paraQuem.cartoes.${i}.frase`, 'Frase de abertura')}${campo(`paraQuem.cartoes.${i}.titulo`, 'Título')}${campo(`paraQuem.cartoes.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      `<button class="btn-neutro" data-listaop="paraQuem.cartoes" data-op="adicionar" data-novo='{"frase":"","titulo":"","texto":""}'>+ Adicionar cartão</button>` +
      campo('paraQuem.disposicao', 'Disposição dos cartões', 'select', { valores: [['grade', 'Grade'], ['lista', 'Lista']] }));
    case 'citacao': return grupo('Citação',
      campo('citacao.frase', 'Frase', 'textarea') + campo('citacao.autoria', 'Autoria') +
      `<label class="campo"><span>Tamanho da citação</span><input type="range" min="0.8" max="1.3" step="0.05" data-campo="design.citacaoTamanho" value="${e.design.citacaoTamanho || 1}"></label>`);
    case 'como-funciona': return grupo(e.comoFunciona.tituloSecao || 'Como funciona',
      campo('comoFunciona.tituloSecao', 'Título da seção', 'textarea', { curto: true }) +
      e.comoFunciona.passos.map((p, i) => `<div class="faq-item-ed" data-item-painel="comoFunciona.passos:${i}"><div class="topo"><strong>Passo ${i + 1}</strong><span><button class="btn-neutro mini" data-listaop="comoFunciona.passos" data-op="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-listaop="comoFunciona.passos" data-op="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-listaop="comoFunciona.passos" data-op="remover" data-i="${i}">Remover</button></span></div>${campo(`comoFunciona.passos.${i}.titulo`, 'Título')}${campo(`comoFunciona.passos.${i}.texto`, 'Texto', 'textarea')}</div>`).join('') +
      `<button class="btn-neutro" data-listaop="comoFunciona.passos" data-op="adicionar" data-novo='{"titulo":"","texto":""}'>+ Adicionar passo</button>` +
      campo('comoFunciona.botaoMeio', 'Texto do botão intermediário') +
      fotoCampanhaHTML('comoFunciona.foto', 'Foto própria da seção (opcional)') +
      `<small class="dica">Com foto própria, ela aparece ao lado dos passos. Sem foto própria, aparece a foto do Sobre — a menos que o Sobre mostre a foto nele.</small>`);
    case 'espaco': return grupo(e.espaco.titulo || 'O espaço',
      campo('espaco.titulo', 'Título da seção', 'textarea', { curto: true }) + campo('espaco.texto', 'Texto', 'textarea') +
      fotoCampo('espaco1', 'Foto 1 do consultório') + fotoCampo('espaco2', 'Foto 2 do consultório') +
      campo('espaco.enderecoLinha', 'Linha do endereço'));
    case 'sobre': return grupo(e.sobre.titulo || 'Sobre',
      campo('sobre.titulo', 'Título da seção', 'textarea', { curto: true }) + campo('sobre.texto', 'Texto sobre a profissional', 'textarea') +
      `<label class="campo"><span>Onde a foto aparece</span><select data-campo="sobre.mostrarFoto"><option value="false" ${!e.sobre.mostrarFoto ? 'selected' : ''}>No Como funciona (padrão)</option><option value="true" ${e.sobre.mostrarFoto ? 'selected' : ''}>No Sobre, ao lado do texto</option></select></label>` +
      fotoCampo('sobre', e.sobre.mostrarFoto ? 'Foto da seção (aparece no Sobre)' : 'Foto da seção (aparece no Como funciona)') +
      campo('sobre.botao', 'Texto do botão no fim do Sobre (vazio = sem botão)'));
    case 'faq': return grupo(e.faqTitulo || 'Perguntas frequentes',
      campo('faqTitulo', 'Título da seção', 'textarea', { curto: true }) +
      e.faq.map((item, i) => `<div class="faq-item-ed" data-item-painel="faq:${i}"><div class="topo"><strong>Pergunta ${i + 1}</strong><span><button class="btn-neutro mini" data-faq="subir" data-i="${i}">↑</button> <button class="btn-neutro mini" data-faq="descer" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-faq="remover" data-i="${i}">Remover</button></span></div>${campo(`faq.${i}.p`, 'Pergunta')}${campo(`faq.${i}.r`, 'Resposta (linha maior)')}${campo(`faq.${i}.r2`, 'Complemento (linha menor)')}</div>`).join('') +
      `<button class="btn-neutro" data-faq="adicionar">+ Adicionar pergunta</button>
       <small class="dica">Acordeão fixo do sistema: um aberto por vez, hover no desktop e toque no mobile.</small>`);
    case 'convite': return grupo('Convite final e rodapé',
      campo('convite.titulo', 'Título da seção', 'textarea', { curto: true }) + campo('convite.texto', 'Texto do convite', 'textarea') +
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
    grupo('Modelo', `<div class="amostras">${todosOsModelos().map(m => `<button class="amostra" data-modelo="${m.id}" title="${m.nome}" style="background:linear-gradient(135deg, ${m.papel} 50%, ${m.destaque} 50%)" ></button>`).join('')}</div>
      <small class="dica">Modelo atual: <strong>${M.personalizado ? escHTML(M.nome) + ' (personalizado)' : M.id + ' · ' + escHTML(M.nome)}</strong>. Trocar de modelo troca só o preset (cores, tipografia, forma) — o conteúdo fica.</small>
      <button type="button" class="btn-neutro" data-ajustes-modelo style="margin-top:.5rem">Ajustes deste modelo…</button>
      <button type="button" class="btn-neutro" data-criar-modelo-deste style="margin-top:.5rem">Criar um modelo novo a partir deste site…</button>
      <small class="dica">A identidade do modelo (tamanho do botão, cantos, forma da foto, cores). Mudar aqui muda o MODELO: vale para todos os sites com ele — os novos já nascem assim; os antigos, ao serem republicados.</small>`) +
    grupo('Cores', `<span style="font-size:.8rem;color:var(--suave)">Cor de destaque</span><div class="amostras" style="margin:.4rem 0 .6rem">${todosOsModelos().map(m => `<button class="amostra" data-destaque="${m.destaque}" title="${m.nome}" style="background:${m.destaque}"></button>`).join('')}</div>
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
      campo('design.livre.parTipografico', 'Par tipográfico', 'select', { valores: [['', 'Do modelo']] .concat(todosOsModelos().map(m => [String(m.id), m.personalizado ? `${m.nome} (personalizado)` : `${m.id} · ${m.nome}`])) }) +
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
      if (el.dataset.campo === 'design.livre.parTipografico') v = v === '' ? null : idDeValorModelo(v);
      if (el.dataset.campo === 'design.livre.botaoFator') v = v === '' ? null : Number(v);
      if ((el.dataset.campo === 'design.livre.cantos' || el.dataset.campo === 'design.livre.formaFoto') && v === '') v = null;
      mudou(el.dataset.campo, v);
      atualizarContador(el); atualizarDicaValidacao(el);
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
  corpo.querySelectorAll('[data-modelo]').forEach(b => b.onclick = () => { mudou('modelo', idDeValorModelo(b.dataset.modelo)); renderPainelLateral(); toast('Modelo trocado: ' + modeloPorId(b.dataset.modelo).nome + ' (só o preset — o conteúdo ficou).'); });
  const btnCriarModelo = corpo.querySelector('[data-criar-modelo-deste]');
  if (btnCriarModelo) btnCriarModelo.onclick = () => abrirCriarModeloDoSite(atual.id);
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
  try {
    $('#modal-corpo').innerHTML = '<p>Otimizando as fotos e publicando pelo intermediário…</p>';
    // Otimização ao publicar (v27): o publicado leva as versões de
    // web das fotos; o rascunho e o retrato local guardam os
    // ORIGINAIS (atual.reg.publicado segue clone(e), sem otimizar).
    // Site CONGELADO (v29): não há otimização nem geração — o que
    // se publica é o HTML guardado, byte a byte (otimizar as fotos
    // dos campos dormentes não tocaria o HTML congelado, e fingir
    // o relatório seria mentir sobre o que foi enviado).
    const congelado = temHtmlCongelado(e);
    const { estado: estadoPub, relatorio: relFotos } = congelado
      ? { estado: e, relatorio: { fotos: 0, deBytes: 0, paraBytes: 0 } }
      : await otimizarEstadoParaPublicacao(e);
    const html = congelado ? e.htmlCongelado
      : ehLivre(estadoPub) ? gerarPaginaLivreHTML(estadoPub, { ajustesModelos: ajustesModelos.modelos }) : gerarSiteHTML(estadoPub, { ajustesModelos: ajustesModelos.modelos });
    await publicarSite(estadoPub, html);
    atual.reg.publicado = clone(e);
    atual.reg.publicadoEm = new Date().toISOString();
    atual.reg.publicado.saude.ultimaPublicacao = atual.reg.publicadoEm;
    atual.reg.rascunho.saude.ultimaPublicacao = atual.reg.publicado.saude.ultimaPublicacao;
    salvarRegistro(atual.id, atual.reg);
    fecharModal(); renderBarra();
    toast(relFotos.fotos
      ? `Publicado. Fotos otimizadas para a web: −${Math.max(1, Math.round((1 - relFotos.paraBytes / relFotos.deBytes) * 100))}% no peso publicado (os originais ficam no rascunho). O GitHub Pages leva ~1–2 min para refletir.`
      : 'Publicado. O GitHub Pages leva ~1–2 min para refletir.');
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
  // Congelado (v29): a visualização é o HTML guardado — gerar do
  // modelo mostraria outra página, não a congelada.
  const html = temHtmlCongelado(estado()) ? estado().htmlCongelado : gerarSiteHTML(estado(), { ajustesModelos: ajustesModelos.modelos });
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

// ————————————————— v28: seleção das páginas do Jonas —————————————————
// Até a v27, a ponte da prévia dele só emitia clique e a barra
// flutuante nascia com mover/duplicar/remover nulos — gesto
// nenhum em 17 páginas. Com a conversão, os itens das listas
// dele são endereçáveis (caso:N, marco:N, bloco:N, foto:B:F…)
// e ganham a mesma seleção dos outros regimes: migalhas, mover
// na lista-mãe e — nas listas abertas — duplicar e remover. As
// seções ordenáveis (meio da campanha e da Início) ganham o
// mover na ordem da página. Atos e painéis são de contagem fixa
// por desenho ("os dois atos", "os três painéis"): mover sim,
// duplicar/remover não.
function specItemJonas(campoMsg) {
  const m = /^([a-z]+):(\d+)(?::(\d+))?$/.exec(String(campoMsg || ''));
  if (!m) return null;
  const prefixo = m[1], i = Number(m[2]), b = m[3];
  switch (prefixo) {
    case 'caso': return { caminho: 'conteudo.tunel.casos', i, idSecao: 'tunel', nomeSecao: 'Abertura — Túnel e frentes', nomeItem: 'Caso', trio: true, ancora: 'caso:' + i };
    case 'indice': return { caminho: 'conteudo.indice.itens', i, idSecao: 'indice', nomeSecao: 'Índice de trabalhos', nomeItem: 'Item', trio: true, ancora: 'indice:' + i };
    case 'marco': return { caminho: 'conteudo.marcos', i, idSecao: 'marcos', nomeSecao: 'Linha do tempo', nomeItem: 'Marco', trio: true, ancora: 'marco:' + i };
    case 'capitulo': return { caminho: 'conteudo.capitulos', i, idSecao: 'capitulos', nomeSecao: 'Capítulos', nomeItem: 'Capítulo', trio: true, ancora: 'capitulo:' + i };
    case 'painel': return { caminho: 'conteudo.paineis', i, idSecao: 'paineis', nomeSecao: 'Os três painéis', nomeItem: 'Painel', trio: false, ancora: 'painel:' + i };
    case 'ato': return { caminho: 'conteudo.atos', i, idSecao: 'atos', nomeSecao: 'Os dois atos', nomeItem: 'Ato', trio: false, ancora: 'ato:' + i };
    case 'botao': return { caminho: 'conteudo.botoes', i, idSecao: 'botoes', nomeSecao: 'Botões', nomeItem: 'Botão', trio: true, ancora: 'botao:' + i };
    case 'flutuante': return { caminho: 'conteudo.contato.fotosFlutuantes', i, idSecao: 'contato', nomeSecao: 'Contato e rodapé', nomeItem: 'Foto flutuante', trio: true, ancora: 'flutuante:' + i };
    case 'bloco': return { caminho: 'conteudo.blocos', i, idSecao: 'conteudo', nomeSecao: 'Galeria', nomeItem: 'Bloco', trio: true, ancora: 'bloco:' + i };
    case 'foto':
      // 'foto:B:F' é foto de galeria; 'foto:hero', 'foto:sobre' e
      // 'foto:espaco:N' são da campanha e têm caminho próprio.
      if (b === undefined) return null;
      return { caminho: `conteudo.blocos.${i}.fotos`, i: Number(b), idSecao: 'conteudo', nomeSecao: 'Bloco ' + (i + 1) + ' da galeria', nomeItem: 'Foto', trio: true, ancora: 'bloco:' + i };
    default: return null;
  }
}
function selecaoItemJonas(spec) {
  const total = (lerCaminho(estado(), spec.caminho) || []).length;
  return {
    migalhas: [spec.nomeSecao, spec.nomeItem + ' ' + (spec.i + 1)],
    rotulo: spec.nomeItem + ' ' + (spec.i + 1) + ' de ' + total,
    irNivel: n => { if (n === 0) { secaoAtual = spec.idSecao; abaAtual = 'conteudo'; renderTrilho(); renderPainelLateral(); } },
    mover: dir => { if (trocarEmLista(spec.caminho, spec.i, dir)) { renderPainelLateral(); definirSelecaoPrevia(selecaoItemJonas({ ...spec, i: spec.i + dir })); } },
    duplicar: spec.trio ? () => { const arr = [...(lerCaminho(estado(), spec.caminho) || [])]; arr.splice(spec.i + 1, 0, clone(arr[spec.i])); mudou(spec.caminho, arr); renderPainelLateral(); definirSelecaoPrevia(selecaoItemJonas({ ...spec, i: spec.i + 1 })); toast(spec.nomeItem + ' duplicado.'); } : null,
    remover: spec.trio ? () => { const arr = [...(lerCaminho(estado(), spec.caminho) || [])]; arr.splice(spec.i, 1); mudou(spec.caminho, arr); renderPainelLateral(); definirSelecaoPrevia(arr.length ? selecaoItemJonas({ ...spec, i: Math.min(spec.i, arr.length - 1) }) : null); toast(spec.nomeItem + ' removido. Desfazer: ⌘Z.'); } : null
  };
}
function selecaoSecaoJonas(idSecao) {
  const e = estado();
  const formato = e.pagina.formato;
  const ordem = formato === 'campanha' ? ordemCampanha(e) : formato === 'inicio' ? ordemInicio(e) : [];
  const caminhoOrdem = formato === 'campanha' ? 'conteudo.ordem' : 'conteudo.ordemSecoes';
  const idx = ordem.indexOf(idSecao);
  const nome = (secoesDaPagina(e).find(s => s.id === idSecao) || {}).nome || idSecao;
  return {
    migalhas: [nome], rotulo: nome,
    irNivel: () => { secaoAtual = idSecao; abaAtual = 'conteudo'; renderTrilho(); renderPainelLateral(); },
    mover: idx >= 0 ? dir => { const o = [...ordem]; const j = idx + dir; if (j < 0 || j >= o.length) return; [o[idx], o[j]] = [o[j], o[idx]]; mudou(caminhoOrdem, o); renderTrilho(); renderPainelLateral(); definirSelecaoPrevia(selecaoSecaoJonas(idSecao)); } : null,
    duplicar: null, remover: null
  };
}
// A seleção que nasce de um clique na prévia dele: item
// endereçável → a seleção do item; seção ordenável → a da
// seção; o resto → a seleção nomeada de antes (sem ações).
function selecaoDaPreviaJonas(campoMsg, migalhas) {
  const specCamp = specItemCampanha(campoMsg);
  if (specCamp) return selecaoItemJonas(specCamp);
  const spec = specItemJonas(campoMsg);
  if (spec) return selecaoItemJonas(spec);
  if (String(campoMsg || '').startsWith('secao:')) {
    const id = String(campoMsg).slice(6);
    const e = estado();
    const ordenavel = (e.pagina.formato === 'campanha' && ordemCampanha(e).includes(id)) ||
      (e.pagina.formato === 'inicio' && ordemInicio(e).includes(id));
    if (ordenavel) return selecaoSecaoJonas(id);
  }
  return { migalhas: migalhas || [], rotulo: (migalhas || []).slice(-1)[0] || '', irNivel: null, mover: null, duplicar: null, remover: null };
}
function tratarCliqueItemJonas(campoMsg) {
  const spec = specItemJonas(campoMsg);
  if (!spec) return false;
  secaoAtual = spec.idSecao; abaAtual = 'conteudo';
  document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
  renderTrilho(); renderPainelLateral();
  rolarPainelAte(document.querySelector(`[data-painel-item="${spec.ancora}"]`));
  definirSelecaoPrevia(selecaoItemJonas(spec));
  if (innerWidth <= 900) $('#painel').classList.add('aberto');
  $('#painel-trilha').textContent = 'Selecionado na prévia: ' + spec.nomeItem + ' ' + (spec.i + 1);
  return true;
}
// ————————————————— v31: itens e gestos da campanha —————————————————
// Paridade de edição da Psicoterapia com as páginas de modelo:
// os itens das listas dela são endereçáveis na prévia (o marcador
// é 'camp:<lista>:<i>'), a barra flutuante ganha as mesmas ações
// (subir, descer, duplicar, remover — pela seleção comum,
// selecaoItemJonas) e o arrasto na prévia reordena seções e
// itens, confirmado aqui, pelo caminho de sempre.
const ITENS_CAMPANHA = {
  paraQuem: { caminho: 'conteudo.paraQuem.cartoes', idSecao: 'paraQuem', nomeItem: 'Cartão' },
  comoFunciona: { caminho: 'conteudo.comoFunciona.passos', idSecao: 'comoFunciona', nomeItem: 'Passo' },
  pilares: { caminho: 'conteudo.pilares.itens', idSecao: 'pilares', nomeItem: 'Pilar' },
  ajuda: { caminho: 'conteudo.ajuda.cartoes', idSecao: 'ajuda', nomeItem: 'Cartão' },
  faq: { caminho: 'conteudo.faq.itens', idSecao: 'faq', nomeItem: 'Pergunta' },
  pacotes: { caminho: 'conteudo.valor.pacotes', idSecao: 'valor', nomeItem: 'Pacote' },
  citacao: { caminho: 'conteudo.citacao.linhas', idSecao: 'citacao', nomeItem: 'Linha' },
  sobre: { caminho: 'conteudo.sobre.paragrafos', idSecao: 'sobre', nomeItem: 'Parágrafo' }
};
function specItemCampanha(campoMsg) {
  const m = /^camp:([a-zA-Z]+):(\d+)$/.exec(String(campoMsg || ''));
  if (!m || !ITENS_CAMPANHA[m[1]]) return null;
  const base = ITENS_CAMPANHA[m[1]];
  const nomeSecao = (secoesDaPagina(estado()).find(s => s.id === base.idSecao) || {}).nome || base.idSecao;
  return { ...base, i: Number(m[2]), nomeSecao, trio: true, ancora: 'camp-' + m[1] + ':' + Number(m[2]) };
}
function tratarCliqueItemCampanha(campoMsg) {
  const spec = specItemCampanha(campoMsg);
  if (!spec) return false;
  secaoAtual = spec.idSecao; abaAtual = 'conteudo';
  document.querySelectorAll('.painel-abas button').forEach(x => x.classList.toggle('ativo', x.dataset.aba === 'conteudo'));
  renderTrilho(); renderPainelLateral();
  rolarPainelAte(document.querySelector(`[data-painel-item="${spec.ancora}"]`));
  definirSelecaoPrevia(selecaoItemJonas(spec));
  if (innerWidth <= 900) $('#painel').classList.add('aberto');
  $('#painel-trilha').textContent = 'Selecionado na prévia: ' + spec.nomeItem + ' ' + (spec.i + 1);
  return true;
}
function tratarGestosCampanha(d) {
  const e = estado();
  if (d.alvo === 'campanha-secao') {
    const ordem = moverNaLista(ordemCampanha(e), d.de, d.para);
    if (JSON.stringify(ordem) !== JSON.stringify(ordemCampanha(e))) {
      mudou('conteudo.ordem', ordem);
      renderTrilho(); renderPainelLateral();
      definirSelecaoPrevia(selecaoSecaoJonas(ordem[d.para]));
      toast('Seção movida para a posição ' + (d.para + 1) + ' da página.');
    }
  } else if (d.alvo === 'campanha-item') {
    const atual = lerCaminho(e, d.caminho) || [];
    if (!atual.length) return;
    mudou(d.caminho, moverNaLista([...atual], d.de, d.para));
    renderPainelLateral();
    const chave = Object.keys(ITENS_CAMPANHA).find(k => ITENS_CAMPANHA[k].caminho === d.caminho);
    if (chave) definirSelecaoPrevia(selecaoItemJonas(specItemCampanha('camp:' + chave + ':' + d.para)));
    toast('Item movido para a posição ' + (d.para + 1) + '.');
  }
}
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
    else if (ehJonas(estado()) && !ehLivre(estado())) definirSelecaoPrevia(selecaoDaPreviaJonas(d.campo, d.migalhas));
    return;
  }
  // Páginas do zero (v19): cliques e gestos têm tratamento próprio.
  if (ehLivre(estado())) { tratarMensagensLivre(d); return; }
  // Gestos da prévia da campanha (v31): o arrasto dela posta
  // ed-reordenar com alvo próprio (campanha-secao/campanha-item)
  // — intercepta ANTES do ramo genérico de cliente, que não
  // conhece esses alvos.
  if (ehJonas(estado()) && estado().pagina.formato === 'campanha' && d.tipo === 'ed-reordenar' && (d.alvo === 'campanha-secao' || d.alvo === 'campanha-item')) { tratarGestosCampanha(d); return; }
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
    // Itens endereçáveis (v28; na campanha, v31): o clique navega
    // ao item no painel e a barra flutuante ganha as ações dele
    // (selecaoItemJonas).
    if (ev.data.tipo === 'ed-clique' && tratarCliqueItemCampanha(String(ev.data.campo || ''))) return;
    if (ev.data.tipo === 'ed-clique' && tratarCliqueItemJonas(String(ev.data.campo || ''))) return;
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
function montarSeletorNascimento(inicial = 'modelo') {
  const selM = inicial === 'modelo', selL = inicial === 'livre';
  return `
  <div class="novo-modos" role="radiogroup" aria-label="Como o site nasce">
    <button type="button" class="novo-modo${selM ? ' sel' : ''}" data-novo-modo="modelo" role="radio" aria-checked="${selM}">
      <strong>Com um modelo</strong>
      <small>O site nasce com a espinha de um dos modelos da biblioteca — conteúdo vazio, pronto para preencher.</small>
    </button>
    <button type="button" class="novo-modo${selL ? ' sel' : ''}" data-novo-modo="livre" role="radio" aria-checked="${selL}">
      <strong>Do zero</strong>
      <small>Estrutura livre, sem modelo: a página nasce com uma seção vazia para compor com blocos.</small>
    </button>
    <button type="button" class="novo-modo" data-novo-modo="novomodelo" role="radio" aria-checked="false">
      <strong>Novo modelo</strong>
      <small>Um modelo seu nasce na biblioteca, com a identidade do modelo-base escolhido — ajustável como os outros.</small>
    </button>
  </div>
  <div class="novo-destino" id="novo-destino" role="radiogroup" aria-label="Para quem é a página" hidden>
    <button type="button" class="novo-modo sel" data-novo-destino="cliente" role="radio" aria-checked="true">
      <strong>Site de cliente</strong>
      <small>Estrutura livre para uma cliente, como os sites do serviço.</small>
    </button>
    <button type="button" class="novo-modo" data-novo-destino="jonas" role="radio" aria-checked="false">
      <strong>Minha página</strong>
      <small>Uma página sua, para o jonasaraujo.com — pede nome e endereço.</small>
    </button>
  </div>
  <span class="campo-rotulo" id="novo-modelos-rotulo">Modelo do site</span>
  <div class="novo-modelos" id="novo-modelos" role="radiogroup" aria-label="Modelo do site">
    ${todosOsModelos().map(m => `
    <button type="button" class="novo-modelo-linha${m.id === 1 ? ' sel' : ''}" data-novo-modelo="${m.id}" role="radio" aria-checked="${m.id === 1 ? 'true' : 'false'}">
      <span class="nm-num" aria-hidden="true">${m.personalizado ? '✦' : m.id}</span>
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
    const destino = document.querySelector('[data-novo-destino].sel')?.dataset.novoDestino || 'cliente';
    const lista = $('#novo-modelos'); if (lista) lista.hidden = modo === 'livre';
    const rotLista = $('#novo-modelos-rotulo');
    if (rotLista) { rotLista.hidden = modo === 'livre'; rotLista.textContent = modo === 'novomodelo' ? 'Modelo-base — o novo nasce com a identidade dele' : 'Modelo do site'; }
    const dica = $('#novo-dica-livre'); if (dica) dica.hidden = modo !== 'livre';
    const dest = $('#novo-destino'); if (dest) dest.hidden = modo !== 'livre';
    const caminhoWrap = $('#novo-caminho-wrap'); if (caminhoWrap) caminhoWrap.hidden = !(modo === 'livre' && destino === 'jonas');
    const rotNome = $('#novo-nome-rotulo');
    if (rotNome) rotNome.textContent = modo === 'novomodelo' ? 'Nome do modelo' : (modo === 'livre' && destino === 'jonas') ? 'Nome da página' : 'Nome completo da cliente';
    const btn = document.getElementById('novo-criar');
    if (btn) btn.textContent = modo === 'novomodelo' ? 'Criar modelo'
      : modo === 'livre' ? (destino === 'jonas' ? 'Criar minha página' : 'Criar página livre')
      : 'Criar rascunho';
  };
  document.querySelectorAll('[data-novo-modo]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-novo-modo]').forEach(x => {
      const sel = x === b;
      x.classList.toggle('sel', sel);
      x.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
    pintar();
  }));
  document.querySelectorAll('[data-novo-destino]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-novo-destino]').forEach(x => {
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
// A escolha atual: { modo: 'modelo', modelo: <id> },
// { modo: 'livre', destino: 'cliente'|'jonas' } ou
// { modo: 'novomodelo', modelo: <id do modelo-base> }.
// O id pode ser texto (modelo personalizado, v29) — nada de
// Number() cego aqui.
function lerSeletorNascimento() {
  const modo = document.querySelector('[data-novo-modo].sel')?.dataset.novoModo || 'modelo';
  if (modo === 'livre') {
    return { modo: 'livre', destino: document.querySelector('[data-novo-destino].sel')?.dataset.novoDestino || 'cliente' };
  }
  const id = idDeValorModelo(document.querySelector('[data-novo-modelo].sel')?.dataset.novoModelo || 1);
  return { modo, modelo: id };
}
// "+ Novo site" INVERTIDO (v26): o fluxo abre já no modo LIVRE —
// a página livre é o caminho direto; "Com um modelo" é a opção,
// no mesmo seletor desenhado da v25 (o componente não dependia da
// ordem dos passos). O rótulo do botão primário acompanha o modo.
// Na v35 o botão mora no CABEÇALHO do Painel, junto do nome
// Studio, e o modal ganha o terceiro modo — Novo modelo — e, no
// Do zero, o destino (site de cliente × minha página): TODAS as
// criações saem daqui; os caminhos que moravam dentro das listas
// (o bloco "+ Nova página do zero") foram aposentados.
$('#btn-novo-site').addEventListener('click', () => {
  abrirModal('Novo site', `
    <label class="campo"><span id="novo-nome-rotulo">Nome completo da cliente</span><input type="text" id="novo-nome"></label>
    <label class="campo" id="novo-caminho-wrap" hidden><span>Endereço (arquivo no jonasaraujo.com)</span><input type="text" id="novo-caminho" placeholder="Ex.: oficina.html"></label>
    <span class="campo-rotulo" id="novo-rotulo-modo">Como o site nasce</span>
    ${montarSeletorNascimento('livre')}`,
    [{ rotulo: 'Cancelar' }, {
      id: 'novo-criar', rotulo: 'Criar página livre', primario: true, manterAberto: true, acao: () => {
        const escolha = lerSeletorNascimento();
        const nome = $('#novo-nome').value.trim();
        if (escolha.modo === 'novomodelo') {
          if (!nome) { toast('Dê um nome ao modelo.'); return; }
          const novoId = criarModeloAPartirDeModelo(escolha.modelo, nome);
          if (!novoId) { toast('Não consegui criar o modelo.'); return; }
          fecharModal();
          pastaAbertaPainel = 'modelos'; abaDaPasta.modelos = 'personalizados';
          renderPainel();
          toast('Modelo “' + nome + '” criado na biblioteca — abrindo a demonstração para você ajustar.');
          abrirDemoModelo(novoId, true);
          return;
        }
        if (escolha.modo === 'livre' && escolha.destino === 'jonas') {
          const caminho = $('#novo-caminho').value.trim().replace(/^\/+/, '');
          if (!nome) { toast('Dê um nome à página.'); return; }
          if (!caminho) { toast('Dê um endereço à página (o nome do arquivo).'); return; }
          const e = estadoLivreJonas(nome, caminho);
          salvarRegistro(e.id, { rascunho: e, publicado: null, historico: [], histIdx: -1 });
          fecharModal(); renderPainel(); abrirEditor(e.id);
          return;
        }
        const e = escolha.modo === 'livre' ? estadoLivreNovo(3) : estadoNovo(escolha.modelo);
        e.ficha.nomeCompleto = nome;
        salvarRegistro(e.id, { rascunho: e, publicado: null, historico: [], histIdx: -1 });
        fecharModal(); renderPainel(); abrirEditor(e.id);
      }
    }]);
  ligarSeletorNascimento();
});
// "Novo grupo" do cabeçalho (v35): dentro de uma pasta de
// conteúdo, cria no universo dela; na página inicial, pergunta o
// universo num menu — uma via só, sem duplicar entradas.
$('#btn-novo-grupo')?.addEventListener('click', (ev) => {
  if (pastaAbertaPainel === 'clientes' || pastaAbertaPainel === 'paginas') { abrirNovoGrupo(pastaAbertaPainel, null); return; }
  abrirMenuAncora(ev.currentTarget, [
    { rotulo: 'Em Sites de cliente', acao: () => { entrarNaPasta('clientes'); abrirNovoGrupo('clientes', null); } },
    { rotulo: 'Em Minhas páginas', acao: () => { entrarNaPasta('paginas'); abrirNovoGrupo('paginas', null); } }
  ]);
});
// ————————————————— Fluxos do serviço (v26) —————————————————
// Cópia de REFERÊNCIA, somente leitura, dos dois fluxos do Dash
// ("Sites para Psicólogos" e "Studio — Sites para Psicólogos"):
// o conteúdo é estático (js/fluxos.js, retrato datado do Dash) e
// funciona offline. Blocos recolhidos, um aberto por vez — o
// mesmo padrão do Painel. A no máximo 2 toques do Painel: o
// atalho mora na coluna de atalhos.
const SELO_CLASSE_FLUXO = { 'AUTOMÁTICO': 'auto', 'TILDA FAZ': 'tilda', 'VOCÊ FAZ': 'voce' };
const seloFluxo = s => s ? `<span class="selo-fluxo ${SELO_CLASSE_FLUXO[s] || 'auto'}">${escHTML(s)}</span>` : '';
const etapaFluxoHTML = (et, i) => `
  <li class="fluxo-etapa">
    <span class="fluxo-num" aria-hidden="true">${i + 1}</span>
    <div class="fluxo-etapa-corpo">
      <p class="fluxo-etapa-titulo">${seloFluxo(et.selo)} <strong>${escHTML(et.titulo)}</strong></p>
      ${et.texto ? `<p class="fluxo-etapa-texto">${escHTML(et.texto)}</p>` : ''}
      ${et.lista ? `<ul class="fluxo-lista">${et.lista.map(x => `<li>${escHTML(x)}</li>`).join('')}</ul>` : ''}
    </div>
  </li>`;
let fluxosPintados = false;
function pintarFluxos() {
  const retrato = $('#fluxos-retrato');
  if (retrato) retrato.textContent = 'Cópia de referência · ' + FLUXOS_RETRATO.fonte;
  if (fluxosPintados) return;
  fluxosPintados = true;
  const cont = $('#fluxos-conteudo'); if (!cont) return;
  cont.innerHTML = FLUXOS.map((f, fi) => `
    <section class="fluxo-frente" data-frente="${fi}">
      <h2 class="fluxo-frente-titulo"><button type="button" class="fluxo-cab" data-fluxo-cab="${fi}" aria-expanded="false"><span>${escHTML(f.titulo)}<small>${escHTML(f.subtitulo)}</small></span><span class="grupo-seta" aria-hidden="true">▸</span></button></h2>
      <div class="fluxo-frente-corpo" hidden>
        ${f.nota ? `<p class="fluxo-nota">${escHTML(f.nota)}</p>` : ''}
        <ol class="fluxo-etapas">${f.etapas.map(etapaFluxoHTML).join('')}</ol>
        ${(f.subfluxos || []).map((sf, si) => `
          <div class="fluxo-sub" data-sub="${fi}-${si}">
            <h3 class="fluxo-sub-titulo"><button type="button" class="fluxo-sub-cab" data-fluxo-sub="${fi}-${si}" aria-expanded="false"><span>${escHTML(sf.titulo)}</span><span class="grupo-seta" aria-hidden="true">▸</span></button></h3>
            <div class="fluxo-sub-corpo" hidden><ol class="fluxo-etapas">${sf.etapas.map(etapaFluxoHTML).join('')}</ol></div>
          </div>`).join('')}
        ${(f.extras || []).map(ex => `
          <div class="fluxo-extra">
            <p class="fluxo-extra-titulo"><strong>${escHTML(ex.titulo)}</strong></p>
            ${ex.linhas.map(l => `<p class="fluxo-etapa-texto">${seloFluxo(l.selo)} ${escHTML(l.texto)}</p>`).join('')}
          </div>`).join('')}
        ${(f.copias && f.copias.length) ? `
          <div class="fluxo-copias">
            <p class="fluxo-extra-titulo"><strong>Para copiar e responder</strong></p>
            <p class="fluxo-etapa-texto">Toque em Copiar e cole na conversa com o cliente.</p>
            ${f.copias.map((c, ci) => `
              <div class="fluxo-copia">
                <p class="fluxo-copia-rotulo">${escHTML(c.rotulo)}</p>
                <p class="fluxo-copia-texto">${escHTML(c.texto)}</p>
                <button type="button" class="btn-neutro" data-copiar="${fi}-${ci}">Copiar</button>
              </div>`).join('')}
          </div>` : ''}
      </div>
    </section>`).join('');
  cont.querySelectorAll('[data-fluxo-cab]').forEach(cab => cab.addEventListener('click', () => {
    const alvo = cab.closest('.fluxo-frente');
    const corpo = alvo.querySelector('.fluxo-frente-corpo');
    const abre = corpo.hidden;
    cont.querySelectorAll('.fluxo-frente-corpo').forEach(c => { c.hidden = true; });
    cont.querySelectorAll('[data-fluxo-cab]').forEach(c => { c.setAttribute('aria-expanded', 'false'); c.querySelector('.grupo-seta').textContent = '▸'; });
    if (abre) { corpo.hidden = false; cab.setAttribute('aria-expanded', 'true'); cab.querySelector('.grupo-seta').textContent = '▾'; }
  }));
  cont.querySelectorAll('[data-fluxo-sub]').forEach(cab => cab.addEventListener('click', () => {
    const frente = cab.closest('.fluxo-frente');
    const alvo = cab.closest('.fluxo-sub');
    const corpo = alvo.querySelector('.fluxo-sub-corpo');
    const abre = corpo.hidden;
    frente.querySelectorAll('.fluxo-sub-corpo').forEach(c => { c.hidden = true; });
    frente.querySelectorAll('[data-fluxo-sub]').forEach(c => { c.setAttribute('aria-expanded', 'false'); c.querySelector('.grupo-seta').textContent = '▸'; });
    if (abre) { corpo.hidden = false; cab.setAttribute('aria-expanded', 'true'); cab.querySelector('.grupo-seta').textContent = '▾'; }
  }));
  cont.querySelectorAll('[data-copiar]').forEach(b => b.addEventListener('click', async () => {
    const [fi, ci] = b.dataset.copiar.split('-').map(Number);
    const texto = FLUXOS[fi].copias[ci].texto;
    try { await navigator.clipboard.writeText(texto); toast('Texto copiado — é só colar na conversa.'); }
    catch (e) { toast('Não consegui copiar automaticamente neste aparelho.'); }
  }));
}
function abrirFluxos() {
  pintarFluxos();
  $('#view-painel').hidden = true; $('#view-editor').hidden = true;
  $('#view-fluxos').hidden = false;
  window.scrollTo(0, 0);
}
$('#btn-fluxos')?.addEventListener('click', abrirFluxos);
$('#btn-voltar-fluxos')?.addEventListener('click', () => { $('#view-fluxos').hidden = true; renderPainel(); });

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
    </div>
    <p style="margin:1.1rem 0 .5rem"><strong>Sobre o Studio</strong></p>
    <small class="dica" id="cfg-intermediario" style="display:block">${escHTML(textoIntermediario())}</small>`);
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
  'marco': () => ({ ano: '', titulo: '', texto: [], foto: { src: '', alt: '' } }),
  'marcador': () => ({ periodo: '', texto: '' }),
  'ato': () => ({ rotulo: '', titulo: '', textos: [[]], foto: { src: '', alt: '' } }),
  'painel': () => ({ periodo: '', titulo: '', texto: [], botao: { rotulo: '', href: '' }, foto: { src: '', alt: '' } }),
  'capitulo': () => ({ periodo: '', titulo: '', texto: [], foto: { src: '', alt: '' } }),
  'botao-link': () => ({ rotulo: '', via: '', href: '', destaque: false, iconeSVG: '' }),
  'faq-item': () => ({ p: '', r: '', r2: '' }),
  'pacote': () => ({ qtd: '', total: '', porSessao: '' }),
  'plano': () => ({ nome: '', valor: '', detalhe: '' }),
  'passo': () => ({ num: '', titulo: '', texto: '' }),
  'cartao': () => ({ frase: '', titulo: '', texto: '' }),
  // v28: fábricas dos cartões que ganharam o "+ Adicionar" e dos
  // tipos de bloco da galeria — cada uma com a forma EXATA que o
  // gerador lê (a do 'cartao' servia a Para quem é, mas Pilares
  // pede num e Ajuda não tem frase: forma errada na fábrica era
  // o motivo do semAdicionar).
  'pilar': () => ({ num: '', titulo: '', texto: '' }),
  'cartao-simples': () => ({ titulo: '', texto: '' }),
  'quadro-metodo': () => ({ foto: '', alt: '', href: '' }),
  'etapa-metodo': () => ({ nome: '', frase: '' }),
  'bloco-galeria': () => ({ tipo: 'galeria', rotulo: '', grupo: '', fotos: [] }),
  'bloco-justa': () => ({ tipo: 'justa', rotulo: '', grupo: '', fotos: [] }),
  'bloco-carrossel': () => ({ tipo: 'carrossel', rotulo: '', grupo: '', fotos: [] }),
  'bloco-mergulhe': () => ({ tipo: 'mergulhe', rotulo: '', grupo: '', convite: '', titulo: '', fotos: [] }),
  'bloco-manifesto': () => ({ tipo: 'manifesto', titulo: '', texto: '' }),
  'bloco-fecho': () => ({ tipo: 'fecho', titulo: '', texto: '' }),
  'bloco-hero': () => ({ tipo: 'hero', rotulo: '', grupo: '', fotos: [] }),
  'bloco-citacaoFoto': () => ({ tipo: 'citacaoFoto', frase: '', autoria: '', classe: 'foto__citacao foto__citacao--centro' }),
  'bloco-html': () => ({ tipo: 'html', html: '' }),
  'frente-equipe': () => '',
  'nota-margem': () => '',
  'filtro-indice': () => ({ valor: '', rotulo: '', ativo: false }),
  'paragrafo-rico': () => [{ tipo: 'texto', texto: '' }],
  'linha-citacao': () => [{ tipo: 'texto', texto: '' }],
  'texto-rico': () => [],
  'foto-campo': () => '',
  'foto-campanha': () => ({ src: '', alt: '' }),
  'caso': () => ({ num: '', meta: ['', '', ''], cliente: '', resumo: '', foto: '', alt: '', botao: '' }),
  'indice-item': () => ({ cat: 'artes-visuais', ano: '', nome: '', frente: '', cidade: '', foto: '', descricao: [] }),
  'foto-flutuante': () => ({ src: '', alt: '', x: 10, y: 10, w: 14, p: 0.9 }),
  'bloco-grade': () => ({ tipo: 'grade', rotulo: '', fotos: [] }),
  'menu-ancora': () => ({ rotulo: '', ancora: '' }),
  'menu-frente': () => ({ rotulo: '', caminho: '' }),
  'rede': () => ({ rotulo: '', href: '' }),
  'categoria-foto': () => ({ rotulo: '', slug: '' }),
  'paragrafo': () => '',
  // v31: a linha nova do rodapé da campanha nasce decomposta,
  // como as convertidas pela correção de abertura nº 8.
  'linha-rodape': () => ({ classe: '', segmentos: [{ tipo: 'texto', texto: '' }] })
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
  // ancora (v28): o cartão ganha data-painel-item="prefixo:i" —
  // é para ele que o clique na prévia rola o painel.
  return (itens || []).map((item, i) => `<div class="faq-item-ed"${opcoes.ancora ? ` data-painel-item="${opcoes.ancora}:${i}"` : ''}><div class="topo"><strong>${opcoes.rotulo ? opcoes.rotulo(item, i) : 'Item ' + (i + 1)}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="${caminho}" data-i="${i}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="${caminho}" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="${caminho}" data-i="${i}">Remover</button></span></div>${camposHTML(item, i, `${caminho}.${i}`)}</div>`).join('') +
    (opcoes.semAdicionar ? '' : `<button class="btn-neutro" data-jadd="${opcoes.fabrica}" data-caminho="${caminho}">+ Adicionar</button>`);
}

// ————————————————— Texto rico (v28) —————————————————
// O editor de SEGMENTOS: cada trecho do texto é um cartão com o
// seu tipo (texto, link, quebra, destaque, âncora, itálico) e os
// seus campos; subir/descer/remover por trecho e botões de
// acrescentar trecho por tipo. É o componente que substitui os
// campos de "HTML cru" das páginas dele — a forma editável do
// que js/texto-rico.js analisa e emite. Trecho 'cru' (marcação
// que o analisador não decompõe) segue editável como HTML, como
// era antes: nada perde a superfície que tinha.
const ROTULOS_SEGMENTO = { texto: 'Texto', link: 'Link', quebra: 'Quebra de linha', destaque: 'Destaque', ancora: 'Palavra com nota', italico: 'Itálico', forte: 'Negrito', cru: 'Trecho preservado' };
const FABRICA_SEGMENTO = {
  texto: () => ({ tipo: 'texto', texto: '' }),
  link: () => ({ tipo: 'link', rotulo: '', href: '', externo: false }),
  quebra: () => ({ tipo: 'quebra' }),
  destaque: () => ({ tipo: 'destaque', texto: '' }),
  ancora: () => ({ tipo: 'ancora', n: 0, texto: '' }),
  italico: () => ({ tipo: 'italico', texto: '' }),
  // v31: o <strong> do rodapé da campanha — vocabulário do
  // módulo js/rodape-campanha.js, não do texto rico.
  forte: () => ({ tipo: 'forte', texto: '' })
};
function editorTextoRico(caminho, segmentos, opcoes = {}) {
  const tipos = opcoes.tipos || ['texto', 'link', 'quebra'];
  const linhas = (segmentos || []).map((s, i) => {
    let camposSeg = '';
    if (s.tipo === 'texto') camposSeg = `<label class="campo"><span>Texto</span><textarea data-rico-campo="texto" data-rico-base="${caminho}" data-rico-i="${i}">${escHTML(s.texto)}</textarea></label>`;
    else if (s.tipo === 'link') camposSeg =
      `<label class="campo"><span>Rótulo do link</span><input type="text" data-rico-campo="rotulo" data-rico-base="${caminho}" data-rico-i="${i}" value="${escHTML(s.rotulo)}"></label>` +
      `<label class="campo"><span>Endereço (href)</span><input type="text" data-rico-campo="href" data-rico-base="${caminho}" data-rico-i="${i}" value="${escHTML(s.href)}"></label>` +
      `<label class="campo"><span>Abrir em nova aba</span><select data-rico-campo="externo" data-rico-base="${caminho}" data-rico-i="${i}"><option value="false" ${!s.externo ? 'selected' : ''}>Não — na mesma aba</option><option value="true" ${s.externo ? 'selected' : ''}>Sim — nova aba</option></select></label>`;
    else if (s.tipo === 'quebra') camposSeg = `<small class="dica" style="display:block">A frase quebra para a linha de baixo aqui — este trecho não tem texto.</small>`;
    else if (s.tipo === 'destaque') camposSeg = `<label class="campo"><span>Texto em destaque</span><input type="text" data-rico-campo="texto" data-rico-base="${caminho}" data-rico-i="${i}" value="${escHTML(s.texto)}"></label>`;
    else if (s.tipo === 'italico') camposSeg = `<label class="campo"><span>Texto em itálico</span><input type="text" data-rico-campo="texto" data-rico-base="${caminho}" data-rico-i="${i}" value="${escHTML(s.texto)}"></label>`;
    else if (s.tipo === 'forte') camposSeg = `<label class="campo"><span>Texto em negrito</span><input type="text" data-rico-campo="texto" data-rico-base="${caminho}" data-rico-i="${i}" value="${escHTML(s.texto)}"></label>`;
    else if (s.tipo === 'ancora') camposSeg =
      `<label class="campo"><span>Palavra âncora</span><input type="text" data-rico-campo="texto" data-rico-base="${caminho}" data-rico-i="${i}" value="${escHTML(s.texto)}"></label>` +
      `<label class="campo"><span>Número da nota (a nota N da margem se liga a esta palavra)</span><input type="number" data-rico-campo="n" data-rico-base="${caminho}" data-rico-i="${i}" value="${s.n ?? 0}"></label>`;
    else if (s.tipo === 'cru') camposSeg = `<label class="campo"><span>Trecho preservado (HTML como está na página)</span><textarea data-rico-campo="html" data-rico-base="${caminho}" data-rico-i="${i}">${escHTML(s.html)}</textarea></label>`;
    return `<div class="faq-item-ed"><div class="topo"><strong>${ROTULOS_SEGMENTO[s.tipo] || s.tipo} ${i + 1}</strong><span><button class="btn-neutro mini" data-rico-op="subir" data-rico-base="${caminho}" data-rico-i="${i}">↑</button> <button class="btn-neutro mini" data-rico-op="descer" data-rico-base="${caminho}" data-rico-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-rico-op="remover" data-rico-base="${caminho}" data-rico-i="${i}">Remover</button></span></div>${camposSeg}</div>`;
  }).join('');
  const botoes = tipos.filter(t => FABRICA_SEGMENTO[t]).map(t =>
    `<button class="btn-neutro" data-rico-add="${t}" data-rico-base="${caminho}">+ ${ROTULOS_SEGMENTO[t]}</button>`).join(' ');
  return linhas + `<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.5rem">${botoes}</div>`;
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
// Seletor de forma de uma foto da campanha (v32): o mesmo
// vocabulário das páginas de modelo (Arco, Circular, Reta,
// Arredondada), escrevendo foto.forma pelo caminho da foto —
// vazio grava null, que é o padrão "da página" (o gerador não
// emite sobreposição nenhuma e a página sai como sempre saiu).
// O seletor mora junto da foto (aqui e nas fotos do Espaço) e na
// aba Seus ajustes, como nas páginas de modelo a forma da foto
// principal mora nos Seus ajustes delas.
function seletorFormaFotoCampanha(caminho, rotulo, comDica) {
  const foto = lerCaminho(estado(), caminho) || {};
  const atual = foto.forma || '';
  return `<label class="campo"><span>${rotulo}</span><select data-forma-foto="${caminho}">${OPCOES_FORMA_CAMPANHA.map(([v, r]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${r}</option>`).join('')}</select>${comDica ? '<small class="dica">As mesmas formas das páginas de modelo. “Da página” mantém o desenho atual dela — na abertura, redonda no computador e arredondada no celular.</small>' : ''}</label>`;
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
    ${seletorFormaFotoCampanha(caminho, 'Forma da foto', true)}
    ${campo(caminho + '.src', rotulo + ' (endereço)')}
    ${campo(caminho + '.alt', 'Texto alternativo')}
  </div>`;
}
// Linha de posição de uma seção do meio da Início (v28): a mesma
// peça da campanha, escrevendo em conteudo.ordemSecoes — a ordem
// que o gerador da Início emite e a lista de seções lê.
function posicaoInicioHTML(id) {
  const ordem = ordemInicio(estado());
  const i = ordem.indexOf(id);
  if (i < 0) return '';
  return `<div class="posicao-secao"><span>Posição na página: <strong>${i + 1} de ${ordem.length}</strong> — a Abertura (túnel) e o Contato são fixos nas pontas.</span><span class="posicao-botoes"><button type="button" class="btn-neutro mini" data-pos-inicio="${id}:subir" ${i === 0 ? 'disabled' : ''}>↑ Subir</button> <button type="button" class="btn-neutro mini" data-pos-inicio="${id}:descer" ${i === ordem.length - 1 ? 'disabled' : ''}>↓ Descer</button></span></div>`;
}
// Linha de posição de uma seção do meio da campanha: onde ela está
// na página e os botões de subir/descer — o caminho sem arrasto da
// reordenação (o arrasto mora no trilho). Escreve em
// conteudo.ordem; o gerador e a lista de seções leem dela.
// O seletor de estilo de uma linha do rodapé da campanha (v31):
// a classe do <p> como dado da linha — as duas classes que a
// folha da página conhece, e a classe atual sempre presente como
// opção (uma classe fora da lista não some por abrir o painel).
function opcoesClasseRodape(classe) {
  const conhecidas = [['', 'Texto normal'], ['f-nome', 'Nome em destaque']];
  const extras = conhecidas.some(([v]) => v === (classe || '')) ? '' :
    `<option value="${escHTML(classe)}" selected>${escHTML(classe)} (classe atual da página)</option>`;
  return conhecidas.map(([v, r]) => `<option value="${v}" ${v === (classe || '') ? 'selected' : ''}>${r}</option>`).join('') + extras;
}
function posicaoCampanhaHTML(id) {
  const ordem = ordemCampanha(estado());
  const i = ordem.indexOf(id);
  if (i < 0) return '';
  return `<div class="posicao-secao"><span>Posição na página: <strong>${i + 1} de ${ordem.length}</strong> — a Abertura e o Convite são fixos nas pontas.</span><span class="posicao-botoes"><button type="button" class="btn-neutro mini" data-pos-campanha="${id}:subir" ${i === 0 ? 'disabled' : ''}>↑ Subir</button> <button type="button" class="btn-neutro mini" data-pos-campanha="${id}:descer" ${i === ordem.length - 1 ? 'disabled' : ''}>↓ Descer</button></span></div>`;
}
// O campo de fotos do túnel (v28): a lista que a página entrega
// ao motion/campo.js — uma linha por foto (miniatura, endereço,
// subir/descer/remover), o lote de endereços e o botão de uma
// foto por vez. A velocidade é campo irmão (conteudo.tunel.
// campo.velocidade), editada no mesmo grupo do painel.
function editorCampoFotos() {
  const campoObj = (estado().conteudo.tunel && estado().conteudo.tunel.campo) || { fotos: [], velocidade: 1 };
  const fotos = campoObj.fotos || [];
  const linhas = fotos.map((src, i) => `<div class="foto-linha">
    <img src="${escHTML(srcExibicaoCampanha(src))}" alt="">
    <div class="foto-linha-campos">
      <input type="text" data-campo="conteudo.tunel.campo.fotos.${i}" value="${escHTML(src)}" aria-label="Endereço da foto ${i + 1} do campo">
    </div>
    <span class="foto-linha-ops"><button class="btn-neutro mini" data-jop="subir" data-caminho="conteudo.tunel.campo.fotos" data-i="${i}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="conteudo.tunel.campo.fotos" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="conteudo.tunel.campo.fotos" data-i="${i}">✕</button></span>
  </div>`).join('');
  return grupo('O campo de fotos do túnel',
    `<p style="margin-bottom:.75rem">As fotos que formam o campo da abertura e a velocidade dele. A lista nasce com as fotos de hoje (${fotos.length}); a página gerada a entrega ao <strong>motion/campo.js</strong> do site. No ar, a lista e a velocidade novas valem quando o pacote do site for reconstruído — até lá o campo segue como está, com estes mesmos valores como padrão.</p>` +
    `<label class="campo"><span>Velocidade do campo (1 = a de hoje; 2 = o dobro; 0,5 = metade)</span><input type="number" step="0.1" min="0.2" max="3" data-campo="conteudo.tunel.campo.velocidade" value="${campoObj.velocidade ?? 1}"><small class="dica">Multiplica a velocidade das fotos: a travessia e o voo de chegada ficam mais curtos na mesma proporção.</small></label>` +
    linhas +
    `<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin:.5rem 0">
      <button class="btn-neutro" data-jadd="foto-campo" data-caminho="conteudo.tunel.campo.fotos">+ Adicionar uma foto</button>
      <button class="btn-neutro" data-jlote-campo>Adicionar o lote abaixo</button>
    </div>
    <label class="campo"><span>Adicionar várias fotos (um endereço por linha, como estão no site — ex.: ./fluxo/001.jpg)</span><textarea id="lote-campo" rows="3" placeholder="./trabalhos/exemplo.webp"></textarea></label>`);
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
        `<p class="meta" style="margin-bottom:.75rem">${escHTML(rotuloFormato(e.pagina.formato))} · endereço no ar: <strong>${escHTML(e.pagina.url || '')}</strong> · arquivo: ${escHTML(e.pagina.caminho)} (repositório ${escHTML(e.pagina.dono || '')}/${escHTML(e.pagina.repo || '')})${rotuloDataCriacao(e) ? '<br>' + escHTML(rotuloDataCriacao(e).longo) : ''}</p>` +
        campo('cabeca.tituloAba', 'Título da aba') +
        campo('cabeca.ogTitulo', 'Título de compartilhamento (vazio = o da aba)') +
        campo('cabeca.descricao', 'Descrição (meta)', 'textarea') +
        campo('cabeca.ogImagem', 'Imagem de compartilhamento (URL)') +
        campo('cabeca.ogUrl', 'Endereço canônico (og:url)') +
        campo('cabeca.temaCor', 'Cor do tema (theme-color)') +
        (e.pagina.formato === 'redirecionamento' ? `<small class="dica" style="display:block;margin-top:.5rem">Esta página é hoje um redirecionamento para a Psicoterapia — a frente Psicologia foi reunida a ela em 2026-12-21. Os capítulos antigos estão guardados fora do ar; aqui se editam os metadados, e o destino do redirecionamento tem seção própria no trilho.</small>` : '') +
        (e.pagina.formato === 'preservada' ? `<small class="dica" style="display:block;margin-top:.5rem">Página preservada como está no ar (experimento WebGL “Lente”): o corpo é mantido integral e só os metadados acima são editáveis.</small>` : '') +
        `<div style="margin-top:1rem">${checks}</div>`);
    }
    case 'destino':
      // Psicologia (v28): os quatro campos do redirecionamento —
      // antes não apareciam em campo nenhum e a página inteira
      // era uma caixa-preta de 0%.
      return grupo('Destino do redirecionamento',
        campo('conteudo.destino', 'Endereço de destino (para onde a página manda)') +
        campo('conteudo.canonico', 'Endereço canônico (o endereço que os buscadores guardam)') +
        campo('conteudo.tituloAba', 'Título da aba desta página (vazio = o título de Página)') +
        campo('conteudo.textoLink', 'Texto do link (o que lê quem não é redirecionado na hora)') +
        `<small class="dica" style="display:block;margin-top:.5rem">Quem abre a Psicologia é levado ao endereço de destino na hora; o link com este texto é o que resta na página para leitores e robôs.</small>`);
    case 'globais':
      return grupo('Elementos globais',
        `<p>Menu, cabeçalho, rodapé, transições entre frentes e as categorias da Fotografia vivem num documento só: editou aqui, vale para <strong>todas</strong> as suas páginas ao regenerar.</p>
         <p style="margin-top:.75rem"><button class="btn-laranja" data-abrir-globais>Editar elementos globais</button></p>
         <small class="dica" style="display:block;margin-top:.5rem">Frentes do menu hoje: ${globais.menu.frentes.map(f => escHTML(f.rotulo)).join(' · ')}. Transições: ${globais.transicoes.ativa ? 'ligadas' : 'desligadas'} (${globais.transicoes.duracaoMs} ms).</small>`);
    case 'tunel': {
      const t = c.tunel;
      return grupo('Abertura — frase e textos do túnel',
        (Array.isArray(t.frase)
          ? `<p style="margin-bottom:.25rem"><strong>Frase do túnel</strong> — montada de trechos:</p>` + editorTextoRico('conteudo.tunel.frase', t.frase, { tipos: ['texto', 'link', 'quebra', 'italico'] })
          : campo('conteudo.tunel.fraseHTML', 'Frase do túnel (aceita <em> para itálico)', 'textarea')) +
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
          { fabrica: 'caso', ancora: 'caso', rotulo: (caso, i) => 'Caso ' + (i + 1) + (caso.cliente ? ' — ' + escHTML(caso.cliente) : '') })) +
        (t.campo ? editorCampoFotos() : '');
    }
    case 'estudio': {
      // v28: a seção decomposta em campos — manifesto e bio como
      // texto rico (com as palavras-âncora das notas), retrato,
      // frentes da equipe e notas da margem. Registro no formato
      // antigo (a correção de abertura não o converteu) segue com
      // o campo de HTML de antes — a mesma superfície, sem perda.
      if (!c.estudio) {
        return grupo('Estúdio (sobre)',
          campo('conteudo.estudioHTML', 'Seção inteira (HTML preservado)', 'textarea', { dica: 'Esta seção guarda links e marcação próprios do site; é editável como HTML para a migração não perder nada. Mexa com o mesmo cuidado de um texto com links.' }));
      }
      const est = c.estudio;
      return grupo('Estúdio (sobre)',
        posicaoInicioHTML('estudio') +
        campo('conteudo.estudio.rotulo', 'Rótulo da seção') +
        `<p style="margin:.75rem 0 .25rem"><strong>Manifesto</strong> — o texto grande da seção, em trechos. As <strong>palavras com nota</strong> são as que recebem o fio da nota de mesmo número, na margem.</p>` +
        editorTextoRico('conteudo.estudio.manifesto', est.manifesto, { tipos: ['texto', 'link', 'ancora', 'italico', 'quebra'] }) +
        `<p style="margin:1rem 0 .25rem"><strong>Retrato</strong></p>` +
        fotoCampanhaHTML('conteudo.estudio.retrato', 'Retrato') +
        campo('conteudo.estudio.retrato.largura', 'Largura da foto (px no arquivo)', 'numero') +
        campo('conteudo.estudio.retrato.altura', 'Altura da foto (px no arquivo)', 'numero')) +
        grupo('Bio — os parágrafos',
          (est.paragrafos || []).map((p, i) => `<div class="faq-item-ed" data-painel-item="paragrafo:${i}"><div class="topo"><strong>Parágrafo ${i + 1}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="conteudo.estudio.paragrafos" data-i="${i}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="conteudo.estudio.paragrafos" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="conteudo.estudio.paragrafos" data-i="${i}">Remover</button></span></div>${editorTextoRico(`conteudo.estudio.paragrafos.${i}`, p, { tipos: ['texto', 'link', 'ancora', 'italico', 'quebra'] })}</div>`).join('') +
          `<button class="btn-neutro" data-jadd="paragrafo-rico" data-caminho="conteudo.estudio.paragrafos">+ Adicionar parágrafo</button>`) +
        grupo('Equipe e notas da margem',
          `<p style="margin-bottom:.25rem"><strong>Frentes da equipe</strong> — uma bolinha por frente, na ordem da lista.</p>` +
          editorLista('conteudo.estudio.equipe', est.equipe, (r, i, cam) => campo(cam, 'Rótulo da frente'),
            { fabrica: 'frente-equipe', rotulo: (r, i) => 'Frente ' + (i + 1) + (r ? ' — ' + escHTML(r) : '') }) +
          `<p style="margin:1rem 0 .25rem"><strong>Notas da margem</strong> — a nota é endereçada pelo NÚMERO dela: a nota 3 se liga à palavra-âncora 3 do texto. Mover uma nota muda a palavra a que ela se liga.</p>` +
          editorLista('conteudo.estudio.notas', est.notas, (t, i, cam) => campo(cam, 'Texto da nota ' + i),
            { fabrica: 'nota-margem', rotulo: (t, i) => 'Nota ' + i + (t ? ' — ' + escHTML(t) : '') }));
    }
    case 'metodo':
      return grupo('Como eu trabalho',
        posicaoInicioHTML('metodo') +
        `<small class="dica" style="display:block;margin-bottom:.5rem">Na página, quadros e etapas andam em pares (um quadro por etapa, na mesma ordem): ao acrescentar de um lado, acrescente do outro.</small>` +
        campo('conteudo.metodo.titulo', 'Título da seção') +
        editorLista('conteudo.metodo.quadros', c.metodo.quadros, (q, i, cam) =>
          campo(`${cam}.foto`, 'Foto do quadro (endereço)') + campo(`${cam}.alt`, 'Texto alternativo') + campo(`${cam}.href`, 'Link do quadro'),
          { fabrica: 'quadro-metodo', rotulo: (q, i) => 'Quadro ' + (i + 1) }) +
        `<p style="margin:.75rem 0 .25rem"><strong>Etapas</strong></p>` +
        editorLista('conteudo.metodo.etapas', c.metodo.etapas, (et, i, cam) =>
          campo(`${cam}.nome`, 'Nome da etapa') + campo(`${cam}.frase`, 'Frase'),
          { fabrica: 'etapa-metodo', rotulo: (et, i) => 'Etapa ' + (i + 1) }));
    case 'indice': {
      // v28: cabeçalho como dados (título + botões de filtro) e
      // descrições como texto rico. No formato antigo, os campos
      // de HTML de antes — a mesma superfície, sem perda.
      const temFiltros = Array.isArray(c.indice.filtros);
      return grupo('Índice de trabalhos',
        posicaoInicioHTML('indice') +
        (temFiltros
          ? campo('conteudo.indice.titulo', 'Título da seção') +
            `<p style="margin:.5rem 0 .25rem"><strong>Botões de filtro</strong> — o valor é a categoria que o botão mostra (o data-cat das linhas); o ativo é o que nasce apertado.</p>` +
            editorLista('conteudo.indice.filtros', c.indice.filtros, (f, i, cam) =>
              campo(`${cam}.rotulo`, 'Rótulo do botão') + campo(`${cam}.valor`, 'Categoria (data-filtro)') +
              `<label class="campo"><span>É o filtro ativo ao abrir</span><select data-campo="${cam}.ativo"><option value="false" ${!f.ativo ? 'selected' : ''}>Não</option><option value="true" ${f.ativo ? 'selected' : ''}>Sim</option></select></label>`,
              { fabrica: 'filtro-indice', rotulo: (f, i) => 'Filtro ' + (i + 1) + (f.rotulo ? ' — ' + escHTML(f.rotulo) : '') })
          : campo('conteudo.indice.cabecalhoHTML', 'Cabeçalho da seção (HTML preservado)', 'textarea', { dica: 'O cabeçalho do Índice (título e filtros) guarda marcação própria do site; é editável como HTML para a migração não perder nada.' })) +
        `<small class="dica" style="display:block;margin-bottom:.5rem">${escHTML(c.indice.notaConta || '')}</small>` +
        campo('conteudo.indice.conta.visiveis', 'Contador — visíveis (número exibido)', 'numero') +
        campo('conteudo.indice.conta.total', 'Contador — total (número exibido)', 'numero') +
        editorLista('conteudo.indice.itens', c.indice.itens, (it, i, cam) =>
          campo(`${cam}.ano`, 'Ano') + campo(`${cam}.nome`, 'Nome') +
          campo(`${cam}.frente`, 'Frente') + campo(`${cam}.cidade`, 'Cidade') +
          campo(`${cam}.cat`, 'Categoria do filtro (data-cat)') +
          campo(`${cam}.foto`, 'Miniatura (endereço, vazio = sem foto)') +
          (Array.isArray(it.descricao)
            ? `<p style="margin:.5rem 0 .25rem"><strong>Descrição</strong> — em trechos:</p>` + editorTextoRico(`${cam}.descricao`, it.descricao, { tipos: ['texto', 'link', 'quebra'] })
            : campo(`${cam}.descricaoHTML`, 'Descrição (aceita links em HTML)', 'textarea')),
          { fabrica: 'indice-item', ancora: 'indice', rotulo: (it, i) => (i + 1) + ' — ' + escHTML(it.nome || 'sem nome') }));
    }
    case 'contato': {
      // v28: a citação estruturada — linhas de texto rico, com os
      // trechos em destaque como tipo próprio. No formato antigo,
      // o campo de HTML de antes.
      const cit = c.contato.citacao;
      return grupo('Contato e rodapé',
        (cit
          ? `<p style="margin-bottom:.25rem"><strong>Citação do contato</strong> — uma linha por cartão, cada uma em trechos (o destaque é o trecho sublinhado da frase):</p>` +
            (cit.linhas || []).map((l, i) => `<div class="faq-item-ed"><div class="topo"><strong>Linha ${i + 1}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="conteudo.contato.citacao.linhas" data-i="${i}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="conteudo.contato.citacao.linhas" data-i="${i}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="conteudo.contato.citacao.linhas" data-i="${i}">Remover</button></span></div>${editorTextoRico(`conteudo.contato.citacao.linhas.${i}`, l, { tipos: ['texto', 'destaque', 'link'] })}</div>`).join('') +
            `<button class="btn-neutro" data-jadd="linha-citacao" data-caminho="conteudo.contato.citacao.linhas">+ Adicionar linha</button>`
          : campo('conteudo.contato.citacaoHTML', 'Citação do contato (HTML da figura)', 'textarea')) +
        `<p style="margin:1rem 0 .25rem"><strong>Fotos flutuantes do céu do contato</strong></p>` +
        editorLista('conteudo.contato.fotosFlutuantes', c.contato.fotosFlutuantes, (f, i, cam) =>
          campo(`${cam}.src`, 'Foto (endereço)') + campo(`${cam}.alt`, 'Texto alternativo') +
          campo(`${cam}.x`, 'Posição horizontal no céu — x (%)', 'numero') + campo(`${cam}.y`, 'Posição vertical no céu — y (%)', 'numero') +
          campo(`${cam}.w`, 'Largura (unidade do céu)', 'numero') + campo(`${cam}.p`, 'Parallax (profundidade, ex.: 0.95)', 'numero'),
          { fabrica: 'foto-flutuante', ancora: 'flutuante', rotulo: (f, i) => 'Foto ' + (i + 1) }) +
        `<small class="dica" style="display:block;margin-top:.5rem">O rodapé desta página é o global — edite em Elementos globais. A profundidade do movimento destas fotos (o parallax do céu) se ajusta em Design → Animações.</small>`);
    }
    case 'hero': {
      const h = c.hero;
      return grupo('Abertura da campanha',
        `<div class="prot-box">Página de campanha: o WhatsApp, o valor do FAQ e a tag do Ads moram na seção <strong>Campos protegidos</strong> — confira lá antes de qualquer mudança.</div>` +
        `<label class="campo"><span>Rótulo (as palavras do topo, separadas por espaço)</span><input type="text" data-palavras="conteudo.hero.rotuloPalavras" value="${escHTML((h.rotuloPalavras || []).join(' '))}"></label>` +
        campo('conteudo.hero.titulo', 'Título', 'textarea', { curto: true }) +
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
        campo('conteudo.faq.titulo', 'Título da seção', 'textarea', { curto: true }) +
        `<small class="dica" style="display:block;margin-bottom:.5rem">A resposta da pergunta 1 (o valor) vem dos Campos protegidos e não se edita aqui — é de propósito.</small>` +
        editorLista('conteudo.faq.itens', c.faq.itens, (it, i, cam) =>
          campo(`${cam}.p`, 'Pergunta') + (i === 0
            ? `<label class="campo"><span>Resposta (linha maior)</span><input type="text" value="${escHTML(c.protegido.valorFaq)}" disabled></label><label class="campo"><span>Complemento (linha menor)</span><input type="text" value="${escHTML(c.protegido.valorFaqComplemento)}" disabled></label>`
            : campo(`${cam}.r`, 'Resposta (linha maior)') + campo(`${cam}.r2`, 'Complemento (linha menor)')),
          { fabrica: 'faq-item', ancora: 'camp-faq', rotulo: (it, i) => 'Pergunta ' + (i + 1) }));
    case 'valor':
      return grupo('Pacotes e valor',
        posicaoCampanhaHTML('valor') +
        campo('conteudo.valor.nota', 'Nota acima do título (linha pequena)') +
        campo('conteudo.valor.titulo', 'Título da seção', 'textarea', { curto: true }) +
        campo('conteudo.valor.numero', 'Número em destaque (o valor “solto”)') +
        campo('conteudo.valor.intro', 'Texto de introdução', 'textarea') +
        editorLista('conteudo.valor.pacotes', c.valor.pacotes, (p, i, cam) =>
          campo(`${cam}.qtd`, 'Quantidade (ex.: 5 sessões)') + campo(`${cam}.total`, 'Total do pacote') + campo(`${cam}.porSessao`, 'Valor por sessão'),
          { fabrica: 'pacote', ancora: 'camp-pacotes', rotulo: (p, i) => 'Pacote ' + (i + 1) }) +
        campo('conteudo.valor.notaFinal', 'Nota final (sob os pacotes)', 'textarea'));
    // Campanha por seção (v23): até a v22, o meio inteiro da
    // página morava num caso só ('secoes') — a prévia não tinha
    // como apontar o controle certo. Agora cada seção do meio tem
    // o seu caso, na mesma ordem em que secoesDaPagina a lista
    // (a ordem do estado), e abre com a linha de posição dela.
    case 'paraQuem':
      return grupo('Para quem é',
        posicaoCampanhaHTML('paraQuem') +
        campo('conteudo.paraQuem.titulo', 'Título da seção', 'textarea', { curto: true }) + campo('conteudo.paraQuem.intro', 'Introdução', 'textarea') +
        editorLista('conteudo.paraQuem.cartoes', c.paraQuem.cartoes, (it, i, cam) =>
          campo(`${cam}.frase`, 'Frase de abertura') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'cartao', ancora: 'camp-paraQuem', rotulo: (it, i) => 'Cartão ' + (i + 1) }) +
        campo('conteudo.paraQuem.notaFinal', 'Nota final da seção', 'textarea'));
    case 'citacao':
      return grupo('Citação',
        posicaoCampanhaHTML('citacao') +
        `<span style="display:block;font-size:.8rem;color:var(--suave);margin-bottom:.35rem">Frase (uma linha por campo — as linhas saem lado a lado na página)</span>` +
        editorLista('conteudo.citacao.linhas', c.citacao.linhas, (l, i, cam) =>
          campo(cam, 'Linha ' + (i + 1)),
          { fabrica: 'paragrafo', ancora: 'camp-citacao', rotulo: (l, i) => 'Linha ' + (i + 1) }) +
        campo('conteudo.citacao.autoria', 'Autoria'));
    case 'comoFunciona':
      return grupo('Como funciona',
        posicaoCampanhaHTML('comoFunciona') +
        campo('conteudo.comoFunciona.titulo', 'Título da seção', 'textarea', { curto: true }) +
        editorLista('conteudo.comoFunciona.passos', c.comoFunciona.passos, (p, i, cam) =>
          campo(`${cam}.num`, 'Número') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'passo', ancora: 'camp-comoFunciona', rotulo: (p, i) => 'Passo ' + (i + 1) }));
    case 'psicanalise':
      return grupo('Psicanálise',
        posicaoCampanhaHTML('psicanalise') +
        campo('conteudo.psicanalise.titulo', 'Título da seção', 'textarea', { curto: true }) + campo('conteudo.psicanalise.texto', 'Texto', 'textarea'));
    case 'pilares':
      return grupo('Pilares',
        posicaoCampanhaHTML('pilares') +
        campo('conteudo.pilares.titulo', 'Título da seção', 'textarea', { curto: true }) +
        editorLista('conteudo.pilares.itens', c.pilares.itens, (it, i, cam) =>
          campo(`${cam}.num`, 'Numeral') + campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'pilar', ancora: 'camp-pilares', rotulo: (it, i) => 'Pilar ' + (i + 1) }));
    case 'espaco':
      return grupo('O espaço',
        posicaoCampanhaHTML('espaco') +
        campo('conteudo.espaco.titulo', 'Título da seção', 'textarea', { curto: true }) + campo('conteudo.espaco.texto', 'Texto', 'textarea') +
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
          seletorFormaFotoCampanha(cam, 'Forma da foto') +
          campo(`${cam}.src`, 'Endereço da foto') + campo(`${cam}.alt`, 'Texto alternativo'),
          { fabrica: 'foto-campanha', rotulo: (f, i) => 'Foto ' + (i + 1) }) +
        campo('conteudo.espaco.endereco', 'Linha do endereço'));
    case 'sobre':
      return grupo('Sobre',
        posicaoCampanhaHTML('sobre') +
        campo('conteudo.sobre.titulo', 'Título da seção', 'textarea', { curto: true }) +
        editorLista('conteudo.sobre.paragrafos', c.sobre.paragrafos, (p, i, cam) =>
          campo(cam, 'Parágrafo ' + (i + 1), 'textarea'),
          { fabrica: 'paragrafo', ancora: 'camp-sobre', rotulo: (p, i) => 'Parágrafo ' + (i + 1) }) +
        campo('conteudo.sobre.botao', 'Texto do botão') +
        fotoCampanhaHTML('conteudo.sobre.foto', 'Foto'));
    case 'ajuda':
      return grupo('Ajuda',
        posicaoCampanhaHTML('ajuda') +
        campo('conteudo.ajuda.titulo', 'Título da seção', 'textarea', { curto: true }) +
        editorLista('conteudo.ajuda.cartoes', c.ajuda.cartoes, (it, i, cam) =>
          campo(`${cam}.titulo`, 'Título') + campo(`${cam}.texto`, 'Texto', 'textarea'),
          { fabrica: 'cartao-simples', ancora: 'camp-ajuda', rotulo: (it, i) => 'Cartão ' + (i + 1) }));
    case 'convite':
      return grupo('Convite e rodapé próprio',
          campo('conteudo.convite.titulo', 'Título do convite', 'textarea', { curto: true }) +
          campo('conteudo.convite.botao', 'Texto do botão do convite') +
          `<span style="display:block;font-size:.8rem;color:var(--suave);margin:.5rem 0 .35rem">Rodapé da campanha (esta página tem rodapé próprio, não usa o global). Desde a v31, cada linha é editada por trechos — texto, negrito, link e quebra — com o estilo da linha no seletor do cartão; a linha que o Studio não decompõe segue em HTML, como era.</span>` +
          editorLista('conteudo.rodapeLinhasHTML', c.rodapeLinhasHTML, (l, i, cam) =>
            (l && typeof l === 'object' && Array.isArray(l.segmentos))
              ? `<label class="campo"><span>Estilo da linha</span><select data-rodape-classe="${i}">${opcoesClasseRodape(l.classe)}</select></label>` +
                editorTextoRico(`${cam}.segmentos`, l.segmentos, { tipos: ['texto', 'forte', 'link', 'quebra'] })
              : campo(cam, 'Linha ' + (i + 1) + ' (HTML)', 'textarea'),
            { fabrica: 'linha-rodape', rotulo: (l, i) => 'Linha ' + (i + 1) }) +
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
            campoClasseCSS(`${cam}.classe`, 'Posição da citação (classe do CSS do site)', [['foto__citacao foto__citacao--esq', 'À esquerda'], ['foto__citacao foto__citacao--centro', 'Ao centro']]);
        } else if (b.tipo === 'html') {
          corpo = campo(`${cam}.html`, 'Trecho (HTML preservado)', 'textarea');
        } else if (b.tipo === 'mergulhe') {
          corpo = comuns + campo(`${cam}.convite`, 'Convite') + campo(`${cam}.titulo`, 'Título (a frase grande)') + editorFotosBloco(bi, b, c.blocos);
        } else if (b.tipo === 'carrossel') {
          corpo = comuns + editorFotosBloco(bi, b, c.blocos);
        } else if (b.tipo === 'grade') {
          corpo = comuns +
            campoClasseCSS(`${cam}.colunas`, 'Colunas da grade (classe do CSS do site)', [['', 'Sem classe de colunas'], ['3', '3 colunas'], ['4', '4 colunas'], ['6', '6 colunas'], ['7', '7 colunas']]) +
            campoClasseCSS(`${cam}.proporcao`, 'Proporção das células (classe do CSS do site)', [['', 'Livre — sem proporção fixa'], ['c23', 'c23 — retrato alto'], ['c32', 'c32 — retrato'], ['c45', 'c45 — quase quadrado'], ['moda', 'moda — a grade da página Moda']]) +
            campoClasseCSS(`${cam}.recorte`, 'Recorte das células (classe do CSS do site — a Moda usa c23)', [['', 'Sem recorte'], ['c23', 'c23 — retrato alto'], ['c32', 'c32 — retrato'], ['c45', 'c45 — quase quadrado']]) +
            editorFotosBloco(bi, b, c.blocos);
        } else if (b.tipo === 'justa') {
          corpo = comuns +
            `<label class="campo"><span>Fileiras do par justo (tamanhos separados por +, ex.: 3 + 5 — vazio = uma fileira só)</span><input type="text" data-jfileiras="${bi}" value="${escHTML((b.fileiras || []).join(' + '))}" placeholder="3 + 5"></label>` +
            editorFotosBloco(bi, b, c.blocos);
        } else {
          corpo = comuns + editorFotosBloco(bi, b, c.blocos);
        }
        return `<div class="faq-item-ed" data-painel-item="bloco:${bi}"><div class="topo"><strong>${bi + 1} · ${ROTULOS_BLOCO[b.tipo] || b.tipo}${b.rotulo ? ' — ' + escHTML(b.rotulo) : ''}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="conteudo.blocos" data-i="${bi}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="conteudo.blocos" data-i="${bi}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="conteudo.blocos" data-i="${bi}">Remover</button></span></div>${corpo}</div>`;
      }).join('');
      return grupoEstruturaJonas() + grupo('Galeria — blocos e fotos',
        campo('conteudo.titulo', 'Título da página') +
        blocosHTML +
        `<label class="campo"><span>Tipo do novo bloco</span><select id="novo-bloco-tipo">${Object.entries(ROTULOS_BLOCO).map(([tipo, rot]) => `<option value="${tipo}" ${tipo === 'grade' ? 'selected' : ''}>${rot}</option>`).join('')}</select></label>
         <button class="btn-neutro" data-jadd-tipo>+ Adicionar bloco deste tipo</button>
         <small class="dica" style="display:block;margin-top:.5rem">O bloco novo nasce vazio, no fim da página — fotos e textos se preenchem no cartão dele. Gestão em lote: cole vários endereços de foto de uma vez em qualquer bloco. Reordenar é pelos botões ↑ ↓ de cada foto e de cada bloco, ou clicando na prévia.</small>`);
    }
    case 'marcos':
      return grupo('Linha do tempo',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        campo('conteudo.parametros.ordem', 'Ordem dos marcos', 'select', { valores: [['crescente', 'Cronológica — do mais antigo ao mais recente'], ['decrescente', 'Inversa — do mais recente ao mais antigo']] }) +
        editorLista('conteudo.marcos', c.marcos, (m, i, cam) =>
          campo(`${cam}.ano`, 'Ano/período') + campo(`${cam}.titulo`, 'Título') +
          (Array.isArray(m.texto)
            ? `<p style="margin:.5rem 0 .25rem"><strong>Texto</strong> — em trechos:</p>` + editorTextoRico(`${cam}.texto`, m.texto, { tipos: ['texto', 'link', 'quebra', 'italico'] })
            : campo(`${cam}.textoHTML`, 'Texto (aceita links em HTML)', 'textarea')) +
          campo(`${cam}.foto.src`, 'Foto (endereço)') + campo(`${cam}.foto.alt`, 'Foto (texto alternativo)'),
          { fabrica: 'marco', ancora: 'marco', rotulo: (m, i) => escHTML(m.ano || 'Marco ' + (i + 1)) }));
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
          (Array.isArray(a.textos)
            ? (a.textos || []).map((t, ti) => `<div class="faq-item-ed"><div class="topo"><strong>Texto ${ti + 1}</strong><span><button class="btn-neutro mini" data-jop="subir" data-caminho="${cam}.textos" data-i="${ti}">↑</button> <button class="btn-neutro mini" data-jop="descer" data-caminho="${cam}.textos" data-i="${ti}">↓</button> <button class="btn-neutro mini perigo" data-jop="remover" data-caminho="${cam}.textos" data-i="${ti}">Remover</button></span></div>${editorTextoRico(`${cam}.textos.${ti}`, t, { tipos: ['texto', 'link', 'quebra', 'italico'] })}</div>`).join('') +
              `<button class="btn-neutro" data-jadd="texto-rico" data-caminho="${cam}.textos">+ Adicionar texto</button>`
            : (a.textosHTML || []).map((t, ti) => campo(`${cam}.textosHTML.${ti}`, 'Texto ' + (ti + 1) + ' (HTML)', 'textarea')).join('') +
              `<button class="btn-neutro" data-jadd="paragrafo" data-caminho="${cam}.textosHTML">+ Adicionar texto</button>`) +
          campo(`${cam}.foto.src`, 'Foto principal (endereço)') + campo(`${cam}.foto.alt`, 'Foto principal (texto alternativo)'),
          { fabrica: 'ato', ancora: 'ato', rotulo: (a, i) => escHTML(a.rotulo || 'Ato ' + (i + 1)), semAdicionar: true }));
    case 'paineis':
      return grupo('Os três painéis',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        editorLista('conteudo.paineis', c.paineis, (p, i, cam) =>
          campo(`${cam}.periodo`, 'Período') + campo(`${cam}.titulo`, 'Título') +
          (Array.isArray(p.texto)
            ? `<p style="margin:.5rem 0 .25rem"><strong>Texto</strong> — em trechos:</p>` + editorTextoRico(`${cam}.texto`, p.texto, { tipos: ['texto', 'link', 'quebra', 'italico'] })
            : campo(`${cam}.textoHTML`, 'Texto (HTML)', 'textarea')) +
          campo(`${cam}.botao.rotulo`, 'Botão — rótulo') + campo(`${cam}.botao.href`, 'Botão — endereço') +
          campo(`${cam}.foto.src`, 'Foto (endereço)') + campo(`${cam}.foto.alt`, 'Foto (texto alternativo)'),
          { fabrica: 'painel', ancora: 'painel', rotulo: (p, i) => escHTML(p.titulo || 'Painel ' + (i + 1)), semAdicionar: true }));
    case 'capitulos':
      return grupo('Capítulos',
        campo('conteudo.titulo', 'Título da página') +
        campo('conteudo.intro', 'Introdução', 'textarea') +
        campo('conteudo.destino', 'Destino (endereço da newsletter)') +
        editorLista('conteudo.capitulos', c.capitulos, (cp, i, cam) =>
          campo(`${cam}.periodo`, 'Período') + campo(`${cam}.titulo`, 'Título') +
          (Array.isArray(cp.texto)
            ? `<p style="margin:.5rem 0 .25rem"><strong>Texto</strong> — em trechos:</p>` + editorTextoRico(`${cam}.texto`, cp.texto, { tipos: ['texto', 'link', 'quebra', 'italico'] })
            : campo(`${cam}.textoHTML`, 'Texto (HTML)', 'textarea')) +
          campo(`${cam}.foto.src`, 'Foto (endereço)') + campo(`${cam}.foto.alt`, 'Foto (texto alternativo)'),
          { fabrica: 'capitulo', ancora: 'capitulo', rotulo: (cp, i) => escHTML(cp.titulo || 'Capítulo ' + (i + 1)) }));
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
          { fabrica: 'botao-link', ancora: 'botao', rotulo: (b, i) => escHTML(b.rotulo || 'Botão ' + (i + 1)) }));
  }
  return '';
}

// Cores da campanha (v28): as variáveis do bloco :root do CSS
// embutido da página viram campos de cor — escolher uma cor
// reescreve só o valor dela na folha (js/cores-campanha.js); o
// resto do CSS segue cru em Conteúdo → Convite → Bastidores.
function grupoCoresCampanha() {
  const vars = variaveisDoCSS((estado().conteudo || {}).cssInline || '');
  if (!vars.length) return '';
  const linhas = vars.map(v => {
    const hex = /^#[0-9a-f]{6}$/i.test(v.valor);
    return `<div style="display:flex;gap:.5rem;align-items:flex-end;flex-wrap:wrap;margin-bottom:.5rem">
      ${hex ? `<input type="color" data-cor-campo="${v.nome}" value="${v.valor}" aria-label="Cor de ${v.nome}" style="width:52px;height:40px;padding:2px;background:var(--superficie2);border:1px solid var(--linha);border-radius:8px">` : ''}
      <label class="campo" style="flex:1;min-width:180px;margin:0"><span>${v.nome}</span><input type="text" data-cor-campo="${v.nome}" value="${escHTML(v.valor)}"></label>
    </div>`;
  }).join('');
  return grupo('Cores da página',
    `<p style="margin-bottom:.75rem">As cores desta página são as variáveis do CSS dela — mudou aqui, a prévia e a publicação mudam juntas. O restante da folha de estilo segue em Conteúdo → Convite e rodapé → Bastidores.</p>` + linhas);
}
function htmlDesignJonas() {
  return grupo('Design das suas páginas',
    `<p>O visual das páginas do jonasaraujo.com mora no CSS do próprio site (pacotes em assets/), não nos modelos de cliente. O que é global e editável aqui são os <strong>elementos globais</strong> e as <strong>transições entre frentes</strong>.</p>
     <p style="margin-top:.75rem"><button class="btn-laranja" data-abrir-globais>Editar elementos globais</button></p>
     <small class="dica" style="display:block;margin-top:.5rem">Transições: ${globais.transicoes.ativa ? 'ligadas' : 'desligadas'} · ${globais.transicoes.duracaoMs} ms. O parâmetro fica guardado e emitido nas páginas geradas; o efeito de entrada atual mora no CSS de cada página (divergência conhecida da migração, registrada no Inventário).</small>`)
    + (estado().pagina.formato === 'campanha' ? grupoEstruturaCampanha() + grupoCoresCampanha() : '')
    + grupoAnimacoesJonas();
}
// Grupo Estrutura da campanha (v31): a ordem das seções do meio
// na aba Design, como nas páginas de modelo — a mesma ordem que
// o arrasto da prévia e a linha de posição de cada seção mexem
// (um estado só: conteudo.ordem; os botões são os data-pos-campanha
// de sempre, fiados em ligarEventosJonas).
function grupoEstruturaCampanha() {
  const e = estado();
  const ordem = ordemCampanha(e);
  const nomes = Object.fromEntries(secoesDaPagina(e).map(s => [s.id, s.nome]));
  const linhas = ordem.map((id, i) => `<div class="posicao-secao"><span><strong>${i + 1}.</strong> ${escHTML(nomes[id] || id)}</span><span class="posicao-botoes"><button type="button" class="btn-neutro mini" data-pos-campanha="${id}:subir" ${i === 0 ? 'disabled' : ''}>↑ Subir</button> <button type="button" class="btn-neutro mini" data-pos-campanha="${id}:descer" ${i === ordem.length - 1 ? 'disabled' : ''}>↓ Descer</button></span></div>`).join('');
  return grupo('Estrutura — ordem das seções', linhas +
    `<small class="dica" style="display:block;margin-top:.5rem">A Abertura e o Convite são as pontas fixas da página. A ordem também muda arrastando as seções direto na prévia, ou pela linha de posição no topo de cada seção em Conteúdo.</small>`);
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
      <p><strong>O túnel da abertura</strong> (o campo de fotos por onde a página abre) é animado pelo código do próprio site — o módulo <strong>motion/campo.js</strong>, compilado no pacote da página. Desde a v28, <strong>as fotos do campo e a velocidade dele são do estado</strong>: editam-se em Conteúdo → Abertura — Túnel e frentes, no grupo “O campo de fotos do túnel”, e a página gerada os entrega ao módulo. No ar, eles valem quando o pacote do site for reconstruído com a configuração nova — até lá, o campo segue com as fotos e a velocidade de hoje, que são os padrões da lista. O restante da coreografia (o voo de chegada, o ritmo de nascimento, os tamanhos) segue cravado no código do site: mexer nele é ato separado, junto da publicação da página.</p>
      <label class="campo"><span>Parallax do céu de fotos (Contato) — multiplicador da profundidade</span><input type="number" step="0.05" min="0" max="2" data-campo="conteudo.contato.parallax" value="${par ?? ''}"><small class="dica">Este é parâmetro de verdade: escala a profundidade (o --p) de cada foto flutuante do Contato e a prévia muda na hora. 1 = como está no ar; 0 = fotos paradas; 2 = o dobro do deslocamento. Vazio = como está no ar. A profundidade de cada foto, uma a uma, se edita em Conteúdo → Contato e rodapé.</small></label>
      <p class="dica" style="margin-top:.5rem">Efeito do sistema do visitante: quem abre a página com “reduzir movimento” ligado no aparelho vê a página já formada, sem a abertura animada. É o sistema de quem visita que decide — não é parâmetro da página.</p>`);
  }
  if (formato === 'campanha') {
    const ligada = estado().conteudo.animacaoEntrada !== false;
    return grupo('Animações', `
      <label class="campo" style="display:flex;gap:.5rem;align-items:flex-start"><input type="checkbox" data-campanha-animacao ${ligada ? 'checked' : ''} style="margin-top:.2rem"><span><strong>Animação de entrada ligada</strong><br><small class="dica">Os blocos surgem escalonados ao rolar (as classes revelar). Desligar emite na página a folha de anulação que o próprio CSS dela usa para quem pede “reduzir movimento” no aparelho: a página nasce formada, sem transição. Os tempos da animação ligada seguem cravados no CSS da página (Bastidores) — parâmetro de tempo não existe no estado e este painel não finge um.</small></span></label>
      <p class="dica" style="margin-top:.5rem">Efeito do sistema do visitante: quem abre a página com “reduzir movimento” ligado vê a página formada de qualquer jeito — é o sistema de quem visita que decide.</p>`);
  }
  if (formato === 'preservada' || formato === 'redirecionamento' || formato === 'servico') {
    return grupo('Animações', `
      <p>Esta página não tem animação parametrizável no estado — o que se move nela mora no CSS/JS do próprio site. Nada de animação se edita por aqui.</p>`);
  }
  return grupo('Animações', `
    <p>As animações de entrada e de passar o mouse desta página moram no CSS/JS do próprio site (os pacotes em assets/) — <strong>não há parâmetro de animação no estado desta página</strong>. O que o Studio edita aqui é o conteúdo; animação nova ou ajuste de tempo é mexer no código do site, ato separado, junto da publicação da página.</p>`);
}
function htmlAjustesJonas() {
  if (estado().pagina.formato === 'campanha') return htmlAjustesCampanha();
  return grupo('Seus ajustes',
    `<p>Os “Seus ajustes” (cores e forma livres por site) são dos modelos de cliente. Nas suas páginas, o equivalente é o CSS do próprio site — fora do alcance desta fase. Nada aqui muda a página aberta.</p>`);
}
// Seus ajustes da campanha (v32): nas páginas de modelo, esta aba
// guarda as cores e a forma livres por site. Na campanha, as cores
// moram em Design → Cores da página; a forma das fotos mora AQUI
// (e junto de cada foto, em Conteúdo) — os mesmos seletores, o
// mesmo vocabulário, o mesmo campo. O que segue fora é nomeado
// no segundo grupo, sem prometer o que não existe.
function htmlAjustesCampanha() {
  const fotosEspaco = ((estado().conteudo || {}).espaco || {}).fotos || [];
  return grupo('Forma das fotos',
    `<p style="margin-bottom:.75rem">A forma de cada foto desta página, com as mesmas opções das páginas de modelo. “Da página” mantém o desenho atual de cada uma; escolher uma forma vale para a prévia e para a publicação.</p>` +
    seletorFormaFotoCampanha('conteudo.hero.foto', 'Foto da abertura') +
    seletorFormaFotoCampanha('conteudo.sobre.foto', 'Foto da seção Sobre') +
    fotosEspaco.map((f, i) => seletorFormaFotoCampanha('conteudo.espaco.fotos.' + i, 'Foto ' + (i + 1) + ' do espaço')).join('')) +
    grupo('Seus ajustes',
      `<p>Nas páginas de modelo, esta aba também guarda as cores livres por site; nesta página, as cores moram em <strong>Design → Cores da página</strong>. O que segue fora do alcance: <strong>respiros e tipografia por aparelho</strong> — esta página não tem a camada de design dos modelos; o desenho dela é o CSS dela, e o que não virou campo segue em Conteúdo → Convite e rodapé → Bastidores.</p>`);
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
      if (el.dataset.campo.endsWith('.destaque') || el.dataset.campo.endsWith('.ativo')) v = v === 'true';
      mudou(el.dataset.campo, v);
      atualizarContador(el);
    });
  });
  // Rodapé da campanha (v31): o estilo da linha é o seletor do
  // cartão dela — uma escrita no array inteiro, pelo caminho de
  // sempre. E o liga/desliga da animação de entrada (aba Design).
  corpo.querySelectorAll('[data-rodape-classe]').forEach(sel => sel.addEventListener('change', () => {
    const linhas = [...(estado().conteudo.rodapeLinhasHTML || [])];
    const i = Number(sel.dataset.rodapeClasse);
    if (linhas[i] && typeof linhas[i] === 'object') {
      linhas[i] = { ...linhas[i], classe: sel.value };
      mudou('conteudo.rodapeLinhasHTML', linhas);
    }
  }));
  corpo.querySelectorAll('[data-campanha-animacao]').forEach(el => el.addEventListener('change', () =>
    mudou('conteudo.animacaoEntrada', el.checked)));
  // Forma das fotos da campanha (v32): o seletor escreve
  // foto.forma pelo caminho da foto — uma escrita por troca,
  // pelo caminho de sempre (mudou → Desfazer + salvar + prévia);
  // a opção vazia grava null, que é o padrão "da página".
  corpo.querySelectorAll('[data-forma-foto]').forEach(sel => sel.addEventListener('change', () =>
    mudou(sel.dataset.formaFoto + '.forma', sel.value || null)));
  // Texto rico (v28): os campos de um segmento escrevem no
  // segmento dele, dentro da lista do caminho-base — uma escrita
  // só por edição, pelo caminho de sempre (mudou → Desfazer +
  // salvar + prévia). As operações estruturais (subir, descer,
  // remover, acrescentar trecho) repintam o painel.
  corpo.querySelectorAll('[data-rico-campo]').forEach(el => {
    el.addEventListener('input', () => {
      const base = el.dataset.ricoBase, i = Number(el.dataset.ricoI), campoSeg = el.dataset.ricoCampo;
      const arr = clone(lerCaminho(estado(), base) || []);
      if (!arr[i]) return;
      let v = el.value;
      if (campoSeg === 'n') v = v === '' ? 0 : Number(v);
      if (campoSeg === 'externo') v = v === 'true';
      arr[i] = { ...arr[i], [campoSeg]: v };
      mudou(base, arr);
    });
  });
  corpo.querySelectorAll('[data-rico-op]').forEach(b => b.onclick = () => {
    const base = b.dataset.ricoBase, i = Number(b.dataset.ricoI), op = b.dataset.ricoOp;
    const arr = clone(lerCaminho(estado(), base) || []);
    if (op === 'remover') arr.splice(i, 1);
    if (op === 'subir' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    if (op === 'descer' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
    mudou(base, arr); renderPainelLateral();
  });
  corpo.querySelectorAll('[data-rico-add]').forEach(b => b.onclick = () => {
    const fab = FABRICA_SEGMENTO[b.dataset.ricoAdd]; if (!fab) return;
    const base = b.dataset.ricoBase;
    const arr = [...(lerCaminho(estado(), base) || []), fab()];
    mudou(base, arr); renderPainelLateral();
  });
  // Novo bloco da galeria do tipo escolhido (v28).
  corpo.querySelectorAll('[data-jadd-tipo]').forEach(b => b.onclick = () => {
    const sel = corpo.querySelector('#novo-bloco-tipo');
    const fab = sel && J_NOVOS['bloco-' + sel.value];
    if (!fab) return;
    const arr = [...(lerCaminho(estado(), 'conteudo.blocos') || []), fab()];
    mudou('conteudo.blocos', arr); renderPainelLateral();
    toast('Bloco de ' + (ROTULOS_BLOCO[sel.value] || sel.value) + ' criado no fim da página — preencha no cartão dele.');
  });
  // Lote de fotos do campo do túnel (v28): um endereço por linha.
  corpo.querySelectorAll('[data-jlote-campo]').forEach(b => b.onclick = () => {
    const ta = corpo.querySelector('#lote-campo');
    const linhas = (ta && ta.value || '').split('\n').map(s => s.trim()).filter(Boolean);
    if (!linhas.length) { toast('Cole ao menos um endereço de foto.'); return; }
    const arr = [...(lerCaminho(estado(), 'conteudo.tunel.campo.fotos') || []), ...linhas];
    mudou('conteudo.tunel.campo.fotos', arr); renderPainelLateral();
    toast(linhas.length + ' foto(s) adicionada(s) ao campo.');
  });
  // Posição das seções do meio da Início (v28): a mesma peça da
  // campanha, escrevendo em conteudo.ordemSecoes.
  corpo.querySelectorAll('[data-pos-inicio]').forEach(b => b.onclick = () => {
    const [id, dir] = b.dataset.posInicio.split(':');
    const ordem = ordemInicio(estado());
    const i = ordem.indexOf(id);
    const j = dir === 'subir' ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ordem.length) return;
    const nova = [...ordem];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    mudou('conteudo.ordemSecoes', nova);
    renderTrilho(); renderPainelLateral();
    toast('Seção movida para a posição ' + (j + 1) + ' da página.');
  });
  // Cores da campanha (v28): os dois campos da mesma variável (a
  // cor e o texto) se mantêm em sincronia; a escrita é na folha
  // inteira, com só o valor trocado (js/cores-campanha.js).
  corpo.querySelectorAll('[data-cor-campo]').forEach(el => {
    el.addEventListener('input', () => {
      const nome = el.dataset.corCampo;
      corpo.querySelectorAll(`[data-cor-campo="${nome}"]`).forEach(x => { if (x !== el) x.value = el.value; });
      mudou('conteudo.cssInline', aplicarVariavelCSS(estado().conteudo.cssInline || '', nome, el.value));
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
            let estadoPub = clone(e);
            estadoPub.pagina = { ...estadoPub.pagina, dono: destino.dono, repo: destino.repo, caminho: destino.caminho, url: destino.url || estadoPub.pagina.url };
            // Otimização ao publicar (v27): as fotos vão nas versões
            // de web; o HTML é REMONTADO da cópia otimizada e as
            // proteções da campanha são reconferidas nele antes de
            // qualquer envio. O rascunho guarda os originais.
            const otim = await otimizarEstadoParaPublicacao(estadoPub);
            estadoPub = otim.estado;
            const htmlPub = montarPublicacaoPagina(estadoPub, globais, { ajustesModelos: ajustesModelos.modelos }).html;
            const faltasPub = verificarProtegidosCampanha(estadoPub, htmlPub);
            if (faltasPub.length) throw new Error('as proteções da campanha não conferem no HTML otimizado: ' + faltasPub.join('; '));
            const r = await publicarPaginaJonas(estadoPub, htmlPub);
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

// (v26: o botão de Elementos globais não é mais estático — ele
// nasce a cada render dentro de Minhas páginas, com a fiação no
// próprio renderPainel.)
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
// Datas de criação originais (v35): o carimbo aditivo da
// pesquisa (js/datas-criacao.js) — por id conhecido, grava
// criadoOriginalEm + significado + fonte nas metades que ainda
// não têm, sem sobrescrever criadoEm/migradoEm nem carimbo
// existente. Idempotente: abertura seguinte não escreve nada.
// Roda na abertura E uma segunda vez, adiada: as semeaduras são
// assíncronas (fetch dos arquivos de estado) e, num aparelho
// novo, os registros podem nascer depois da primeira passada.
function carimbarDatasOriginaisSePreciso() {
  try {
    const carimbadas = carimbarDatasOriginais(carregarRegistro, salvarRegistro, new Date().toISOString());
    if (carimbadas.length) {
      console.info('Studio: datas de criação originais carimbadas —', carimbadas.map(f => f.id + ' (' + f.partes.join(' + ') + ')').join('; '));
      if (!atual) renderPainel();
    }
  } catch (e) { console.warn('Studio: o carimbo das datas de criação falhou (o programa segue sem ele):', e); }
}
carimbarDatasOriginaisSePreciso();
setTimeout(carimbarDatasOriginaisSePreciso, 2000);
sincronizarAjustesModelos();
sincronizarModelosDocumentos();
sincronizarGlobais();
renderPainel();
