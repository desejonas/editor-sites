// Pedidos automáticos (v20) — o CARDÁPIO de opções da cliente e a
// CONVERSORA briefing → estado de cliente.
//
// A definição do Jonas (2026-12-25): os modelos seguem templates
// prontos, "personalizáveis a depender do briefing deles dentro das
// opções disponibilizadas pra eles" — o cardápio é DELE (ele liga,
// desliga e configura em Ajustes do modelo → Opções da cliente);
// a cliente escolhe dentro dele no briefing; o site se cria sozinho
// no Studio como rascunho pronto, só para ele aprovar e publicar.
// Sem IA e sem ninguém no meio do fluxo.
//
// Este módulo é PURO (sem DOM, sem rede): o cardápio padrão derivado
// dos presets, a normalização do documento guardado, os rótulos das
// escolhas e a conversora. O app (app.js) cuida de guardar/sincronizar
// e de pintar; os testes (scripts/teste-v20.mjs) provam a conversão
// campo a campo.
import { MODELOS, modeloPorId, PUBLICOS, PARADAS_BOTAO } from './presets.js';
import { estadoNovo } from './estado.js';

// ————————————————— O cardápio —————————————————
// Dimensões que a cliente pode escolher, TODAS com lastro real no
// gerador (nada decorativo):
//   destaque   → design.destaque (cor de destaque do site)
//   papel      → design.livre.papel (cor de fundo)
//   formaFoto  → design.livre.formaFoto (arco|circular|reta|arredondada)
//   cantos     → design.livre.cantos (curvado|reto)
//   botao      → design.livre.botaoFator (as paradas de PARADAS_BOTAO)
//   tipografia → design.livre.parTipografico (o par de outro modelo)
//   publicos   → abertura.publicos × abertura.publicosLivres:
//                modo 'sugeridos' (só a lista), 'livres' (só o campo
//                livre) ou 'ambos' (a lista + o campo — o de hoje)
// Nas cores, o cardápio guarda a LISTA de amostras oferecidas
// (valor + rótulo); nas demais, só o liga/desliga (as escolhas são
// conjuntos fechados do próprio gerador).

// Nomes das cores de destaque — os mesmos da prévia interativa do
// site do serviço (aria-labels de #pv-cores), para a cliente e o
// Jonas lerem a mesma palavra nos dois lugares.
export const NOMES_DESTAQUE = {
  '#b4552d': 'Terracota', '#c9a35f': 'Dourado', '#7d9b76': 'Verde',
  '#31456b': 'Azul-marinho', '#0f766e': 'Petróleo', '#0047ab': 'Cobalto',
  '#111111': 'Preto', '#3a3f45': 'Grafite'
};
export const ROTULOS_FORMA_FOTO = { arco: 'Arco', circular: 'Circular', reta: 'Retangular', arredondada: 'Arredondada' };
export const ROTULOS_CANTOS = { curvado: 'Arredondados', reto: 'Retos' };
export const MODOS_PUBLICOS = [['ambos', 'Lista sugerida + campo livre'], ['sugeridos', 'Só a lista sugerida'], ['livres', 'Só campo livre']];

// O cardápio padrão de um modelo: tudo ligado, amostras = as cores
// dos 8 presets (destaques e papéis), públicos em 'ambos'. É o que
// vale quando o documento opcoes-cliente.json ainda não existe —
// no Studio E no briefing (a página embute a mesma derivação como
// reserva; o formulário nunca fica refém de uma leitura).
export function cardapioPadrao() {
  return {
    destaque: { ativa: true, opcoes: MODELOS.map(m => ({ valor: m.destaque, rotulo: NOMES_DESTAQUE[m.destaque] || m.nome })) },
    papel: { ativa: true, opcoes: MODELOS.map(m => ({ valor: m.papel, rotulo: 'Fundo do ' + m.nome })) },
    formaFoto: { ativa: true },
    cantos: { ativa: true },
    botao: { ativa: true },
    tipografia: { ativa: true },
    publicos: { modo: 'ambos' }
  };
}

