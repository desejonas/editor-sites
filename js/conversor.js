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
