// Sementes congeladas da v28 — os estados das páginas do Jonas
// COMO ERAM antes da conversão de editabilidade (sync 35 / v27).
// São a impressão digital das correções de abertura da v28 em
// js/correcoes.js: a correção só age sobre a metade do registro
// EXATAMENTE igual a esta semente (ignorando o atualizadoEm) —
// o que o Jonas editou além dela não é tocado. Geradas dos
// arquivos estados/jonas/*.json do sync 35; NÃO editar à mão.

export const SEMENTE_JONAS_INICIO_V27 = {
 "versaoEstado": 2,
 "tipo": "jonas",
 "id": "jonas-inicio",
 "pagina": {
  "nome": "Início",
  "caminho": "index.html",
  "formato": "inicio",
  "familia": "",
  "profundidade": 0,
  "usaGlobais": true,
  "dono": "desejonas",
  "repo": "jonasaraujo",
  "url": "https://jonasaraujo.com/"
 },
 "cabeca": {
  "tituloAba": "Jonas Araújo | Psicologia e Arte",
  "ogTitulo": "Jonas Araújo | Psicologia e Arte",
  "descricao": "Artista multidisciplinar e psicólogo, com investigação do corpo, do desejo e da experiência como matéria de criação. Psicoterapia, fotografia, música e escrita — Recife e on-line.",
  "ogImagem": "https://jonasaraujo.com/fotografia/bio.jpg",
  "ogUrl": "https://jonasaraujo.com/",
  "temaCor": "#f8f4ef",
  "assetsHTML": "<script type=\"module\" crossorigin src=\"./assets/main-Ch8h5D8c.js\"></script>\n<link rel=\"stylesheet\" crossorigin href=\"./assets/main-Cn2AsXtY.css\">",
  "headExtraHTML": "<script>\n    // a abertura da página inicial: sem redução de movimento, a página nasce vazia e o campo de\n    // fotos se forma em volta da frase (motion/campo.js). A classe esconde os textos do hero e o\n    // cabeçalho antes da primeira pintura; o módulo a remove quando a abertura termina. Se ele não\n    // assumir a tempo, este relógio remove a classe e a página se mostra como sempre foi.\n    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {\n      document.documentElement.classList.add('com-campo');\n      setTimeout(function () { if (!window.__campo) document.documentElement.classList.remove('com-campo'); }, 5000);\n    }\n  </script>",
  "varianteScripts": "completa"
 },
 "conteudo": {
  "tunel": {
   "fraseHTML": "O corpo como matéria<br />de criação e de escuta.",
   "fundoFrase": "Cinco linguagens, uma investigação.",
   "dica": "Role para entrar",
   "local": "Psicólogo e Artista",
   "casos": [
    {
     "foto": "./trabalhos/psicoterapia.webp",
     "alt": "A sala de atendimento: sofá laranja, luminária colorida e parede de tijolos",
     "num": "01 / 04",
     "meta": [
      "2019",
      "Clínica psicanalítica",
      "Recife e on-line"
     ],
     "cliente": "Psicoterapia",
     "resumo": "Escuta orientada pela psicanálise, em sessões de 50 minutos. Adultos, casais e público LGBT, no consultório e por vídeo.",
     "botao": null
    },
    {
     "foto": "./trabalhos/fotografia.webp",
     "alt": "Vista do centro do Recife, com o prédio dos Correios e o mar ao fundo",
     "num": "02 / 04",
     "meta": [
      "Fotografia autoral",
      "Recife"
     ],
     "cliente": "Fotografia",
     "resumo": "O encontro entre olhar e corpo: ensaios autorais e books em estúdio.",
     "botao": {
      "href": "./fotografia",
      "rotulo": "Portfólio completo de fotografia"
     }
    },
    {
     "foto": "./trabalhos/musica.webp",
     "alt": "Detalhe da voluta de um violino",
     "num": "03 / 04",
     "meta": [
      "2007",
      "Violino e composição",
      "Recife"
     ],
     "cliente": "Música",
     "resumo": "Uma prática que começa em 2007, no Conservatório Pernambucano de Música: do violino barroco e da viola da gamba à composição.",
     "botao": null
    },
    {
     "foto": "./trabalhos/escrita.webp",
     "alt": "Mesa de trabalho com máquina de escrever, notebook e luminária",
     "num": "04 / 04",
     "meta": [
      "2024",
      "Newsletter e ensaio",
      "On-line"
     ],
     "cliente": "Escrita",
     "resumo": "Desejo Instinto, a newsletter no Substack: textos sobre corpo, silêncio e linguagem.",
     "botao": null
    }
   ],
   "nota": "As fotos do campo do hero e a velocidade vivem no pacote JS do site (motion/campo.js), não no HTML — parâmetro do túnel cobre frase, dica, local e os casos; o conjunto de fotos do campo segue no pacote (divergência conhecida)."
  },
  "estudioHTML": "<section class=\"estudio\" id=\"estudio\" aria-labelledby=\"estudio-titulo\">\n  <div class=\"estudio__texto\">\n    <p class=\"rotulo\" id=\"estudio-titulo\">Sobre</p>\n    <!-- O manifesto. As palavras com data-ancora=\"0\", \"1\", \"2\" são as que recebem o fio da nota de mesmo número, na\n         margem. Texto é texto: nenhuma imagem dentro da linha (a pedido do Jonas, 2026-12-21 — as palavras\n         \"fotografia\" e \"música\" voltaram a ser palavras). -->\n    <p class=\"estudio__manifesto\">\n      Sou Jonas Araújo, <span data-ancora=\"0\">artista</span> multidisciplinar e <span data-ancora=\"2\">psicólogo</span>.\n      O que investigo é o corpo, o desejo e a experiência como matéria de criação —\n      na <span data-ancora=\"1\">clínica</span>, na fotografia, na música\n      e na escrita.\n    </p>\n    <!-- A bio completa, no mesmo sistema tipográfico da seção. Cada parágrafo que fecha com uma palavra\n         data-ancora=\"N\" (3 a 9) recebe o fio da nota N da margem — a âncora é sempre a última palavra do\n         parágrafo, para o fio sair do fim da linha, como no manifesto. -->\n    <!-- O retrato dele ao lado da bio: a foto em P&B que era o bloco da bio da página Fotografia\n         (pedido do Jonas, 2026-12-21 — o bloco saiu de lá e a foto veio para cá). A foto fica à\n         esquerda, alinhada à margem da seção, e a bio corre à direita dela; no celular, ela empilha\n         acima do texto. É só a foto: nenhuma palavra da bio muda. -->\n    <div class=\"estudio__bio-bloco\">\n      <figure class=\"estudio__retrato\"><img src=\"./fotografia/bio.jpg\" alt=\"Retrato de Jonas Araújo em preto e branco\" width=\"1000\" height=\"1500\" draggable=\"false\" loading=\"lazy\" decoding=\"async\" /></figure>\n      <div class=\"estudio__bio\">\n      <p>Comecei pela música. Em 2007, passei a estudar violino no Conservatório Pernambucano de Música, o CPM, com a professora <span data-ancora=\"3\">Carla Cadêlha</span>.</p>\n      <p>Do estudo, passei às orquestras: a Orquestra Sinfônica Jovem do CPM, de 2010 a 2011, e a Orquestra de Câmara da UFPE, de 2011 a 2012 — com ela, a série dos Concertos de Brandemburgo, em 2012. E foi o tempo da música antiga: os Encontros de Música Antiga de Recife e Olinda, o Ensemble Barroco Sonoro Ofício e, de 2010 a 2023, o Grupo Allegretto, onde toquei viola da <span data-ancora=\"4\">gamba</span>.</p>\n      <p>O corpo também foi para o palco. Desde 2013, sou ator e dançarino na DIG, companhia de teatro e dança pós-contemporânea dirigida por Pollyanna Monteiro e Paulo Michelotto — <em>Café</em>, uma homenagem a Pina Bausch, e <em>Katastrophé</em>, a partir de Samuel Beckett. No Risco! Experimental, dirigido por Bruna Rafaella Ferrer e Vi Brasil, participo como modelo vivo: desenho, modelagem e performance do corpo.</p>\n      <p>No TCC, cruzei a Gestalt-terapia com a filosofia de Nietzsche para pensar o corpo. A graduação em psicologia, concluída em 2016, foi na <span data-ancora=\"5\">FAFIRE</span>.</p>\n      <p>A prática se projeta desde 2017; o consultório particular, desde 2019 — psicoterapia de orientação psicanalítica, no Recife e on-line. Entre uma coisa e outra, em 2019 e 2020 trabalhei como técnico social em psicologia na política de prevenção à violência e às drogas, acompanhando pessoas em situação de vulnerabilidade social no programa <span data-ancora=\"6\">ATITUDE</span>.</p>\n      <p>Desde 2021, na Galeria Joana d'Arc, no Pina, mantenho um espaço de encontro entre psicologia, arte e cultura; desde agosto de 2026, ele é também uma sociedade com Raiza Cardoso: a <span data-ancora=\"7\">APSIQUÊ</span>.</p>\n      <p>A formação não parou: desde 2023, aprofundo os estudos em psicanálise; a pós-graduação em Semiótica e Análise do Discurso, na FAMEESP, comecei em 2023; e na ESUDA, sou graduando em Design de Interiores. Em agosto de 2026, voltei a estudar violino no CPM, com a professora Denise Amorim.</p>\n      <p>Fora da clínica, o trabalho continua com as mãos e com a imagem: fotografo e tatuo — a tatuagem autoral, em handpoke, desde 2018. Na escrita, mantenho desde 2024 uma newsletter sobre corpo, silêncio e linguagem: o <span data-ancora=\"8\">Desejo Instinto</span>.</p>\n      <p>A música, por fim, virou também ferramenta: desde 2026, desenvolvo um afinador e metrônomo — o <span data-ancora=\"9\">Komma</span>.</p>\n      </div>\n    </div>\n    <!-- uma bolinha por frente de trabalho; as cores vêm de --cor-equipe-1 a 6 (tokens.css) -->\n    <ul class=\"estudio__equipe\" aria-label=\"As frentes de trabalho\">\n      <li aria-label=\"Psicoterapia\"></li>\n      <li aria-label=\"Música\"></li>\n      <li aria-label=\"Escrita\"></li>\n      <li aria-label=\"Teatro e dança\"></li>\n      <li aria-label=\"Artes visuais\"></li>\n    </ul>\n  </div>\n  <!-- as notas da margem: a nota data-nota=\"N\" se liga por um fio à palavra data-ancora=\"N\" do texto -->\n  <aside class=\"estudio__margem\" aria-label=\"Notas\">\n    <p class=\"nota\" data-nota=\"0\">Desde 2007</p>\n    <p class=\"nota\" data-nota=\"1\">Recife e on-line</p>\n    <p class=\"nota\" data-nota=\"2\">CRP 02/22025</p>\n    <p class=\"nota\" data-nota=\"3\">Violino · desde 2007</p>\n    <p class=\"nota\" data-nota=\"4\">Música antiga · 2010–2023</p>\n    <p class=\"nota\" data-nota=\"5\">UNIFAFIRE · 2016</p>\n    <p class=\"nota\" data-nota=\"6\">Psicologia social · 2019–2020</p>\n    <p class=\"nota\" data-nota=\"7\">Espaço desde 2021</p>\n    <p class=\"nota\" data-nota=\"8\">Newsletter · desde 2024</p>\n    <p class=\"nota\" data-nota=\"9\">Afinador e metrônomo</p>\n  </aside>\n  <svg class=\"estudio__fios\" aria-hidden=\"true\"></svg>\n</section>",
  "metodo": {
   "titulo": "Como eu trabalho",
   "quadros": [
    {
     "href": "https://www.instagram.com/p/DhEM8VrCbtw/",
     "foto": "./trabalhos/metodo-insta-01.webp",
     "alt": "@apsique — cartão sobre mudança de paradigmas e articulação do conhecimento, 12/2026"
    },
    {
     "href": "https://www.instagram.com/p/DhEM7q0Cc3N/",
     "foto": "./trabalhos/metodo-insta-02.webp",
     "alt": "@apsique — cartão-convite à psicoterapia, sobre a imagem que criamos do outro, 12/2026"
    },
    {
     "href": "https://www.instagram.com/p/DgyNI4nic2d/",
     "foto": "./trabalhos/metodo-insta-03.webp",
     "alt": "@apsique — capa do carrossel sobre interrupção e descanso, com citação de Fernando Sabino, 12/2026"
    },
    {
     "href": "https://www.instagram.com/p/Dgqc_XkCTyi/",
     "foto": "./trabalhos/metodo-insta-04.webp",
     "alt": "@apsique — capa do carrossel sobre a atualização científica do TDAH, 12/2026"
    },
    {
     "href": "https://www.instagram.com/p/DgD_DVNGOZt/",
     "foto": "./trabalhos/metodo-insta-05.webp",
     "alt": "@violinonas — capa do carrossel: Jonas tocando violino no Arca Studio, foto de Noé Neto, 11/2026"
    },
    {
     "href": "https://www.instagram.com/p/Df7_3sjiQX2/",
     "foto": "./trabalhos/metodo-insta-06.webp",
     "alt": "@apsique — capa do carrossel sobre desejos e liberdade, sem caber em moldes, 11/2026"
    },
    {
     "href": "https://www.instagram.com/p/Df5ixX3o3aS/",
     "foto": "./trabalhos/metodo-insta-07.webp",
     "alt": "@apsique — capa do carrossel-convite aos Encontros Não-Mono, 3ª edição (amor e revolução), 11/2026"
    },
    {
     "href": "https://www.instagram.com/p/Dfu9Sx6o5lA/",
     "foto": "./trabalhos/metodo-insta-08.webp",
     "alt": "@apsique — capa do carrossel-convite à roda de conversa Não-Mono, 11/2026"
    },
    {
     "href": "https://www.instagram.com/p/Dfuv266FQYX/",
     "foto": "./trabalhos/metodo-insta-09.webp",
     "alt": "@apsique — capa do carrossel sobre as novas parcerias da A Psiquê, 11/2026"
    }
   ],
   "etapas": [
    {
     "nome": "01 Identificar",
     "frase": "Escutar o que se apresenta, no corpo e na fala."
    },
    {
     "nome": "02 Elaborar",
     "frase": "Dar forma ao que foi escutado: em palavras, em imagens, em sons."
    },
    {
     "nome": "03 Transformar",
     "frase": "Sustentar o trabalho até que algo se desloque."
    }
   ]
  },
  "indice": {
   "cabecalhoHTML": "<section class=\"indice\" id=\"indice\" aria-labelledby=\"indice-titulo\">\n  <header class=\"indice__topo\">\n    <h2 class=\"indice__titulo\" id=\"indice-titulo\">Todos os trabalhos</h2>\n    <!-- Os filtros: data-filtro=\"todos\" mostra tudo; os outros mostram as linhas com o mesmo data-cat -->\n    <div class=\"indice__filtros\" role=\"group\" aria-label=\"Filtrar por frente\">\n      <button class=\"pilula pilula--tinta\" data-filtro=\"todos\" aria-pressed=\"true\">Todos</button>\n      <button class=\"pilula\" data-filtro=\"psicoterapia\" aria-pressed=\"false\">Psicoterapia</button>\n      <button class=\"pilula\" data-filtro=\"musica\" aria-pressed=\"false\">Música</button>\n      <button class=\"pilula\" data-filtro=\"escrita\" aria-pressed=\"false\">Escrita</button>\n      <button class=\"pilula\" data-filtro=\"cenicas\" aria-pressed=\"false\">Artes cênicas</button>\n      <button class=\"pilula\" data-filtro=\"visuais\" aria-pressed=\"false\">Artes visuais</button>\n      <button class=\"pilula\" data-filtro=\"formacao\" aria-pressed=\"false\">Formação</button>\n    </div>\n  </header>\n  <!-- Uma linha por item da trajetória (trabalhos e currículo), em ordem cronológica crescente: período (no formato\n       rico — \"desde AAAA\" para o que segue, \"AAAA–AAAA\" para o encerrado, \"AAAA\" para o marco pontual), nome, frente,\n       cidade, o filtro em data-cat, a foto e a descrição. Os itens sem ano confirmado ficam no fim, com \"—\".\n       A descrição nasce recolhida e se revela embaixo da linha: no hover com o mouse, e no toque pelo primeiro\n       toque na linha (a classe .aberta, via indice.js). A foto aparece pequena na linha no celular e grande,\n       seguindo o cursor, no computador — nos dois casos, um círculo cortado no meio da foto. -->\n  ",
   "itens": [
    {
     "cat": "formacao",
     "ano": "2007",
     "nome": "Início dos estudos de música",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/violino.webp",
     "descricaoHTML": "Violino com Carla Cadêlha, no Conservatório Pernambucano de Música."
    },
    {
     "cat": "musica",
     "ano": "2010–2011",
     "nome": "Orquestra Sinfônica Jovem do CPM",
     "frente": "Música",
     "cidade": "Recife",
     "foto": "./trabalhos/orquestra.webp",
     "descricaoHTML": "Violinista, sob regência de José Renato Accioly."
    },
    {
     "cat": "musica",
     "ano": "2010–2023",
     "nome": "Grupo Allegretto",
     "frente": "Música",
     "cidade": "Recife",
     "foto": "./trabalhos/gamba.webp",
     "descricaoHTML": "Viola da gamba no grupo de música antiga dirigido por Alberto Guerra."
    },
    {
     "cat": "musica",
     "ano": "2010–2012",
     "nome": "Ensemble Barroco Sonoro Ofício",
     "frente": "Música",
     "cidade": "Recife",
     "foto": "./trabalhos/musica.webp",
     "descricaoHTML": "Música antiga, sob direção do maestro Sérgio Dias."
    },
    {
     "cat": "formacao",
     "ano": "2010–2014",
     "nome": "Curso Técnico em Violino — CPM",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/violino.webp",
     "descricaoHTML": "Cursado e não concluído."
    },
    {
     "cat": "musica",
     "ano": "2011–2012",
     "nome": "Orquestra de Câmara da UFPE",
     "frente": "Música",
     "cidade": "Recife",
     "foto": "./trabalhos/musica.webp",
     "descricaoHTML": "Violinista; em 2012, a série de concertos de Brandemburgo."
    },
    {
     "cat": "formacao",
     "ano": "2012–2016",
     "nome": "Graduação em Psicologia — UNIFAFIRE",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/sobre.webp",
     "descricaoHTML": "A formação de base da prática clínica."
    },
    {
     "cat": "formacao",
     "ano": "2012–2016",
     "nome": "Eventos acadêmicos",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/heroi.webp",
     "descricaoHTML": "Congressos de iniciação científica, Encontros Nietzsche, CineClube FAFIRE, entre outros."
    },
    {
     "cat": "formacao",
     "ano": "2015",
     "nome": "Minicurso Nietzsche — UNICAP",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/escrita.webp",
     "descricaoHTML": "Formação complementar na UNICAP."
    },
    {
     "cat": "formacao",
     "ano": "2016",
     "nome": "Monitoria de Psicopatologia II",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/consultorio.webp",
     "descricaoHTML": "Monitor prático e teórico no Hospital Psiquiátrico Ulysses Pernambucano (HUP)."
    },
    {
     "cat": "formacao",
     "ano": "2016",
     "nome": "Estágios em psicologia",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/sala1.webp",
     "descricaoHTML": "CEPARVS, CERVAC e Clínica Paula Frassinetti: clínica, violência sexual e doméstica, deficiência."
    },
    {
     "cat": "formacao",
     "ano": "2016",
     "nome": "TCC — Corpo e Nietzsche",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/escrita.webp",
     "descricaoHTML": "\"Corpo: relações entre a Gestalt-terapia e a filosofia nietzschiana\", orientação de José Hermes de Azevedo Júnior."
    },
    {
     "cat": "cenicas",
     "ano": "Desde 2013",
     "nome": "DIG",
     "frente": "Artes cênicas",
     "cidade": "Recife",
     "foto": "./trabalhos/ophelia.webp",
     "descricaoHTML": "Ator e dançarino na companhia; Café e Katastrophé, direção de Pollyanna Monteiro e Paulo Michelotto."
    },
    {
     "cat": "formacao",
     "ano": "2017",
     "nome": "Início da trajetória profissional",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/psicoterapia.webp",
     "descricaoHTML": "O ano em que a prática começa a se projetar; a clínica vem em 2019."
    },
    {
     "cat": "visuais",
     "ano": "Desde 2018",
     "nome": "Tatuagem autoral",
     "frente": "Artes visuais",
     "cidade": "Recife",
     "foto": "./trabalhos/tatuagem.webp",
     "descricaoHTML": "Handpoke e desenho autoral, na <a href=\"https://www.instagram.com/tatuapele/\" target=\"_blank\" rel=\"noopener\">@tatuapele</a>."
    },
    {
     "cat": "formacao",
     "ano": "2019",
     "nome": "CRP 02/22025",
     "frente": "Formação",
     "cidade": "Pernambuco",
     "foto": "./trabalhos/heroi.webp",
     "descricaoHTML": "O registro profissional de psicólogo."
    },
    {
     "cat": "psicoterapia",
     "ano": "Desde 2019",
     "nome": "Consultório particular",
     "frente": "Psicoterapia",
     "cidade": "Recife e on-line",
     "foto": "./trabalhos/psicoterapia.webp",
     "descricaoHTML": "Psicoterapia de orientação psicanalítica, em Recife e on-line."
    },
    {
     "cat": "psicoterapia",
     "ano": "2019–2020",
     "nome": "Programa ATITUDE",
     "frente": "Psicologia social",
     "cidade": "Pernambuco",
     "foto": "./trabalhos/consultorio.webp",
     "descricaoHTML": "Técnico social em psicologia (SPVD), no Centro de Prevenção às Dependências."
    },
    {
     "cat": "psicoterapia",
     "ano": "Desde 2021",
     "nome": "APSIQUÊ",
     "frente": "Psicoterapia",
     "cidade": "Recife",
     "foto": "./trabalhos/apsique.webp",
     "descricaoHTML": "O espaço de psicologia, arte e cultura na Galeria Joana d'Arc; desde agosto de 2026, em sociedade com Raiza Cardoso. <a href=\"https://www.instagram.com/apsique.cultura/\" target=\"_blank\" rel=\"noopener\">@apsique.cultura</a>"
    },
    {
     "cat": "formacao",
     "ano": "Desde 2023",
     "nome": "Pós-graduação — FAMEESP",
     "frente": "Formação",
     "cidade": "—",
     "foto": "./trabalhos/sobre.webp",
     "descricaoHTML": "Semiótica e Análise do Discurso; atualmente trancada."
    },
    {
     "cat": "escrita",
     "ano": "Desde 2024",
     "nome": "Desejo Instinto",
     "frente": "Escrita",
     "cidade": "On-line",
     "foto": "./trabalhos/escrita.webp",
     "descricaoHTML": "A newsletter no <a href=\"https://desejoinstinto.substack.com\" target=\"_blank\" rel=\"noopener\">Substack</a>: corpo, silêncio e linguagem."
    },
    {
     "cat": "formacao",
     "ano": "2026",
     "nome": "Semana da Música Antiga",
     "frente": "Formação",
     "cidade": "—",
     "foto": "./trabalhos/violino.webp",
     "descricaoHTML": "Participação no evento."
    },
    {
     "cat": "musica",
     "ano": "Desde 2026",
     "nome": "Komma",
     "frente": "Música",
     "cidade": "Recife",
     "foto": "./komma-logo.webp",
     "descricaoHTML": "Afinador e metrônomo de precisão, construídos por ele — as ferramentas do músico feitas com ouvido de violinista. Em construção. <a href=\"https://www.instagram.com/komma.tuner/\" target=\"_blank\" rel=\"noopener\">@komma.tuner</a>"
    },
    {
     "cat": "formacao",
     "ano": "Desde 2026",
     "nome": "Estudos de violino — CPM",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/violino.webp",
     "descricaoHTML": "Retorno ao violino no Conservatório Pernambucano de Música, desde agosto de 2026, com a professora Denise Amorim. <a href=\"https://www.instagram.com/violinonas/\" target=\"_blank\" rel=\"noopener\">@violinonas</a>"
    },
    {
     "cat": "visuais",
     "ano": "Desde 2026",
     "nome": "Artes visuais — @prasinalizar",
     "frente": "Artes visuais",
     "cidade": "Recife",
     "foto": "./trabalhos/pastel.webp",
     "descricaoHTML": "Desenho e pastel oleoso, na <a href=\"https://www.instagram.com/prasinalizar/\" target=\"_blank\" rel=\"noopener\">@prasinalizar</a>."
    },
    {
     "cat": "visuais",
     "ano": "—",
     "nome": "Fotografia autoral",
     "frente": "Artes visuais",
     "cidade": "Recife",
     "foto": "./trabalhos/fotografia.webp",
     "descricaoHTML": "Ensaios autorais e books, pessoais e corporativos. <a href=\"./fotografia\">Portfólio completo de fotografia</a> <a href=\"https://www.instagram.com/salvarimagem/\" target=\"_blank\" rel=\"noopener\">@salvarimagem</a>"
    },
    {
     "cat": "psicoterapia",
     "ano": "—",
     "nome": "Encontros Não-Mono",
     "frente": "Psicoterapia",
     "cidade": "Recife",
     "foto": "./trabalhos/encontros.webp",
     "descricaoHTML": "Rodas de conversa sobre não monogamia, na APSIQUÊ (Galeria Joana d'Arc). <a href=\"https://www.instagram.com/apsique/\" target=\"_blank\" rel=\"noopener\">@apsique</a>"
    },
    {
     "cat": "cenicas",
     "ano": "—",
     "nome": "Risco! Experimental",
     "frente": "Artes cênicas",
     "cidade": "Recife",
     "foto": "./trabalhos/risco.webp",
     "descricaoHTML": "Modelo vivo no grupo de estudo e experimentação do corpo; direção de Bruna Rafaella Ferrer e Vi Brasil."
    },
    {
     "cat": "musica",
     "ano": "—",
     "nome": "Composição",
     "frente": "Música",
     "cidade": "—",
     "foto": "./trabalhos/composicao.webp",
     "descricaoHTML": "Composição autoral; obra registrada: \"Híbrido\" (2024), criação conjunta com Van Drunen."
    },
    {
     "cat": "formacao",
     "ano": "—",
     "nome": "Encontros de Música Antiga",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/orquestra.webp",
     "descricaoHTML": "Edições VII a X — violino barroco, dança barroca e viola da gamba, com Raquel Aranha, Xavier Julien-Laferrière e Mário Orlando."
    },
    {
     "cat": "formacao",
     "ano": "—",
     "nome": "Mostras de Instrumentos Históricos",
     "frente": "Formação",
     "cidade": "Recife",
     "foto": "./trabalhos/gamba.webp",
     "descricaoHTML": "III Mostra: oficina de viola da gamba com Cecília Aprigliano; IV Mostra: classe de violino barroco com Raquel Aranha."
    },
    {
     "cat": "formacao",
     "ano": "—",
     "nome": "Design de Interiores — ESUDA",
     "frente": "Formação",
     "cidade": "—",
     "foto": "./trabalhos/sobre.webp",
     "descricaoHTML": "Graduando em Design de Interiores na Faculdade de Ciências Humanas ESUDA."
    },
    {
     "cat": "formacao",
     "ano": "—",
     "nome": "Nietzsche como Psicólogo",
     "frente": "Formação",
     "cidade": "—",
     "foto": "./trabalhos/escrita.webp",
     "descricaoHTML": "Curso complementar de filosofia, 8h, na Razão Inadequada."
    }
   ],
   "conta": {
    "visiveis": 34,
    "total": 34
   },
   "notaConta": "O contador estático do HTML diz 34, mas a lista tem 33 itens — o indice.js do site recalcula os visíveis ao vivo. Divergência herdada do ar, preservada na migração."
  },
  "contato": {
   "fotosFlutuantes": [
    {
     "src": "./trabalhos/galeria5.webp",
     "x": 9,
     "y": 16,
     "w": 14,
     "p": 0.95
    },
    {
     "src": "./trabalhos/rio.webp",
     "x": 88,
     "y": 26,
     "w": 13,
     "p": 1
    },
    {
     "src": "./trabalhos/heroi.webp",
     "x": 71,
     "y": 4,
     "w": 8,
     "p": 0.7
    },
    {
     "src": "./trabalhos/sala1.webp",
     "x": 69,
     "y": 58,
     "w": 7.5,
     "p": 0.6
    },
    {
     "src": "./trabalhos/galeria1.webp",
     "x": 78,
     "y": 42,
     "w": 6.5,
     "p": 0.5
    },
    {
     "src": "./trabalhos/sobre.webp",
     "x": 23,
     "y": 6,
     "w": 6,
     "p": 0.4
    },
    {
     "src": "./trabalhos/galeria3.webp",
     "x": 25,
     "y": 52,
     "w": 5.5,
     "p": 0.4
    },
    {
     "src": "./trabalhos/espaco2.webp",
     "x": 39,
     "y": 8,
     "w": 4.5,
     "p": 0.3
    },
    {
     "src": "./trabalhos/galeria4.webp",
     "x": 58,
     "y": 12,
     "w": 4.5,
     "p": 0.3
    },
    {
     "src": "./trabalhos/consultorio.webp",
     "x": 13,
     "y": 64,
     "w": 5,
     "p": 0.35
    },
    {
     "src": "./trabalhos/musica.webp",
     "x": 97,
     "y": 6,
     "w": 6,
     "p": 0.5
    },
    {
     "src": "./trabalhos/escrita.webp",
     "x": 36,
     "y": 66,
     "w": 3.5,
     "p": 0.25
    },
    {
     "src": "./trabalhos/fotografia.webp",
     "x": 60,
     "y": 70,
     "w": 4,
     "p": 0.3
    },
    {
     "src": "./trabalhos/psique3.webp",
     "x": 3,
     "y": 48,
     "w": 6,
     "p": 0.55
    }
   ],
   "citacaoHTML": "<figure class=\"citacao\">\n    <blockquote><span class=\"citacao__linha\">Entre corpo, silêncio e linguagem, há uma força que nos move.</span> <span class=\"citacao__linha\">Chamamos de <span class=\"citacao__destaque\">desejo</span>. Chamamos de <span class=\"citacao__destaque\">instinto</span>.</span></blockquote>\n  </figure>"
  }
 },
 "saude": {
  "dominioConectado": true,
  "https": true,
  "ultimaPublicacao": null
 },
 "migradoEm": "2026-12-25T16:15:54.992997Z",
 "criadoEm": "2026-12-25T16:15:54.992997Z",
 "atualizadoEm": "2026-12-25T16:15:54.992997Z"
};

