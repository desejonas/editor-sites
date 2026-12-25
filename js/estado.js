// Estado do site — a FONTE DA VERDADE (Inventário, Arquitetura).
// O HTML publicado é sempre GERADO deste JSON pelo gerador (js/gerador.js);
// nunca se edita o HTML gerado na mão. Selo de versão: versaoEstado.
// Cobertura: parte comum dos modelos de cliente (≈67 controles, Inventário §1)
// + os 7 parâmetros de preset de cada modelo (§2).

export const VERSAO_ESTADO = 1;

export function fotoVazia() {
  return { src: '', foco: { x: 50, y: 20 }, focoMobile: null, zoom: 1, pb: false };
}

export function estadoNovo(modeloId = 1) {
  return {
    versaoEstado: VERSAO_ESTADO,
    id: 'site-' + Date.now().toString(36),
    modelo: modeloId,
    ficha: {
      nomeCompleto: '', nomeProfissional: '', crp: '', genero: 'a', profissao: '',
      whatsapp: '', email: '', modalidade: 'ambos',
      cidade: '', endereco: '', dominio: '', pacote: 'so-pagina'
    },
    abertura: {
      rotulo: '', titulo: '', abordagem: '', publicos: ['adultos'], publicosLivres: [],
      valor: '', duracao: 50, pacotes: '',
      botaoHero: 'Fale comigo'
    },
    paraQuem: {
      tituloSecao: 'Para quem é',
      intro: '',
      cartoes: [
        { frase: '', titulo: '', texto: '' },
        { frase: '', titulo: '', texto: '' },
        { frase: '', titulo: '', texto: '' }
      ],
      disposicao: 'grade'
    },
    citacao: { frase: '', autoria: '' },
    comoFunciona: {
      tituloSecao: 'Como funciona',
      passos: [
        { titulo: '', texto: '' },
        { titulo: '', texto: '' },
        { titulo: '', texto: '' }
      ],
      botaoMeio: 'Tirar uma dúvida pelo WhatsApp'
    },
    espaco: { titulo: 'O espaço', texto: '', enderecoLinha: '' },
    sobre: { titulo: 'Sobre', texto: '' },
    faq: [],
    faqTitulo: 'Perguntas frequentes',
    convite: { titulo: 'Um convite à conversa', texto: '', botaoFinal: 'Agendar uma primeira conversa' },
    fotos: {
      hero: fotoVazia(), sobre: fotoVazia(),
      espaco1: fotoVazia(), espaco2: fotoVazia(), og: fotoVazia()
    },
    design: {
      destaque: null,                 // null = o do preset
      escalaFonte: 1,                 // índice em ESCALA_FONTE
      respiros: 1,                    // índice em RESPIROS
      clima: 'equilibrado',
      ordem: ['para-quem', 'citacao', 'como-funciona', 'espaco', 'sobre', 'faq'],
      animacao: true,
      duracaoAnimacao: null,          // só Seus ajustes (ms livres); null = padrão do kit
      alturaFoto: 'padrao',
      citacaoTamanho: 1,              // multiplicador do tamanho da citação
      precoDestaque: true,            // legado (substituído por precoFator)
      precoFator: 1,                  // 0.85 discreto · 1 normal · 1.25 destaque (item 23 do /ajustes)
      // Seus ajustes (valores livres; null/vazio = preset)
      livre: {
        papel: '', tinta: '', suave: '', linha: '', destaque: '', cartao: '',
        parTipografico: null,         // id de outro modelo = empresta o par dele
        cantos: null,                 // 'curvado' | 'reto'
        formaFoto: null,              // 'arco' | 'circular' | 'reta' | 'arredondada'
        botaoFator: null,             // opção especial (v13): fator livre do tamanho do botão, só deste site; null = o do modelo
        alcance: 'site'               // 'site' | 'modelo' | 'todos' (alcance pretendido)
      }
    },
    aparelho: {                       // só 4 famílias aceitam valor por aparelho
      mobile: { escalaFonte: null, respiros: null, alturaFoto: null }
    },
    publicacao: {
      tituloAba: '', descricao: '', endereco: '',
      adsId: '', adsRotulo: '', credito: true,
      creditoTexto: 'Site criado por Sites para Psicólogos',
      mensagemWhats: 'Olá! Vim pelo seu site e gostaria de saber mais sobre a psicoterapia.',
      botaoFlutuante: 'WhatsApp',
      linhaOnline: 'On-line para todo o Brasil'
    },
    documentos: documentosNovos(),
    midiaBanco: [],                   // registro do banco de mídia desta cliente (Fase 3)
    aprovacao: { status: 'aguardando', codigo: '' },   // aguardando | aprovado | alteracoes
    saude: { dominioConectado: false, https: false, ultimaPublicacao: null },
    criadoEm: new Date().toISOString(),
    atualizadoEm: new Date().toISOString()
  };
}

