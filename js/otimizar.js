// Otimização de imagens AO PUBLICAR (v27) — roda no NAVEGADOR
// (usa Image/canvas, como a compressão do banco de mídia). A ideia:
// o estado guarda a foto ORIGINAL (ela é o arquivo da cliente e o
// material de trabalho do Jonas); o que vai ao repositório público
// e à página é a versão de web — dimensão máxima por tipo de slot e
// JPEG na mesma qualidade da compressão do banco (0,82). Publicar
// não toca no rascunho: a otimização vive só na cópia publicada.
//
// Regras de segurança: só mexe em data: de foto (jpeg/png/webp) —
// SVG e GIF ficam intocados, URL externa/relativa também (não dá
// para recomprimir cross-origin com segurança); se a versão nova
// não ficar MENOR, fica o original. A decisão é pura e testável em
// Node (precisaOtimizar); o canvas é só o braço.

export const QUALIDADE_JPEG = 0.82;

// Dimensão máxima (maior lado, px) por tipo de slot.
export const DIM_MAX_SLOT = {
  hero: 1600,        // a foto grande do topo
  sobre: 1200,       // foto ao lado do texto
  espaco1: 1400,     // galeria do espaço
  espaco2: 1400,
  og: 1200,          // imagem de compartilhamento (o padrão é 1200×630)
  comoFunciona: 1200,
  generico: 1600     // qualquer outra foto aninhada no estado
};

export function tetoDoSlot(slot) {
  return DIM_MAX_SLOT[slot] || DIM_MAX_SLOT.generico;
}

// Decisão PURA: vale recomprimir esta foto para caber no teto?
// info = { dataUrl, largura, altura }.
export function precisaOtimizar(info, teto) {
  if (!info || typeof info.dataUrl !== 'string') return false;
  if (!/^data:image\/(jpeg|png|webp)[;,]/.test(info.dataUrl)) return false;
  const maior = Math.max(Number(info.largura) || 0, Number(info.altura) || 0);
  if (!maior) return false;
  if (maior > teto) return true;
  // Dentro do teto, JPEG já é a forma de web; PNG/WebP de foto ainda
  // pesam — viram JPEG (a guarda "só troca se encolher" protege o resto).
  return !info.dataUrl.startsWith('data:image/jpeg');
}

function carregarImagem(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('imagem não carregou'));
    img.src = src;
  });
}

async function otimizarDataUrl(src, teto) {
  const img = await carregarImagem(src);
  const info = { dataUrl: src, largura: img.naturalWidth, altura: img.naturalHeight };
  if (!precisaOtimizar(info, teto)) return null;
  const maior = Math.max(img.naturalWidth, img.naturalHeight);
  const escala = Math.min(1, teto / maior);
  const w = Math.max(1, Math.round(img.naturalWidth * escala));
  const h = Math.max(1, Math.round(img.naturalHeight * escala));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#ffffff'; // um PNG com transparência não vira fundo preto
  cx.fillRect(0, 0, w, h);
  cx.drawImage(img, 0, 0, w, h);
  const saida = cv.toDataURL('image/jpeg', QUALIDADE_JPEG);
  if (!saida || saida.length >= src.length) return null; // não encolheu: fica o original
  return { src: saida, de: src.length, para: saida.length };
}

// Otimiza uma CÓPIA do estado para publicar. Devolve { estado,
// relatorio } — o estado de entrada NÃO é tocado (os originais
// seguem no rascunho e no retrato local; só a cópia publicada e o
// HTML gerado dela referenciam as versões de web).
export async function otimizarEstadoParaPublicacao(estado) {
  const copia = JSON.parse(JSON.stringify(estado));
  const relatorio = { fotos: 0, deBytes: 0, paraBytes: 0, detalhes: [] };
  const alvos = [];
  const marcados = new Set();
  const marcar = (obj, rotulo, teto) => {
    if (!obj || typeof obj !== 'object' || marcados.has(obj)) return;
    if (typeof obj.src !== 'string' || !obj.src.startsWith('data:image/')) return;
    marcados.add(obj);
    alvos.push({ obj, rotulo, teto });
  };
  // Slots conhecidos, cada um com o seu teto.
  const fotos = copia.fotos || {};
  for (const slot of ['hero', 'sobre', 'espaco1', 'espaco2', 'og']) marcar(fotos[slot], 'foto ' + slot, tetoDoSlot(slot));
  if (copia.comoFunciona) marcar(copia.comoFunciona.foto, 'foto do Como funciona', tetoDoSlot('comoFunciona'));
  // Genérico: qualquer outro objeto-foto aninhado (páginas livres e
  // as páginas dele têm fotos fora dos slots da espinha).
  (function varrer(no) {
    if (!no || typeof no !== 'object') return;
    if (typeof no.src === 'string') marcar(no, 'foto', tetoDoSlot('generico'));
    for (const v of Object.values(no)) if (v && typeof v === 'object') varrer(v);
  })(copia);
  const porSrc = new Map(); // a mesma foto em dois lugares otimiza uma vez só
  for (const { obj, rotulo, teto } of alvos) {
    const original = obj.src;
    try {
      if (!porSrc.has(original)) porSrc.set(original, await otimizarDataUrl(original, teto));
      const r = porSrc.get(original);
      if (r) {
        obj.src = r.src;
        relatorio.fotos++;
        relatorio.deBytes += r.de;
        relatorio.paraBytes += r.para;
        relatorio.detalhes.push({ rotulo, de: r.de, para: r.para });
      }
    } catch { /* foto ilegível: publica o original, sem travar nada */ }
  }
  return { estado: copia, relatorio };
}
