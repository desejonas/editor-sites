// Presets dos 8 modelos — valores REAIS extraídos das variáveis CSS e das
// fontes dos arquivos em ../modelo/modelo-1..8-*.html (2026-12-24).
// Cada modelo é um preset de 7 parâmetros sobre a mesma espinha:
// papel, tinta, suave, linha, destaque (+ cartão), par tipográfico, forma.
// Mudar estrutura NÃO é parâmetro de modelo (ver Inventário §2 e §5).
import { PROPORCAO_SLOT_ABERTURA } from './geometria.js';

export const MODELOS = [
  {
    id: 1, nome: 'Editorial',
    papel: '#faf7f2', tinta: '#1c1a17', suave: '#5c564d', linha: '#e4ddd2',
    destaque: '#b4552d', cartao: '#f4eee1',
    fonteTitulo: '"Bricolage Grotesque", sans-serif',
    fonteTexto: '"DM Sans", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap',
    cantos: 'curvado',          // raio dos cartões
    fotoHero: 'arco',           // 999px 999px raio raio
    demo: 'Marina Duarte'
  },
  {
    id: 2, nome: 'Escuro e contido',
    papel: '#101012', tinta: '#ece9e2', suave: '#a49e92', linha: '#26262b',
    destaque: '#c9a35f', cartao: '#17171a',
    fonteTitulo: '"Fraunces", serif',
    fonteTexto: '"Inter", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;700&display=swap',
    cantos: 'reto',
    fotoHero: 'reta',
    demo: 'Rafael Nogueira'
  },
  {
    id: 3, nome: 'Claro e acolhedor',
    papel: '#fdf6ec', tinta: '#3d3428', suave: '#7a6c58', linha: '#eee0cb',
    destaque: '#7d9b76', cartao: '#ffffff',
    fonteTitulo: '"Quicksand", sans-serif',
    fonteTexto: '"Nunito Sans", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&display=swap',
    cantos: 'curvado',
    fotoHero: 'circular',
    demo: 'Beatriz Lemos'
  },
  {
    id: 4, nome: 'Clássico e sóbrio',
    papel: '#f7f5f0', tinta: '#23252d', suave: '#5d6068', linha: '#ddd8ce',
    destaque: '#31456b', cartao: '#ffffff',
    fonteTitulo: '"Playfair Display", serif',
    fonteTexto: '"Source Sans 3", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Source+Sans+3:wght@400;600;700&display=swap',
    cantos: 'reto',
    fotoHero: 'reta',
    demo: 'Eduardo Salles'
  },
  {
    id: 5, nome: 'Orgânico e fluido',
    papel: '#f6f1e7', tinta: '#14342f', suave: '#5f7268', linha: '#e2d8c2',
    destaque: '#0f766e', cartao: '#efe7d2',
    fonteTitulo: '"Sora", sans-serif',
    fonteTexto: '"Manrope", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Manrope:wght@400;500;700;800&display=swap',
    cantos: 'curvado',
    fotoHero: 'arredondada',
    demo: 'Helena Prado'
  },
  {
    id: 6, nome: 'Urbano e direto',
    papel: '#f7f6f2', tinta: '#16181d', suave: '#5a5e66', linha: '#e1dfd6',
    destaque: '#0047ab', cartao: '#efeee7',
    fonteTitulo: '"Libre Franklin", sans-serif',
    fonteTexto: '"Work Sans", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@500;600;700;800&family=Work+Sans:wght@400;500;600;700&display=swap',
    cantos: 'reto',
    fotoHero: 'reta',
    demo: 'Tomás Ribeiro'
  },
  {
    id: 7, nome: 'Essencial',
    papel: '#ffffff', tinta: '#111111', suave: '#6d6d6d', linha: '#e7e7e7',
    destaque: '#111111', cartao: '#fafafa',
    fonteTitulo: '"Inter", sans-serif',
    fonteTexto: '"Inter", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    cantos: 'curvado',
    fotoHero: 'arco',
    demo: 'Alice Ferraz'
  },
  {
    id: 8, nome: 'Neutro',
    papel: '#f5f5f5', tinta: '#2b2f33', suave: '#6e747a', linha: '#e0e0e0',
    destaque: '#3a3f45', cartao: '#ffffff',
    fonteTitulo: '"Archivo", sans-serif',
    fonteTexto: '"Archivo", sans-serif',
    fontesUrl: 'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&display=swap',
    cantos: 'reto',
    fotoHero: 'reta',
    demo: 'Pedro Vasques'
  }
];

// ——— Modelos personalizados (v29) ———
// Modelos criados pelo Jonas a partir de um site ("Criar um modelo
// novo a partir deste site", menu de natureza): NÃO são código —
// são DADOS, guardados no documento de ajustes de modelo
// (ajustesModelos.personalizados), que mora neste aparelho e
// sincroniza pelo intermediário no mesmo documento dos ajustes.
// Este módulo só guarda o REGISTRO em memória: quem chama
// registrarModelosPersonalizados() é o app.js, ao carregar e ao
// sincronizar o documento. Sem registro, a biblioteca é os 8 de
// fábrica — os geradores e os testes de CLI seguem gerando o
// preset puro, como sempre.
// Um personalizado tem a MESMA forma de um preset (papel, tinta,
// suave, linha, destaque, cartao, fonteTitulo, fonteTexto,
// fontesUrl, cantos, fotoHero) + id textual ('p1', 'p2', …),
// `personalizado: true` e `demo: ''` (não há persona nem página
// de demonstração no site do serviço — o cardápio do briefing
// também NÃO o inclui: modelos vivos no site é frente futura).
let MODELOS_PERSONALIZADOS = [];

