// Conversor de natureza — v23. A semente do futuro menu
// "Transformar em modelo / Desvincular do modelo" (desenho da
// natureza do site, 2026-12-26): funções PURAS que levam um estado
// de site de cliente de um modelo para outro SEM tocar no conteúdo
// nem na identidade do site — só trocam a base (o preset) e
// garantem que os tokens de identidade do site moram na camada
// que a cascata do gerador lê como "design do site"
// (design.livre.* — é lá que o painel Design → Seus ajustes grava
// as cores do site; o gerador resolve livre.X || preset.X).
//
// Salvaguardas do desenho (valem aqui e no menu futuro):
// - a conversão NUNCA escreve por cima do estado de entrada:
//   devolve um objeto novo (cópia profunda); quem chama decide
//   onde gravar;
// - token que já mora na camada do site não se move nem muda;
// - o que o conversor não sabe mapear, ele NÃO inventa: fica como
//   está e a divergência é de quem confere (a prova contra a
//   página viva), nunca uma correção silenciosa.

import { estadoNovo } from './estado.js';

export const TOKENS_IDENTIDADE = ['papel', 'tinta', 'suave', 'linha', 'destaque', 'cartao'];

// Serialização canônica: JSON com as chaves ordenadas em todos os
// níveis. Dois estados com o mesmo conteúdo produzem a mesma
// cadeia, qualquer que seja a ordem em que as chaves foram
// gravadas — é a comparação das impressões digitais das
// correções de abertura (js/correcoes.js).
export function canonico(valor) {
  if (valor === null || typeof valor !== 'object') return JSON.stringify(valor);
  if (Array.isArray(valor)) return '[' + valor.map(canonico).join(',') + ']';
  const chaves = Object.keys(valor).sort();
  return '{' + chaves.map(k => JSON.stringify(k) + ':' + canonico(valor[k])).join(',') + '}';
}

export function igualCanonico(a, b) {
  return canonico(a) === canonico(b);
}

// converterParaModelo(estado, modeloId, mapa = {})
// Devolve um estado NOVO com:
// - modelo := modeloId (a base/preset passa a ser a do destino);
// - cada token de identidade garantido na camada do site
//   (design.livre): vale o que já estiver lá; faltando, entra o
//   valor de mapa[token] (a identidade conhecida do site — ex.: a
//   lida da página viva); faltando os dois, o campo fica vazio e o
//   preset do modelo destino é quem aparece (decisão de quem
//   converte, conferida na prova — nunca um valor inventado);
// - o destaque que porventura more em design.destaque (a camada
//   rápida do painel Design) é dobrado para design.livre.destaque
//   quando a camada do site está vazia, e design.destaque é limpo:
//   uma identidade, uma fonte — a cascata lê livre primeiro, e as
//   duas camadas dizendo a mesma coisa é duplicidade à espera de
//   divergir.
// Conteúdo, ficha, fotos, ordem das seções e o resto do design
// (escala, respiros, altura da foto) NÃO são tocados: são do site,
// não do modelo.
export function converterParaModelo(estado, modeloId, mapa = {}) {
  const novo = JSON.parse(JSON.stringify(estado));
  novo.modelo = modeloId;
  novo.design = novo.design || {};
  const livre = { ...(novo.design.livre || {}) };
  for (const token of TOKENS_IDENTIDADE) {
    if (!livre[token]) {
      if (token === 'destaque' && novo.design.destaque) livre[token] = novo.design.destaque;
      else if (mapa[token]) livre[token] = mapa[token];
    }
  }
  if (livre.destaque && novo.design.destaque && novo.design.destaque !== livre.destaque) {
    // Conflito real entre as camadas: a do site (livre) é a que o
    // gerador lê primeiro — é ela que fica; a outra é limpa para
    // não restar uma segunda fonte divergente.
    novo.design.destaque = null;
  } else if (livre.destaque && novo.design.destaque === livre.destaque) {
    novo.design.destaque = null;
  }
  novo.design.livre = livre;
  return novo;
}

// ————————————————— v29: o menu genérico de conversão —————————————————
// O desenho da natureza do site (2026-12-26) virando mecanismo:
// "Transformar em modelo" (usar um modelo existente / criar um
// modelo novo a partir do site) e "Desvincular do modelo"
// (congelar o HTML atual como livre). Tudo PURO, como a semente
// da v23: nenhuma função aqui escreve por cima da entrada — quem
// chama recebe um estado NOVO + o RELATÓRIO de conversão (o que
// entrou, o que não tem correspondência, nomeado um a um) e decide
// onde gravar. O publicado nunca é tocado por uma conversão: ela
// produz um RASCUNHO novo (registroComRascunhoNovo, abaixo, é a
// troca que o app aplica — o rascunho anterior entra na pilha de
// Desfazer e o retrato `publicado` fica intacto).

