// Correções de abertura — v23, v24. Quando uma rodada muda o FORMATO
// de um registro que já mora nos aparelhos (a semeadura só entra
// uma vez, protegida pela lista de semeados), a correção é uma
// função versionada que roda na abertura do programa:
//
// - cada correção conhece a IMPRESSÃO DIGITAL do registro antigo
//   (a semente como ela era) e só age sobre a metade do registro
//   (rascunho, publicado) que for EXATAMENTE igual a ela —
//   comparação canônica (js/conversor.js), insensível à ordem das
//   chaves;
// - metade editada pelo Jonas além da semente NÃO é tocada: a
//   correção pula e o caso fica para decisão manual (registrado
//   no relatório da rodada). Nunca sobrescrever edição dele é a
//   regra que esta máquina inteira existe para cumprir;
// - a correção é idempotente por construção: depois de aplicada,
//   o registro não casa mais com a semente antiga, então rodar de
//   novo na próxima abertura é um não-ato. Não há lista de
//   "já aplicadas" para dessincronizar entre aparelhos;
// - a metade corrigida ganha atualizadoEm de agora: é uma mudança
//   real do registro, e é o carimbo novo que faz a versão
//   corrigida vencer a sincronização de rascunhos entre aparelhos
//   (a regra da sincronização é "vale o mais novo").

import { converterParaModelo, igualCanonico } from './conversor.js';
import { SEMENTE_RAIZA_V17 } from './semente-raiza-v17.js';
import { SEMENTE_RAIZA_V23 } from './semente-raiza-v23.js';
import {
  SEMENTE_JONAS_INICIO_V27, SEMENTE_JONAS_MUSICA_V27,
  SEMENTE_JONAS_ARTES_CENICAS_V27, SEMENTE_JONAS_ARTES_VISUAIS_V27,
  SEMENTE_JONAS_ESCRITA_V27
} from './sementes-v28.js';
import { converterInicioV28, converterTextosV28 } from './conversao-v28.js';
import { SEMENTE_PSICOTERAPIA_V30 } from './semente-psicoterapia-v30.js';
import { converterRodapeCampanha } from './rodape-campanha.js';

// Correção v23 nº 1 — Raiza Cardoso: o site dela nasceu do modelo
// Editorial (1), mas a semeadura da v17 o arquivou como modelo 3
// (Claro e acolhedor) com os tokens dela por cima. A prévia vestia
// as fontes e a foto circular do modelo errado; um Publicar
// reconstruiria o site dela na forma errada. A correção troca a
// base para o Editorial garantindo os tokens dela na camada do
// site — a prova contra a página viva está em
// scripts/prova-raiza-editorial.mjs.
// Correção v24 nº 2 — Raiza Cardoso IDÊNTICA ao site no ar. A v23
// trocou a base para o Editorial, mas o conteúdo do registro ainda
// divergia da página viva em dez pontos (a prova da v23 comparava
// identidade — modelo, tokens, fontes —, não igualdade). Esta
// correção grava no registro exatamente o que está no ar, para o
// gerador reproduzir a página viva em texto, imagens e links
// (prova de igualdade completa: scripts/prova-raiza-editorial.mjs):
// públicos do hero vazios (a página não tem a linha "Para"; os
// públicos moram na frase de abordagem), preço no formato puro
// dos outros estados ("180"; o gerador prefixa o "R$"), o botão do
// meio do Como funciona, a foto própria da seção (o consultório),
// o texto completo do Espaço, os pontos finais e apóstrofos como
// estão no ar, o endereço do rodapé em duas linhas, o botão final
// do convite pelo campo que o gerador lê (botaoFinal) e sem a
// linha de preço, e o Sobre com a foto ao lado e o botão
// "Fale comigo". Função pura: devolve cópia, não mexe no original.
export function corrigirRegistroRaizaV24(estado) {
  const e = JSON.parse(JSON.stringify(estado));
  e.abertura.publicos = [];
  e.abertura.publicosLivres = [];
  e.abertura.valor = '180';
  e.comoFunciona.botaoMeio = 'Tirar uma dúvida pelo WhatsApp';
  e.comoFunciona.foto = {
    src: 'https://raizacardoso.com.br/fotos/raiza-consultorio.jpg',
    foco: { x: 50, y: 20 }, focoMobile: null, zoom: 1, pb: false,
    alt: 'Raiza Cardoso em seu consultório'
  };
  e.espaco.texto = 'O atendimento presencial acontece em um consultório na Galeria Joana d’Arc, no Pina, em Recife. Penso o espaço como parte do trabalho: um lugar de escuta, protegido pelo sigilo, onde cada um pode falar de si no seu tempo. Para as crianças, o espaço também acolhe o brincar — jogos, desenhos e histórias são, para elas, um modo de dizer o que ainda não se diz em palavras.';
  e.espaco.enderecoLinha = 'Galeria Joana d’Arc — Av. Herculano Bandeira, 513, Pina, Recife.';
  for (const item of e.faq) {
    if (item.r && item.r.includes('O presencial é na Galeria Joana d’Arc')) {
      item.r = item.r.replace('Galeria Joana d’Arc', "Galeria Joana d'Arc");
    }
  }
  e.ficha.endereco = "Galeria Joana d'Arc\nAv. Herculano Bandeira, 513, Pina, Recife";
  delete e.convite.botao;
  e.convite.botaoFinal = 'Agendar uma primeira conversa';
  e.convite.mostrarPreco = false;
  e.sobre.mostrarFoto = true;
  e.sobre.botao = 'Fale comigo';
  return e;
}

