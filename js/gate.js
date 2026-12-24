// Entrada do Studio — dois modos:
//
// MODO ONLINE (intermediário configurado): login de verdade, usuário
// único. A senha mora no intermediário (hash SHA-256 com sal, nas
// Propriedades do Script) — NADA de senha fica no código da página e
// NÃO existe opção de criar senha: a senha nasce na página de
// configuração do intermediário e a troca é por "Esqueci a senha"
// (link de uso único, 30 min, enviado ao e-mail do dono). Entrar de
// qualquer aparelho = senha → sessão de 30 dias guardada no aparelho.
//
// MODO LOCAL (sem intermediário): trava dissuasória por aparelho, como
// rede de segurança até o intermediário ser implantado. A senha é
// criada no primeiro uso daquele aparelho e guardada só como resumo
// (hash cyrb53 duplo com sal, idêntico em http e https de propósito).
// O código de ativação (Configurações) permite fixar esse resumo no
// programa e desligar a criação em aparelhos novos.
//
// FACE ID / TOUCH ID (WebAuthn, nos dois modos): atalho DESTE aparelho.
// A biometria guarda a credencial do aparelho; desbloquear confere a
// assinatura no próprio navegador (crypto.subtle). Nunca substitui a
// senha: no modo online, ela só libera uma sessão já existente; no
// modo local, libera a trava do aparelho. Exige HTTPS (contexto seguro)
// — sem o cadeado, a opção nem aparece.
(function () {
  // A cada abertura, pedir ao navegador que confira se há versão nova
  // do programa (sem isto, o iPhone segura a casca velha por dias).
  if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistration) {
    navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {});
  }
  var HASH_FIXO = '273f78982a4cc04157f49929281d63b0'; // ativado pelo Jonas em 2026-12-24 // código de ativação do modo local (hash, não a senha)

  var CFG = 'editor-sites:config';
  var SES = 'studio_sessao';
  var H_LOCAL = 'studio_gate_hash_local';
  var H_CRIADA = 'studio_gate_hash';
  var OK = 'studio_gate_ok';
  var BIO = 'studio_bio';

  // ————— utilidades —————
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
  function lerConfig() { try { return JSON.parse(lsGet(CFG)) || {}; } catch (e) { return {}; } }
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
  function post(url, corpo) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(corpo)
    }).then(function (r) { return r.json(); });
  }

  // ————— senha local (modo local + Configurações) —————
  function hashLocalEfetivo() { return lsGet(H_LOCAL) || HASH_FIXO || lsGet(H_CRIADA) || null; }
  window.StudioSenha = {
    ativado: function () { return !!HASH_FIXO; },
    online: function () { return !!lerConfig().url; },
    codigoAtivacao: function () { return hashLocalEfetivo() || ''; },
    trocar: function (atual, nova) {
      var esperado = hashLocalEfetivo();
      if (!esperado) return { erro: 'Nenhuma senha local definida.' };
      if (resumo(atual || '') !== esperado) return { erro: 'A senha atual não confere.' };
      if (!nova || nova.length < 4) return { erro: 'A nova senha precisa de pelo menos 4 caracteres.' };
      var h = resumo(nova);
      try {
        localStorage.setItem(H_LOCAL, h);
        if (localStorage.getItem(OK)) localStorage.setItem(OK, h);
        if (sessionStorage.getItem(OK)) sessionStorage.setItem(OK, h);
      } catch (e) { return { erro: 'Não consegui guardar a nova senha neste navegador.' }; }
      return { ok: true, codigo: h };
    }
  };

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
  var cfg = lerConfig();
  var online = !!cfg.url;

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

  // Redefinição vinda do e-mail: #redefinir=<código>
  var matchRedef = (location.hash || '').match(/#redefinir=([\w-]+)/);
  if (online && matchRedef) {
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
      post(cfg.url, { tipo: 'redefinir', token: tokenRedef, novaSenha: senha.value }).then(function (j) {
        botao.disabled = false;
        if (!j.ok) { falhar(j.erro || 'Não foi possível redefinir.'); return; }
        history.replaceState(null, '', location.pathname + location.search);
        location.reload();
      }).catch(function () { botao.disabled = false; falhar('Sem conexão com o intermediário. Tente de novo.'); });
    });
    if (senha) senha.focus();
    return;
  }

  if (online) {
    // ——— modo online: sessão ou login com a senha do intermediário ———
    var ses = lerSessao();
    if (ses && ses.expira > Date.now()) { liberar(); return; }
    texto.textContent = 'Entre com a senha do Studio. A mesma senha vale em qualquer aparelho.';
    btnEsqueci.hidden = false;
    if (StudioBio.ativado() && ses) btnBio.hidden = false;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      erro.hidden = true;
      botao.disabled = true;
      post(cfg.url, { tipo: 'login', senha: senha.value || '' }).then(function (j) {
        botao.disabled = false;
        if (!j.ok) { falhar(j.erro || 'Senha incorreta.'); senha.select(); return; }
        gravarSessao({ t: j.sessao, expira: j.expira }, !lembrar || lembrar.checked);
        liberar();
      }).catch(function () { botao.disabled = false; falhar('Sem conexão com o intermediário. Tente de novo.'); });
    });
    btnEsqueci.addEventListener('click', function () {
      btnEsqueci.disabled = true;
      post(cfg.url, { tipo: 'pedir_redefinicao' }).then(function () {
        avisar('Se o intermediário estiver configurado, o link de redefinição foi enviado para o seu e-mail. Ele vale 30 minutos e uma única vez.');
      }).catch(function () { avisar('Sem conexão com o intermediário. Tente de novo.'); });
    });
    btnBio.addEventListener('click', function () {
      StudioBio.desbloquear().then(function (okBio) {
        var s2 = lerSessao();
        if (okBio && s2 && s2.expira > Date.now()) liberar();
        else if (okBio) falhar('A sessão deste aparelho expirou. Entre com a senha.');
      });
    });
  } else {
    // ——— modo local: trava por aparelho (até o intermediário chegar) ———
    var esperado = hashLocalEfetivo();
    var token = null;
    try { token = localStorage.getItem(OK) || sessionStorage.getItem(OK); } catch (e) { /* segue */ }
    if (esperado && token === esperado) { liberar(); return; }
    if (StudioBio.ativado() && esperado) btnBio.hidden = false;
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
        try { localStorage.setItem(H_CRIADA, h); } catch (e) { /* vale para a sessão */ }
        try {
          if (!lembrar || lembrar.checked) localStorage.setItem(OK, h);
          else sessionStorage.setItem(OK, h);
        } catch (e) { /* ignora */ }
        liberar();
      } else if (resumo(valor) === esperado) {
        try {
          if (!lembrar || lembrar.checked) localStorage.setItem(OK, esperado);
          else sessionStorage.setItem(OK, esperado);
        } catch (e) { /* ignora */ }
        liberar();
      } else {
        falhar('Senha incorreta. Tente de novo.');
        senha.select();
      }
    });
    btnBio.addEventListener('click', function () {
      StudioBio.desbloquear().then(function (okBio) { if (okBio) liberar(); });
    });
  }

  var bloquear = document.getElementById('btn-bloquear');
  if (bloquear) {
    bloquear.addEventListener('click', function () {
      var s = lerSessao();
      try {
        localStorage.removeItem(OK); sessionStorage.removeItem(OK);
        localStorage.removeItem(SES); sessionStorage.removeItem(SES);
      } catch (e) { /* ignora */ }
      if (online && s && s.t) { post(cfg.url, { tipo: 'sair', sessao: s.t }).catch(function () {}); }
      location.reload();
    });
  }
  if (senha) senha.focus();
})();
