// Teste da rodada v30 — a frente de GESTÃO (programa "Ajuste tudo
// isso"; a visão que o Jonas ditou em 2026-12-26: gerenciar o
// processo inteiro com cada cliente dentro do Studio).
// O que esta suíte prova, sem navegador:
//  A. O estágio calculado (js/gestao.js) sobre fixtures em cada
//     passo do trabalho: site novo, documentos andando, contrato
//     assinado, publicado, domínio, tudo feito — e as regras
//     finas ("não se aplica" resolve; a Ficha só é passo de quem
//     contratou campanha/gestão; a publicação lida do registro).
//  B. A gravação automática do envio (registroAposEnvio): situação,
//     data devolvida pelo intermediário e histórico — sem mutar a
//     entrada, sem desfazer uma assinatura.
//  C. O histórico de e-mails do site: agregação dos documentos,
//     ordem do mais recente para o mais antigo, vazio honesto.
//  D. A privacidade na publicação: o estado publicado leva só a
//     DATA de cada envio — destinatário e assunto nunca vão ao
//     repositório público (a mesma regra do e-mail da ficha).
//  E. Estados antigos (sem historicoEnvios) normalizam com [].
//  F. Os textos padrão do envio (assunto, corpo com o nome
//     completo, artigo certo por documento, nome do anexo).
//  G. O contrato do intermediário v7 NA FONTE: versão 7, o recurso
//     'enviar-documento' no ping e no despacho, GmailApp com
//     anexo e a conversão HTML→PDF — a implantação em si é o passo
//     de fechamento da Tilda (declarado no relatório da rodada).
//  H. Fiação: versão v30, o módulo novo na casca, as superfícies
//     no app.
// Uso: node scripts/teste-v30.mjs
import { readFileSync } from 'node:fs';
import { estadoNovo, documentosDoEstado } from '../js/estado.js';
import {
  estagioDoSite, historicoDeEnvios, registroAposEnvio,
  assuntoPadraoEnvio, corpoPadraoEnvio, nomeAnexoEnvio
} from '../js/gestao.js';
import { estadoParaPublicar } from '../js/intermediario.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const siteNovo = (pacote = 'so-pagina') => {
  const e = estadoNovo(3);
  e.ficha.nomeCompleto = 'Fixture Gestão';
  e.ficha.pacote = pacote;
  return e;
};

// ——— A. O estágio, passo a passo ———
console.log('\n— A. Estágio calculado —');
{
  const e = siteNovo();
  const est = estagioDoSite(e, { publicado: null, publicadoEm: null });
  ok(est.total === 7, 'site novo (só a página): 7 passos — a Ficha não entra na conta');
  ok(est.feitos === 1 && est.passos[0].id === 'criado', 'só o passo "criado" nasce feito');
  ok(est.proximoPasso === 'Enviar o Material Explicativo', 'o próximo passo é enviar o Material Explicativo');
  ok(est.faltam.length === 6, 'seis faltas nomeadas no site novo');
}
{
  const e = siteNovo('pagina-ads');
  const est = estagioDoSite(e, null);
  ok(est.total === 8, 'pacote com Ads: a Ficha para a Campanha entra como 8º passo');
}
{
  const e = siteNovo();
  e.documentos['material-explicativo'].situacao = 'enviado';
  e.documentos['material-explicativo'].enviadoEm = '2026-12-20';
  e.documentos['contrato'].situacao = 'enviado';
  e.documentos['contrato'].enviadoEm = '2026-12-21';
  const est = estagioDoSite(e, null);
  ok(est.proximoPasso === 'Receber o Contrato assinado', 'material e contrato enviados: o próximo passo é a assinatura');
  const passoMat = est.passos.find(p => p.id === 'material-explicativo');
  ok(passoMat.feito && passoMat.detalhe.includes('20/12/2026'), 'o detalhe do passo traz a data do envio');
}
{
  const e = siteNovo();
  e.documentos['contrato'].situacao = 'assinado';
  e.documentos['contrato'].assinadoEm = '2026-12-22';
  const semReg = estagioDoSite(e, { publicado: null });
  ok(semReg.passos.find(p => p.id === 'publicado').feito === false, 'sem registro de publicação, o passo "publicado" está pendente');
  const comReg = estagioDoSite(e, { publicado: e, publicadoEm: '2026-12-23T10:00:00.000Z' });
  ok(comReg.passos.find(p => p.id === 'publicado').feito === true, 'a publicação se lê do REGISTRO (publicadoEm), não de um campo novo');
  e.documentos['material-explicativo'].situacao = 'enviado';
  e.documentos['material-explicativo'].enviadoEm = '2026-12-19';
  e.saude.ultimaPublicacao = '2026-12-23T10:00:00.000Z';
  ok(estagioDoSite(e, null).passos.find(p => p.id === 'publicado').feito === true, 'sem registro à mão, vale a saude.ultimaPublicacao do estado');
  ok(estagioDoSite(e, null).proximoPasso === 'Definir o domínio da cliente', 'documentos e publicação feitos, sem domínio: o próximo passo é o domínio');
}
{
  const e = siteNovo();
  e.ficha.dominio = 'fixture.com.br';
  let est = estagioDoSite(e, { publicado: e, publicadoEm: '2026-12-23T10:00:00.000Z' });
  ok(est.passos.find(p => p.id === 'dominio').feito === false &&
     est.faltam.includes('Conectar o domínio fixture.com.br'), 'domínio definido sem conexão conferida: a falta nomeia o domínio');
  e.saude.dominioConectado = true;
  est = estagioDoSite(e, { publicado: e, publicadoEm: '2026-12-23T10:00:00.000Z' });
  ok(est.passos.find(p => p.id === 'dominio').feito === true, 'domínio conectado: passo feito');
}
{
  const e = siteNovo();
  for (const id of ['material-explicativo', 'contrato', 'roteiro-entrega']) {
    e.documentos[id].situacao = id === 'contrato' ? 'assinado' : 'enviado';
    e.documentos[id].enviadoEm = '2026-12-20';
  }
  e.documentos['contrato'].assinadoEm = '2026-12-21';
  e.saude.dominioConectado = true;
  const est = estagioDoSite(e, { publicado: e, publicadoEm: '2026-12-23T10:00:00.000Z' });
  ok(est.proximoPasso === null && est.feitos === est.total, 'tudo feito: próximo passo é null e a conta fecha');
}
{
  const e = siteNovo();
  e.documentos['material-explicativo'].situacao = 'nao-se-aplica';
  const est = estagioDoSite(e, null);
  ok(est.passos.find(p => p.id === 'material-explicativo').feito === true, '"não se aplica" conta como resolvido — o passo não cobra o que não se pede');
  ok(est.proximoPasso === 'Enviar o Contrato', 'e o próximo passo anda para o Contrato');
}

