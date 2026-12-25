// Páginas do próprio Jonas no Studio (Fase 2) — helpers.
// Os estados das páginas do jonasaraujo.com têm tipo 'jonas' e um
// esquema próprio (pagina/cabeca/conteudo), diferente do estado de
// cliente. Este módulo guarda: os elementos globais de reserva (o
// conteúdo REAL migrado do site no ar — vale quando ainda não há
// globais salvos neste aparelho), a lista de seções editáveis por
// formato e o checklist de cada página.

// Elementos globais migrados do site no ar em 2026-12-25 (menu,
// rodapé, transições e as categorias da família Fotografia). É a
// RESERVA: na primeira abertura, o app semeia os globais salvos a
// partir do arquivo estados/jonas/globais.json; este objeto só
// entra se nem isso existir.
export const GLOBAIS_RESERVA = {
 "versao": 1,
 "atualizadoEm": "2026-12-25T16:15:54.992997Z",
 "menu": {
  "rotuloBotao": "Menu",
  "rotuloPortfolio": "Portfólio",
  "antes": [
   {
    "rotulo": "Início",
    "ancora": "topo"
   },
   {
    "rotulo": "Sobre",
    "ancora": "estudio"
   }
  ],
  "frentes": [
   {
    "rotulo": "Psicologia",
    "caminho": "psicoterapia"
   },
   {
    "rotulo": "Fotografia",
    "caminho": "fotografia"
   },
   {
    "rotulo": "Música",
    "caminho": "musica"
   },
   {
    "rotulo": "Escrita",
    "caminho": "escrita"
   },
   {
    "rotulo": "Artes cênicas",
    "caminho": "artes-cenicas"
   },
   {
    "rotulo": "Artes visuais",
    "caminho": "artes-visuais"
   }
  ],
  "depois": [
   {
    "rotulo": "Como eu trabalho",
    "ancora": "metodo"
   },
   {
    "rotulo": "Trabalhos",
    "ancora": "indice"
   },
   {
    "rotulo": "Contato",
    "ancora": "contato"
   }
  ]
 },
 "rodape": {
  "conviteTitulo": "Tem um trabalho para conversar?",
  "whatsRotulo": "Falar no WhatsApp",
  "whatsHref": "https://api.whatsapp.com/send/?phone=5581998265575&text=Ol%C3%A1%2C%20vim%20pelo%20site%20e%20gostaria%20de%20mais%20informa%C3%A7%C3%B5es%20sobre%20o%20atendimento.",
  "email": "contatojonasaraujo@gmail.com",
  "endereco": "Av. Herculano Bandeira, 513 · Pina, Recife",
  "curriculoRotulo": "Baixar currículo (pdf)",
  "curriculoHref": "./curriculo-jonas-araujo.pdf",
  "redes": [
   {
    "rotulo": "@desejonas",
    "href": "https://www.instagram.com/desejonas/"
   },
   {
    "rotulo": "@apsique",
    "href": "https://www.instagram.com/apsique/"
   },
   {
    "rotulo": "@apsique.cultura",
    "href": "https://www.instagram.com/apsique.cultura/"
   },
   {
    "rotulo": "@salvarimagem",
    "href": "https://www.instagram.com/salvarimagem/"
   },
   {
    "rotulo": "@violinonas",
    "href": "https://www.instagram.com/violinonas/"
   },
   {
    "rotulo": "@tatuapele",
    "href": "https://www.instagram.com/tatuapele/"
   },
   {
    "rotulo": "@prasinalizar",
    "href": "https://www.instagram.com/prasinalizar/"
   },
   {
    "rotulo": "@komma.tuner",
    "href": "https://www.instagram.com/komma.tuner/"
   }
  ]
 },
 "transicoes": {
  "ativa": true,
  "duracaoMs": 600,
  "nota": "Parâmetro global guardado e emitido nas páginas geradas. O efeito de entrada atual (luz-entra) mora no CSS de cada página do site; ligar/desligar de verdade pede tocar esse CSS — divergência conhecida da migração."
 },
 "categoriasFoto": [
  {
   "rotulo": "Retrato",
   "slug": "retrato"
  },
  {
   "rotulo": "Ensaio",
   "slug": "ensaio"
  },
  {
   "rotulo": "Evento",
   "slug": "evento"
  },
  {
   "rotulo": "Moda",
   "slug": "moda"
  },
  {
   "rotulo": "Produto",
   "slug": "produto"
  },
  {
   "rotulo": "Natureza",
   "slug": "natureza"
  },
  {
   "rotulo": "Rua",
   "slug": "rua"
  }
 ]
};