// ——— Estado de demonstração: Beatriz Lemos (personagem FICTÍCIA do modelo 3).
// Serve para abrir o editor pela primeira vez e para o teste do gerador.
export function estadoDemoBeatriz() {
  const e = estadoNovo(3);
  e.id = 'demo-beatriz-lemos';
  e.ficha = {
    nomeCompleto: 'Beatriz Lemos', nomeProfissional: '', crp: '02/00000', genero: 'a', profissao: '',
    whatsapp: '5500000000000', email: 'contato@exemplo.com.br', modalidade: 'ambos',
    cidade: 'Recife', endereco: 'Boa Viagem, Recife', dominio: 'beatrizlemos.com.br',
    pacote: 'pagina-ads'
  };
  e.abertura = {
    rotulo: 'Psicoterapia em Recife · On-line e presencial',
    titulo: 'Um espaço para cuidar de você, no seu tempo.',
    abordagem: 'Psicoterapia com orientação psicanalítica.',
    publicos: ['adultos'], publicosLivres: [],
    valor: '180', duracao: 50,
    pacotes: 'Pacotes de 5 e 10 sessões com condições especiais.',
    botaoHero: 'Conversar no WhatsApp'
  };
  e.paraQuem = {
    tituloSecao: 'Para quem é',
    intro: 'Atendimento para adultos que buscam um lugar de escuta, sem pressa e sem fórmulas prontas.',
    cartoes: [
      { frase: 'Nem tudo precisa ser resolvido hoje.', titulo: 'Ansiedade e angústia', texto: 'Crises de ansiedade, insônia, uma inquietação que não se explica. O trabalho busca escutar o que o sintoma está tentando dizer.' },
      { frase: 'O que se repete quer ser escutado.', titulo: 'Repetições e impasses', texto: 'Relações que seguem o mesmo roteiro, escolhas que voltam ao mesmo ponto. Na análise, a repetição é uma mensagem — não um defeito.' },
      { frase: 'Perder também é um trabalho.', titulo: 'Luto e mudanças', texto: 'Fins de relacionamento, perdas, mudanças de fase de vida. Travessias que pedem um espaço de elaboração.' }
    ],
    disposicao: 'grade'
  };
  e.citacao = { frase: 'Escutar é dar tempo\nao que ainda não tem palavras.', autoria: 'Beatriz Lemos' };
  e.comoFunciona = {
    tituloSecao: 'Como funciona',
    passos: [
      { titulo: 'A primeira conversa', texto: 'Uma conversa sobre o que te traz: o que você procura e o que espera do processo. Combinamos horários, frequência e os detalhes práticos.' },
      { titulo: 'As sessões', texto: 'Sessões de 50 minutos, em geral uma vez por semana — a frequência é combinada caso a caso. Você fala livremente, no seu tempo.' },
      { titulo: 'Sigilo profissional', texto: 'Tudo o que é dito em sessão é protegido pelo sigilo profissional, conforme o Código de Ética do Psicólogo.' }
    ],
    botaoMeio: 'Tirar uma dúvida pelo WhatsApp'
  };
  e.espaco = {
    titulo: 'O espaço',
    texto: 'O atendimento presencial acontece em um consultório em Boa Viagem, no Recife. Uma sala pensada para a escuta: silenciosa, reservada e com luz baixa.',
    enderecoLinha: 'Boa Viagem — Recife, PE.'
  };
  e.sobre = {
    titulo: 'Sobre Beatriz Lemos',
    texto: 'Sou psicóloga clínica e trabalho com a escuta psicanalítica. Minha prática se constrói na formação continuada, na análise pessoal e na supervisão.\n\nAtendo adultos, presencialmente no Recife e on-line para todo o Brasil.'
  };
  e.faq = [
    { p: 'Qual é o valor da sessão?', r: 'R$ 180, com pagamento por Pix ou transferência.', r2: 'O valor é o mesmo para o atendimento presencial e o on-line.' },
    { p: 'Você atende por convênio?', r: 'Não. As sessões são particulares.', r2: 'Se o seu plano trabalha com reembolso fora da rede, vale consultar as condições com a operadora.' },
    { p: 'As sessões podem ser on-line?', r: 'Sim, por videochamada, com a mesma duração e o mesmo sigilo do presencial.', r2: 'Você só precisa de um lugar reservado e de uma conexão estável.' }
  ];
  e.convite = {
    titulo: 'Um convite à conversa',
    texto: 'Se alguma coisa do que você leu aqui tocou no que você está vivendo, talvez seja um bom momento para uma primeira conversa — sem pressa e sem compromisso.',
    botaoFinal: 'Agendar uma primeira conversa'
  };
  e.publicacao = {
    tituloAba: '',
    descricao: 'Psicoterapia com orientação psicanalítica para adultos, presencial em Recife e on-line. Sessões de 50 minutos.',
    endereco: 'beatrizlemos.com.br', adsId: '', adsRotulo: '', credito: true,
    creditoTexto: 'Site criado por Sites para Psicólogos',
    mensagemWhats: 'Olá! Vim pelo seu site e gostaria de saber mais sobre a psicoterapia.',
    botaoFlutuante: 'WhatsApp',
    linhaOnline: 'On-line para todo o Brasil'
  };
  e.aprovacao.codigo = 'beatrizlemos';
  return e;
}

