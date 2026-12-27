// Texto rico — v28 (conversão de editabilidade).
// Os campos de "HTML cru" das páginas do Jonas (textoHTML,
// descricaoHTML, fraseHTML, os textos dos atos…) viram SEGMENTOS:
// uma lista de trechos tipados que o painel edita campo a campo e
// o gerador emite como o MESMO HTML de antes.
//
// Tipos de segmento:
//   texto    { tipo:'texto', texto }                 — texto puro
//   link     { tipo:'link', rotulo, href, externo }  — <a href>
//   quebra   { tipo:'quebra' }                      — <br />
//   destaque { tipo:'destaque', texto }              — <span class="citacao__destaque">
//   ancora   { tipo:'ancora', n, texto }             — <span data-ancora="N">
//   italico  { tipo:'italico', texto }               — <em>
//   cru      { tipo:'cru', html }                    — qualquer outra
//             marcação: preservada byte a byte, sem decomposição
//             (a rede de segurança do analisador: o que ele não
//             conhece, ele não toca — analisar nunca perde bytes).
//
// A prova da conversão é o ida-e-volta: analisar e emitir sobre
// todos os campos reais devolve a string idêntica (suíte
// scripts/teste-v28.mjs). O escape na emissão é o mínimo
// estrutural (& e < em texto; & e " em endereço): sobre o corpus
// migrado ele é um não-ato, porque os textos não têm entidades
// nem & cru (conferido na rodada).

const desescapar = s => String(s ?? '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&amp;/g, '&');
const escTexto = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const escHref = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// A última alternativa é a rede de segurança: qualquer OUTRA
// marcação vira um segmento 'cru' com a tag verbatim — o texto
// entre tags, esse sim, é texto puro (e é o único que a emissão
// escapa).
const RE_SEGMENTO = /<a\s+href="([^"]*)"(\s+target="_blank"\s+rel="noopener")?\s*>([\s\S]*?)<\/a>|<br\s*\/>|<span data-ancora="(\d+)">([\s\S]*?)<\/span>|<span class="citacao__destaque">([\s\S]*?)<\/span>|<em>([\s\S]*?)<\/em>|<[^>]+>/g;

// analisarTextoRico(html) → segmentos. Texto entre marcações vira
// segmentos 'texto' com o conteúdo VERBATIM (espaços e quebras de
// linha incluídos — a indentação dentro do manifesto do Estúdio
// é parte dos bytes). Marcação com qualquer coisa dentro que não
// seja texto puro vira um segmento 'cru' com o trecho inteiro.
export function analisarTextoRico(html) {
  const fonte = String(html ?? '');
  const segmentos = [];
  let pos = 0;
  const empurrarTexto = bruto => {
    if (bruto) segmentos.push({ tipo: 'texto', texto: desescapar(bruto) });
  };
  RE_SEGMENTO.lastIndex = 0;
  let m;
  while ((m = RE_SEGMENTO.exec(fonte))) {
    empurrarTexto(fonte.slice(pos, m.index));
    pos = m.index + m[0].length;
    if (m[1] !== undefined) {
      // link: o rótulo precisa ser texto puro
      if (m[3].includes('<')) segmentos.push({ tipo: 'cru', html: m[0] });
      else segmentos.push({ tipo: 'link', rotulo: desescapar(m[3]), href: desescapar(m[1]), externo: !!m[2] });
    } else if (m[0].startsWith('<br')) {
      segmentos.push({ tipo: 'quebra' });
    } else if (m[4] !== undefined) {
      if (m[5].includes('<')) segmentos.push({ tipo: 'cru', html: m[0] });
      else segmentos.push({ tipo: 'ancora', n: Number(m[4]), texto: desescapar(m[5]) });
    } else if (m[6] !== undefined) {
      if (m[6].includes('<')) segmentos.push({ tipo: 'cru', html: m[0] });
      else segmentos.push({ tipo: 'destaque', texto: desescapar(m[6]) });
    } else if (m[7] !== undefined) {
      if (m[7].includes('<')) segmentos.push({ tipo: 'cru', html: m[0] });
      else segmentos.push({ tipo: 'italico', texto: desescapar(m[7]) });
    } else {
      // A alternativa genérica: marcação fora do vocabulário.
      segmentos.push({ tipo: 'cru', html: m[0] });
    }
  }
  empurrarTexto(fonte.slice(pos));
  return segmentos;
}

// textoRicoHTML(segmentos) → o HTML que a página sempre teve.
export function textoRicoHTML(segmentos) {
  return (segmentos || []).map(s => {
    switch (s && s.tipo) {
      case 'texto': return escTexto(s.texto);
      case 'link': return `<a href="${escHref(s.href)}"${s.externo ? ' target="_blank" rel="noopener"' : ''}>${escTexto(s.rotulo)}</a>`;
      case 'quebra': return '<br />';
      case 'destaque': return `<span class="citacao__destaque">${escTexto(s.texto)}</span>`;
      case 'ancora': return `<span data-ancora="${Number(s.n) || 0}">${escTexto(s.texto)}</span>`;
      case 'italico': return `<em>${escTexto(s.texto)}</em>`;
      case 'cru': return String(s.html ?? '');
      default: return '';
    }
  }).join('');
}

// Leitor tolerante (a régua da conversão): o item novo tem o campo
// de segmentos; o antigo, o de HTML. Quem lê aceita os dois — um
// registro que a correção de abertura não converteu (metade
// editada além da semente) continua rendendo idêntico.
export function segmentosDe(item, campoNovo, campoAntigo) {
  if (!item) return [];
  if (Array.isArray(item[campoNovo])) return item[campoNovo];
  if (typeof item[campoAntigo] === 'string') return analisarTextoRico(item[campoAntigo]);
  return [];
}
export function htmlDe(item, campoNovo, campoAntigo) {
  return textoRicoHTML(segmentosDe(item, campoNovo, campoAntigo));
}
