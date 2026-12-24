// Tela de senha do Studio — bloqueio local, dissuasório.
// A senha é do Jonas: criada por ele, guardada só como resumo (hash) —
// a Tilda nunca vê a senha, só o código de ativação (o hash) quando ele
// decide fixá-la no programa.
// NÃO é a segurança de verdade do sistema: quem protege a publicação é o
// segredo do intermediário, que não mora nesta página. Isto aqui impede o
// acesso casual de quem recebe o link.
// O hash é um cyrb53 duplo com sal — de propósito NÃO usa crypto.subtle:
// o resumo precisa ser idêntico em http e https, senão a senha criada
// antes do certificado não abriria depois dele.
(function () {
  // Código de ativação fixo (hash da senha do Jonas). Vazio = ainda não
  // ativado: a criação de senha é oferecida no primeiro aparelho.
  // Preenchido = nenhum aparelho novo oferece criar senha; todos pedem
  // ESTA senha. Trocar a senha gera um código novo (Configurações).
  var HASH_FIXO = '';

  var H_LOCAL = 'studio_gate_hash_local'; // troca de senha feita neste aparelho
  var H_CRIADA = 'studio_gate_hash';      // senha criada no primeiro uso
  var OK = 'studio_gate_ok';

  function cyrb53(str, seed) {
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  function resumo(senha) { return cyrb53('studio::' + senha, 7) + cyrb53(senha + '::studio', 13); }
  function ler(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function hashEfetivo() { return ler(H_LOCAL) || HASH_FIXO || ler(H_CRIADA) || null; }

  // API usada pela tela de Configurações (app.js): ver o código de
  // ativação e trocar a senha sem mexer em código.
  window.StudioSenha = {
    ativado: function () { return !!HASH_FIXO; },
    codigoAtivacao: function () { return hashEfetivo() || ''; },
    trocar: function (atual, nova) {
      var esperado = hashEfetivo();
      if (!esperado) return { erro: 'Nenhuma senha definida ainda.' };
      if (resumo(atual || '') !== esperado) return { erro: 'A senha atual não confere.' };
      if (!nova || nova.length < 4) return { erro: 'A nova senha precisa de pelo menos 4 caracteres.' };
      var h = resumo(nova);
      try {
        localStorage.setItem(H_LOCAL, h);
        // mantém a sessão aberta neste aparelho com a senha nova
        if (localStorage.getItem(OK)) localStorage.setItem(OK, h);
        if (sessionStorage.getItem(OK)) sessionStorage.setItem(OK, h);
      } catch (e) { return { erro: 'Não consegui guardar a nova senha neste navegador.' }; }
      return { ok: true, codigo: h };
    }
  };

  var gate = document.getElementById('gate');
  if (!gate) return;
  var form = document.getElementById('gate-form');
  var senha = document.getElementById('gate-senha');
  var senha2 = document.getElementById('gate-senha2');
  var lembrar = document.getElementById('gate-lembrar');
  var erro = document.getElementById('gate-erro');
  var texto = document.getElementById('gate-texto');
  var botao = document.getElementById('gate-btn');

  function liberar() {
    gate.remove();
    document.body.classList.remove('bloqueado');
  }
  function gravarToken(h) {
    try {
      if (lembrar && lembrar.checked) localStorage.setItem(OK, h);
      else sessionStorage.setItem(OK, h);
    } catch (e) { /* sem armazenamento: pede a senha a cada abertura */ }
  }
  function falhar(msg) {
    erro.textContent = msg;
    erro.hidden = false;
    senha.select();
  }

  var esperado = hashEfetivo();
  var token = null;
  try { token = localStorage.getItem(OK) || sessionStorage.getItem(OK); } catch (e) { /* segue */ }

  if (esperado && token === esperado) { liberar(); return; }

  var criando = !esperado;
  if (criando) {
    texto.textContent = 'Primeira vez neste aparelho: crie a senha do Studio. Ela fica guardada só aqui, como resumo — nem a Tilda a conhece.';
    senha2.hidden = false;
    senha.setAttribute('autocomplete', 'new-password');
    botao.textContent = 'Criar senha e entrar';
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    erro.hidden = true;
    var valor = senha.value || '';
    if (criando) {
      if (valor.length < 4) { falhar('A senha precisa de pelo menos 4 caracteres.'); return; }
      if (valor !== senha2.value) { falhar('As duas senhas não conferem.'); return; }
      var h = resumo(valor);
      try { localStorage.setItem(H_CRIADA, h); } catch (e) { /* vale para esta sessão */ }
      gravarToken(h);
      liberar();
    } else {
      if (resumo(valor) === esperado) {
        gravarToken(esperado);
        liberar();
      } else {
        falhar('Senha incorreta. Tente de novo.');
      }
    }
  });

  var bloquear = document.getElementById('btn-bloquear');
  if (bloquear) {
    bloquear.addEventListener('click', function () {
      try { localStorage.removeItem(OK); sessionStorage.removeItem(OK); } catch (e) { /* ignora */ }
      location.reload();
    });
  }
  if (senha) senha.focus();
})();
