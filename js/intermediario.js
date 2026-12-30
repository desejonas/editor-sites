// Cliente do intermediário (Apps Script) — padrão do serviço (ver
// intermediario/apps-script-editor.gs). O intermediário guarda os
// segredos de verdade (token do GitHub, chave de IA) nas Propriedades
// do Script — NUNCA no código do editor nem no navegador.
//
// A URL da web app é CONSTANTE do programa: ela não é segredo, é só o
// endereço da porta — quem protege a porta é a senha de login. Desde
// 2026-12-25 o Studio NÃO pede URL nem segredo em Configurações
// (aparelho novo = abrir e entrar com a senha; valores antigos salvos
// em 'editor-sites:config' são simplesmente ignorados). Todas as
// chamadas protegidas vão com a SESSÃO do login — o intermediário
// aceita sessão válida no lugar do segredo. Sem sessão válida, a
// chamada nem sai: quem chama mostra o pedido de login.
//
// Sem conexão, o salvamento local continua (rascunho no aparelho) e o
// Publicar avisa que precisa de conexão — não existe mais o "modo
// local" que baixava arquivos como substituto da publicação.

import { erroDeSessao } from './mensagens.js';

export const URL_INTERMEDIARIO = 'https://script.google.com/macros/s/AKfycbyZSY9BhYKeIOj-bz6k5ISWg0hJQfMnMuyefs8sBF-cKLkFgtKCvbTjFq4uJvEBIZAYVw/exec';

// Sessão do login do Studio (gravada pela tela de entrada, gate.js).
export function lerSessao() {
  try {
    const bruto = localStorage.getItem('studio_sessao') || sessionStorage.getItem('studio_sessao');
    const s = bruto ? JSON.parse(bruto) : null;
    return s && s.expira > Date.now() ? s : null;
  } catch (e) { return null; }
}

function erroTipado(tipo, message) {
  const e = new Error(message);
  e.tipo = tipo;
  return e;
}

async function post(tipo, corpo) {
  const ses = lerSessao();
  if (!ses) throw erroDeSessao();
  let r;
  try {
    r = await fetch(URL_INTERMEDIARIO, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita preflight no Apps Script
      body: JSON.stringify({ tipo, sessao: ses.t, ...corpo })
    });
  } catch (e) {
    throw erroTipado('rede', 'Sem conexão com o intermediário.');
  }
  let j;
  try { j = await r.json(); }
  catch (e) { throw erroTipado('resposta', 'O intermediário respondeu de um jeito inesperado.'); }
  if (!j.ok) {
    if (/sess[aã]o|autoriz/i.test(j.erro || '')) throw erroDeSessao();
    const e = new Error(j.erro || 'Erro no intermediário.');
    e.doIntermediario = true; // a causa já nasce em português no servidor
    throw e;
  }
  return j;
}

// O estado que vai para o repositório público da cliente é o ESPELHO
// do site — a versão assinada de um documento (Fase 3) NÃO é conteúdo
// de site: o arquivo anexado mora só no aparelho dele. Ao publicar,
// os dados do arquivo saem e ficam só os metadados (nome/tipo/tamanho
// + a marca de que o arquivo existe localmente).
export function estadoParaPublicar(estado) {
  const copia = JSON.parse(JSON.stringify(estado));
  // Rótulo do Studio (v35): o nome de exibição que o Jonas troca
  // no Painel é metadado DESTE programa — não é conteúdo do site
  // e não vai ao repositório. (A data de criação original, ao
  // contrário, é fato da página e viaja com o estado.)
  delete copia.rotuloStudio;
  if (copia.documentos) {
    for (const doc of Object.values(copia.documentos)) {
      if (doc && doc.arquivo) {
        doc.arquivo = {
          nome: doc.arquivo.nome, tipo: doc.arquivo.tipo,
          tamanho: doc.arquivo.tamanho, local: true
        };
      }
      // Histórico de envios (v30): a DATA de cada envio é metadado
      // do trabalho e pode espelhar; o DESTINATÁRIO e o ASSUNTO,
      // não — e-mail da cliente não vai ao repositório público,
      // como o e-mail da ficha nunca foi (a privacidade é a mesma).
      if (doc && Array.isArray(doc.historicoEnvios)) {
        doc.historicoEnvios = doc.historicoEnvios.map(env => ({ em: env && env.em }));
      }
    }
  }
  return copia;
}

// Publica: envia estado + HTML gerado; o intermediário faz commit dos dois
// (index.html e estado.json) no repositório da cliente, na organização
// clientes-jonasaraujo — o estado publicado fica espelhado no repo do site.
export async function publicarSite(estado, html) {
  return post('publicar', {
    repo: repoDoSite(estado),
    estado: estadoParaPublicar(estado), html
  });
}

// Busca o estado publicado de um site (sincronização entre aparelhos).
export async function buscarEstadoPublicado(estado) {
  return post('estado', { repo: repoDoSite(estado) });
}

