// Cliente do intermediário (Apps Script) — padrão do serviço (ver
// intermediario/apps-script-editor.gs). O editor fala com a web app do
// Apps Script, que guarda os segredos (token do GitHub, chave de IA) nas
// Propriedades do Script — NUNCA no código do editor nem no navegador.
//
// Sem URL configurada, o editor roda em MODO LOCAL: rascunhos no aparelho
// (localStorage), publicação = baixar index.html + estado.json gerados.
// Com URL configurada: publicação real (commit no repositório da cliente),
// sincronização de estados e o módulo opcional de IA nos textos.

const CHAVE_CFG = 'editor-sites:config';

export function lerConfig() {
  try { return JSON.parse(localStorage.getItem(CHAVE_CFG)) || {}; }
  catch (e) { return {}; }
}
export function salvarConfig(cfg) {
  localStorage.setItem(CHAVE_CFG, JSON.stringify(cfg));
}
export function intermediarioConfigurado() {
  return !!(lerConfig().url);
}

// Sessão do login do Studio (gravada pela tela de entrada, gate.js).
export function lerSessao() {
  try {
    const bruto = localStorage.getItem('studio_sessao') || sessionStorage.getItem('studio_sessao');
    const s = bruto ? JSON.parse(bruto) : null;
    return s && s.expira > Date.now() ? s : null;
  } catch (e) { return null; }
}

async function post(tipo, corpo) {
  const cfg = lerConfig();
  if (!cfg.url) throw new Error('Intermediário não configurado (modo local).');
  const ses = lerSessao();
  const r = await fetch(cfg.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita preflight no Apps Script
    body: JSON.stringify({ tipo, segredo: cfg.segredo || '', sessao: ses ? ses.t : '', ...corpo })
  });
  const j = await r.json();
  if (!j.ok) throw new Error(j.erro || 'Erro no intermediário.');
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
