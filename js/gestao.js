// Gestão do trabalho com cada cliente (v30) — lógica PURA (sem DOM):
// o estágio calculado do site, o histórico de e-mails enviados pelo
// sistema e os textos padrão do envio. É a materialização da visão
// que o Jonas ditou em 2026-12-26: o Studio não só cria e publica —
// ele GERENCIA o processo com cada cliente, com botões que enviam
// de verdade e um retrato do que falta, calculado dos dados.
//
// Nada aqui é um campo novo para preencher à mão: o estágio deriva
// do que o sistema já sabe (o pedido, os documentos, a publicação,
// o domínio) e o histórico nasce dos envios que o próprio sistema
// fez — nunca de marcação retroativa inventada.

import { DOCUMENTOS_SERVICO, documentosDoEstado, documentoNovo } from './estado.js';

const nomeDoc = id => (DOCUMENTOS_SERVICO.find(d => d.id === id) || {}).nome || id;

// ————————————————— Histórico de e-mails —————————————————
// Cada documento guarda os seus envios feitos PELO SISTEMA em
// `historicoEnvios` ([{ em, para, assunto }], gravados no ato do
// envio bem-sucedido). A linha do tempo do site é a agregação dos
// quatro documentos, do mais recente para o mais antigo.
export function historicoDeEnvios(estado) {
  const docs = documentosDoEstado(estado);
  const lista = [];
  for (const d of DOCUMENTOS_SERVICO) {
    const reg = docs[d.id] || {};
    for (const env of (Array.isArray(reg.historicoEnvios) ? reg.historicoEnvios : [])) {
      if (!env || !env.em) continue;
      lista.push({
        em: env.em,
        documentoId: d.id,
        documentoNome: d.nome,
        para: env.para || '',
        assunto: env.assunto || ''
      });
    }
  }
  lista.sort((a, b) => String(b.em).localeCompare(String(a.em)));
  return lista;
}

// O registro de um documento DEPOIS de um envio bem-sucedido pelo
// sistema: a situação vira "enviado" (um documento já assinado
// continua assinado — o envio não desfaz a assinatura), a data do
// envio é a que o intermediário devolveu e o envio entra no
// histórico. Função pura: devolve o registro novo, sem tocar na
// entrada — quem grava é o app, pelo caminho de sempre.
export function registroAposEnvio(regDoc, envio) {
  const base = { ...documentoNovo(), ...(regDoc || {}) };
  const historico = [...(base.historicoEnvios || []),
    { em: envio.em, para: envio.para || '', assunto: envio.assunto || '' }];
  return {
    ...base,
    situacao: base.situacao === 'assinado' ? 'assinado' : 'enviado',
    enviadoEm: String(envio.em || '').slice(0, 10) || base.enviadoEm,
    historicoEnvios: historico
  };
}

// ————————————————— Textos padrão do envio —————————————————
const ARTIGO_DOC = {
  'material-explicativo': 'o Material Explicativo',
  'contrato': 'o Contrato',
  'roteiro-entrega': 'o Roteiro de Entrega',
  'ficha-campanha': 'a Ficha para a Campanha'
};

export function assuntoPadraoEnvio(docId) {
  return nomeDoc(docId) + ' — Sites para Psicólogos';
}

// Corpo padrão do e-mail de envio: curto, em primeira pessoa, com o
// nome da cliente como ela escreveu (a lição da saudação do
// briefing, v16: nome completo, não a primeira palavra solta).
export function corpoPadraoEnvio(docId, estado) {
  const f = (estado && estado.ficha) || {};
  const nome = f.nomeCompleto || f.nomeProfissional || '';
  const artigo = ARTIGO_DOC[docId] || ('o documento ' + nomeDoc(docId));
  return 'Olá, ' + nome + '.\n\n' +
    'Segue em anexo ' + artigo + ', parte do processo de criação do seu site. ' +
    'Leia com calma — qualquer dúvida, é só responder a este e-mail.\n\n' +
    'Jonas Araújo\nSites para Psicólogos · sites.jonasaraujo.com';
}