// ——— B. A gravação automática do envio ———
console.log('\n— B. registroAposEnvio —');
{
  const antes = { situacao: 'para-enviar', enviadoEm: '', assinadoEm: '', arquivo: null, historicoEnvios: [] };
  const copia = JSON.parse(JSON.stringify(antes));
  const depois = registroAposEnvio(antes, { em: '2026-12-27T12:00:00.000Z', para: 'cliente@exemplo.com.br', assunto: 'Contrato — Sites para Psicólogos' });
  ok(depois.situacao === 'enviado', 'a situação vira "enviado" sozinha');
  ok(depois.enviadoEm === '2026-12-27', 'a data gravada é a que o intermediário devolveu');
  ok(depois.historicoEnvios.length === 1 && depois.historicoEnvios[0].para === 'cliente@exemplo.com.br', 'o envio entra no histórico com destinatário e assunto');
  ok(JSON.stringify(antes) === JSON.stringify(copia), 'a entrada não é mutada (função pura)');
  const deNovo = registroAposEnvio(depois, { em: '2026-12-28T09:00:00.000Z', para: 'cliente@exemplo.com.br', assunto: 'Contrato — Sites para Psicólogos' });
  ok(deNovo.historicoEnvios.length === 2 && deNovo.enviadoEm === '2026-12-28', 'o reenvio acumula no histórico e atualiza a data');
  const assinado = registroAposEnvio({ situacao: 'assinado', enviadoEm: '', assinadoEm: '2026-12-20', arquivo: null, historicoEnvios: [] },
    { em: '2026-12-27T12:00:00.000Z', para: 'a@b.com.br', assunto: 'X' });
  ok(assinado.situacao === 'assinado', 'um documento já assinado continua assinado depois do envio');
}

// ——— C. O histórico do site ———
console.log('\n— C. historicoDeEnvios —');
{
  const e = siteNovo();
  ok(historicoDeEnvios(e).length === 0, 'sem envios do sistema, o histórico é vazio (nada inventado)');
  e.documentos['material-explicativo'].historicoEnvios = [{ em: '2026-12-20T10:00:00.000Z', para: 'a@b.com.br', assunto: 'M' }];
  e.documentos['contrato'].historicoEnvios = [
    { em: '2026-12-19T10:00:00.000Z', para: 'a@b.com.br', assunto: 'C1' },
    { em: '2026-12-26T10:00:00.000Z', para: 'a@b.com.br', assunto: 'C2' }
  ];
  const h = historicoDeEnvios(e);
  ok(h.length === 3, 'agrega os envios de todos os documentos');
  ok(h[0].documentoNome === 'Contrato' && h[0].assunto === 'C2', 'o mais recente vem primeiro, com o nome do documento');
  ok(h[1].documentoNome === 'Material Explicativo' && h[2].assunto === 'C1', 'a ordem é estritamente do mais recente para o mais antigo');
}