export const CORRECOES_ABERTURA = [
  {
    id: 'raiza-cardoso-editorial-v23',
    siteId: 'raiza-cardoso',
    sementeAntiga: SEMENTE_RAIZA_V17,
    converter: estado => converterParaModelo(estado, 1)
  },
  {
    // A impressão digital desta correção IGNORA o atualizadoEm:
    // quem a v23 já corrigiu tem no lugar do carimbo original o
    // instante daquela correção (diferente em cada aparelho) — o
    // conteúdo é o que tem de casar. Sem isto, a correção da v24
    // nunca alcançaria justamente os aparelhos já corrigidos.
    id: 'raiza-cardoso-identico-v24',
    siteId: 'raiza-cardoso',
    sementeAntiga: SEMENTE_RAIZA_V23,
    ignorarCarimbo: true,
    converter: corrigirRegistroRaizaV24
  },
  // Correções v28 nº 3–7 — CONVERSÃO DE EDITABILIDADE das
  // páginas do Jonas: os campos de HTML cru viram dados (texto
  // rico em segmentos, seções da Início decompostas, ordem das
  // seções, o campo de fotos do túnel). A renderização não muda
  // um byte (prova em scripts/teste-v28.mjs); muda a superfície
  // de edição. ignorarCarimbo como na v24: o conteúdo é o que
  // casa; metade editada além da semente não é tocada e segue
  // rendendo pelo leitor tolerante (gerador e painel aceitam os
  // dois formatos).
  {
    id: 'jonas-inicio-editavel-v28',
    siteId: 'jonas-inicio',
    sementeAntiga: SEMENTE_JONAS_INICIO_V27,
    ignorarCarimbo: true,
    converter: converterInicioV28
  },
  {
    id: 'jonas-musica-editavel-v28',
    siteId: 'jonas-musica',
    sementeAntiga: SEMENTE_JONAS_MUSICA_V27,
    ignorarCarimbo: true,
    converter: converterTextosV28
  },
  {
    id: 'jonas-artes-cenicas-editavel-v28',
    siteId: 'jonas-artes-cenicas',
    sementeAntiga: SEMENTE_JONAS_ARTES_CENICAS_V27,
    ignorarCarimbo: true,
    converter: converterTextosV28
  },
  {
    id: 'jonas-artes-visuais-editavel-v28',
    siteId: 'jonas-artes-visuais',
    sementeAntiga: SEMENTE_JONAS_ARTES_VISUAIS_V27,
    ignorarCarimbo: true,
    converter: converterTextosV28
  },
  {
    id: 'jonas-escrita-editavel-v28',
    siteId: 'jonas-escrita',
    sementeAntiga: SEMENTE_JONAS_ESCRITA_V27,
    ignorarCarimbo: true,
    converter: converterTextosV28
  },
  // Correção v31 nº 8 — PARIDADE DE EDIÇÃO DA CAMPANHA: as
  // linhas do rodapé próprio da Psicoterapia (HTML cru, uma
  // textarea por linha) viram dados — { classe, segmentos } com
  // texto, negrito, quebra e link editáveis por trecho, como a
  // citação do Contato na v28. A renderização não muda um byte
  // (ida-e-volta provada sobre as 6 linhas reais em
  // scripts/teste-v31.mjs); linha fora do esqueleto conhecido
  // fica string e segue rendendo pelo leitor tolerante de
  // js/rodape-campanha.js. ignorarCarimbo como na v24/v28.
  {
    id: 'jonas-psicoterapia-rodape-v31',
    siteId: 'jonas-psicoterapia',
    sementeAntiga: SEMENTE_PSICOTERAPIA_V30,
    ignorarCarimbo: true,
    converter: converterRodapeCampanha
  }
];

// A comparação de uma correção com ignorarCarimbo tira o
// atualizadoEm dos dois lados; o criadoEm continua valendo.
const semCarimbo = estado => {
  const copia = { ...estado };
  delete copia.atualizadoEm;
  return copia;
};

// aplicarCorrecoesDeAbertura(lerRegistro, gravarRegistro)
// ler/gravar são as funções de persistência do app (injetadas para
// este módulo continuar puro e testável fora do navegador).
// Devolve a lista de { correcao, partes: ['rascunho'|'publicado'] }
// do que foi aplicado nesta abertura.
export function aplicarCorrecoesDeAbertura(lerRegistro, gravarRegistro) {
  const aplicadas = [];
  for (const correcao of CORRECOES_ABERTURA) {
    const reg = lerRegistro(correcao.siteId);
    if (!reg) continue;
    const partes = [];
    const agora = new Date().toISOString();
    for (const parte of ['rascunho', 'publicado']) {
      const atual = reg[parte];
      const casa = atual && (correcao.ignorarCarimbo
        ? igualCanonico(semCarimbo(atual), semCarimbo(correcao.sementeAntiga))
        : igualCanonico(atual, correcao.sementeAntiga));
      if (casa) {
        reg[parte] = { ...correcao.converter(atual), atualizadoEm: agora };
        partes.push(parte);
      }
    }
    if (partes.length) {
      gravarRegistro(correcao.siteId, reg);
      aplicadas.push({ correcao: correcao.id, partes });
    }
  }
  return aplicadas;
}
