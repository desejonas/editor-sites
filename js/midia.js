// Banco de mídia (Fase 3) — lógica PURA (sem DOM): tipos de mídia,
// coleta dos itens que já moram num estado (com o lugar onde cada um
// está usado) e os rótulos de uso. O banco do programa é uma VISÃO
// sobre os estados + um registro de itens ainda não usados; nada aqui
// guarda cópia nova de foto nenhuma.

const RE_VIDEO = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i;

export function tipoDeMidia(src) {
  return RE_VIDEO.test(String(src || '')) ? 'video' : 'foto';
}

export function nomeDeMidia(src) {
  const limpo = String(src || '').split(/[?#]/)[0];
  if (/^data:/.test(limpo)) return tipoDeMidia(src) === 'video' ? 'Vídeo enviado' : 'Foto enviada';
  const partes = limpo.split('/').filter(Boolean);
  const ultimo = partes[partes.length - 1] || limpo;
  try { return decodeURIComponent(ultimo); } catch (e) { return ultimo; }
}

// ————————————————— Sites de cliente —————————————————
// Os slots de foto do estado de cliente, com o rótulo de uso.
const SLOTS_CLIENTE = {
  hero: 'Foto principal', sobre: 'Foto da seção', espaco1: 'Foto 1 do espaço',
  espaco2: 'Foto 2 do espaço', og: 'Imagem de compartilhamento',
  capa: 'Foto de capa', retrato: 'Foto de perfil'
};

export function coletarMidiasDoSite(estado) {
  const porSrc = new Map();
  const fotos = (estado && estado.fotos) || {};
  for (const [slot, foto] of Object.entries(fotos)) {
    if (!foto || !foto.src) continue;
    if (!porSrc.has(foto.src)) porSrc.set(foto.src, { src: foto.src, tipo: tipoDeMidia(foto.src), nome: nomeDeMidia(foto.src), usos: [] });
    porSrc.get(foto.src).usos.push(SLOTS_CLIENTE[slot] || slot);
  }
  return [...porSrc.values()];
}

// ————————————————— Páginas do Jonas —————————————————
// Varredura dos lugares onde as páginas dele guardam fotos: os slots
// (fotos.*), as fotos-objeto ({src, alt, …}) em qualquer profundidade
// do conteúdo (blocos de galeria, marcos, atos, painéis, capítulos…) e
// os campos de texto chamados "foto" (casos do túnel, quadros, índice).
// O rótulo de uso nasce do caminho: legível o bastante para ele se
// achar ("Galeria · bloco 2 · foto 3").
const ROTULOS_CAMINHO = {
  blocos: 'Galeria', marcos: 'Linha do tempo', atos: 'Ato', paineis: 'Painel',
  capitulos: 'Capítulo', casos: 'Caso do túnel', quadros: 'Quadro',
  fotosFlutuantes: 'Foto flutuante', itens: 'Item', fotos: 'Foto'
};

function rotuloDoCaminho(partes) {
  const seg = [];
  for (let i = 0; i < partes.length; i++) {
    const p = partes[i];
    if (/^\d+$/.test(p)) { seg.push(String(Number(p) + 1)); continue; }
    if (ROTULOS_CAMINHO[p]) seg.push(ROTULOS_CAMINHO[p]);
  }
  return seg.join(' · ') || 'nesta página';
}

export function coletarMidiasDaPaginaJonas(estado) {
  const porSrc = new Map();
  const registrar = (src, caminho) => {
    if (!src || typeof src !== 'string') return;
    if (!porSrc.has(src)) porSrc.set(src, { src, tipo: tipoDeMidia(src), nome: nomeDeMidia(src), usos: [] });
    const rot = rotuloDoCaminho(caminho);
    const item = porSrc.get(src);
    if (!item.usos.includes(rot)) item.usos.push(rot);
  };
  const andar = (no, caminho) => {
    if (!no || typeof no !== 'object') return;
    if (Array.isArray(no)) { no.forEach((v, i) => andar(v, [...caminho, String(i)])); return; }
    // foto-objeto: tem src e alguma marca de foto (alt/foco/razao/medidas)
    if (typeof no.src === 'string' && no.src &&
        ('alt' in no || 'foco' in no || 'razao' in no || 'largura' in no)) {
      registrar(no.src, caminho);
    }
    if (typeof no.foto === 'string' && no.foto) registrar(no.foto, [...caminho, 'foto']);
    for (const [k, v] of Object.entries(no)) {
      if (v && typeof v === 'object') andar(v, [...caminho, k]);
    }
  };
  andar((estado && estado.fotos) || {}, ['fotos']);
  andar((estado && estado.conteudo) || {}, ['conteudo']);
  return [...porSrc.values()];
}

// Usos de UM src num estado qualquer (cliente ou Jonas): a coleta
// certa pelo tipo do estado, filtrada pelo src.
export function usosDaMidia(estado, src) {
  const itens = estado && estado.tipo === 'jonas'
    ? coletarMidiasDaPaginaJonas(estado)
    : coletarMidiasDoSite(estado);
  const achado = itens.find(i => i.src === src);
  return achado ? achado.usos : [];
}

// Junta derivados + registro do banco, sem duplicar src: o registro
// entra primeiro (é o que ele adicionou de propósito); o derivado
// completa com o que já está usado. Cada item sai com `origem`:
// 'banco' (registro — pode excluir do banco) ou 'pagina' (derivado —
// mora na página; excluir do banco não se aplica).
export function juntarBanco(derivados, registro) {
  const porSrc = new Map();
  for (const r of (registro || [])) {
    porSrc.set(r.src, { ...r, tipo: r.tipo || tipoDeMidia(r.src), nome: r.nome || nomeDeMidia(r.src), usos: [], origem: 'banco' });
  }
  for (const d of (derivados || [])) {
    if (porSrc.has(d.src)) porSrc.get(d.src).usos = d.usos;
    else porSrc.set(d.src, { ...d, origem: 'pagina' });
  }
  return [...porSrc.values()];
}
