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
 *   tipos 'ler-ajustes-modelos' / 'gravar-ajustes-modelos' (v13) →
 *                     um documento próprio (ajustes-modelos.json) no
 *                     repositório de documentos do Studio
 *                     (studio-documentos): os ajustes de modelo do
 *                     editor, sincronizados entre aparelhos pela
 *                     mesma máquina de commit/leitura dos sites.
 *   tipo 'adaptar'  → IA OPCIONAL, só textos: pede uma sugestão de
 *                     adaptação à API configurada e devolve o texto.
 *                     Nunca publica, nunca muda layout.
 *
 * VERSÃO NOVA (versão 4 do intermediário — Fases 2 e 3 do Studio,
 * dez/2026) — UMA implantação cobre TUDO o que está pendente:
 *   tipos 'ler-ajustes-modelos' / 'gravar-ajustes-modelos' (v13) →
 *                     os ajustes de modelo do editor (documento
 *                     ajustes-modelos.json no repositório
 *                     studio-documentos).
 *   tipos 'ler-globais' / 'gravar-globais' (Fase 2) → os elementos
 *                     globais das páginas do Jonas (menu, rodapé,
 *                     transições) como documento (globais.json) no
 *                     repositório studio-documentos — mesma máquina
 *                     dos ajustes de modelo.
 *   tipos 'publicar-pagina' / 'ler-pagina-estado' (Fase 2) →
 *                     publicação de UMA página do jonasaraujo.com
 *                     (repositório único do dono, com caminho: ex.
 *                     psicoterapia.html + psicoterapia.estado.json
 *                     ao lado). O Studio só chama por ordem expressa
 *                     do Jonas, caso a caso.
 *   tipos 'ler-modelos-documentos' / 'gravar-modelos-documentos'
 *                     (Fase 3) → os modelos-mestre dos documentos do
 *                     serviço (documento modelos-documentos.json no
 *                     repositório studio-documentos).
 *   tipo 'apagar-repo' (Fase 3, Bloco 4) → apaga o repositório de UM
 *                     site de cliente na organização
 *                     clientes-jonasaraujo (o endereço público sai do
 *                     ar). Travas: nunca o repositório de documentos
 *                     do Studio (studio-documentos) e nunca
 *                     repositório fora da organização de clientes —
 *                     os repositórios do dono nem são endereçáveis
 *                     por este tipo.
 *   tipo 'versao'     → ping de versão: responde a versão DESTE
 *                     intermediário e os recursos que ele traz, para
 *                     o Studio mostrar "Intermediário atualizado /
 *                     desatualizado" no rodapé. (Implantação antiga
 *                     nem conhece este tipo — o Studio trata como
 *                     "não confirmado", sem alarme.)
 *   tipos 'receber-pedido' / 'ler-pedidos' / 'gravar-pedidos' e
 *   'ler-opcoes-cliente' / 'gravar-opcoes-cliente' (v20, versão 6
 *   deste intermediário) → os pedidos automáticos do briefing e o
 *                     cardápio de opções da cliente, como documentos
 *                     (pedidos.json / opcoes-cliente.json) no
 *                     repositório studio-documentos. 'receber-pedido'
 *                     é chamado pelo script do briefing (não pelo
 *                     Studio): aceita a chave compartilhada da
 *                     propriedade PEDIDOS_CHAVE, quando definida.
 *   tipo 'enviar-documento' (v30 do Studio, versão 7 deste
 *                     intermediário) → o envio DE VERDADE de um
 *                     documento a uma cliente: o Studio manda o HTML
 *                     do documento (o mesmo que ele mostra em "Ver
 *                     documento"); aqui ele vira PDF (blob de HTML
 *                     convertido com getAs('application/pdf')) e é
 *                     enviado da conta Google do Jonas via GmailApp,
 *                     com o PDF anexado. Devolve a data/hora do
 *                     envio — quem grava o envio no registro do
 *                     documento é o Studio.
 *                     ESCOPOS NOVOS que a implantação da v7 pede no
 *                     consentimento do Google: enviar e-mails em
 *                     nome dele (GmailApp —
 *                     https://www.googleapis.com/auth/gmail.send) e,
 *                     pela conversão HTML→PDF (que o Apps Script faz
 *                     passando pelo Drive), o acesso ao Drive
 *                     (https://www.googleapis.com/auth/drive). A
 *                     tela de consentimento lista os dois de uma
 *                     vez; sem aceitar, o tipo novo não roda — todo
 *                     o resto do intermediário segue como está.
 *
 * LOGIN DO STUDIO (usuário único: o Jonas, em qualquer aparelho):
 *   tipo 'login'             → confere a senha (hash SHA-256 com sal,
 *                              guardado nas Propriedades) e devolve uma
 *                              sessão de 30 dias. Sem opção de criar
 *                              conta: a senha nasce na página de
 *                              configuração (doGet), protegida pelo
 *                              SEGREDO, e trava depois de definida.
 *   tipo 'pedir_redefinicao' → gera um código de uso único (30 min) e
 *                              envia o link de redefinição para o
 *                              EMAIL_DONO via MailApp. Responde sempre
 *                              o mesmo, exista ou não o pedido.
 *   tipo 'redefinir'         → com o código válido, troca a senha e
 *                              encerra todas as sessões.
 *   tipo 'sair'              → encerra a sessão enviada.
 * As operações protegidas aceitam o SEGREDO ou uma sessão válida.
 * Face ID/Touch ID é desbloqueio local do aparelho (no editor), nunca
 * substitui esta senha.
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
 *        EMAIL_DONO     = e-mail do Jonas (destino do link de
 *                         redefinição de senha; nunca sai daqui)
 *   3. Implantar → Web app → executar como "Eu", acesso "Qualquer pessoa".
 *   4. Colar a URL /exec e o SEGREDO nas Configurações do editor.
 *   5. Definir a senha do Studio: abrir a URL /exec no navegador,
 *      digitar o SEGREDO e a senha nova. A página trava para sempre
 *      depois da primeira definição (troca = redefinição por e-mail).
 */

var ORG = 'clientes-jonasaraujo';

// Versão DESTE intermediário e os recursos que ele traz — é o que o
// tipo 'versao' responde ao Studio. Subir a versão a cada leva nova
// de tipos; o Studio compara com a esperada por ele.
var VERSAO_INTERMEDIARIO = 7;
var RECURSOS_INTERMEDIARIO = ['ajustes-modelos', 'globais', 'publicar-pagina', 'modelos-documentos', 'apagar-repo', 'rascunhos', 'pedidos', 'opcoes-cliente', 'enviar-documento'];

function props() { return PropertiesService.getScriptProperties(); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    // A chave também pode vir na URL (?chave=): é assim que a credencial
    // guardada no cofre chega quando a Tilda opera o intermediário
    // (a injeção dela é em parâmetro de URL, nunca no corpo).
    if (e.parameter && e.parameter.chave) {
      if (!d.chave) d.chave = e.parameter.chave;
      if (!d.segredo) d.segredo = e.parameter.chave;
    }
    // Tipos do login: não pedem segredo (a senha/código É a credencial).
    if (d.tipo === 'login') return saida(login(d));
    // Pedido do briefing (v20): quem chama é o script do briefing,
    // não o Studio — a credencial é a chave de pedido compartilhada
    // (propriedade PEDIDOS_CHAVE, quando definida nos dois projetos).
    if (d.tipo === 'receber-pedido') return saida(receberPedido(d));
    if (d.tipo === 'pedir_redefinicao') return saida(pedirRedefinicao());
    if (d.tipo === 'redefinir') return saida(redefinir(d));
    if (d.tipo === 'definir_senha') return saida(definirSenha(d));
    if (d.tipo === 'sair') return saida(sair(d));
    var autorizado = (d.segredo && d.segredo === props().getProperty('SEGREDO')) || sessaoValida(d.sessao);
    if (!autorizado) return saida({ ok: false, erro: 'Não autorizado: faça login no Studio.' });
    if (d.tipo === 'publicar') return saida(publicar(d));
    if (d.tipo === 'estado') return saida(lerEstado(d));
    if (d.tipo === 'ler-ajustes-modelos') return saida(lerAjustesModelos());
    if (d.tipo === 'gravar-ajustes-modelos') return saida(gravarAjustesModelos(d));
    if (d.tipo === 'ler-globais') return saida(lerGlobais());
    if (d.tipo === 'gravar-globais') return saida(gravarGlobais(d));
    if (d.tipo === 'publicar-pagina') return saida(publicarPagina(d));
    if (d.tipo === 'ler-pagina-estado') return saida(lerPaginaEstado(d));
    if (d.tipo === 'ler-modelos-documentos') return saida(lerModelosDocumentos());
    if (d.tipo === 'gravar-modelos-documentos') return saida(gravarModelosDocumentos(d));
    if (d.tipo === 'apagar-repo') return saida(apagarRepo(d));
    if (d.tipo === 'ler-rascunhos') return saida(lerRascunhos());
    if (d.tipo === 'gravar-rascunhos') return saida(gravarRascunhos(d));
    if (d.tipo === 'ler-pedidos') return saida(lerPedidos());
    if (d.tipo === 'gravar-pedidos') return saida(gravarPedidos(d));
    if (d.tipo === 'ler-opcoes-cliente') return saida(lerOpcoesCliente());
    if (d.tipo === 'gravar-opcoes-cliente') return saida(gravarOpcoesCliente(d));
    if (d.tipo === 'enviar-documento') return saida(enviarDocumento(d));
    if (d.tipo === 'versao') return saida({ ok: true, versao: VERSAO_INTERMEDIARIO, recursos: RECURSOS_INTERMEDIARIO });
    if (d.tipo === 'adaptar') return saida(adaptar(d));
    return saida({ ok: false, erro: 'Tipo desconhecido: ' + d.tipo });
  } catch (err) {
    return saida({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Página de configuração inicial: enquanto não há senha definida,
// abrir a URL /exec mostra o formulário (protegido pelo SEGREDO).
// Depois da primeira definição, mostra só "já configurado".
function doGet(e) {
  var tem = !!props().getProperty('SENHA_HASH');
  var titulo = 'Studio — configuração da senha';
  var corpo = tem
    ? '<p>A senha do Studio já está definida. Para trocá-la, use o “Esqueci a senha” na tela de entrada do Studio: o link vai para o e-mail do dono.</p>'
    : '<p>Defina a senha do Studio. Ela vale em qualquer aparelho e é a única forma de entrar (não há criação de conta).</p>' +
      '<label>Segredo (o mesmo das Propriedades do Script)<br><input type="password" id="chave" style="width:100%"></label><br><br>' +
      '<label>Nova senha (mínimo 6 caracteres)<br><input type="password" id="s1" style="width:100%"></label><br><br>' +
      '<label>Repita a senha<br><input type="password" id="s2" style="width:100%"></label><br><br>' +
      '<button onclick="enviar()">Definir a senha</button><p id="msg"></p>' +
      '<script>function enviar(){var s1=document.getElementById(\"s1\").value,s2=document.getElementById(\"s2\").value;' +
      'var msg=document.getElementById(\"msg\");' +
      'if(s1!==s2){msg.textContent=\"As senhas não conferem.\";return;}' +
      'if(s1.length<6){msg.textContent=\"A senha precisa de pelo menos 6 caracteres.\";return;}' +
      'msg.textContent=\"Definindo…\";' +
      'google.script.run.withSuccessHandler(function(j){msg.textContent=j.ok?\"Senha definida. Pode fechar esta página e entrar no Studio.\":(\"Erro: \"+j.erro);})' +
      '.withFailureHandler(function(e){msg.textContent=\"Erro: \"+e.message;})' +
      '.definirSenhaPelaPagina(document.getElementById(\"chave\").value,s1);}</scr' + 'ipt>';
  return HtmlService.createHtmlOutput(
    '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    titulo + '</title><style>body{font-family:system-ui,sans-serif;background:#16130f;color:#f2ead9;max-width:26rem;margin:3rem auto;padding:0 1rem}input{background:#241f18;border:1px solid #4a4234;border-radius:8px;padding:.6rem;color:#f2ead9}button{background:#d9622b;color:#fff;border:0;border-radius:999px;padding:.7rem 1.4rem;font-weight:600}</style></head><body><h1>' +
    titulo + '</h1>' + corpo + '</body></html>');
}

// ————————————————— Login do Studio —————————————————
function sha256hex(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function sal() {
  var s = props().getProperty('SAL');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props().setProperty('SAL', s); }
  return s;
}
function hashSenha(senha) { return sha256hex(sal() + '::' + senha); }

function definirSenha(d) {
  if (props().getProperty('SENHA_HASH')) return { ok: false, erro: 'A senha já está definida. Use a redefinição por e-mail.' };
  if (!d.chave || d.chave !== props().getProperty('SEGREDO')) return { ok: false, erro: 'Segredo inválido.' };
  if (!d.senha || d.senha.length < 6) return { ok: false, erro: 'A senha precisa de pelo menos 6 caracteres.' };
  props().setProperty('SENHA_HASH', hashSenha(d.senha));
  return { ok: true };
}

function definirSenhaPelaPagina(chave, senha) {
  // Porta da página de configuração (google.script.run): a página roda
  // dentro do Apps Script e NÃO alcança o endereço /exec por fetch —
  // o location dela é de outro domínio e o erro morria em silêncio
  // (defeito visto pelo Jonas em 2026-12-25: clicar e nada acontecer).
  return definirSenha({ chave: chave, senha: senha });
}

function login(d) {
  var p = props();
  if (!p.getProperty('SENHA_HASH')) return { ok: false, erro: 'Senha ainda não configurada no intermediário.' };
  var agora = Date.now();
  var falhas = {};
  try { falhas = JSON.parse(p.getProperty('FALHAS') || '{}'); } catch (e) {}
  if (falhas.ate && falhas.ate > agora) return { ok: false, erro: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' };
  if (!d.senha || hashSenha(d.senha) !== p.getProperty('SENHA_HASH')) {
    falhas.n = (falhas.n || 0) + 1;
    if (falhas.n >= 5) { falhas.ate = agora + 5 * 60 * 1000; falhas.n = 0; }
    p.setProperty('FALHAS', JSON.stringify(falhas));
    return { ok: false, erro: 'Senha incorreta.' };
  }
  p.deleteProperty('FALHAS');
  var token = Utilities.getUuid() + Utilities.getUuid();
  var sessoes = lerSessoes();
  var expira = agora + 30 * 24 * 60 * 60 * 1000;
  sessoes[token] = expira;
  gravarSessoes(sessoes);
  return { ok: true, sessao: token, expira: expira };
}

function lerSessoes() {
  var bruto = {};
  try { bruto = JSON.parse(props().getProperty('SESSOES') || '{}'); } catch (e) {}
  var agora = Date.now(), limpo = {};
  Object.keys(bruto).forEach(function (k) { if (bruto[k] > agora) limpo[k] = bruto[k]; });
  return limpo;
}
function gravarSessoes(s) { props().setProperty('SESSOES', JSON.stringify(s)); }
function sessaoValida(token) {
  if (!token) return false;
  var s = lerSessoes();
  return !!(s[token] && s[token] > Date.now());
}
function sair(d) {
  if (d.sessao) { var s = lerSessoes(); delete s[d.sessao]; gravarSessoes(s); }
  return { ok: true };
}

function pedirRedefinicao() {
  var p = props();
  var email = p.getProperty('EMAIL_DONO');
  if (email && p.getProperty('SENHA_HASH')) {
    var token = Utilities.getUuid() + Utilities.getUuid();
    p.setProperty('REDEFINIR', JSON.stringify({ h: sha256hex(token), exp: Date.now() + 30 * 60 * 1000 }));
    MailApp.sendEmail(email, 'Redefinir a senha do Studio',
      'Alguém (provavelmente você) pediu para redefinir a senha do Studio.\n\n' +
      'Abra este link em até 30 minutos e defina a nova senha:\n' +
      'https://studio.jonasaraujo.com/#redefinir=' + token + '\n\n' +
      'O link vale uma única vez. Se não foi você, ignore este e-mail: a senha atual continua valendo.');
  }
  return { ok: true };
}

function redefinir(d) {
  var p = props();
  var reg = null;
  try { reg = JSON.parse(p.getProperty('REDEFINIR') || 'null'); } catch (e) {}
  if (!reg || reg.exp < Date.now() || !d.token || sha256hex(d.token) !== reg.h) {
    return { ok: false, erro: 'Link de redefinição inválido ou expirado. Peça um novo em “Esqueci a senha”.' };
  }
  if (!d.novaSenha || d.novaSenha.length < 6) return { ok: false, erro: 'A nova senha precisa de pelo menos 6 caracteres.' };
  p.setProperty('SENHA_HASH', hashSenha(d.novaSenha));
  p.deleteProperty('REDEFINIR');
  gravarSessoes({}); // troca de senha encerra todas as sessões
  return { ok: true };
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
    // Tenta ligar o GitHub Pages sozinho; se a API recusar, a ativação
    // manual segue documentada no RUNBOOK (não bloqueia a publicação).
    try {
      gh('post', '/repos/' + ORG + '/' + d.repo + '/pages',
         { source: { branch: 'main', path: '/' } });
    } catch (e2) { /* Pages fica para ativação manual */ }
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

// ————————————————— Documento de ajustes de modelo (v13) —————————————————
// Um documento só, num repositório próprio do Studio na organização —
// a mesma máquina (gh + commitArquivo) dos sites de cliente.
var REPO_DOCS = 'studio-documentos';
var ARQ_AJUSTES_MODELOS = 'ajustes-modelos.json';

function lerAjustesModelos() {
  try {
    var arq = gh('get', '/repos/' + ORG + '/' + REPO_DOCS + '/contents/' + ARQ_AJUSTES_MODELOS);
    var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
    return { ok: true, documento: JSON.parse(json) };
  } catch (e) {
    // Repositório/arquivo ainda inexistente = nenhum ajuste gravado.
    return { ok: true, documento: null };
  }
}

function gravarAjustesModelos(d) {
  if (!d.documento) throw new Error('Falta o documento de ajustes de modelo.');
  try { gh('get', '/repos/' + ORG + '/' + REPO_DOCS); }
  catch (e) {
    gh('post', '/orgs/' + ORG + '/repos', {
      name: REPO_DOCS, private: false, auto_init: true,
      description: 'Documentos do Studio — Sites para Psicólogos'
    });
    Utilities.sleep(1500);
  }
  commitArquivo(REPO_DOCS, ARQ_AJUSTES_MODELOS, JSON.stringify(d.documento, null, 2),
    'Studio: ajustes de modelo atualizados');
  return { ok: true };
}

// ————————————————— Elementos globais do jonasaraujo.com (Fase 2) —————————————————
// Mesmo desenho dos ajustes de modelo: um documento no repositório
// de documentos do Studio.
var ARQ_GLOBAIS = 'globais.json';

function lerGlobais() {
  try {
    var arq = gh('get', '/repos/' + ORG + '/' + REPO_DOCS + '/contents/' + ARQ_GLOBAIS);
    var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
    return { ok: true, documento: JSON.parse(json) };
  } catch (e) {
    return { ok: true, documento: null };
  }
}

function gravarGlobais(d) {
  if (!d.documento) throw new Error('Falta o documento de elementos globais.');
  try { gh('get', '/repos/' + ORG + '/' + REPO_DOCS); }
  catch (e) {
    gh('post', '/orgs/' + ORG + '/repos', {
      name: REPO_DOCS, private: false, auto_init: true,
      description: 'Documentos do Studio — Sites para Psicólogos'
    });
    Utilities.sleep(1500);
  }
  commitArquivo(REPO_DOCS, ARQ_GLOBAIS, JSON.stringify(d.documento, null, 2),
    'Studio: elementos globais atualizados');
  return { ok: true };
}

// ————————————————— Rascunhos de sites de cliente (v17) —————————————————
// Um documento (rascunhos.json) no repositório de documentos do
// Studio, pela mesma máquina dos globais: { versao, sites: { id:
// { rascunho, atualizadoEm } } }. É o que faz o MESMO rascunho
// aparecer igual no Mac e no iPhone (antes cada aparelho tinha o
// seu, e as datas divergiam). Quem reconcilia é o Studio: vale o
// atualizadoEm mais novo. Implantação antiga não conhece os tipos:
// a chamada volta erro e o Studio segue só com o aparelho.
var ARQ_RASCUNHOS = 'rascunhos.json';

function lerRascunhos() {
  try {
    var arq = gh('get', '/repos/' + ORG + '/' + REPO_DOCS + '/contents/' + ARQ_RASCUNHOS);
    var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
    return { ok: true, documento: JSON.parse(json) };
  } catch (e) {
    return { ok: true, documento: null };
  }
}

function gravarRascunhos(d) {
  if (!d.documento) throw new Error('Falta o documento de rascunhos.');
  try { gh('get', '/repos/' + ORG + '/' + REPO_DOCS); }
  catch (e) {
    gh('post', '/orgs/' + ORG + '/repos', {
      name: REPO_DOCS, private: false, auto_init: true,
      description: 'Documentos do Studio — Sites para Psicólogos'
    });
    Utilities.sleep(1500);
  }
  commitArquivo(REPO_DOCS, ARQ_RASCUNHOS, JSON.stringify(d.documento, null, 2),
    'Studio: rascunhos sincronizados');
  return { ok: true };
}

// ————————————————— Páginas do jonasaraujo.com (Fase 2) —————————————————
// O repositório do Jonas é UM SÓ com várias páginas (conta dele, não
// a organização de clientes): publicar uma página = commit do HTML
// no caminho dela + o estado ao lado (<base>.estado.json). O Studio
// só chama por ordem expressa dele, caso a caso.
function commitArquivoEm(dono, repo, arquivo, conteudo, mensagem) {
  var caminho = '/repos/' + dono + '/' + repo + '/contents/' + arquivo;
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

function caminhoEstadoDaPagina(caminho) {
  return caminho.replace(/\.html$/, '.estado.json');
}

function publicarPagina(d) {
  if (!d.dono || !d.repo || !d.caminho || !d.html || !d.estado) {
    throw new Error('Faltam dono, repo, caminho, html ou estado.');
  }
  gh('get', '/repos/' + d.dono + '/' + d.repo); // o repo dele já existe — nunca criar aqui
  var agora = new Date().toISOString();
  commitArquivoEm(d.dono, d.repo, caminhoEstadoDaPagina(d.caminho),
    JSON.stringify(d.estado, null, 2), 'Studio: estado de ' + d.caminho + ' em ' + agora);
  var r = commitArquivoEm(d.dono, d.repo, d.caminho, d.html,
    'Studio: publicação de ' + d.caminho + ' em ' + agora);
  return { ok: true, repo: d.dono + '/' + d.repo, caminho: d.caminho,
           commit: r.commit && r.commit.sha };
}

function lerPaginaEstado(d) {
  if (!d.dono || !d.repo || !d.caminho) throw new Error('Faltam dono, repo ou caminho.');
  var arq = gh('get', '/repos/' + d.dono + '/' + d.repo + '/contents/' + caminhoEstadoDaPagina(d.caminho));
  var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
  return { ok: true, estado: JSON.parse(json) };
}

// ————————————————— Modelos de documentos do serviço (Fase 3) —————————————————
// Mesmo desenho dos ajustes de modelo e dos globais: um documento no
// repositório de documentos do Studio.
var ARQ_MODELOS_DOCUMENTOS = 'modelos-documentos.json';

function lerModelosDocumentos() {
  try {
    var arq = gh('get', '/repos/' + ORG + '/' + REPO_DOCS + '/contents/' + ARQ_MODELOS_DOCUMENTOS);
    var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
    return { ok: true, documento: JSON.parse(json) };
  } catch (e) {
    return { ok: true, documento: null };
  }
}

function gravarModelosDocumentos(d) {
  if (!d.documento) throw new Error('Falta o documento de modelos de documentos.');
  try { gh('get', '/repos/' + ORG + '/' + REPO_DOCS); }
  catch (e) {
    gh('post', '/orgs/' + ORG + '/repos', {
      name: REPO_DOCS, private: false, auto_init: true,
      description: 'Documentos do Studio — Sites para Psicólogos'
    });
    Utilities.sleep(1500);
  }
  commitArquivo(REPO_DOCS, ARQ_MODELOS_DOCUMENTOS, JSON.stringify(d.documento, null, 2),
    'Studio: modelos de documentos atualizados');
  return { ok: true };
}

// ————————————————— Apagar site publicado (Fase 3, Bloco 4) —————————————————
// Apaga o repositório de UM site de cliente — o endereço público sai
// do ar. Travas, na ordem:
//   1. o nome vem SEM dono/organização: o caminho é sempre montado
//      com a ORG de clientes — repositório do dono (o site dele, o
//      editor) nem é endereçável por este tipo;
//   2. o repositório de documentos do Studio é recusado pelo nome;
//   3. nome com barra ou vazio é recusado.
// O token precisa de permissão de apagar repositórios da org; sem
// ela, o GitHub responde erro e nada é apagado.
function apagarRepo(d) {
  if (!d.repo || typeof d.repo !== 'string' || /[\/\\]/.test(d.repo)) {
    throw new Error('Nome de repositório inválido.');
  }
  if (d.repo === REPO_DOCS) {
    throw new Error('Este é o repositório de documentos do Studio — ele nunca é apagado.');
  }
  gh('delete', '/repos/' + ORG + '/' + d.repo);
  return { ok: true, repo: ORG + '/' + d.repo };
}

// ————————————————— Pedidos do briefing e cardápio (v20) —————————————————
// Pedidos automáticos: o formulário do briefing (script próprio
// dele) encaminha cada envio para cá (tipo 'receber-pedido'); o
// pedido cai no documento pedidos.json do repositório de
// documentos do Studio e o Studio o lista na seção Pedidos, onde
// o Jonas aprova (vira rascunho de site) ou arquiva. NADA é
// publicado por este caminho — a conversão mora no Studio.
// O cardápio de opções da cliente (o que ela pode escolher no
// briefing, por modelo) é outro documento do mesmo repositório
// (opcoes-cliente.json): o Studio grava; a página do briefing lê
// o arquivo publicado direto do repositório (ele é público, como
// os sites) e cai nos padrões embutidos se a leitura falhar.
var ARQ_PEDIDOS = 'pedidos.json';
var ARQ_OPCOES_CLIENTE = 'opcoes-cliente.json';

function lerDocumentoStudio(arquivo) {
  try {
    var arq = gh('get', '/repos/' + ORG + '/' + REPO_DOCS + '/contents/' + arquivo);
    var json = Utilities.newBlob(Utilities.base64Decode(arq.content)).getDataAsString();
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
}

function gravarDocumentoStudio(arquivo, documento, mensagem) {
  try { gh('get', '/repos/' + ORG + '/' + REPO_DOCS); }
  catch (e) {
    gh('post', '/orgs/' + ORG + '/repos', {
      name: REPO_DOCS, private: false, auto_init: true,
      description: 'Documentos do Studio — Sites para Psicólogos'
    });
    Utilities.sleep(1500);
  }
  commitArquivo(REPO_DOCS, arquivo, JSON.stringify(documento, null, 2), mensagem);
  return { ok: true };
}

function receberPedido(d) {
  // A chave compartilhada é OPCIONAL na implantação: sem a
  // propriedade PEDIDOS_CHAVE definida, o tipo aceita (a URL do
  // intermediário não é pública e o pedido é dado inerte — nada
  // publica sozinho; quem aprova é o Jonas, no Studio). Com a
  // propriedade definida AQUI e no projeto do briefing, a chave
  // errada é recusada.
  var esperada = props().getProperty('PEDIDOS_CHAVE');
  if (esperada && d.chavePedido !== esperada) {
    return { ok: false, erro: 'Chave de pedido inválida.' };
  }
  var p = d.pedido || {};
  var respostas = (p.respostas && typeof p.respostas === 'object') ? p.respostas : {};
  var doc = lerDocumentoStudio(ARQ_PEDIDOS) || { versao: 1, pedidos: [] };
  doc.pedidos = Array.isArray(doc.pedidos) ? doc.pedidos : [];
  var registro = {
    id: 'ped-' + new Date().getTime().toString(36) + '-' + Utilities.getUuid().slice(0, 6),
    recebidoEm: new Date().toISOString(),
    situacao: 'novo',
    respostas: respostas,
    escolhas: (p.escolhas && typeof p.escolhas === 'object') ? p.escolhas
      : (respostas.escolhas && typeof respostas.escolhas === 'object' ? respostas.escolhas : null),
    siteId: null
  };
  doc.pedidos.push(registro);
  // Teto de sanidade: no máximo 200 registros; ao estourar, saem
  // primeiro os já resolvidos (aprovados/arquivados), do mais
  // antigo — pedido novo nunca é descartado em silêncio.
  while (doc.pedidos.length > 200) {
    var idx = doc.pedidos.findIndex(function (x) { return x.situacao !== 'novo'; });
    doc.pedidos.splice(idx >= 0 ? idx : 0, 1);
  }
  gravarDocumentoStudio(ARQ_PEDIDOS, doc, 'Studio: pedido recebido pelo briefing');
  return { ok: true, id: registro.id };
}

function lerPedidos() {
  return { ok: true, documento: lerDocumentoStudio(ARQ_PEDIDOS) };
}

function gravarPedidos(d) {
  if (!d.documento) throw new Error('Falta o documento de pedidos.');
  return gravarDocumentoStudio(ARQ_PEDIDOS, d.documento, 'Studio: pedidos atualizados');
}

function lerOpcoesCliente() {
  return { ok: true, documento: lerDocumentoStudio(ARQ_OPCOES_CLIENTE) };
}

function gravarOpcoesCliente(d) {
  if (!d.documento) throw new Error('Falta o documento de opções da cliente.');
  return gravarDocumentoStudio(ARQ_OPCOES_CLIENTE, d.documento, 'Studio: opções da cliente atualizadas');
}

// ————————————————— Envio de documento por e-mail (v30) —————————————————
// O Studio manda o HTML do documento (gerado por ele, do modelo-
// mestre com os dados da cliente); aqui ele vira PDF e sai da conta
// Google do Jonas para a cliente, com o PDF anexado. O envio é um
// ato DELE, pelo botão dentro do Studio — este tipo nunca é chamado
// por rotina nem por outro sistema. A gravação do envio (situação,
// data, histórico) mora no Studio, com a data que este tipo devolve.
// Limite conhecido da conversão: o conversor do Apps Script NÃO
// baixa recursos externos — as fontes do documento (Google Fonts)
// não entram no PDF, que sai com a fonte padrão do conversor; o
// CSS embutido no próprio HTML (a folha do documento é inline)
// vale inteiro, então texto, estrutura e cores são os do documento.
function enviarDocumento(d) {
  var para = String(d.destinatario || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(para)) {
    throw new Error('O e-mail da cliente está vazio ou não parece um e-mail válido — confira o endereço e tente de novo.');
  }
  var assunto = String(d.assunto || '').trim();
  if (!assunto) throw new Error('Falta o assunto do e-mail.');
  var corpo = String(d.corpo || '');
  var html = String(d.htmlDocumento || '');
  if (!html) throw new Error('Falta o documento para anexar — gere o documento de novo e tente enviar.');
  var nomeAnexo = String(d.nomeAnexo || 'Documento.pdf').replace(/[\\/:*?"<>|]/g, '-');
  if (!/\.pdf$/i.test(nomeAnexo)) nomeAnexo += '.pdf';
  var pdf;
  try {
    pdf = Utilities.newBlob(html, 'text/html', 'documento.html').getAs('application/pdf');
    pdf.setName(nomeAnexo);
  } catch (e) {
    throw new Error('Não consegui gerar o PDF do documento a partir do HTML. Tente de novo; se repetir, envie pelo “Ver documento” (salvar em PDF) e anexe pelo seu e-mail.');
  }
  try {
    GmailApp.sendEmail(para, assunto, corpo, {
      attachments: [pdf],
      name: 'Jonas Araújo · Sites para Psicólogos'
    });
  } catch (e) {
    throw new Error('O Gmail recusou o envio: ' + String(e && e.message || e));
  }
  return { ok: true, enviadoEm: new Date().toISOString(), para: para };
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