// Repos CANDIDATOS de um site (v18, Frente 2): a reconciliação da
// v17 consultava um repo só — o derivado de publicacao.repo /
// ficha.dominio / id. Quando a publicação foi feita POR FORA do
// app (a Beatriz foi publicada chamando o intermediário direto),
// o registro local pode não ter nenhum dos três apontando para o
// repo real, e a consulta errava em silêncio para sempre. Agora a
// busca tenta, em ordem: o repo gravado; o derivado do domínio da
// ficha; o derivado do endereço de publicação; o CÓDIGO da
// aprovação (é o nome do repo no fluxo do briefing); e o nome da
// profissional sem espaços (o padrão dos repos da org:
// "Beatriz Lemos" → "beatrizlemos").
function baseRepo(texto) {
  return String(texto || '').trim().toLowerCase()
    .replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    .replace(/\.(com\.br|com|net|org\.br|org)$/, '')
    .replace(/[^a-z0-9-]/g, '');
}
function slugNome(nome) {
  return String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '');
}
export function reposCandidatos(estado) {
  const out = [];
  const push = v => { if (v && !out.includes(v)) out.push(v); };
  if (!estado) return out;
  push(estado.publicacao && estado.publicacao.repo);
  push(baseRepo(estado.ficha && estado.ficha.dominio));
  push(baseRepo(estado.publicacao && estado.publicacao.endereco));
  push(estado.aprovacao && estado.aprovacao.codigo);
  push(slugNome(estado.ficha && (estado.ficha.nomeCompleto || estado.ficha.nomeProfissional)));
  const id = String(estado.id || '');
  if (id && !id.startsWith('site-') && !id.startsWith('demo-')) push(id);
  return out;
}
// Tenta os candidatos em ordem até um devolver o estado publicado;
// devolve { repo, estado } ou null. O erro de um candidato (repo
// que não existe) não derruba a busca — é o caso esperado até
// achar o certo.
export async function buscarEstadoPublicadoCandidatos(estado) {
  for (const repo of reposCandidatos(estado)) {
    try {
      const r = await post('estado', { repo });
      if (r && r.estado) return { repo, estado: r.estado };
    } catch (e) { /* candidato errado: tenta o próximo */ }
  }
  return null;
}

// Ajustes do modelo (v13): um documento próprio no repositório de
// documentos do Studio, pela mesma máquina de commit/leitura dos
// sites. Ler devolve { documento } ou { documento: null } quando ele
// ainda não existe. Se a implantação do intermediário for anterior a
// estes tipos, a chamada volta erro — quem chama trata como "só
// local" e nada quebra.
export async function buscarAjustesModelos() {
  return post('ler-ajustes-modelos', {});
}
export async function gravarAjustesModelos(documento) {
  return post('gravar-ajustes-modelos', { documento });
}

// ————————————————— Fase 2: páginas do próprio Jonas —————————————————
// Elementos globais: um documento (globais.json) no repositório de
// documentos do Studio, pela mesma máquina dos ajustes de modelo.
// Se a implantação do intermediário ainda não conhece estes tipos,
// a chamada volta erro e quem chama segue com o que há no aparelho.
export async function buscarGlobais() {
  return post('ler-globais', {});
}
export async function gravarGlobais(documento) {
  return post('gravar-globais', { documento });
}

// Publicação de UMA página do jonasaraujo.com: o repositório dele é
// um só, com várias páginas — o intermediário commita a página no
// CAMINHO dela (ex.: psicoterapia.html) e o estado ao lado
// (psicoterapia.estado.json). DESENHO PRONTO, SEM USO ATIVO: o
// Studio só chama isto quando o Jonas mandar publicar uma página
// dele, caso a caso — nunca por rotina.
export async function publicarPaginaJonas(estado, html) {
  return post('publicar-pagina', {
    dono: estado.pagina.dono, repo: estado.pagina.repo,
    caminho: estado.pagina.caminho, estado, html
  });
}
export async function buscarPaginaEstadoJonas(estado) {
  return post('ler-pagina-estado', {
    dono: estado.pagina.dono, repo: estado.pagina.repo, caminho: estado.pagina.caminho
  });
}

// IA opcional, SÓ textos: pede uma sugestão de adaptação ao intermediário
// (a chave da IA mora lá). Devolve o texto sugerido; quem decide é o Jonas.
export async function adaptarTextoIA(texto, instrucao) {
  const j = await post('adaptar', { texto, instrucao });
  return j.sugestao;
}

// ————————————————— Fase 3: modelos de documentos —————————————————
// Os modelos-mestre dos documentos do serviço (Material Explicativo,
// Contrato, Roteiro de Entrega, Ficha para a Campanha) como documento
// próprio (modelos-documentos.json) no repositório studio-documentos
// — a mesma máquina dos ajustes de modelo e dos globais. Implantação
// antiga do intermediário = vale o local, em silêncio.
export async function buscarModelosDocumentos() {
  return post('ler-modelos-documentos', {});
}
export async function gravarModelosDocumentos(documento) {
  return post('gravar-modelos-documentos', { documento });
}