export const SEMENTE_JONAS_MUSICA_V27 = {
 "versaoEstado": 2,
 "tipo": "jonas",
 "id": "jonas-musica",
 "pagina": {
  "nome": "Música",
  "caminho": "musica.html",
  "formato": "linha-do-tempo",
  "familia": "",
  "profundidade": 0,
  "usaGlobais": true,
  "dono": "desejonas",
  "repo": "jonasaraujo",
  "url": "https://jonasaraujo.com/musica"
 },
 "cabeca": {
  "tituloAba": "Música | Jonas Araújo",
  "ogTitulo": "Música | Jonas Araújo",
  "descricao": "Música de Jonas Araújo: orquestras, música antiga, violino no CPM, composição e o Komma — Recife.",
  "ogImagem": "https://jonasaraujo.com/fotografia/bio.jpg",
  "ogUrl": "https://jonasaraujo.com/musica",
  "temaCor": "#f8f4ef",
  "assetsHTML": "<script type=\"module\" crossorigin src=\"./assets/modulepreload-polyfill-P2Xu9kJm.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/nav-lR23fv25.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/fotografia-kiYPyMh_.js\"></script>\n<link rel=\"stylesheet\" crossorigin href=\"./assets/frente-DbL6Tb_l.css\">",
  "headExtraHTML": "",
  "varianteScripts": "completa"
 },
 "conteudo": {
  "titulo": "Música",
  "intro": "Comecei pela música. Em 2007, passei a estudar violino no Conservatório Pernambucano de Música, o CPM, com a professora Carla Cadêlha.",
  "marcos": [
   {
    "ano": "2007",
    "titulo": "Início dos estudos de violino",
    "textoHTML": "Violino com Carla Cadêlha, no Conservatório Pernambucano de Música (CPM).",
    "foto": {
     "src": "./trabalhos/violino.webp",
     "alt": "",
     "largura": 600,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "2010–2011",
    "titulo": "Orquestra Sinfônica Jovem do CPM",
    "textoHTML": "Violinista na orquestra jovem do Conservatório, sob regência de José Renato Accioly.",
    "foto": {
     "src": "./trabalhos/orquestra.webp",
     "alt": "",
     "largura": 800,
     "altura": 533,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "2010–2023",
    "titulo": "Grupo Allegretto",
    "textoHTML": "Viola da gamba no grupo de música antiga dirigido por Alberto Guerra.",
    "foto": {
     "src": "./trabalhos/gamba.webp",
     "alt": "",
     "largura": 600,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "2010–2012",
    "titulo": "Ensemble Barroco Sonoro Ofício",
    "textoHTML": "Música antiga, sob direção do maestro Sérgio Dias.",
    "foto": {
     "src": "./trabalhos/musica.webp",
     "alt": "",
     "largura": 1600,
     "altura": 1067,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "2011–2012",
    "titulo": "Orquestra de Câmara da UFPE",
    "textoHTML": "Violinista; em 2012, a série de concertos de Brandemburgo com a orquestra.",
    "foto": {
     "src": "./trabalhos/musica.webp",
     "alt": "",
     "largura": 1600,
     "altura": 1067,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "Desde 2026",
    "titulo": "Komma",
    "textoHTML": "Afinador e metrônomo de precisão, construídos por ele — as ferramentas do músico feitas com ouvido de violinista. Em construção. <a href=\"https://www.instagram.com/komma.tuner/\" target=\"_blank\" rel=\"noopener\">@komma.tuner</a>",
    "foto": {
     "src": "./komma-logo.webp",
     "alt": "",
     "largura": 1024,
     "altura": 1024,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "Desde 2026",
    "titulo": "Estudos de violino — CPM",
    "textoHTML": "O retorno ao violino no Conservatório Pernambucano de Música, desde agosto de 2026, com a professora Denise Amorim. <a href=\"https://www.instagram.com/violinonas/\" target=\"_blank\" rel=\"noopener\">@violinonas</a>",
    "foto": {
     "src": "./trabalhos/violino.webp",
     "alt": "",
     "largura": 600,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   },
   {
    "ano": "—",
    "titulo": "Composição",
    "textoHTML": "Composição autoral; obra registrada: “Híbrido” (2024), criação conjunta com Van Drunen.",
    "foto": {
     "src": "./trabalhos/composicao.webp",
     "alt": "",
     "largura": 800,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "musica",
     "preguicosa": true
    }
   }
  ],
  "apoio": {
   "titulo": "Música antiga e formação",
   "itens": [
    {
     "periodo": "2010–2014",
     "texto": "Curso Técnico em Violino — CPM, cursado e não concluído."
    },
    {
     "periodo": "—",
     "texto": "Encontros de Música Antiga, edições VII a X: violino barroco, dança barroca e viola da gamba, com Raquel Aranha, Xavier Julien-Laferrière e Mário Orlando."
    },
    {
     "periodo": "—",
     "texto": "Mostras de Instrumentos Históricos, III e IV: oficina de viola da gamba com Cecília Aprigliano e classe de violino barroco com Raquel Aranha."
    },
    {
     "periodo": "2026",
     "texto": "Semana da Música Antiga, participação no evento."
    }
   ]
  },
  "parametros": {
   "ordem": "crescente"
  }
 },
 "saude": {
  "dominioConectado": true,
  "https": true,
  "ultimaPublicacao": null
 },
 "migradoEm": "2026-12-25T16:15:54.992997Z",
 "criadoEm": "2026-12-25T16:15:54.992997Z",
 "atualizadoEm": "2026-12-25T16:15:54.992997Z"
};

export const SEMENTE_JONAS_ARTES_CENICAS_V27 = {
 "versaoEstado": 2,
 "tipo": "jonas",
 "id": "jonas-artes-cenicas",
 "pagina": {
  "nome": "Artes cênicas",
  "caminho": "artes-cenicas.html",
  "formato": "dois-atos",
  "familia": "",
  "profundidade": 0,
  "usaGlobais": true,
  "dono": "desejonas",
  "repo": "jonasaraujo",
  "url": "https://jonasaraujo.com/artes-cenicas"
 },
 "cabeca": {
  "tituloAba": "Artes cênicas | Jonas Araújo",
  "ogTitulo": "Artes cênicas | Jonas Araújo",
  "descricao": "Artes cênicas de Jonas Araújo: ator e dançarino na DIG, companhia de teatro e dança, e modelo vivo no Risco! Experimental — Recife.",
  "ogImagem": "https://jonasaraujo.com/fotografia/bio.jpg",
  "ogUrl": "https://jonasaraujo.com/artes-cenicas",
  "temaCor": "#f8f4ef",
  "assetsHTML": "<script type=\"module\" crossorigin src=\"./assets/modulepreload-polyfill-P2Xu9kJm.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/nav-lR23fv25.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/fotografia-kiYPyMh_.js\"></script>\n<link rel=\"stylesheet\" crossorigin href=\"./assets/frente-DbL6Tb_l.css\">",
  "headExtraHTML": "",
  "varianteScripts": "completa"
 },
 "conteudo": {
  "titulo": "Artes cênicas",
  "atos": [
   {
    "rotulo": "Ato I · desde 2013 · Recife",
    "titulo": "DIG",
    "textosHTML": [
     "Ator e dançarino na Companhia de Teatro e Dança Pós-Contemporânea D'Improvizzo Gang, dirigida por Pollyanna Monteiro e Paulo Michelotto.",
     "Espetáculos: <em>Café</em>, uma homenagem a Pina Bausch, e <em>Katastrophé</em>, a partir de Samuel Beckett. Registro recente: <em>Ophélia</em>, no Festival JGE (janeiro de 2026)."
    ],
    "foto": {
     "src": "./trabalhos/ophelia.webp",
     "alt": "",
     "largura": 600,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "cenicas",
     "preguicosa": true
    }
   },
   {
    "rotulo": "Ato II · Recife",
    "titulo": "Risco! Experimental",
    "textosHTML": [
     "Modelo vivo no grupo de estudo e experimentação em desenho, modelagem e performances do corpo, dirigido por Bruna Rafaella Ferrer e Vi Brasil.",
     "Participação documentada no SPA das Artes 2026, no Museu Murillo La Greca, com ele creditado como modelo na arte oficial do evento."
    ],
    "foto": {
     "src": "./trabalhos/risco.webp",
     "alt": "",
     "largura": 640,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "cenicas",
     "preguicosa": true
    }
   }
  ]
 },
 "saude": {
  "dominioConectado": true,
  "https": true,
  "ultimaPublicacao": null
 },
 "migradoEm": "2026-12-25T16:15:54.992997Z",
 "criadoEm": "2026-12-25T16:15:54.992997Z",
 "atualizadoEm": "2026-12-25T16:15:54.992997Z"
};

export const SEMENTE_JONAS_ARTES_VISUAIS_V27 = {
 "versaoEstado": 2,
 "tipo": "jonas",
 "id": "jonas-artes-visuais",
 "pagina": {
  "nome": "Artes visuais",
  "caminho": "artes-visuais.html",
  "formato": "triptico",
  "familia": "",
  "profundidade": 0,
  "usaGlobais": true,
  "dono": "desejonas",
  "repo": "jonasaraujo",
  "url": "https://jonasaraujo.com/artes-visuais"
 },
 "cabeca": {
  "tituloAba": "Artes visuais | Jonas Araújo",
  "ogTitulo": "Artes visuais | Jonas Araújo",
  "descricao": "Artes visuais de Jonas Araújo: fotografia autoral, tatuagem autoral em handpoke e desenho e pastel oleoso — Recife.",
  "ogImagem": "https://jonasaraujo.com/fotografia/bio.jpg",
  "ogUrl": "https://jonasaraujo.com/artes-visuais",
  "temaCor": "#f8f4ef",
  "assetsHTML": "<script type=\"module\" crossorigin src=\"./assets/modulepreload-polyfill-P2Xu9kJm.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/nav-lR23fv25.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/fotografia-kiYPyMh_.js\"></script>\n<link rel=\"stylesheet\" crossorigin href=\"./assets/frente-DbL6Tb_l.css\">",
  "headExtraHTML": "",
  "varianteScripts": "completa"
 },
 "conteudo": {
  "titulo": "Artes visuais",
  "intro": "Fora da clínica, o trabalho continua com as mãos e com a imagem: fotografo e tatuo.",
  "paineis": [
   {
    "foto": {
     "src": "./trabalhos/fotografia.webp",
     "alt": "",
     "largura": 1600,
     "altura": 1067,
     "razao": null,
     "classeFigura": "",
     "grupo": "visuais",
     "preguicosa": true
    },
    "periodo": "Recife",
    "titulo": "Fotografia autoral",
    "textoHTML": "Ensaios autorais e books, pessoais e corporativos. <a href=\"https://www.instagram.com/salvarimagem/\" target=\"_blank\" rel=\"noopener\">@salvarimagem</a>",
    "botao": {
     "href": "./fotografia",
     "rotulo": "Portfólio completo de fotografia"
    }
   },
   {
    "foto": {
     "src": "./trabalhos/tatuagem.webp",
     "alt": "",
     "largura": 600,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "visuais",
     "preguicosa": true
    },
    "periodo": "Desde 2018 · Recife",
    "titulo": "Tatuagem autoral",
    "textoHTML": "Handpoke e desenho autoral, na <a href=\"https://www.instagram.com/tatuapele/\" target=\"_blank\" rel=\"noopener\">@tatuapele</a>.",
    "botao": null
   },
   {
    "foto": {
     "src": "./trabalhos/pastel.webp",
     "alt": "",
     "largura": 600,
     "altura": 800,
     "razao": null,
     "classeFigura": "",
     "grupo": "visuais",
     "preguicosa": true
    },
    "periodo": "Desde 2026 · Recife",
    "titulo": "Artes visuais — @prasinalizar",
    "textoHTML": "Desenho e pastel oleoso, na <a href=\"https://www.instagram.com/prasinalizar/\" target=\"_blank\" rel=\"noopener\">@prasinalizar</a>.",
    "botao": null
   }
  ]
 },
 "saude": {
  "dominioConectado": true,
  "https": true,
  "ultimaPublicacao": null
 },
 "migradoEm": "2026-12-25T16:15:54.992997Z",
 "criadoEm": "2026-12-25T16:15:54.992997Z",
 "atualizadoEm": "2026-12-25T16:15:54.992997Z"
};

export const SEMENTE_JONAS_ESCRITA_V27 = {
 "versaoEstado": 2,
 "tipo": "jonas",
 "id": "jonas-escrita",
 "pagina": {
  "nome": "Escrita",
  "caminho": "escrita.html",
  "formato": "capitulos",
  "familia": "",
  "profundidade": 0,
  "usaGlobais": true,
  "dono": "desejonas",
  "repo": "jonasaraujo",
  "url": "https://jonasaraujo.com/escrita"
 },
 "cabeca": {
  "tituloAba": "Escrita | Jonas Araújo",
  "ogTitulo": "Escrita | Jonas Araújo",
  "descricao": "Escrita de Jonas Araújo: Desejo Instinto, a newsletter sobre corpo, silêncio e linguagem, desde 2024 — no Substack.",
  "ogImagem": "https://jonasaraujo.com/fotografia/bio.jpg",
  "ogUrl": "https://jonasaraujo.com/escrita",
  "temaCor": "#f8f4ef",
  "assetsHTML": "<script type=\"module\" crossorigin src=\"./assets/modulepreload-polyfill-P2Xu9kJm.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/nav-lR23fv25.js\"></script>\n<script type=\"module\" crossorigin src=\"./assets/fotografia-kiYPyMh_.js\"></script>\n<link rel=\"stylesheet\" crossorigin href=\"./assets/frente-DbL6Tb_l.css\">",
  "headExtraHTML": "",
  "varianteScripts": "completa"
 },
 "conteudo": {
  "titulo": "Escrita",
  "intro": "Na escrita, mantenho desde 2024 uma newsletter sobre corpo, silêncio e linguagem: o Desejo Instinto.",
  "capitulos": [
   {
    "periodo": "Desde 2024 · On-line",
    "titulo": "Desejo Instinto",
    "textoHTML": "A newsletter no <a href=\"https://desejoinstinto.substack.com\" target=\"_blank\" rel=\"noopener\">Substack</a>: corpo, silêncio e linguagem.",
    "foto": {
     "src": "./trabalhos/escrita.webp",
     "alt": "",
     "largura": 1200,
     "altura": 900,
     "razao": null,
     "classeFigura": "",
     "grupo": "escrita",
     "preguicosa": true
    }
   }
  ],
  "destino": "https://desejoinstinto.substack.com"
 },
 "saude": {
  "dominioConectado": true,
  "https": true,
  "ultimaPublicacao": null
 },
 "migradoEm": "2026-12-25T16:15:54.992997Z",
 "criadoEm": "2026-12-25T16:15:54.992997Z",
 "atualizadoEm": "2026-12-25T16:15:54.992997Z"
};
