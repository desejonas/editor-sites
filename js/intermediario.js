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

// Publica: envia estado + HTML gerado; o intermediário faz commit dos dois
// (index.html e estado.json) no repositório da cliente, na organização
// clientes-jonasaraujo — o estado publicado fica espelhado no repo do site.
export async function publicarSite(estado, html) {
  return post('publicar', {
    repo: repoDoSite(estado),
    estado, html
  });
}

// Busca o estado publicado de um site (sincronização entre aparelhos).
export async function buscarEstadoPublicado(estado) {
  return post('estado', { repo: repoDoSite(estado) });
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

export function repoDoSite(estado) {
  const base = (estado.ficha.dominio || estado.id || 'site')
    .replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    .replace(/\.com\.br$|\.com$|\.br$/, '').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  return base || estado.id;
}