// ————————————————— Fase 3, Bloco 4: apagar site publicado —————————————————
// Apaga o REPOSITÓRIO do site da cliente na organização (o endereço
// público sai do ar). O .gs tem as travas: só a org de clientes, nunca
// o repositório de documentos do Studio nem repositórios do dono.
// Enquanto a implantação no ar não tiver o tipo 'apagar-repo', a
// interface mantém a ação DESABILITADA (ver pingIntermediario).
export async function apagarRepoSite(estado) {
  return post('apagar-repo', { repo: repoDoSite(estado) });
}

// ————————————————— Versão do intermediário —————————————————
// O Studio sabe qual versão do intermediário ele espera; a
// implantação nova responde ao tipo 'versao' com a versão dela e os
// recursos que traz. Três estados, sem alarme:
//   atualizado     → a implantação responde e é a esperada (ou maior)
//   desatualizado  → responde, mas é mais antiga que a esperada:
//                    sincronizações novas ficam em espera
//   nao-confirmado → sem sessão, sem rede, ou a implantação é tão
//                    antiga que nem o ping existe — nada quebra; o
//                    Studio só não pode afirmar a versão.
export const VERSAO_INTERMEDIARIO_ESPERADA = 6;

export async function pingIntermediario() {
  const ses = lerSessao();
  if (!ses) return { estado: 'nao-confirmado', versao: null, recursos: [] };
  let j;
  try {
    const r = await fetch(URL_INTERMEDIARIO, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ tipo: 'versao', sessao: ses.t })
    });
    j = await r.json();
  } catch (e) {
    return { estado: 'nao-confirmado', versao: null, recursos: [] };
  }
  if (!j || !j.ok || typeof j.versao !== 'number') {
    return { estado: 'nao-confirmado', versao: null, recursos: [] };
  }
  return {
    estado: j.versao >= VERSAO_INTERMEDIARIO_ESPERADA ? 'atualizado' : 'desatualizado',
    versao: j.versao,
    recursos: Array.isArray(j.recursos) ? j.recursos : []
  };
}

// Rascunhos sincronizados (v17): um documento com os rascunhos de
// todos os sites de cliente, para o Mac e o iPhone verem o MESMO
// rascunho (antes cada aparelho tinha o seu e as datas divergiam).
// Implantação antiga do intermediário não conhece os tipos: a
// chamada volta erro e o Studio segue só com o aparelho.
export async function buscarRascunhos() {
  return post('ler-rascunhos', {});
}
export async function gravarRascunhos(documento) {
  return post('gravar-rascunhos', { documento });
}

// ————————————————— Pedidos automáticos e cardápio (v20) —————————————————
// Os pedidos que o briefing encaminha (documento pedidos.json) e o
// cardápio de opções da cliente (documento opcoes-cliente.json),
// no mesmo repositório de documentos dos ajustes de modelo — a
// mesma máquina de leitura/escrita. Implantação anterior à versão
// 6 do intermediário não conhece estes tipos: a chamada volta erro
// e quem chama segue com o que há no aparelho, em silêncio.
export async function buscarPedidos() {
  return post('ler-pedidos', {});
}
export async function gravarPedidos(documento) {
  return post('gravar-pedidos', { documento });
}
export async function buscarOpcoesCliente() {
  return post('ler-opcoes-cliente', {});
}
export async function gravarOpcoesCliente(documento) {
  return post('gravar-opcoes-cliente', { documento });
}

// ————————————————— Gestão: envio de documento por e-mail (v30) —————————————————
// O envio DE VERDADE de um documento a uma cliente: o Studio manda
// o HTML do documento (o mesmo que "Ver documento" abre) e o
// intermediário (versão 7) gera o PDF dele (Apps Script: HTML →
// blob PDF) e envia da conta Google do Jonas via GmailApp, com o
// PDF anexado. Devolve { ok, enviadoEm } — quem grava o envio no
// registro do documento é o Studio, com a data que volta daqui.
// Recurso novo: implantação anterior à v7 não conhece o tipo — a
// interface só oferece o botão quando o ping traz o recurso
// 'enviar-documento' (ver podeEnviarDocumento no app.js); sem ele,
// o botão aparece desabilitado, com o motivo ao lado.
export async function enviarDocumentoEmail(envio) {
  return post('enviar-documento', {
    destinatario: envio.para,
    assunto: envio.assunto,
    corpo: envio.corpo,
    htmlDocumento: envio.htmlDocumento,
    nomeAnexo: envio.nomeAnexo
  });
}

export function repoDoSite(estado) {
  // Um repositório gravado no estado manda na derivação pelo
  // domínio: o da Raiza é 'raiza-cardoso', mas o domínio dela
  // (raizacardoso.com.br) derivaria 'raizacardoso' — errado (v17).
  if (estado.publicacao && estado.publicacao.repo) return estado.publicacao.repo;
  const base = (estado.ficha.dominio || estado.id || 'site')
    .replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    .replace(/\.com\.br$|\.com$|\.br$/, '').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  return base || estado.id;
}