export function nomeExibicao(estado) {
  return estado.ficha.nomeProfissional || estado.ficha.nomeCompleto || 'Novo site';
}

// Mover um item dentro de uma lista (v19 — manipulação direta):
// função PURA que devolve uma lista nova com o item de `de` na
// posição `para` (os demais deslizam). É a operação por trás de
// TODOS os gestos de reordenar da v19 — arrastar na prévia, arrastar
// no painel, arrastar no trilho e os botões ↑ ↓ quando passam por
// aqui — para o gesto e o botão nunca divergirem no resultado.
// Índices fora da faixa são presos às pontas; de === para devolve
// uma cópia igual (quem chama decide se vale gravar).
export function moverNaLista(arr, de, para) {
  const lista = [...(arr || [])];
  if (!lista.length) return lista;
  const d = Math.max(0, Math.min(lista.length - 1, de));
  const p = Math.max(0, Math.min(lista.length - 1, para));
  if (d === p) return lista;
  const [item] = lista.splice(d, 1);
  lista.splice(p, 0, item);
  return lista;
}

// ————————————————— Fase 3: documentos por cliente —————————————————
// Os quatro documentos do serviço, cada um com a sua situação:
// para-enviar | enviado | assinado | nao-se-aplica. As datas guardam
// o dia (aaaa-mm-dd). `arquivo` é a versão assinada anexada por ele
// ({ nome, tipo, tamanho, dados }) — mora SÓ no aparelho: ao publicar,
// o intermediário recebe o estado sem os dados do arquivo (ver
// estadoParaPublicar em intermediario.js), porque o estado.json
// publicado é espelho público do site e contrato assinado não é
// conteúdo de site.
export const DOCUMENTOS_SERVICO = [
  { id: 'material-explicativo', nome: 'Material Explicativo' },
  { id: 'contrato', nome: 'Contrato' },
  { id: 'roteiro-entrega', nome: 'Roteiro de Entrega' },
  { id: 'ficha-campanha', nome: 'Ficha para a Campanha' }
];

export function documentoNovo() {
  return { situacao: 'para-enviar', enviadoEm: '', assinadoEm: '', arquivo: null };
}

export function documentosNovos() {
  const d = {};
  for (const doc of DOCUMENTOS_SERVICO) d[doc.id] = documentoNovo();
  return d;
}

// Estados antigos (anteriores à Fase 3) não têm a seção: a leitura
// normaliza sem gravar nada — o campo nasce no estado na primeira
// edição, como os públicos livres da v13.
export function documentosDoEstado(estado) {
  const salvos = (estado && estado.documentos) || {};
  const saida = {};
  for (const doc of DOCUMENTOS_SERVICO) {
    saida[doc.id] = { ...documentoNovo(), ...(salvos[doc.id] || {}) };
  }
  return saida;
}

// Registro do banco de mídia da cliente (itens que ele adicionou ao
// banco e ainda não estão em nenhum campo de foto). Normaliza igual.
export function midiaBancoDoEstado(estado) {
  return Array.isArray(estado && estado.midiaBanco) ? estado.midiaBanco : [];
}

