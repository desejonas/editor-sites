/**
 * Intermediário do Editor de Sites — Sites para Psicólogos
 * ════════════════════════════════════════════════════════════════════
 * O editor (PWA) NÃO guarda segredo nenhum. Quem guarda é este script,
 * nas Propriedades do Script (token do GitHub e chave de IA), e é ele
 * quem faz as operações com conta:
 *
 *   tipo 'publicar' → commit de index.html + estado.json no repositório
 *                     da cliente (organização clientes-jonasaraujo),
 *                     via API do GitHub. O estado publicado fica
 *                     ESPELHADO no repositório do site (backup por site).
 *   tipo 'estado'   → lê o estado.json publicado de um repositório
 *                     (sincronização entre aparelhos do Jonas).
 *   tipo 'adaptar'  → IA OPCIONAL, só textos: pede uma sugestão de
 *                     adaptação à API configurada e devolve o texto.
 *                     Nunca publica, nunca muda layout.
 *
 * IMPLANTAÇÃO (passo do Jonas — ver RUNBOOK do editor):
 *   1. Criar um projeto em script.google.com e colar este arquivo.
 *   2. Configurações do projeto → Propriedades do script:
 *        SEGREDO        = uma senha combinada (a mesma no editor)
 *        GITHUB_TOKEN   = token fine-grained com acesso aos repositórios
 *                         da organização clientes-jonasaraujo (Contents RW)
 *        IA_PROVEDOR    = 'anthropic' | 'openai' | 'gemini' (opcional)
 *        IA_CHAVE       = chave de API do provedor (opcional)
 *        IA_MODELO      = modelo pequeno/barato (opcional)
 *   3. Implantar → Web app → executar como "Eu", acesso "Qualquer pessoa".
 *   4. Colar a URL /exec e o SEGREDO nas Configurações do editor.
 */

var ORG = 'clientes-jonasaraujo';

function props() { return PropertiesService.getScriptProperties(); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (!d.segredo || d.segredo !== props().getProperty('SEGREDO')) {
      return saida({ ok: false, erro: 'Segredo inválido.' });
    }
    if (d.tipo === 'publicar') return saida(publicar(d));
    if (d.tipo === 'estado') return saida(lerEstado(d));
    if (d.tipo === 'adaptar') return saida(adaptar(d));
    return saida({ ok: false, erro: 'Tipo desconhecido: ' + d.tipo });
  } catch (err) {
    return saida({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function saida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ————————————————— GitHub —————————————————
function gh(metodo, caminho, corpo) {
  var token = props().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('GITHUB_TOKEN não configurado nas Propriedades do Script.');
  var resp = UrlFetchApp.fetch('https://api.github.com' + caminho, {
    method: metodo,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    contentType: 'application/json',
    payload: corpo ? JSON.stringify(corpo) : null,
    muteHttpExceptions: true
  });
  var codigo = resp.getResponseCode();
  var json = {};
  try { json = JSON.parse(resp.getContentText()); } catch (e) {}
  if (codigo >= 300) throw new Error('GitHub ' + codigo + ': ' + (json.message || ''));
  return json;
}

function commitArquivo(repo, arquivo, conteudo, mensagem) {
  var caminho = '/repos/' + ORG + '/' + repo + '/contents/' + arquivo;
  var sha = null;
  try { sha = gh('get', caminho).sha; } catch (e) { /* arquivo novo */ }
  var corpo = {
    message: mensagem,
    content: Utilities.base64Encode(conteudo, Utilities.Charset.UTF_8),
    branch: 'main'
  };
  if (sha) corpo.sha = sha;
  return gh('put', caminho, corpo);
}

function publicar(d) {
  if (!d.repo || !d.html || !d.estado) throw new Error('Faltam repo, html ou estado.');
  // Garante o repositório (cria se não existir, público, com Pages na main
  // — a ativação do Pages em si é passo documentado no RUNBOOK).
  try { gh('get', '/repos/' + ORG + '/' + d.repo); }
  catch (e) {
    gh('post', '/orgs/' + ORG + '/repos', {
      name: d.repo, private: false, auto_init: true,
      description: 'Site de cliente — Sites para Psicólogos (gerado pelo Editor de Sites)'
    });
    Utilities.sleep(1500);
  }
  var agora = new Date().toISOString();
  commitArquivo(d.repo, 'estado.json', JSON.stringify(d.estado, null, 2),
    'Editor: estado publicado em ' + agora);
  var r = commitArquivo(d.repo, 'index.html', d.html,
    'Editor: publicação de ' + agora);
  return { ok: true, repo: d.repo, commit: r.commit && r.commit.sha,
           url: 'https://' + ORG + '.github.io/' + d.repo + '/' };
}

function lerEstado(d) {
  var caminho = '/repos/' + ORG + '/' + d.repo + '/contents/estado.json';
  var arq = gh('get', caminho);
  var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
  return { ok: true, estado: JSON.parse(json) };
}

// ————————————————— IA opcional (só textos) —————————————————
function adaptar(d) {
  var provedor = props().getProperty('IA_PROVEDOR');
  var chave = props().getProperty('IA_CHAVE');
  if (!provedor || !chave) {
    return { ok: false, erro: 'IA não configurada no intermediário (é opcional).' };
  }
  var modelo = props().getProperty('IA_MODELO') || '';
  var prompt = 'Adapte o texto a seguir conforme a instrução, mantendo os fatos ' +
    '(nomes, valores, CRP, contatos) EXATAMENTE como estão. Devolva só o texto adaptado.\n\n' +
    'Instrução: ' + (d.instrucao || 'encurtar e deixar claro, no tom do modelo') +
    '\n\nTexto:\n' + d.texto;
  var sugestao = '';
  if (provedor === 'anthropic') {
    var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json',
      headers: { 'x-api-key': chave, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: modelo || 'claude-haiku-4-5', max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }] }),
      muteHttpExceptions: true
    });
    sugestao = (JSON.parse(r.getContentText()).content || []).map(function (b) { return b.text || ''; }).join('');
  } else if (provedor === 'openai') {
    var r2 = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'post', contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + chave },
      payload: JSON.stringify({ model: modelo || 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }] }),
      muteHttpExceptions: true
    });
    sugestao = JSON.parse(r2.getContentText()).choices[0].message.content;
  } else if (provedor === 'gemini') {
    var r3 = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' +
      (modelo || 'gemini-2.0-flash') + ':generateContent?key=' + chave, {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      muteHttpExceptions: true
    });
    var j3 = JSON.parse(r3.getContentText());
    sugestao = j3.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
  } else {
    return { ok: false, erro: 'Provedor de IA desconhecido: ' + provedor };
  }
  return { ok: true, sugestao: sugestao.trim() };
}