const clone = o => JSON.parse(JSON.stringify(o));

// Um site livre CONGELADO: a fonte da verdade é o HTML guardado
// (htmlCongelado), não uma árvore de blocos. É onde a
// desvinculação pousa — e de onde a conversão de volta parte.
export function temHtmlCongelado(e) {
  return !!(e && typeof e.htmlCongelado === 'string' && e.htmlCongelado.length);
}

// registroComRascunhoNovo(reg, novoRascunho, agoraISO)
// A troca de rascunho das conversões — a mesma semântica do
// registroRedefinido (v25): o rascunho de ANTES entra na pilha de
// Desfazer como retrato (um ⌘Z na sessão traz o que a conversão
// trocou), o rascunho vira o novo com carimbo de agora, e o
// `publicado` NÃO se toca: o site no ar segue o de antes até o
// Jonas publicar o convertido. Não muta o registro de entrada.
export function registroComRascunhoNovo(reg, novoRascunho, agoraISO) {
  if (!reg || !novoRascunho) return null;
  const historico = (reg.historico || []).slice(0, (reg.histIdx ?? -1) + 1);
  historico.push(JSON.stringify(reg.rascunho));
  const rascunho = clone(novoRascunho);
  rascunho.atualizadoEm = agoraISO;
  return { ...reg, rascunho, historico, histIdx: historico.length - 1 };
}

// desvincularDoModelo(estado, html, agoraISO)
// Congela a página como ela é AGORA: `html` é o HTML que o
// gerador de modelo produz deste estado (quem chama gera — o
// conversor não importa gerador). O estado vira livre com o HTML
// como fonte da verdade; os campos da espinha ficam GUARDADOS
// (dormentes) no estado — é o que torna a volta exata: converter
// um congelado de volta restaura os campos, sem mapear nada.
// A árvore livre, se havia, sai: congelado não tem árvore.
export function desvincularDoModelo(estado, html, agoraISO) {
  const novo = clone(estado);
  novo.formato = 'livre';
  novo.htmlCongelado = String(html || '');
  novo.congeladoDe = { modelo: estado.modelo ?? null, em: agoraISO };
  delete novo.secoesLivre;
  return novo;
}

// converterCongeladoParaModelo(estado, modeloId)
// A volta do congelado: os campos da espinha guardados na
// desvinculação são restaurados como estão (nada é mapeado nem
// inventado) e a base troca pelo modelo escolhido, pela semente
// da v23. O relatório diz a verdade: tudo entrou, porque nada se
// perdeu no congelamento.
export function converterCongeladoParaModelo(estado, modeloId) {
  const base = clone(estado);
  delete base.formato;
  delete base.htmlCongelado;
  delete base.congeladoDe;
  const novo = converterParaModelo(base, modeloId);
  return {
    estado: novo,
    relatorio: {
      tipo: 'congelado-para-modelo',
      entrou: ['Todo o conteúdo do modelo foi restaurado dos campos guardados no congelamento — nada precisou ser mapeado.'],
      fora: []
    }
  };
}

// ——— Livre (árvore) → modelo: o mapeamento ———
// A espinha dos modelos é fixa (Abertura, Para quem é, Citação,
// Como funciona, O espaço, Sobre, Perguntas, Convite); a árvore
// livre é livre. O mapeamento é conservador por desenho: só entra
// o que tem casa clara; o resto é NOMEADO no relatório, um a um —
// nunca descartado em silêncio e nunca encaixado à força. Os
// títulos das seções livres são a bússola: um título que nomeia
// uma seção da espinha abre o contexto dela; título + texto em
// sequência viram o par (título, texto) de cartões e passos.
const CONTEXTOS_TITULO = [
  [/para quem/i, 'paraQuem'],
  [/como funciona/i, 'comoFunciona'],
  [/espa[çc]o/i, 'espaco'],
  [/sobre/i, 'sobre'],
  [/perguntas|faq|d[úu]vidas/i, 'faq'],
  [/convite|primeira conversa/i, 'convite'],
  [/cita[çc][ãa]o/i, 'citacao']
];
const SLOTS_FOTO = [
  ['hero', 'a foto principal (abertura)'],
  ['espaco1', 'a primeira foto do espaço'],
  ['espaco2', 'a segunda foto do espaço'],
  ['sobre', 'a foto do Sobre']
];
const trecho = (s, n = 42) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
const hrefWhats = href => {
  const h = String(href || '').trim();
  return !h || /wa\.me|whatsapp/i.test(h);
};

