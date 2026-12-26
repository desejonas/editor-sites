// Grupos do Painel como DADOS (v26 — rodada de organização).
//
// Até a v25, a organização do Painel era código: os grupos das
// páginas dele eram a constante GRUPOS_PAINEL e os de cliente eram
// os subgrupos por situação, fixos. Agora a árvore de grupos é um
// DOCUMENTO do programa — nasce com os grupos atuais como dados
// iniciais, e ele renomeia, cria grupo e subgrupo e move sites
// entre grupos dentro do próprio Studio, sem código. O documento
// mora no aparelho (localStorage) e sincroniza entre aparelhos
// como chave-irmã do documento de rascunhos do intermediário (a
// implantação v6 grava o documento inteiro, sem forma fixa — ver
// app.js, seção "Grupos como dados").
//
// Este módulo é PURO: nenhuma função muta o documento de entrada;
// todas devolvem um documento novo. Quem grava é o app.js.
//
// Forma do documento:
//   { versao: 1, atualizadoEm: ISO,
//     secoes: { clientes, pedidos, paginas, modelos },   // títulos renomeáveis das seções-raiz
//     grupos: [ { id, universo: 'clientes'|'paginas', nome, pai: id|null } ],
//     atribuicoes: { [siteId]: grupoId } }
//
// A ATRIBUIÇÃO explícita (ele moveu o site de grupo) manda; sem
// ela, vale a RESERVA (fallback) que o app.js calcula pela
// situação/origem do site e que aponta para os grupos-semente —
// se o grupo-semente foi excluído, a reserva devolve null e o
// site aparece em "Sem grupo".

export const SECOES_PADRAO = {
  clientes: 'Sites de cliente',
  pedidos: 'Pedidos',
  paginas: 'Minhas páginas',
  modelos: 'Modelos'
};

// Ids estáveis dos grupos-semente: a reserva (fallback) aponta
// para eles, então eles NÃO podem ser ids gerados na hora.
export const GRUPOS_SEMENTE = [
  { id: 'g-cli-publicados', universo: 'clientes', nome: 'Publicados', pai: null },
  { id: 'g-cli-edicao', universo: 'clientes', nome: 'Em edição', pai: null },
  { id: 'g-pag-principais', universo: 'paginas', nome: 'Páginas de jonasaraujo.com', pai: null },
  { id: 'g-pag-fotografia', universo: 'paginas', nome: 'Fotografia', pai: null },
  { id: 'g-pag-links', universo: 'paginas', nome: 'Links', pai: null },
  { id: 'g-pag-servico', universo: 'paginas', nome: 'Meu serviço — sites.jonasaraujo.com', pai: null },
  { id: 'g-pag-antigos', universo: 'paginas', nome: 'Endereço antigo e testes', pai: null }
];

const clone = o => JSON.parse(JSON.stringify(o));

export function gruposPadrao(agora) {
  return {
    versao: 1,
    atualizadoEm: agora || new Date().toISOString(),
    secoes: { ...SECOES_PADRAO },
    grupos: clone(GRUPOS_SEMENTE),
    atribuicoes: {}
  };
}

// Repara um documento vindo do armazenamento/sincronização:
// garante a forma, descarta grupo com universo desconhecido,
// pai pendurado vira raiz, atribuição para grupo inexistente
// some (o site volta à reserva). Nunca lança.
export function normalizarGrupos(doc, agora) {
  const base = gruposPadrao(agora);
  if (!doc || typeof doc !== 'object') return base;
  const secoes = { ...base.secoes };
  if (doc.secoes && typeof doc.secoes === 'object') {
    for (const k of Object.keys(base.secoes)) {
      if (typeof doc.secoes[k] === 'string' && doc.secoes[k].trim()) secoes[k] = doc.secoes[k];
    }
  }
  const grupos = [];
  const ids = new Set();
  if (Array.isArray(doc.grupos)) {
    for (const g of doc.grupos) {
      if (!g || typeof g.id !== 'string' || !g.id || ids.has(g.id)) continue;
      if (g.universo !== 'clientes' && g.universo !== 'paginas') continue;
      if (typeof g.nome !== 'string' || !g.nome.trim()) continue;
      ids.add(g.id);
      grupos.push({ id: g.id, universo: g.universo, nome: g.nome, pai: typeof g.pai === 'string' ? g.pai : null });
    }
  }
  for (const g of grupos) {
    if (g.pai && (g.pai === g.id || !ids.has(g.pai))) g.pai = null;
  }
  // Ciclo de pais (a → b → a) quebraria a árvore: quem fecha o
  // ciclo vira raiz.
  for (const g of grupos) {
    const vistos = new Set([g.id]);
    let p = g.pai;
    while (p) {
      if (vistos.has(p)) { g.pai = null; break; }
      vistos.add(p);
      const pai = grupos.find(x => x.id === p);
      p = pai ? pai.pai : null;
    }
  }
  const atribuicoes = {};
  if (doc.atribuicoes && typeof doc.atribuicoes === 'object') {
    for (const [site, grupo] of Object.entries(doc.atribuicoes)) {
      if (typeof grupo === 'string' && ids.has(grupo)) atribuicoes[site] = grupo;
    }
  }
  return {
    versao: 1,
    atualizadoEm: typeof doc.atualizadoEm === 'string' ? doc.atualizadoEm : base.atualizadoEm,
    secoes, grupos, atribuicoes
  };
}

