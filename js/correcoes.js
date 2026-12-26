// Correções de abertura — v23. Quando uma rodada muda o FORMATO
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

// Correção v23 nº 1 — Raiza Cardoso: o site dela nasceu do modelo
// Editorial (1), mas a semeadura da v17 o arquivou como modelo 3
// (Claro e acolhedor) com os tokens dela por cima. A prévia vestia
// as fontes e a foto circular do modelo errado; um Publicar
// reconstruiria o site dela na forma errada. A correção troca a
// base para o Editorial garantindo os tokens dela na camada do
// site — a prova contra a página viva está em
// scripts/prova-raiza-editorial.mjs.
export const CORRECOES_ABERTURA = [
  {
    id: 'raiza-cardoso-editorial-v23',
    siteId: 'raiza-cardoso',
    sementeAntiga: SEMENTE_RAIZA_V17,
    converter: estado => converterParaModelo(estado, 1)
  }
];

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
      if (atual && igualCanonico(atual, correcao.sementeAntiga)) {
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
