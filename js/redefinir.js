// Redefinir para a última publicação (v25 — pedido do Jonas:
// "Nos sites publicados. Seja modelo ou não, opção de redefinir
// ao estado atual da última publicação.").
//
// Módulo PURO (sem DOM, sem armazenamento): decide a base da
// redefinição e calcula o registro redefinido. Quem aplica é o
// app.js, que salva e repinta. A base é o retrato `publicado` do
// registro — gravado a cada publicação pelo Studio. Nas páginas
// dele migradas e ainda não publicadas pelo Studio, o retrato é
// o estado migrado, que É a página viva (fidelidade provada na
// Fase 2) — por isso a redefinição vale "seja modelo ou não".
// Site sem retrato (nunca publicado) não tem para onde voltar:
// a ação nem aparece.

const clone = o => JSON.parse(JSON.stringify(o));

// O registro tem base de redefinição?
export function temPublicado(reg) {
  return !!(reg && reg.publicado);
}

// A data da última publicação, na melhor fonte disponível:
//  1. `publicadoEm` do registro (gravado pelos fluxos de
//     publicação desde a v25);
//  2. `saude.ultimaPublicacao` do retrato (o carimbo que o fluxo
//     de cliente já gravava no estado publicado);
//  3. `atualizadoEm` do retrato (nas páginas dele, o retrato é
//     clone do rascunho no instante da publicação ou da migração).
// null quando nenhuma fonte existe.
export function dataPublicacao(reg) {
  if (!temPublicado(reg)) return null;
  return reg.publicadoEm
    || (reg.publicado.saude && reg.publicado.saude.ultimaPublicacao)
    || reg.publicado.atualizadoEm
    || null;
}

// Como nomear a base na confirmação: "publicação" quando há um
// carimbo de publicação de verdade; "migrado" quando o retrato é
// o estado migrado das páginas dele (a página como está no ar,
// ainda não republicada pelo Studio).
export function origemDaBase(reg) {
  if (!temPublicado(reg)) return null;
  if (reg.publicadoEm || (reg.publicado.saude && reg.publicado.saude.ultimaPublicacao)) return 'publicacao';
  return 'migrado';
}

// Calcula o registro redefinido SEM mutar o original:
//  - o rascunho vira clone do publicado (com carimbo de agora);
//  - o rascunho de ANTES da redefinição entra na pilha de
//    Desfazer como retrato — um Desfazer na sessão traz de volta
//    o que a redefinição descartou (a pilha segue a semântica do
//    commit(): retratos pós-gesto, histIdx apontando o atual);
//  - o publicado não se toca: o site no ar já está nesse estado.
export function registroRedefinido(reg, agoraISO) {
  if (!temPublicado(reg)) return null;
  const historico = (reg.historico || []).slice(0, (reg.histIdx ?? -1) + 1);
  historico.push(JSON.stringify(reg.rascunho));
  const rascunho = clone(reg.publicado);
  rascunho.atualizadoEm = agoraISO;
  return { ...reg, rascunho, historico, histIdx: historico.length - 1 };
}