export const grupoPorId = (doc, id) => (doc.grupos || []).find(g => g.id === id) || null;

// O grupo EFETIVO de um site: a atribuição explícita manda; sem
// ela, a reserva que o chamador calculou (id de grupo-semente ou
// null) — e a reserva só vale se o grupo ainda existir.
export function grupoDoSite(doc, siteId, reservaId) {
  const at = (doc.atribuicoes || {})[siteId];
  if (at && grupoPorId(doc, at)) return at;
  if (reservaId && grupoPorId(doc, reservaId)) return reservaId;
  return null;
}

// A árvore de um universo em ordem de exibição: raízes na ordem
// do documento, cada uma seguida dos filhos (recursivo), com o
// nível de indentação. Devolve [{ grupo, nivel }].
export function arvoreDoUniverso(doc, universo) {
  const lista = (doc.grupos || []).filter(g => g.universo === universo);
  const filhosDe = id => lista.filter(g => (g.pai || null) === id);
  const saida = [];
  const andar = (g, nivel) => {
    saida.push({ grupo: g, nivel });
    for (const f of filhosDe(g.id)) andar(f, nivel + 1);
  };
  for (const r of filhosDe(null)) andar(r, 0);
  return saida;
}

// Todos os descendentes de um grupo (para a exclusão saber o que
// promove a raiz e para o menu de mover não oferecer o próprio
// galho — aqui só usado na exclusão).
export function descendentesDe(doc, id) {
  const saida = [];
  const andar = gid => {
    for (const g of doc.grupos || []) {
      if (g.pai === gid) { saida.push(g.id); andar(g.id); }
    }
  };
  andar(id);
  return saida;
}

function carimbado(doc, agora) {
  const d = clone(doc);
  d.atualizadoEm = agora || new Date().toISOString();
  return d;
}

export function renomearGrupo(doc, id, nome, agora) {
  const d = carimbado(doc, agora);
  const g = grupoPorId(d, id);
  if (g && String(nome || '').trim()) g.nome = String(nome).trim();
  return d;
}

export function renomearSecao(doc, chave, nome, agora) {
  const d = carimbado(doc, agora);
  if (d.secoes && chave in d.secoes && String(nome || '').trim()) d.secoes[chave] = String(nome).trim();
  return d;
}

// Cria grupo (pai = null) ou subgrupo (pai = id de grupo do MESMO
// universo). O id vem do chamador (o app gera; o módulo não
// inventa relógio nem aleatório — testável).
export function criarGrupo(doc, { id, universo, nome, pai = null }, agora) {
  const d = carimbado(doc, agora);
  const nomeLimpo = String(nome || '').trim();
  if (!id || !nomeLimpo || grupoPorId(d, id)) return d;
  let paiOk = null;
  if (pai) {
    const p = grupoPorId(d, pai);
    if (p && p.universo === universo) paiOk = pai;
  }
  d.grupos.push({ id, universo, nome: nomeLimpo, pai: paiOk });
  return d;
}

// Excluir grupo: os filhos sobem para o pai do excluído (ou para
// a raiz), e os sites atribuídos a ele perdem a atribuição —
// voltam à reserva (situação/origem). Nada some junto.
export function excluirGrupo(doc, id, agora) {
  const d = carimbado(doc, agora);
  const alvo = grupoPorId(d, id);
  if (!alvo) return d;
  for (const g of d.grupos) if (g.pai === id) g.pai = alvo.pai || null;
  d.grupos = d.grupos.filter(g => g.id !== id);
  for (const site of Object.keys(d.atribuicoes)) {
    if (d.atribuicoes[site] === id) delete d.atribuicoes[site];
  }
  return d;
}

// Mover um site: grupoId de um grupo atribui; null remove a
// atribuição (volta à reserva).
export function moverSite(doc, siteId, grupoId, agora) {
  const d = carimbado(doc, agora);
  if (grupoId && grupoPorId(d, grupoId)) d.atribuicoes[siteId] = grupoId;
  else delete d.atribuicoes[siteId];
  return d;
}