export function converterLivreParaModelo(estado, modeloId) {
  const entrou = [];
  const fora = [];
  const novo = estadoNovo(modeloId);
  // Identidade e metadados do site são do SITE, não da forma:
  // viajam intactos (ficha, publicação, documentos, banco de
  // mídia, aprovação, saúde) — e o id é o mesmo: é o mesmo site,
  // com outro rascunho.
  novo.id = estado.id;
  novo.criadoEm = estado.criadoEm || novo.criadoEm;
  for (const k of ['ficha', 'publicacao', 'documentos', 'midiaBanco', 'aprovacao', 'saude']) {
    if (estado[k] != null) novo[k] = clone(estado[k]);
  }
  if (estado.design) novo.design = clone(estado.design);
  novo.design = novo.design || {};
  novo.design.ordem = ['para-quem', 'citacao', 'como-funciona', 'espaco', 'sobre', 'faq'];

  let ctx = 'abertura';
  let tituloPendente = '';
  let citacaoUsada = false;
  let fotosUsadas = 0;
  let cartoes = 0, passos = 0;
  const respiros = new Set();

  const botaoPara = (b, destino, rotuloDestino) => {
    if (destino.ja) { fora.push(`Botão “${trecho(b.texto) || 'sem texto'}” — ${rotuloDestino} já tinha um botão; ficou de fora.`); return; }
    destino.ja = true;
    destino.campo = String(b.texto || '');
    entrou.push(`Botão “${trecho(b.texto) || 'sem texto'}” entrou em ${rotuloDestino}.`);
    if (!hrefWhats(b.href)) fora.push(`O destino personalizado do botão “${trecho(b.texto) || 'sem texto'}” (${trecho(b.href, 60)}) não existe nos modelos — lá os botões apontam para o WhatsApp da ficha; ficou de fora.`);
  };
  // Os três lugares de botão da espinha: nascem desocupados (o
  // texto padrão do estado novo NÃO conta como ocupação — só um
  // bloco de botão da árvore ocupa o lugar).
  const botoes = {
    abertura: { ja: false, campo: null },
    comoFunciona: { ja: false, campo: null },
    convite: { ja: false, campo: null }
  };

  const visitar = (blocos, dentroDeConteiner) => {
    for (const b of blocos || []) {
      if (!b || !b.tipo) continue;
      if (b.tipo === 'conteiner') {
        fora.push('Um contêiner (blocos lado a lado) — a espinha dos modelos não tem contêineres; o conteúdo dele entrou em sequência.');
        visitar(b.blocos, true);
        continue;
      }
      if (b.tipo === 'titulo') {
        const texto = String(b.texto || '').trim();
        if (!texto) continue;
        const alvo = CONTEXTOS_TITULO.find(([re]) => re.test(texto));
        if (ctx === 'abertura' && !novo.abertura.titulo && !alvo) {
          novo.abertura.titulo = texto;
          entrou.push('O primeiro título entrou como o título principal da abertura.');
        } else if (alvo) {
          ctx = alvo[1];
          tituloPendente = '';
          if (ctx === 'citacao') {
            // A citação dos modelos não tem título próprio: o
            // título abre o contexto, mas ele mesmo fica de fora —
            // e o relatório diz isso, não finge que entrou.
            fora.push(`Título “${trecho(texto)}” — a citação dos modelos não tem título próprio; ficou de fora.`);
            continue;
          }
          if (ctx === 'paraQuem') novo.paraQuem.tituloSecao = texto;
          else if (ctx === 'comoFunciona') novo.comoFunciona.tituloSecao = texto;
          else if (ctx === 'espaco') novo.espaco.titulo = texto;
          else if (ctx === 'sobre') novo.sobre.titulo = texto;
          else if (ctx === 'faq') novo.faqTitulo = texto;
          else if (ctx === 'convite') novo.convite.titulo = texto;
          entrou.push(`O título “${trecho(texto)}” entrou como o título da seção ${{ paraQuem: 'Para quem é', comoFunciona: 'Como funciona', espaco: 'O espaço', sobre: 'Sobre', faq: 'Perguntas frequentes', convite: 'Convite' }[ctx]}.`);
        } else if (ctx === 'paraQuem' || ctx === 'comoFunciona') {
          tituloPendente = texto; // o texto seguinte completa o par (cartão/passo)
        } else {
          fora.push(`Título “${trecho(texto)}” — os modelos têm o título principal e os títulos das seções da espinha; este não nomeia nenhuma seção conhecida e ficou de fora.`);
        }
        continue;
      }
      if (b.tipo === 'texto') {
        const texto = String(b.texto || '').trim();
        if (!texto) continue;
        if (ctx === 'abertura') {
          if (!novo.abertura.abordagem) { novo.abertura.abordagem = texto; entrou.push('O texto da abertura entrou como a abordagem (o texto sob o título principal).'); }
          else { novo.abertura.abordagem += '\n\n' + texto; entrou.push('Um texto a mais da abertura entrou junto da abordagem.'); }
        } else if (ctx === 'paraQuem') {
          if (!novo.paraQuem.intro) { novo.paraQuem.intro = texto; entrou.push('O primeiro texto de “Para quem é” entrou como a introdução da seção.'); }
          else { novo.paraQuem.cartoes.push({ frase: '', titulo: tituloPendente, texto }); tituloPendente = ''; cartoes++; }
        } else if (ctx === 'comoFunciona') {
          novo.comoFunciona.passos.push({ titulo: tituloPendente, texto }); tituloPendente = ''; passos++;
        } else if (ctx === 'espaco') {
          novo.espaco.texto = novo.espaco.texto ? novo.espaco.texto + '\n\n' + texto : texto;
          entrou.push('Um texto entrou em “O espaço”.');
        } else if (ctx === 'sobre') {
          novo.sobre.texto = novo.sobre.texto ? novo.sobre.texto + '\n\n' + texto : texto;
          entrou.push('Um texto entrou em “Sobre”.');
        } else if (ctx === 'convite') {
          novo.convite.texto = novo.convite.texto ? novo.convite.texto + '\n\n' + texto : texto;
          entrou.push('Um texto entrou no convite final.');
        } else if (ctx === 'faq') {
          fora.push(`Texto “${trecho(texto)}” na seção de perguntas — nos modelos ela é uma lista de perguntas e respostas, e um texto solto não vira uma pergunta sem inventar a pergunta; ficou de fora.`);
        } else if (ctx === 'citacao') {
          fora.push(`Texto “${trecho(texto)}” junto da citação — a seção da citação nos modelos é só a frase e a autoria; ficou de fora.`);
        }
        continue;
      }
      if (b.tipo === 'citacao') {
        if (!citacaoUsada && String(b.frase || '').trim()) {
          novo.citacao = { frase: String(b.frase || ''), autoria: String(b.autoria || '') };
          citacaoUsada = true;
          entrou.push('A citação entrou como a citação da página.');
        } else {
          fora.push(`Citação “${trecho(b.frase)}” — os modelos têm uma citação só; ficou de fora.`);
        }
        continue;
      }
      if (b.tipo === 'imagem') {
        const f = b.foto || {};
        if (!f.src) { fora.push('Um bloco de imagem sem foto — nada para levar ao modelo; ficou de fora.'); continue; }
        if (fotosUsadas < SLOTS_FOTO.length) {
          const [slot, rotulo] = SLOTS_FOTO[fotosUsadas++];
          novo.fotos[slot] = clone(f);
          entrou.push(`Uma foto entrou como ${rotulo}.`);
        } else {
          fora.push('Uma foto a mais — os modelos têm quatro lugares de foto (abertura, duas do espaço e Sobre); ficou de fora.');
        }
        if (b.legenda && String(b.legenda).trim()) fora.push(`A legenda “${trecho(b.legenda)}” de uma foto — os modelos não mostram legenda nas fotos; ficou de fora.`);
        if (b.altura && b.altura !== 'padrao') fora.push('A altura escolhida de uma foto (diferente da padrão) — nos modelos a altura da foto principal é um ajuste do site, não de cada foto; ficou de fora.');
        continue;
      }
      if (b.tipo === 'botao') {
        if (ctx === 'abertura') botaoPara(b, botoes.abertura, 'o botão da abertura');
        else if (ctx === 'comoFunciona') botaoPara(b, botoes.comoFunciona, 'o botão do meio (Como funciona)');
        else if (ctx === 'convite') botaoPara(b, botoes.convite, 'o botão final do convite');
        else fora.push(`Botão “${trecho(b.texto) || 'sem texto'}” — nos modelos os botões moram na abertura, no meio (Como funciona) e no convite final; este estava em outra seção e ficou de fora.`);
        continue;
      }
      if (b.tipo === 'espacador') {
        fora.push('Um espaçador (respiro manual entre blocos) — nos modelos os respiros são um ajuste único do site; ficou de fora.');
        continue;
      }
      fora.push(`Um bloco do tipo “${b.tipo}” — os modelos não têm onde pôr esse tipo de bloco; ficou de fora.`);
    }
  };

  for (const s of estado.secoesLivre || []) {
    if (s && s.respiro != null) respiros.add(s.respiro);
    visitar(s && s.blocos, false);
  }
  if (tituloPendente) fora.push(`Título “${trecho(tituloPendente)}” sem um texto depois dele — cartões e passos dos modelos são pares de título e texto; ficou de fora.`);

  // Os cartões/passos que o estado novo semeia vazios saem: só
  // fica o que a árvore trouxe (a fábrica da v27 omite a seção
  // vazia na publicação, mas o painel não precisa de fantasmas).
  novo.paraQuem.cartoes = novo.paraQuem.cartoes.filter(c => c.titulo || c.texto);
  novo.comoFunciona.passos = novo.comoFunciona.passos.filter(p => p.titulo || p.texto);
  if (cartoes) entrou.push(`${cartoes} ${cartoes === 1 ? 'cartão entrou' : 'cartões entraram'} em “Para quem é”.`);
  if (passos) entrou.push(`${passos} ${passos === 1 ? 'passo entrou' : 'passos entraram'} em “Como funciona”.`);
  if (botoes.abertura.campo != null) novo.abertura.botaoHero = botoes.abertura.campo;
  if (botoes.comoFunciona.campo != null) novo.comoFunciona.botaoMeio = botoes.comoFunciona.campo;
  if (botoes.convite.campo != null) novo.convite.botaoFinal = botoes.convite.campo;

  // Respiros: um índice só no modelo. Se a árvore usava um único
  // respiro, ele vira o do site; misturados, o relatório nomeia.
  if (respiros.size === 1) {
    const r = [...respiros][0];
    if (r !== (novo.design.respiros ?? 1)) { novo.design.respiros = r; entrou.push('O respiro único das seções entrou como o respiro do site.'); }
  } else if (respiros.size > 1) {
    fora.push('As seções usavam respiros diferentes entre si — nos modelos o respiro é um só para o site; vale o padrão e os respiros por seção ficaram de fora.');
  }

  // A base troca com a identidade garantida na camada do site
  // (a semente da v23 decide os conflitos de camada).
  const convertido = converterParaModelo(novo, modeloId);
  convertido.ultimaConversao = {
    tipo: 'livre-para-modelo',
    em: new Date().toISOString(),
    modelo: modeloId,
    entrou: entrou.length,
    fora: fora.slice()
  };
  return { estado: convertido, relatorio: { tipo: 'livre-para-modelo', entrou, fora } };
}

// modeloAPartirDoSite(resolvido, nome, id)
// Monta o preset de um modelo novo a partir da identidade
// RESOLVIDA de um site (quem chama resolve a cascata — preset →
// ajustes do modelo → design do site → Seus ajustes — e passa os
// valores finais): os 6 tokens, o par tipográfico (as duas fontes
// + a URL delas), os cantos e a forma da foto. A "estrutura" de um
// site de cliente é a espinha comum a todos os modelos — o que um
// modelo guarda é a identidade visual; é isso que nasce aqui.
export function modeloAPartirDoSite(resolvido, nome, id) {
  const r = resolvido || {};
  return {
    id,
    nome: String(nome || 'Modelo novo'),
    papel: r.papel || '', tinta: r.tinta || '', suave: r.suave || '',
    linha: r.linha || '', destaque: r.destaque || '', cartao: r.cartao || '',
    fonteTitulo: r.fonteTitulo || '', fonteTexto: r.fonteTexto || '',
    fontesUrl: r.fontesUrl || '',
    cantos: r.cantos || 'curvado',
    fotoHero: r.fotoHero || 'arco',
    demo: '',
    personalizado: true
  };
}