// Seções do editor por formato — os ids batem com os data-ed que o
// gerador-jonas emite na prévia (clique na prévia leva ao painel).
const SECOES_COMUNS = [
  { id: 'pagina', nome: 'Página (aba, descrição, compartilhamento)' }
];
const SECOES_POR_FORMATO = {
  // Nomes espelham os blocos REAIS da página (v18 — ele não
  // conseguia se localizar: "não sei onde mexo nos blocos"). Os
  // ids não mudam; só os nomes que ele lê.
  'inicio': [
    { id: 'tunel', nome: 'Abertura — Túnel e frentes' },
    { id: 'estudio', nome: 'Estúdio (sobre)' },
    { id: 'metodo', nome: 'Como eu trabalho' },
    { id: 'indice', nome: 'Índice de trabalhos' },
    { id: 'contato', nome: 'Contato e rodapé' }
  ],
  'campanha': [
    { id: 'hero', nome: 'Abertura da campanha' },
    { id: 'secoes', nome: 'Seções da página' },
    { id: 'faq', nome: 'Perguntas frequentes' },
    { id: 'valor', nome: 'Pacotes e valor' },
    { id: 'protegido', nome: 'Campos protegidos' }
  ],
  'galeria': [
    { id: 'conteudo', nome: 'Galeria (blocos e fotos)' }
  ],
  'linha-do-tempo': [
    { id: 'marcos', nome: 'Linha do tempo' },
    { id: 'apoio', nome: 'Textos de apoio' }
  ],
  'dois-atos': [
    { id: 'atos', nome: 'Os dois atos' }
  ],
  'triptico': [
    { id: 'paineis', nome: 'Os três painéis' }
  ],
  'capitulos': [
    { id: 'capitulos', nome: 'Capítulos' }
  ],
  'botoes': [
    { id: 'perfil', nome: 'Perfil (foto e nome)' },
    { id: 'botoes', nome: 'Botões' }
  ],
  'redirecionamento': [],
  'preservada': []
};

export function secoesDaPagina(estado) {
  const lista = [...SECOES_COMUNS, ...(SECOES_POR_FORMATO[estado.pagina.formato] || [])];
  if (estado.pagina.usaGlobais) lista.push({ id: 'globais', nome: 'Elementos globais' });
  return lista;
}

export function nomePaginaJonas(estado) {
  return estado.pagina.nome;
}

const ROTULOS_FORMATO = {
  'inicio': 'Página inicial', 'campanha': 'Página de campanha',
  'galeria': 'Galeria de fotografia', 'linha-do-tempo': 'Linha do tempo',
  'dois-atos': 'Dois atos', 'triptico': 'Tríptico', 'capitulos': 'Capítulos',
  'botoes': 'Página de links', 'redirecionamento': 'Redirecionamento',
  'preservada': 'Página preservada', 'livre': 'Estrutura livre'
};
export function rotuloFormato(formato) {
  return ROTULOS_FORMATO[formato] || formato;
}

// Checklist da página — mesmo espírito do de cliente: AVISA, não
// trava. Pendência discreta quando falta o básico de descoberta
// (título da aba, descrição, imagem de compartilhamento). A
// Psicoterapia (formato campanha) ganha os itens dos campos
// protegidos: WhatsApp, valor do FAQ e tag da campanha.
export function checklistPaginaJonas(estado) {
  const cab = estado.cabeca || {};
  const itens = [];
  const item = (ok, rotulo, dica) => itens.push({ ok: !!ok, rotulo, dica: ok ? '' : dica, bloqueia: false });
  item(cab.tituloAba, 'Título da aba definido', 'É o nome que aparece na aba do navegador e no resultado da busca. Edite em “Página”.');
  item(cab.descricao, 'Descrição (meta) definida', 'É o resumo que buscadores e redes mostram. Edite em “Página”.');
  item(cab.ogImagem, 'Imagem de compartilhamento definida', 'É a foto que aparece quando o link é colado no WhatsApp e nas redes. Edite em “Página”.');
  if (estado.pagina.usaGlobais) {
    item(true, 'Usa os elementos globais (cabeçalho, menu e rodapé)', '');
  }
  if (estado.pagina.formato === 'campanha') {
    const p = (estado.conteudo && estado.conteudo.protegido) || {};
    item(p.whatsapp, 'PROTEGIDO — WhatsApp da campanha definido', 'Campo protegido: confira o número antes de qualquer mudança (seção “Campos protegidos”).');
    item(p.valorFaq, 'PROTEGIDO — Valor no FAQ definido', 'É o preço que abre as perguntas frequentes. Campo protegido: confira antes de mudar.');
    item(p.adsId && p.adsRotulo, 'PROTEGIDO — Tag do Google Ads definida (conversão)', 'ID e rótulo da conversão da campanha. Campo protegido: não mexer sem conferir a conta do Ads.');
  }
  if (estado.pagina.formato === 'redirecionamento') {
    item(true, 'Página de redirecionamento — a frente Psicologia vive hoje dentro da Psicoterapia', '');
  }
  if (estado.pagina.formato === 'preservada') {
    item(true, 'Página preservada como está no ar — só os metadados são editáveis aqui', '');
  }
  return itens;
}
