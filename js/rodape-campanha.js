// Rodapé da campanha — v31 (paridade de edição da Psicoterapia).
// As linhas do rodapé próprio da página eram HTML cru, uma
// textarea por linha (a unidade "Convite — parcial" da auditoria
// de editabilidade). O vocabulário real das linhas é pequeno e
// fechado — texto, <strong>, <br> e <a href> — então cada linha
// vira DADO: { classe, segmentos }, com a classe do <p> como dado
// da linha e os trechos editáveis um a um no painel, pelo mesmo
// editor de segmentos do texto rico (v28). Marcação fora do
// vocabulário vira segmento 'cru', emitido verbatim: analisar
// nunca perde bytes, e a prova da conversão é o ida-e-volta
// byte a byte sobre as linhas reais (scripts/teste-v31.mjs).
//
// Formatos que o leitor tolerante aceita (a régua da casa):
//   string  → o formato antigo: a linha é emitida como está;
//   objeto  → { classe, segmentos }: emitido pela decomposição.
// Um registro que a correção de abertura não converteu (metade
// editada além da semente) continua rendendo idêntico.

const desescapar = s => String(s ?? '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&amp;/g, '&');
const escTexto = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const escHref = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// O vocabulário das linhas: link, <strong> de texto puro, <br>
// (a forma DESTA página — sem a barra do <br /> do texto rico) e,
// como rede de segurança, qualquer outra marcação como 'cru'.
const RE_TRECHO = /<a\s+href="([^"]*)"(\s+target="_blank"\s+rel="noopener")?\s*>([\s\S]*?)<\/a>|<strong>([\s\S]*?)<\/strong>|<br\s*>|<[^>]+>/g;

// analisarLinhaRodape(html) → { classe, segmentos } | null.
// null quando a linha não é um <p>…</p> do esqueleto conhecido:
// quem chama mantém a string como está.
export function analisarLinhaRodape(html) {
  const fonte = String(html ?? '');
  const m = /^<p(?:\s+class="([^"]*)")?\s*>([\s\S]*)<\/p>$/.exec(fonte);
  if (!m) return null;
  const classe = m[1] || '';
  const dentro = m[2];
  const segmentos = [];
  let pos = 0;
  const empurrarTexto = bruto => {
    if (bruto) segmentos.push({ tipo: 'texto', texto: desescapar(bruto) });
  };
  RE_TRECHO.lastIndex = 0;
  let t;
  while ((t = RE_TRECHO.exec(dentro))) {
    empurrarTexto(dentro.slice(pos, t.index));
    pos = t.index + t[0].length;
    if (t[1] !== undefined) {
      if (t[3].includes('<')) segmentos.push({ tipo: 'cru', html: t[0] });
      else segmentos.push({ tipo: 'link', rotulo: desescapar(t[3]), href: desescapar(t[1]), externo: !!t[2] });
    } else if (t[4] !== undefined) {
      if (t[4].includes('<')) segmentos.push({ tipo: 'cru', html: t[0] });
      else segmentos.push({ tipo: 'forte', texto: desescapar(t[4]) });
    } else if (t[0].startsWith('<br')) {
      segmentos.push({ tipo: 'quebra' });
    } else {
      segmentos.push({ tipo: 'cru', html: t[0] });
    }
  }
  empurrarTexto(dentro.slice(pos));
  return { classe, segmentos };
}

// emitirLinhaRodape({ classe, segmentos }) → a linha como a
// página sempre teve.
export function emitirLinhaRodape(linha) {
  const segmentos = (linha && linha.segmentos) || [];
  const corpo = segmentos.map(s => {
    switch (s && s.tipo) {
      case 'texto': return escTexto(s.texto);
      case 'forte': return `<strong>${escTexto(s.texto)}</strong>`;
      case 'link': return `<a href="${escHref(s.href)}"${s.externo ? ' target="_blank" rel="noopener"' : ''}>${escTexto(s.rotulo)}</a>`;
      case 'quebra': return '<br>';
      case 'cru': return String(s.html ?? '');
      default: return '';
    }
  }).join('');
  const classe = linha && linha.classe ? ` class="${escHref(linha.classe)}"` : '';
  return `<p${classe}>${corpo}</p>`;
}

// O leitor do gerador: string antiga ou objeto novo, a emissão é
// a mesma linha.
export function linhaRodapeHTML(linha) {
  if (typeof linha === 'string') return linha;
  if (linha && Array.isArray(linha.segmentos)) return emitirLinhaRodape(linha);
  return '';
}

// A conversão do estado (correção de abertura nº 8): cada linha
// em string que o analisador decompõe vira objeto; a que não
// decompõe fica string — e segue rendendo pelo leitor tolerante.
// Função pura: devolve cópia, não mexe na entrada.
export function converterRodapeCampanha(estado) {
  const e = JSON.parse(JSON.stringify(estado));
  const linhas = (e.conteudo && e.conteudo.rodapeLinhasHTML) || [];
  e.conteudo.rodapeLinhasHTML = linhas.map(l => {
    if (typeof l !== 'string') return l;
    return analisarLinhaRodape(l) || l;
  });
  return e;
}