function normalizarAmostras(bruto, padrao) {
  if (!Array.isArray(bruto)) return padrao;
  const limpas = bruto
    .filter(o => o && /^#[0-9a-fA-F]{6}$/.test(String(o.valor || '')))
    .map(o => ({ valor: String(o.valor).toLowerCase(), rotulo: String(o.rotulo || o.valor) }));
  return limpas.length ? limpas : padrao;
}

// Um cardápio salvo por cima do padrão: dimensão presente e válida
// no documento manda; o resto cai no padrão. Nunca devolve dimensão
// sem lastro.
export function normalizarCardapio(bruto) {
  const padrao = cardapioPadrao();
  if (!bruto || typeof bruto !== 'object') return padrao;
  const saida = clone(padrao);
  for (const chave of ['destaque', 'papel']) {
    if (bruto[chave] && typeof bruto[chave] === 'object') {
      saida[chave] = {
        ativa: bruto[chave].ativa !== false,
        opcoes: normalizarAmostras(bruto[chave].opcoes, padrao[chave].opcoes)
      };
    }
  }
  for (const chave of ['formaFoto', 'cantos', 'botao', 'tipografia']) {
    if (bruto[chave] && typeof bruto[chave] === 'object') {
      saida[chave] = { ativa: bruto[chave].ativa !== false };
    }
  }
  if (bruto.publicos && MODOS_PUBLICOS.some(([v]) => v === bruto.publicos.modo)) {
    saida.publicos = { modo: bruto.publicos.modo };
  }
  return saida;
}

// O documento inteiro: { versao, atualizadoEm, modelos: {id: cardápio} }.
export function normalizarOpcoesCliente(doc) {
  const saida = { versao: 1, atualizadoEm: (doc && doc.atualizadoEm) || null, modelos: {} };
  for (const m of MODELOS) {
    saida.modelos[m.id] = normalizarCardapio(doc && doc.modelos ? doc.modelos[m.id] : null);
  }
  return saida;
}

export function cardapioDoModelo(doc, modeloId) {
  const normalizado = normalizarOpcoesCliente(doc);
  return normalizado.modelos[modeloPorId(modeloId).id];
}

const clone = o => JSON.parse(JSON.stringify(o));

// ————————————————— Rótulos das escolhas —————————————————
// A escolha crua (hex, 'arco', 1.15, 4) virando a frase que o Jonas
// lê no pedido e a cliente reconheceria do briefing.
export function rotuloEscolha(chave, valor, cardapio) {
  if (valor == null || valor === '') return '';
  if (chave === 'destaque' || chave === 'papel') {
    const lista = (cardapio && cardapio[chave] && cardapio[chave].opcoes) || [];
    const achada = lista.find(o => o.valor === String(valor).toLowerCase());
    if (achada) return achada.rotulo + ' (' + valor + ')';
    if (chave === 'papel') {
      const dono = MODELOS.find(m => m.papel === String(valor).toLowerCase());
      if (dono) return 'Fundo do ' + dono.nome + ' (' + valor + ')';
    }
    return (NOMES_DESTAQUE[String(valor).toLowerCase()] || '') + ' (' + valor + ')';
  }
  if (chave === 'formaFoto') return ROTULOS_FORMA_FOTO[valor] || String(valor);
  if (chave === 'cantos') return ROTULOS_CANTOS[valor] || String(valor);
  if (chave === 'botaoFator') {
    const parada = PARADAS_BOTAO.find(([v]) => Number(v) === Number(valor));
    return parada ? parada[1] : String(valor);
  }
  if (chave === 'parTipografico') return 'Tipografia do ' + modeloPorId(valor).nome;
  return String(valor);
}

// As escolhas de um pedido como linhas [rótulo, valor legível] —
// para o cartão/modal de Pedidos. Sem escolhas estruturadas (envio
// anterior à v20), devolve vazio: o pedido segue legível pelas
// respostas e pelo texto "Escolhas na prévia".
export function resumoEscolhas(pedido) {
  const esc = (pedido && pedido.escolhas) || null;
  if (!esc) return [];
  const linhas = [];
  const por = (rotulo, chave) => {
    const v = esc[chave];
    if (v != null && v !== '') linhas.push([rotulo, rotuloEscolha(chave, v, null)]);
  };
  por('Cor de destaque', 'destaque');
  por('Cor de fundo', 'papel');
  por('Forma da foto', 'formaFoto');
  por('Cantos', 'cantos');
  por('Tamanho do botão', 'botaoFator');
  por('Tipografia', 'parTipografico');
  return linhas;
}

// ————————————————— A conversora —————————————————
// respostas (os campos do formulário do briefing) + escolhas (o
// objeto estruturado da etapa de opções) → estado de cliente válido
// do modelo escolhido. PURA: quem chama passa o modelo EFETIVO
// (preset + ajustes do modelo) para a regra de ouro da conversão —
// o estado só registra DESVIOS: escolha igual ao que o modelo já
// entrega não vira sobreposição (senão uma troca futura de preset
// ficaria mascarada por um "desvio" que nunca foi desvio).
//
// O que é conteúdo do site entra; o que é privado ou do contrato
// NÃO entra (fica só no registro do pedido, no Studio): e-mail,
// observações, verba do Google, opções de domínio e adicionais.
const PACOTES_FORM = [
  [/^Só a página/, 'so-pagina'],
  [/Google Ads/, 'pagina-ads']
];
const MODALIDADES_FORM = { 'On-line': 'online', 'Presencial': 'presencial', 'Presencial e on-line': 'ambos' };

export function idModeloDoFormulario(texto) {
  const n = parseInt(String(texto || ''), 10);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : null;
}

// ——— Mescla do documento de pedidos, com lápides (v35) ———
// A mescla é por UNIÃO (o local manda nos ids que conhece) — sem
// lápide, um pedido apagado num aparelho RESSUSCITARIA na próxima
// sincronização, trazido pela cópia desatualizada de outro. O
// documento carrega `apagados: [ids]` (a lápide viaja no próprio
// documento gravado no intermediário): id com lápide não volta de
// nenhum dos lados, e as lápides dos dois lados se unem. Id de
// pedido é único (nasce do instante do briefing) e nunca é
// reusado — a lápide pode viver para sempre, sem custo prático.
export function mesclarPedidosDoc(local, remoto) {
  const lapides = new Set([
    ...((local && local.apagados) || []),
    ...((remoto && remoto.apagados) || [])
  ]);
  const porId = new Map();
  for (const p of (remoto && remoto.pedidos) || []) if (!lapides.has(p.id)) porId.set(p.id, p);
  for (const p of (local && local.pedidos) || []) if (!lapides.has(p.id)) porId.set(p.id, p); // o local manda nos ids que conhece
  return { versao: 1, atualizadoEm: new Date().toISOString(), pedidos: [...porId.values()], apagados: [...lapides] };
}

export function whatsappDoFormulario(texto, avisos) {
  const digitos = String(texto || '').replace(/\D/g, '');
  if (!digitos) { avisos.push('WhatsApp vazio no briefing — a ficha nasce sem ele.'); return ''; }
  if (digitos.length === 10 || digitos.length === 11) {
    avisos.push('WhatsApp sem o DDI — acrescentei o 55 do Brasil.');
    return '55' + digitos;
  }
  if (!digitos.startsWith('55')) avisos.push('WhatsApp com DDI diferente de 55 — mantive como veio.');
  return digitos;
}

export function duracaoDoFormulario(texto) {
  const t = String(texto || '').toLowerCase();
  const min = t.match(/(\d+)\s*min/);
  if (min) return Number(min[1]);
  if (/hora/.test(t)) { const h = t.match(/(\d+(?:[.,]5)?)/); return h ? Math.round(parseFloat(h[1].replace(',', '.')) * 60) : 60; }
  const n = parseInt(t, 10);
  return Number.isInteger(n) && n > 0 ? n : 50;
}

// Descrição de compartilhamento derivada (v27, F3): o ensaio geral
// achou os sites de briefing nascendo com meta description e
// og:description VAZIAS. A fábrica deriva o texto da abertura dela
// (título + abordagem; se curtos, a primeira frase do Sobre) — é
// texto da própria cliente, nunca copy inventada. O truncamento é
// limpo: corta no limite de palavra, sem reticência pendurada.
export function derivarDescricao(estado) {
  const limpar = s => String(s || '').replace(/\s+/g, ' ').trim();
  const a = (estado && estado.abertura) || {};
  let base = [limpar(a.titulo), limpar(a.abordagem)].filter(Boolean).join(' ');
  if (base.length < 60) {
    const sobreLimpo = limpar((estado && estado.sobre && estado.sobre.texto) || '');
    const primeiraFrase = sobreLimpo ? (sobreLimpo.split(/(?<=[.!?])\s+/)[0] || '') : '';
    if (primeiraFrase) base = base ? base + ' ' + primeiraFrase : primeiraFrase;
  }
  base = limpar(base);
  if (base.length <= 160) return base;
  const corte = base.slice(0, 160);
  const ultimoEspaco = corte.lastIndexOf(' ');
  return (ultimoEspaco > 40 ? corte.slice(0, ultimoEspaco) : corte).trim();
}

export function estadoDoPedido(pedido, modeloEfetivo) {
  const r = (pedido && pedido.respostas) || {};
  const esc = (pedido && pedido.escolhas) || (r.escolhas && typeof r.escolhas === 'object' ? r.escolhas : null);
  const avisos = [];
  let modeloId = idModeloDoFormulario(r.modelo);
  if (!modeloId) {
    modeloId = 3;
    avisos.push('A cliente não escolheu o modelo (“ainda não sei”) — montei sobre o Claro e acolhedor; troque no editor se for outro.');
  }
  const M = modeloEfetivo || modeloPorId(modeloId);
  const e = estadoNovo(modeloId);
  if (pedido && pedido.id) e.pedidoOrigem = { id: pedido.id, recebidoEm: pedido.recebidoEm || null };

  // Ficha — dados dela, como vieram do formulário.
  e.ficha.nomeCompleto = String(r.nome || '').trim();
  e.ficha.nomeProfissional = String(r.nome_profissional || '').trim();
  e.ficha.crp = String(r.crp || '').trim();
  e.ficha.whatsapp = whatsappDoFormulario(r.whatsapp, avisos);
  e.ficha.modalidade = MODALIDADES_FORM[String(r.modalidade || '')] || 'ambos';
  e.ficha.cidade = String(r.cidade || '').trim();
  e.ficha.endereco = e.ficha.cidade;
  const pacoteForm = PACOTES_FORM.find(([re]) => re.test(String(r.pacote || '')));
  if (pacoteForm) e.ficha.pacote = pacoteForm[1];
  if (String(r.dominio || '').startsWith('Sim')) {
    e.ficha.dominio = String(r.dominio_atual || '').trim().toLowerCase();
    e.publicacao.endereco = e.ficha.dominio;
  }
  const generoPrev = String(r.escolhas_na_previa || '').match(/Você é: Psicólog([ao])\b/);
  if (generoPrev) e.ficha.genero = generoPrev[1] === 'o' ? 'o' : 'a';

  // Conteúdo — os textos dela nos lugares da espinha.
  e.abertura.abordagem = String(r.abordagem || '').trim();
  const pubs = String(r.publicos || '').split(',').map(s => s.trim()).filter(Boolean);
  const sugeridos = pubs.filter(p => PUBLICOS.includes(p));
  const livres = pubs.filter(p => !PUBLICOS.includes(p));
  if (sugeridos.length) e.abertura.publicos = sugeridos;
  if (livres.length) e.abertura.publicosLivres = livres;
  if (!sugeridos.length && livres.length) e.abertura.publicos = [];
  e.abertura.valor = String(r.valor || '').replace(/[^\d.,]/g, '').trim();
  e.abertura.duracao = duracaoDoFormulario(r.duracao);
  e.abertura.pacotes = String(r.pacotes || '').trim();
  e.sobre.texto = String(r.sobre || '').trim();
  e.paraQuem.intro = String(r.sobre_atendimento || '').trim();
  e.espaco.enderecoLinha = e.ficha.cidade;
  const foto = String(r.foto || '').trim();
  if (/^https?:\/\//i.test(foto)) e.fotos.hero.src = foto;

  // Descrição de compartilhamento (v27, F3): derivada da abertura
  // dela, para o site não nascer com a descrição vazia.
  const descDerivada = derivarDescricao(e);
  if (descDerivada) e.publicacao.descricao = descDerivada;

  // Escolhas do visual — só os DESVIOS do modelo viram estado.
  if (esc) {
    if (esc.destaque && String(esc.destaque).toLowerCase() !== String(M.destaque).toLowerCase()) {
      e.design.destaque = String(esc.destaque).toLowerCase();
    }
    if (esc.papel && String(esc.papel).toLowerCase() !== String(M.papel).toLowerCase()) {
      e.design.livre.papel = String(esc.papel).toLowerCase();
    }
    if (esc.formaFoto && ROTULOS_FORMA_FOTO[esc.formaFoto] && esc.formaFoto !== M.fotoHero) {
      e.design.livre.formaFoto = esc.formaFoto;
    }
    if (esc.cantos && ROTULOS_CANTOS[esc.cantos] && esc.cantos !== M.cantos) {
      e.design.livre.cantos = esc.cantos;
    }
    if (esc.botaoFator != null && Number(esc.botaoFator) !== (M.botaoFator != null ? Number(M.botaoFator) : 1)) {
      e.design.livre.botaoFator = Number(esc.botaoFator);
    }
    if (esc.parTipografico != null && Number(esc.parTipografico) !== modeloId) {
      e.design.livre.parTipografico = Number(esc.parTipografico);
    }
  }
  return { estado: e, avisos };
}