// Nome do arquivo PDF que vai anexado.
export function nomeAnexoEnvio(docId, estado) {
  const f = (estado && estado.ficha) || {};
  const nome = f.nomeProfissional || f.nomeCompleto || '';
  return (nomeDoc(docId) + (nome ? ' — ' + nome : '') + '.pdf').replace(/[\\/:*?"<>|]/g, '-');
}

// ————————————————— Estágio do site —————————————————
// Os passos do trabalho com uma cliente, na ordem em que acontecem.
// Cada passo sabe dizer se está feito e o detalhe (a data, o
// domínio). "Não se aplica" num documento conta como resolvido —
// o passo não fica cobrando o que o serviço não pede para ela.
function passoDocumento(docs, docId, rotulo, falta) {
  const reg = docs[docId] || {};
  if (reg.situacao === 'nao-se-aplica') {
    return { id: docId, rotulo, feito: true, detalhe: 'não se aplica a esta cliente', falta: null };
  }
  const feito = reg.situacao === 'enviado' || reg.situacao === 'assinado' || !!reg.enviadoEm;
  return {
    id: docId, rotulo, feito,
    detalhe: feito ? (reg.enviadoEm ? 'enviado em ' + reg.enviadoEm.split('-').reverse().join('/') : 'enviado') : '',
    falta: feito ? null : falta
  };
}

// O retrato calculado: { passos, feitos, total, faltam,
// proximoPasso }. `reg` é o registro do site no aparelho
// ({ publicado, publicadoEm }) — a publicação mora nele, não no
// estado; sem registro (leitura isolada), vale o que o estado sabe
// (saude.ultimaPublicacao).
export function estagioDoSite(estado, reg) {
  const e = estado || {};
  const f = e.ficha || {};
  const docs = documentosDoEstado(e);
  const passos = [];

  passos.push({
    id: 'criado', rotulo: 'Site criado no Studio', feito: true,
    detalhe: e.pedidoOrigem && e.pedidoOrigem.id
      ? 'veio do pedido do briefing, aprovado por você'
      : 'criado por você',
    falta: null
  });

  passos.push(passoDocumento(docs, 'material-explicativo',
    'Material Explicativo enviado', 'Enviar o Material Explicativo'));
  passos.push(passoDocumento(docs, 'contrato',
    'Contrato enviado', 'Enviar o Contrato'));

  const contrato = docs['contrato'] || {};
  const assinado = contrato.situacao === 'assinado' || !!contrato.assinadoEm;
  passos.push({
    id: 'contrato-assinado', rotulo: 'Contrato assinado',
    feito: assinado || contrato.situacao === 'nao-se-aplica',
    detalhe: contrato.situacao === 'nao-se-aplica' ? 'não se aplica a esta cliente'
      : assinado ? (contrato.assinadoEm ? 'assinado em ' + contrato.assinadoEm.split('-').reverse().join('/') : 'assinado') : '',
    falta: (assinado || contrato.situacao === 'nao-se-aplica') ? null : 'Receber o Contrato assinado'
  });

  const publicacao = (reg && (reg.publicadoEm || reg.publicado)) ||
    (e.saude && e.saude.ultimaPublicacao) || null;
  passos.push({
    id: 'publicado', rotulo: 'Site publicado', feito: !!publicacao,
    detalhe: publicacao ? 'publicado em ' + String(typeof publicacao === 'string' ? publicacao : '').slice(0, 10).split('-').reverse().join('/') : '',
    falta: publicacao ? null : 'Publicar o site'
  });

  const dominio = String(f.dominio || '').trim();
  const conectado = !!(e.saude && e.saude.dominioConectado);
  passos.push({
    id: 'dominio', rotulo: 'Domínio no ar', feito: conectado,
    detalhe: conectado ? dominio : (dominio ? dominio + ' — a conexão ainda não foi marcada como conferida' : ''),
    falta: conectado ? null : (dominio ? 'Conectar o domínio ' + dominio : 'Definir o domínio da cliente')
  });

  passos.push(passoDocumento(docs, 'roteiro-entrega',
    'Roteiro de Entrega enviado', 'Enviar o Roteiro de Entrega'));

  // A Ficha para a Campanha só é passo de quem contratou campanha
  // ou gestão — para os outros pacotes ela nem aparece na conta.
  if (f.pacote === 'pagina-ads' || f.pacote === 'gestao') {
    passos.push(passoDocumento(docs, 'ficha-campanha',
      'Ficha para a Campanha enviada', 'Enviar a Ficha para a Campanha'));
  }

  const faltam = passos.filter(p => !p.feito).map(p => p.falta).filter(Boolean);
  return {
    passos,
    feitos: passos.filter(p => p.feito).length,
    total: passos.length,
    faltam,
    proximoPasso: faltam.length ? faltam[0] : null
  };
}