// Lista pré-publicar (Inventário §1.11) — desde 2026-12-25 ela AVISA,
// não bloqueia: quem decide publicar com pendências é o Jonas. Só o
// endereço de publicação bloqueia (sem ele, não há onde publicar).
// Cada item pendente carrega a dica de onde se resolve.
export function checklistPublicacao(estado, previaMobileConferida) {
  const f = estado.ficha;
  return [
    { id: 'nome-crp', rotulo: 'Nome completo e CRP preenchidos', ok: !!(f.nomeCompleto && f.crp), bloqueia: false,
      dica: 'Seção Ficha da cliente → Nome completo e CRP.' },
    { id: 'whatsapp', rotulo: 'WhatsApp válido (só dígitos, com DDI)', ok: /^\d{12,13}$/.test(String(f.whatsapp || '').replace(/\D/g, '')), bloqueia: false,
      dica: 'Seção Ficha da cliente → WhatsApp (só números, com o DDI 55 na frente).' },
    { id: 'dominio', rotulo: 'Domínio/endereço de publicação definido', ok: !!(f.dominio || estado.publicacao.endereco), bloqueia: true,
      dica: 'Seção Ficha da cliente → Domínio, ou seção Publicação → Endereço de publicação. Sem endereço, não há onde publicar.' },
    { id: 'titulo', rotulo: 'Título da aba (padrão: Psicóloga | Nome)', ok: !!(estado.publicacao.tituloAba || estado.ficha.nomeProfissional || estado.ficha.nomeCompleto), bloqueia: false,
      dica: 'Seção Publicação → Título da aba — ou preencha o nome na Ficha da cliente e o padrão cobre.' },
    { id: 'og', rotulo: 'Imagem de compartilhamento definida', ok: !!estado.fotos.og.src, bloqueia: false,
      dica: 'Seção Publicação → Imagem de compartilhamento.' },
    { id: 'mobile', rotulo: 'Prévia mobile conferida', ok: !!previaMobileConferida, bloqueia: false,
      dica: 'Ícone do celular na barra da prévia — abra a prévia em formato de celular para conferir.' }
  ];
}

// ————————————————— v19: páginas do zero (formato 'livre') —————————————————
// Estado = ÁRVORE de seções; cada seção guarda blocos em ordem. A
// árvore nasce seção → blocos, preparada para receber contêineres
// na v21 sem migração. Cada bloco tem os parâmetros que o gerador
// livre (js/gerador-livre.js) sabe emitir — nada decorativo.
export const TIPOS_BLOCO_LIVRE = [
  ['titulo', 'Título'], ['texto', 'Texto'], ['imagem', 'Imagem'],
  ['botao', 'Botão'], ['citacao', 'Citação'], ['espacador', 'Espaçador'],
  ['conteiner', 'Contêiner']
];
export const PARADAS_TAMANHO_LIVRE = [0.85, 1, 1.2, 1.45];

export function blocoLivreNovo(tipo) {
  switch (tipo) {
    case 'titulo': return { tipo, texto: '', tamanho: 1 };
    case 'texto': return { tipo, texto: '' };
    case 'imagem': return { tipo, foto: fotoVazia(), altura: 'padrao', legenda: '' };
    case 'botao': return { tipo, texto: 'Fale comigo', href: '' };
    case 'citacao': return { tipo, frase: '', autoria: '', tamanho: 1 };
    case 'espacador': return { tipo, altura: 4 }; // unidades de 8px
    // Contêiner (v21, modo estrutura): agrupa blocos com direção,
    // colunas, lacuna e o empilhar no celular — a fábrica mora em
    // estrutura.js (blocoConteinerNovo) para não haver duas fontes.
    case 'conteiner': return { tipo, colunas: 2, direcao: 'horizontal', lacuna: 16, empilhaMobile: true, blocos: [] };
    default: return { tipo: 'texto', texto: '' };
  }
}

export function secaoLivreNova() {
  return { respiro: 1, blocos: [] }; // respiro: índice em RESPIROS
}

// Site de cliente do zero: a ficha/publicação de sempre (o fluxo de
// publicar é o mesmo dos modelos) + a árvore no lugar da espinha.
export function estadoLivreNovo(modeloId = 3) {
  const e = estadoNovo(modeloId);
  e.formato = 'livre';
  e.secoesLivre = [secaoLivreNova()];
  return e;
}

// Página dele do zero: mesmo esqueleto das páginas do Jonas
// (pagina/cabeca), formato 'livre', sem globais — cabeçalho simples
// e rodapé próprios do gerador livre.
export function estadoLivreJonas(nome, caminho) {
  return {
    versaoEstado: 2, tipo: 'jonas',
    id: 'jonas-livre-' + Date.now().toString(36),
    atualizadoEm: new Date().toISOString(),
    pagina: {
      nome: nome || 'Nova página', caminho: caminho || '', url: '',
      formato: 'livre', tituloAba: '', credito: '', modeloBase: 3
    },
    cabeca: { titulo: '', descricao: '', ogImagem: '' },
    secoesLivre: [secaoLivreNova()]
  };
}
