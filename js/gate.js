// Entrada do Studio — login de verdade, usuário único.
//
// A senha mora no intermediário (hash SHA-256 com sal, nas Propriedades
// do Script) — NADA de senha fica no código da página e NÃO existe
// opção de criar senha: a senha nasce na página de configuração do
// intermediário e a troca é por "Esqueci a senha" (link de uso único,
// 30 min, enviado ao e-mail do dono). Entrar de qualquer aparelho =
// abrir o Studio e digitar a senha → sessão de 30 dias guardada no
// aparelho (com "Lembrar neste aparelho"). Com sessão guardada, o
// Studio abre direto — inclusive sem conexão; a sincronização acontece
// quando a conexão voltar. Nada se configura por aparelho.
//
// A URL do intermediário é constante do programa (não é segredo — é o
// endereço da porta; quem protege é a senha). Manter igual à de
// js/intermediario.js.
//
// A senha local por aparelho (hash fixo/código de ativação) foi
// APOSENTADA em 2026-12-25: era o quebra-galho de antes do
// intermediário existir e obrigava um ritual por navegador.
//
// FACE ID / TOUCH ID (WebAuthn): atalho DESTE aparelho. A biometria
// guarda a credencial do aparelho; desbloquear confere a assinatura no
// próprio navegador (crypto.subtle). Nunca substitui a senha: ela só
// libera uma sessão já existente neste aparelho. Exige HTTPS (contexto
// seguro) — sem o cadeado, a opção nem aparece.
(function () {
  // A cada abertura, pedir ao navegador que confira se há versão nova
  // do programa (sem isto, o iPhone segura a casca velha por dias).
  if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistration) {
    navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {});
  }
  var URL_INTERMEDIARIO = 'https://script.google.com/macros/s/AKfycbyZSY9BhYKeIOj-bz6k5ISWg0hJQfMnMuyefs8sBF-cKLkFgtKCvbTjFq4uJvEBIZAYVw/exec';
  var SES = 'studio_sessao';
  var BIO = 'studio_bio';

  // ————— utilidades —————
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function b64url(bytes) {
    var s = '', a = new Uint8Array(bytes);
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(txt) {
    var s = txt.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a.buffer;
  }
  function lerSessao() {
    try {
      var bruto = lsGet(SES) || ssGet(SES);
      var s = bruto ? JSON.parse(bruto) : null;
      return s && s.t ? s : null;
    } catch (e) { return null; }
  }
  function gravarSessao(s, lembrar) {
    try {
      if (lembrar) localStorage.setItem(SES, JSON.stringify(s));
      else sessionStorage.setItem(SES, JSON.stringify(s));
    } catch (e) { /* sem armazenamento: sessão só na memória da aba */ }
  }
  function post(corpo) {
    return fetch(URL_INTERMEDIARIO, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(corpo)
    }).then(function (r) { return r.json(); });
  }

  // ————— Face ID / Touch ID (WebAuthn, desbloqueio local) —————
  function derParaRaw(sig) {
    var d = new Uint8Array(sig);
    if (d[0] !== 0x30) throw new Error('assinatura inesperada');
    var i = 2;
    function inteiro() {
      if (d[i] !== 0x02) throw new Error('assinatura inesperada');
      var len = d[i + 1], ini = i + 2, v = d.slice(ini, ini + len);
      while (v.length > 1 && v[0] === 0) v = v.slice(1);
      var out = new Uint8Array(32);
      out.set(v.slice(-32), 32 - Math.min(32, v.length));
      i = ini + len;
      return out;
    }
    var r = inteiro(), s = inteiro(), raw = new Uint8Array(64);
    raw.set(r, 0); raw.set(s, 32);
    return raw.buffer;
  }
  window.StudioBio = {
    disponivel: function () {
      if (!window.isSecureContext || !window.PublicKeyCredential) return Promise.resolve(false);
      if (!PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return Promise.resolve(false);
      return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; });
    },
    ativado: function () { return !!lsGet(BIO); },
    ativar: function () {
      var desafio = crypto.getRandomValues(new Uint8Array(32));
      return navigator.credentials.create({
        publicKey: {
          challenge: desafio,
          rp: { id: location.hostname, name: 'Studio' },
          user: { id: new Uint8Array([1]), name: 'jonas', displayName: 'Jonas' },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
          attestation: 'none',
          timeout: 60000
        }
      }).then(function (cred) {
        if (!cred || !cred.response.getPublicKey) throw new Error('sem chave pública');
        var reg = { id: b64url(cred.rawId), spki: b64url(cred.response.getPublicKey()) };
        localStorage.setItem(BIO, JSON.stringify(reg));
        return { ok: true };
      }).catch(function () {
        return { erro: 'Não foi possível ativar neste aparelho (cancelado ou sem suporte).' };
      });
    },
    desativar: function () { try { localStorage.removeItem(BIO); } catch (e) { /* ignora */ } },
    desbloquear: function () {
      var reg = null;
      try { reg = JSON.parse(lsGet(BIO)); } catch (e) { /* sem registro */ }
      if (!reg) return Promise.resolve(false);
      var desafio = crypto.getRandomValues(new Uint8Array(32));
      var desafioTxt = b64url(desafio);
      return navigator.credentials.get({
        publicKey: {
          challenge: desafio,
          rpId: location.hostname,
          allowCredentials: [{ type: 'public-key', id: unb64url(reg.id) }],
          userVerification: 'required',
          timeout: 60000
        }
      }).then(function (cred) {
        var resp = cred.response;
        var cliente = JSON.parse(new TextDecoder().decode(resp.clientDataJSON));
        if (cliente.challenge !== desafioTxt || cliente.type !== 'webauthn.get') return false;
        return crypto.subtle.digest('SHA-256', resp.clientDataJSON).then(function (hashCliente) {
          var dados = new Uint8Array(resp.authenticatorData.byteLength + hashCliente.byteLength);
          dados.set(new Uint8Array(resp.authenticatorData), 0);
          dados.set(new Uint8Array(hashCliente), resp.authenticatorData.byteLength);
          return crypto.subtle.importKey('spki', unb64url(reg.spki),
            { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']
          ).then(function (chave) {
            return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, chave,
              derParaRaw(resp.signature), dados);
          });
        });
      }).catch(function () { return false; });
    }
  };

  // ————— a tela de entrada —————
  var gate = document.getElementById('gate');
  if (!gate) return;
  var form = document.getElementById('gate-form');
  var senha = document.getElementById('gate-senha');
  var senha2 = document.getElementById('gate-senha2');
  var lembrar = document.getElementById('gate-lembrar');
  var erro = document.getElementById('gate-erro');
  var texto = document.getElementById('gate-texto');
  var botao = document.getElementById('gate-btn');
  var btnBio = document.getElementById('gate-bio');
  var btnEsqueci = document.getElementById('gate-esqueci');

  function liberar() {
    gate.remove();
    document.body.classList.remove('bloqueado');
  }
  function falhar(msg) {
    erro.textContent = msg;
    erro.hidden = false;
  }
  function avisar(msg) {
    erro.textContent = msg;
    erro.hidden = false;
  }

  // Bloquear: encerra a sessão (no servidor e neste aparelho) e volta
  // à tela de entrada. A fiação vem ANTES das ramificações abaixo —
  // quem entra por sessão guardada também precisa do botão vivo.
  var bloquear = document.getElementById('btn-bloquear');
  if (bloquear) {
    bloquear.addEventListener('click', function () {
      var s = lerSessao();
      try {
        localStorage.removeItem(SES); sessionStorage.removeItem(SES);
      } catch (e) { /* ignora */ }
      if (s && s.t) { post({ tipo: 'sair', sessao: s.t }).catch(function () {}); }
      location.reload();
    });
  }

  // Redefinição vinda do e-mail: #redefinir=<código>
  var matchRedef = (location.hash || '').match(/#redefinir=([\w-]+)/);
  if (matchRedef) {
    var tokenRedef = matchRedef[1];
    texto.textContent = 'Defina a nova senha do Studio. Ela passa a valer em todos os aparelhos.';
    senha2.hidden = false;
    senha.setAttribute('autocomplete', 'new-password');
    botao.textContent = 'Redefinir a senha';
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      erro.hidden = true;
      if ((senha.value || '').length < 6) { falhar('A nova senha precisa de pelo menos 6 caracteres.'); return; }
      if (senha.value !== senha2.value) { falhar('As duas senhas não conferem.'); return; }
      botao.disabled = true;
      post({ tipo: 'redefinir', token: tokenRedef, novaSenha: senha.value }).then(function (j) {
        botao.disabled = false;
        if (!j.ok) { falhar(j.erro || 'Não foi possível redefinir.'); return; }
        history.replaceState(null, '', location.pathname + location.search);
        location.reload();
      }).catch(function () { botao.disabled = false; falhar('Sem conexão com o intermediário. Confira a internet e tente de novo.'); });
    });
    if (senha) senha.focus();
    return;
  }

  // ——— sessão guardada válida: abre direto (inclusive sem conexão) ———
  var ses = lerSessao();
  if (ses && ses.expira > Date.now()) { liberar(); return; }

  // ——— login com a senha do intermediário ———
  texto.textContent = 'Entre com a senha do Studio. A mesma senha vale em qualquer aparelho.';
  btnEsqueci.hidden = false;
  if (StudioBio.ativado() && ses) btnBio.hidden = false;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    erro.hidden = true;
    botao.disabled = true;
    post({ tipo: 'login', senha: senha.value || '' }).then(function (j) {
      botao.disabled = false;
      if (!j.ok) { falhar(j.erro || 'Senha incorreta.'); senha.select(); return; }
      gravarSessao({ t: j.sessao, expira: j.expira }, !lembrar || lembrar.checked);
      liberar();
    }).catch(function () { botao.disabled = false; falhar('Sem conexão com o intermediário. Confira a internet e tente de novo.'); });
  });
  btnEsqueci.addEventListener('click', function () {
    btnEsqueci.disabled = true;
    post({ tipo: 'pedir_redefinicao' }).then(function () {
      avisar('Se o intermediário estiver configurado, o link de redefinição foi enviado para o seu e-mail. Ele vale 30 minutos e uma única vez.');
    }).catch(function () { avisar('Sem conexão com o intermediário. Confira a internet e tente de novo.'); });
  });
  btnBio.addEventListener('click', function () {
    StudioBio.desbloquear().then(function (okBio) {
      var s2 = lerSessao();
      if (okBio && s2 && s2.expira > Date.now()) liberar();
      else if (okBio) falhar('A sessão deste aparelho expirou. Entre com a senha.');
    });
  });

  if (senha) senha.focus();
})();