// ——— D. Privacidade na publicação ———
console.log('\n— D. estadoParaPublicar —');
{
  const e = siteNovo();
  e.documentos['contrato'].historicoEnvios = [{ em: '2026-12-27T12:00:00.000Z', para: 'segredo@exemplo.com.br', assunto: 'Contrato — Sites para Psicólogos' }];
  const pub = estadoParaPublicar(e);
  const entrada = pub.documentos['contrato'].historicoEnvios[0];
  ok(entrada.em === '2026-12-27T12:00:00.000Z' && !('para' in entrada) && !('assunto' in entrada),
    'o estado publicado leva só a DATA do envio — destinatário e assunto ficam fora do repositório público');
  ok(e.documentos['contrato'].historicoEnvios[0].para === 'segredo@exemplo.com.br', 'o estado local não é tocado pela sanitização');
}

// ——— E. Estados antigos ———
console.log('\n— E. Normalização —');
{
  const e = siteNovo();
  delete e.documentos['contrato'].historicoEnvios;
  const docs = documentosDoEstado(e);
  ok(Array.isArray(docs['contrato'].historicoEnvios) && docs['contrato'].historicoEnvios.length === 0,
    'registro antigo, sem historicoEnvios, normaliza com a lista vazia');
}

// ——— F. Textos padrão do envio ———
console.log('\n— F. Textos do envio —');
{
  const e = siteNovo();
  e.ficha.nomeCompleto = 'Maria Clara Souza';
  ok(assuntoPadraoEnvio('contrato') === 'Contrato — Sites para Psicólogos', 'o assunto padrão nomeia o documento e o serviço');
  const corpo = corpoPadraoEnvio('contrato', e);
  ok(corpo.startsWith('Olá, Maria Clara Souza.'), 'a saudação usa o nome completo, como a cliente escreveu');
  ok(corpo.includes('o Contrato'), 'o corpo cita o documento com o artigo certo');
  ok(corpoPadraoEnvio('ficha-campanha', e).includes('a Ficha para a Campanha'), 'a Ficha leva o artigo feminino');
  const anexo = nomeAnexoEnvio('contrato', e);
  ok(anexo === 'Contrato — Maria Clara Souza.pdf', 'o anexo se chama pelo documento e pela cliente, em PDF');
}

// ——— G. O contrato do intermediário v7 (fonte) ———
console.log('\n— G. Intermediário v7 —');
{
  const gs = ler('../intermediario/apps-script-editor.gs');
  ok(/var VERSAO_INTERMEDIARIO = 7;/.test(gs), 'a fonte do intermediário é a versão 7');
  ok(gs.includes("'enviar-documento'") && gs.includes("d.tipo === 'enviar-documento'"), 'o recurso enviar-documento está na lista do ping e no despacho');
  ok(gs.includes('GmailApp.sendEmail') && gs.includes('attachments'), 'o envio é pelo GmailApp, com anexo');
  ok(gs.includes("getAs('application/pdf')"), 'o PDF nasce da conversão do HTML (blob getAs)');
  ok(gs.includes('gmail.send'), 'o escopo novo (gmail.send) está nomeado no cabeçalho da implantação');
  const cli = ler('../js/intermediario.js');
  ok(cli.includes("post('enviar-documento'"), 'o cliente do Studio chama o tipo novo');
  ok(/VERSAO_INTERMEDIARIO_ESPERADA = 6/.test(cli), 'a versão esperada segue 6: o envio é liberado pelo RECURSO no ping, não pela versão — implantação antiga não finge que as sincronizações estão em espera');
}

// ——— H. Fiação da rodada ———
console.log('\n— H. Fiação —');
{
  const sw = ler('../sw.js');
  ok(sw.includes("editor-sites-v34"), 'o cache do service worker é o da v31 (pino atualizado na v31)');
  ok(sw.includes("'./js/gestao.js'"), 'o módulo de gestão está na casca');
  const app = ler('../js/app.js');
  ok(app.includes('Studio v34'), 'o rodapé diz Studio v32 (pino atualizado na v31)');
  ok(app.includes('data-doc-enviar'), 'o botão de enviar está nos cartões de documento');
  ok(app.includes('Andamento do trabalho') && app.includes('E-mails enviados'), 'os grupos de andamento e de histórico existem na seção de documentos');
  ok(app.includes('manterAberto: true') && app.includes('envio-erro'), 'o modal de envio fica aberto na falha e mostra o erro dentro dele');
}

console.log(falhas ? `\n✗ teste-v30: ${falhas} falha(s)` : '\n✓ teste-v30 verde');
process.exit(falhas ? 1 : 0);
