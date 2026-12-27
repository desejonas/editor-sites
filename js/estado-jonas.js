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

// Seções do MEIO da campanha (v23): entre a Abertura e o Convite,
// a ordem é DO ESTADO (conteudo.ordem) — o gerador emite nesta
// ordem e a lista de seções do painel nasce dela, os dois sempre
// sincronizados (a mesma lição da v22 nos sites de cliente).
// Abertura (hero), Convite e Campos protegidos são fixos nas
// pontas, como Abertura/Convite nos modelos. A ordem canônica
// abaixo é a da página como ela nasceu — e o padrão de qualquer
// estado sem conteudo.ordem.
export const SECOES_CAMPANHA_MEIO = [
  { id: 'paraQuem', nome: 'Para quem é' },
  { id: 'citacao', nome: 'Citação' },
  { id: 'comoFunciona', nome: 'Como funciona' },
  { id: 'psicanalise', nome: 'Psicanálise' },
  { id: 'pilares', nome: 'Pilares' },
  { id: 'espaco', nome: 'O espaço' },
  { id: 'sobre', nome: 'Sobre' },
  { id: 'ajuda', nome: 'Ajuda' },
  { id: 'faq', nome: 'Perguntas frequentes' },
  { id: 'valor', nome: 'Pacotes e valor' }
];
// Ordem efetiva das seções do meio da campanha: a do estado,
// filtrada às seções conhecidas; seção conhecida que falte na
// lista entra na posição canônica dela (uma seção nova nunca some
// da página por a ordem ter sido gravada antes dela existir).
export function ordemCampanha(estado) {
  const canon = SECOES_CAMPANHA_MEIO.map(s => s.id);
  const doEstado = (estado && estado.conteudo && Array.isArray(estado.conteudo.ordem))
    ? estado.conteudo.ordem.filter(id => canon.includes(id)) : [];
  const ordem = [...doEstado];
  canon.forEach((id, i) => {
    if (!ordem.includes(id)) ordem.splice(Math.min(i, ordem.length), 0, id);
  });
  return ordem;
}

// Seções do MEIO da Início (v28): entre a Abertura (o túnel) e o
// Contato — as duas pontas fixas, como na campanha —, a ordem é
// DO ESTADO (conteudo.ordemSecoes): o gerador emite nesta ordem
// e a lista de seções do painel nasce dela. A ordem canônica é
// a da página como ela nasceu; estado sem o campo (pré-v28) vale
// a canônica.
export const SECOES_INICIO_MEIO = [
  { id: 'estudio', nome: 'Estúdio (sobre)' },
  { id: 'metodo', nome: 'Como eu trabalho' },
  { id: 'indice', nome: 'Índice de trabalhos' }
];
export function ordemInicio(estado) {
  const canon = SECOES_INICIO_MEIO.map(s => s.id);
  const doEstado = (estado && estado.conteudo && Array.isArray(estado.conteudo.ordemSecoes))
    ? estado.conteudo.ordemSecoes.filter(id => canon.includes(id)) : [];
  const ordem = [...doEstado];
  canon.forEach((id, i) => {
    if (!ordem.includes(id)) ordem.splice(Math.min(i, ordem.length), 0, id);
  });
  return ordem;
}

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
    { id: 'convite', nome: 'Convite e rodapé' },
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
  // Psicologia (v28): os quatro campos do redirecionamento
  // ganham seção própria — antes não apareciam em campo nenhum
  // do painel e a página era uma caixa-preta inteira.
  'redirecionamento': [
    { id: 'destino', nome: 'Destino do redirecionamento' }
  ],
  'preservada': []
};

export function secoesDaPagina(estado) {
  // Campanha (v23): as seções do meio entram na ORDEM DO ESTADO,
  // entre a Abertura e o Convite — a lista do painel é a página.
  if (estado.pagina.formato === 'campanha') {
    const fixas = SECOES_POR_FORMATO['campanha'];
    const meio = ordemCampanha(estado).map(id => SECOES_CAMPANHA_MEIO.find(s => s.id === id));
    const lista = [...SECOES_COMUNS, fixas[0], ...meio, ...fixas.slice(1)];
    if (estado.pagina.usaGlobais) lista.push({ id: 'globais', nome: 'Elementos globais' });
    return lista;
  }
  // Início (v28): a mesma receita da campanha — as seções do
  // meio (Estúdio, Método, Índice) entram na ordem do estado,
  // entre a Abertura (túnel) e o Contato.
  if (estado.pagina.formato === 'inicio') {
    const fixas = SECOES_POR_FORMATO['inicio'];
    const meio = ordemInicio(estado).map(id => SECOES_INICIO_MEIO.find(s => s.id === id));
    const lista = [...SECOES_COMUNS, fixas[0], ...meio, fixas[fixas.length - 1]];
    if (estado.pagina.usaGlobais) lista.push({ id: 'globais', nome: 'Elementos globais' });
    return lista;
  }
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
