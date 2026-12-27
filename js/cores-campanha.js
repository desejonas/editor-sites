// Cores da campanha — v28 (conversão de editabilidade).
// As variáveis do bloco :root do CSS embutido da Psicoterapia
// viram campos de cor no painel. O resto do CSS segue cru em
// Bastidores: só o bloco de variáveis é dado; mexer numa cor
// reescreve SÓ o valor dela dentro do bloco, byte a byte — o
// restante da folha não é tocado (provado na suíte da rodada).

// variaveisDoCSS(css) → [{ nome, valor }] do PRIMEIRO bloco
// :root { … } da folha, na ordem em que aparecem. Sem bloco,
// devolve []. (A última variável da folha viva não tem ';' —
// o valor dela vai até o fim do bloco.)
export function variaveisDoCSS(css) {
  const fonte = String(css ?? '');
  const bloco = /:root\s*\{([^}]*)\}/.exec(fonte);
  if (!bloco) return [];
  const vars = [];
  const re = /(--[a-z0-9-]+)\s*:\s*([^;]+)/gi;
  let m;
  while ((m = re.exec(bloco[1]))) vars.push({ nome: m[1], valor: m[2].trim() });
  return vars;
}

// aplicarVariavelCSS(css, nome, valor) → a folha com o valor da
// variável trocado dentro do bloco :root; todo o resto idêntico
// (inclusive o ';' quando ele existe — ele não faz parte do
// valor). Variável ou bloco ausentes: devolve a folha como está.
export function aplicarVariavelCSS(css, nome, valor) {
  const fonte = String(css ?? '');
  const bloco = /:root\s*\{([^}]*)\}/.exec(fonte);
  if (!bloco) return fonte;
  const re = new RegExp('(' + nome.replace(/-/g, '\\-') + '\\s*:\\s*)([^;]+)');
  if (!re.test(bloco[1])) return fonte;
  const novoBloco = bloco[1].replace(re, (_, antes) => antes + valor);
  return fonte.slice(0, bloco.index) + bloco[0].replace(bloco[1], novoBloco) + fonte.slice(bloco.index + bloco[0].length);
}