export function registrarModelosPersonalizados(lista) {
  MODELOS_PERSONALIZADOS = (Array.isArray(lista) ? lista : [])
    .filter(m => m && m.id != null && m.nome)
    .map(m => ({ ...m, personalizado: true }));
}

export function modelosPersonalizados() {
  return MODELOS_PERSONALIZADOS;
}

// ——— Renomear modelos de fábrica (v35) ———
// O nome de EXIBIÇÃO de um modelo de fábrica pode ser trocado pelo
// Jonas (pedido dele): o que muda é um registro de nomes por id,
// gravado no documento de ajustes de modelos (que já sincroniza
// entre aparelhos). O preset canônico (MODELOS) NUNCA é tocado —
// sem registro, modeloPorId/todosOsModelos devolvem o objeto base
// idêntico. A amarração que importa: o briefing referencia os
// modelos pelo NÚMERO ("3 — Claro e acolhedor" → idModeloDoFormulario
// lê o número), e o nome viaja só como texto — renomear a exibição
// não dessincroniza o configurador nem os sites existentes, que
// guardam o id numérico. Com registro, o modelo devolvido carrega
// `nome` = nome novo e `nomeCanonico` = o de fábrica.
let NOMES_MODELOS = {};

export function registrarNomesModelos(nomes) {
  NOMES_MODELOS = {};
  if (nomes && typeof nomes === 'object') {
    for (const [k, v] of Object.entries(nomes)) {
      if (typeof v === 'string' && v.trim()) NOMES_MODELOS[k] = v.trim();
    }
  }
}

export function nomesModelosRegistrados() {
  return { ...NOMES_MODELOS };
}

function comNomeDeExibicao(base) {
  if (!base || base.personalizado) return base;
  const novo = NOMES_MODELOS[String(base.id)];
  if (!novo || novo === base.nome) return base;
  return { ...base, nome: novo, nomeCanonico: base.nome };
}

export function todosOsModelos() {
  return [...MODELOS.map(comNomeDeExibicao), ...MODELOS_PERSONALIZADOS];
}

export function modeloPorId(id) {
  if (typeof id === 'string' && !/^\d+$/.test(id)) {
    const p = MODELOS_PERSONALIZADOS.find(m => String(m.id) === id);
    if (p) return p;
  }
  return comNomeDeExibicao(MODELOS.find(m => m.id === Number(id))
    || MODELOS_PERSONALIZADOS.find(m => String(m.id) === String(id))
    || MODELOS[0]);
}

// Formas da foto do hero → border-radius (a forma é do modelo; Seus ajustes pode trocar)
export const FORMAS_FOTO = {
  arco: '999px 999px var(--raio) var(--raio)',
  circular: '50%',
  reta: '0',
  arredondada: 'var(--raio)'
};

// Degraus fechados de design (Inventário §1.10)
export const ESCALA_FONTE = [0.92, 1, 1.08, 1.16];       // índice 0..3
export const RESPIROS = [0.82, 1, 1.16, 1.32];           // índice 0..3
export const CLIMAS = {
  compacto:   { respiros: 0, escalaFonte: 1 },
  equilibrado:{ respiros: 1, escalaFonte: 1 },
  amplo:      { respiros: 3, escalaFonte: 2 },
  sereno:     { respiros: 2, escalaFonte: 1 }
};
// O degrau "padrao" é o token compartilhado com a campanha
// (js/geometria.js, v34): a proporção do slot de abertura é uma
// só nas duas páginas — os degraus baixa/alta seguem opções
// deste gerador.
export const ALTURAS_FOTO = { baixa: '4/4.6', padrao: PROPORCAO_SLOT_ABERTURA, alta: '4/3.4' };
export const PUBLICOS = ['crianças', 'adolescentes', 'jovens', 'adultos', 'casais', 'público LGBT'];

// Paradas nomeadas do tamanho do botão (fator sobre o padding e a fonte
// do .btn gerado). O preset de todo modelo é 1 (Padrão); o fator vira
// parâmetro nos Ajustes do modelo e, como opção especial, em Seus
// ajustes (design.livre.botaoFator) — cascata da v13.
export const PARADAS_BOTAO = [[0.9, 'Menor'], [1, 'Padrão'], [1.15, 'Maior']];

// Galeria do modelo: as fotos de exemplo que acompanham o Studio
// (assets/exemplo-*.svg, marcadas "FOTO DE EXEMPLO"). É UM conjunto só,
// compartilhado pelos 8 modelos — não há conjuntos distintos por
// modelo no projeto; a demonstração de cada modelo usa este conjunto.
// Fonte da caixa "Adicionar foto" da prévia (clique duplo num bloco
// vazio), ao lado do banco do Studio e do envio do aparelho.
export const GALERIA_MODELO = [
  { src: 'assets/exemplo-hero.svg', rotulo: 'Principal (exemplo)' },
  { src: 'assets/exemplo-sobre.svg', rotulo: 'Seção (exemplo)' },
  { src: 'assets/exemplo-espaco1.svg', rotulo: 'Espaço 1 (exemplo)' },
  { src: 'assets/exemplo-espaco2.svg', rotulo: 'Espaço 2 (exemplo)' },
  { src: 'assets/exemplo-og.svg', rotulo: 'Compartilhamento (exemplo)' }
];
