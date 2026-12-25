// Mensagens ao usuário — português claro, sempre com a causa e o
// próximo passo. NENHUM erro cru (inglês de navegador ou de servidor)
// chega à tela: tudo o que o Publicar e o salvamento mostram passa por
// aqui. (Defeito de 2026-12-25: o modal de publicação mostrou "The
// quota has been exceeded." sem tradução nem explicação.)

export function ehErroCota(e) {
  return !!e && (e.name === 'QuotaExceededError' || e.code === 22 || /quota/i.test(String(e.message || '')));
}

// Erro de sessão: a correção é sempre a mesma (bloquear e entrar de
// novo com a senha), então a mensagem é uma só.
export function erroDeSessao() {
  const e = new Error('Sua sessão expirou ou foi encerrada. Toque em Bloquear e entre de novo com a sua senha para continuar.');
  e.tipo = 'sessao';
  return e;
}

// Traduz qualquer erro para a mensagem que aparece na tela.
export function explicarErro(erro) {
  if (ehErroCota(erro)) {
    return 'O armazenamento deste navegador encheu — as fotos dos sites são o que mais pesa nele. ' +
      'O rascunho continua valendo nesta tela, mas a cópia guardada neste aparelho pode estar incompleta. ' +
      'Publicar pelo intermediário continua funcionando; se o problema repetir, avise a Tilda.';
  }
  if (erro && erro.tipo === 'sessao') return erro.message || erroDeSessao().message;
  const msg = String((erro && erro.message) || '');
  if (/sess[aã]o|autoriz/i.test(msg)) return erroDeSessao().message;
  if ((erro && erro.tipo === 'rede') || erro instanceof TypeError || /failed to fetch|network|conex/i.test(msg)) {
    return 'Sem conexão com o intermediário. Confira a internet deste aparelho e tente de novo — ' +
      'o seu rascunho está salvo aqui e nada se perde.';
  }
  if (erro && erro.tipo === 'resposta') {
    return 'O intermediário respondeu de um jeito inesperado. Tente de novo em alguns instantes; se repetir, avise a Tilda.';
  }
  // Erros do próprio intermediário já nascem em português lá (causa
  // escrita por nós) — passam. Qualquer outra coisa vira a mensagem
  // genérica, sem despejar texto cru na tela.
  if (erro && erro.doIntermediario) return msg;
  return 'Algo deu errado. Tente de novo; se o problema repetir, avise a Tilda com um print desta tela.';
}
