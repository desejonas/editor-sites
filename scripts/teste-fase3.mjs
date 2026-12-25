// Testes da Fase 3 do Studio — documentos por cliente, editor de
// modelos de documentos, banco de mídia, enquadramento fino nas
// galerias do Jonas, arquivar de verdade (a semântica vive na
// interface; aqui testam-se as partes puras) e a higienização do
// estado ao publicar. Rode: node scripts/teste-fase3.mjs
import { readFileSync } from 'node:fs';
import { estadoNovo, estadoDemoBeatriz, documentosDoEstado, midiaBancoDoEstado, DOCUMENTOS_SERVICO } from '../js/estado.js';
import * as DOCS from '../js/documentos.js';
import { MODELOS_DOC_SEMENTE } from '../js/documentos-semente.js';
import { tipoDeMidia, nomeDeMidia, coletarMidiasDoSite, coletarMidiasDaPaginaJonas, juntarBanco, usosDaMidia } from '../js/midia.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { estadoParaPublicar } from '../js/intermediario.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };

// ——— Bloco 1: estado dos documentos ———
console.log('Documentos no estado da cliente:');
const novo = estadoNovo(3);
ok(novo.documentos && Object.keys(novo.documentos).length === 4, 'estadoNovo nasce com os 4 documentos');
ok(Object.values(novo.documentos).every(d => d.situacao === 'para-enviar' && d.arquivo === null), 'todos nascem "para enviar", sem arquivo');
ok(Array.isArray(novo.midiaBanco) && novo.midiaBanco.length === 0, 'estadoNovo nasce com o banco de mídia vazio');
const antigo = documentosDoEstado({ id: 'x' });
ok(Object.keys(antigo).length === 4 && antigo.contrato.situacao === 'para-enviar', 'estado antigo (sem a seção) normaliza para os padrões');
ok(midiaBancoDoEstado({}).length === 0, 'banco ausente normaliza para lista vazia');
const parcial = documentosDoEstado({ documentos: { contrato: { situacao: 'assinado', assinadoEm: '2026-12-20' } } });
ok(parcial.contrato.situacao === 'assinado' && parcial['roteiro-entrega'].situacao === 'para-enviar', 'normalização preserva o que existe e completa o resto');

// ——— Bloco 2: a semente dos mestres ———
console.log('Semente dos modelos (convertida dos documentos reais do serviço):');
ok(Object.keys(MODELOS_DOC_SEMENTE).length === 4, 'os 4 mestres existem');
for (const d of DOCUMENTOS_SERVICO) {
  const m = MODELOS_DOC_SEMENTE[d.id];
  ok(m && m.blocos.length >= 8, `${d.nome}: ${m ? m.blocos.length : 0} blocos`);
}
const clausulas = MODELOS_DOC_SEMENTE.contrato.blocos.filter(b => b.tipo === 'clausula');
ok(clausulas.length >= 15, `contrato tem ${clausulas.length} cláusulas numeradas (≥15)`);
const textosSemente = JSON.stringify(MODELOS_DOC_SEMENTE);
ok(!/\{\{(?![a-z-]+\}\}|manual\|)/.test(textosSemente.replace(/\{\{[a-z-]+(\|[^}]*)?\}\}/g, '')), 'nenhum {{ órfão ou malformado na semente');
ok(!/\[(Nome|e-mail|dominio|CRP|valor|data|WhatsApp|endereço)/.test(textosSemente), 'nenhum marcador [colchete] do HTML original sobrou');
ok(MODELOS_DOC_SEMENTE.contrato.blocos.some(b => b.tipo === 'assinatura'), 'contrato tem bloco de assinatura');
const htmlMaterial = DOCS.gerarDocumentoHTML(
  { nome: 'Material Explicativo', blocos: MODELOS_DOC_SEMENTE['material-explicativo'].blocos }, DOCS.valoresDoEstado(estadoDemoBeatriz()));
ok(htmlMaterial.includes('R$ 1.490') && htmlMaterial.includes('R$ 190'), 'material gerado traz os preços dos pacotes e planos do serviço');

// ——— Bloco 2: preenchimento e renderização ———
console.log('Preenchimento dos campos variáveis:');
const beatriz = estadoDemoBeatriz();
const valores = DOCS.valoresDoEstado(beatriz);
ok(valores['nome-cliente'] === 'Beatriz Lemos', 'nome da cliente vem da ficha');
ok(valores['valor-sessao'] === 'R$ 180', 'valor da sessão vem da ficha (R$ 180)');
const htmlContrato = DOCS.gerarDocumentoHTML(
  { nome: 'Contrato', blocos: MODELOS_DOC_SEMENTE.contrato.blocos }, valores, { 'CPF da cliente': '000.000.000-00' });
ok(!htmlContrato.includes('{{'), 'documento gerado não tem nenhum {{ residual');
ok(htmlContrato.includes('Beatriz Lemos'), 'documento gerado traz o nome da cliente');
const htmlRoteiro = DOCS.gerarDocumentoHTML(
  { nome: 'Roteiro de Entrega', blocos: MODELOS_DOC_SEMENTE['roteiro-entrega'].blocos }, valores);
ok(htmlRoteiro.includes('R$ 180'), 'roteiro gerado traz o valor da sessão da ficha (R$ 180)');
ok(htmlContrato.includes('000.000.000-00'), 'campo manual entra no documento');
ok(htmlContrato.includes('@page') && htmlContrato.includes('size:A4'), 'a folha de impressão é A4');
const faltam = DOCS.camposFaltantes(MODELOS_DOC_SEMENTE.contrato.blocos, valores);
ok(faltam.some(f => f.tipo === 'manual' && /CPF/.test(f.rotulo)), 'camposFaltantes aponta o CPF como campo manual');
ok(!faltam.some(f => f.chave === 'nome-cliente'), 'nome da cliente NÃO falta (a ficha tem)');
const faltamVazio = DOCS.camposFaltantes(MODELOS_DOC_SEMENTE.contrato.blocos, {});
ok(faltamVazio.some(f => f.chave === 'nome-cliente'), 'sem ficha, o nome da cliente aparece como faltante');
const ex = DOCS.valoresExemplo();
ok(ex['nome-cliente'] === 'Beatriz Lemos', 'os dados de exemplo são os da Beatriz (fictícia)');
const mestres = DOCS.normalizarModelos(null);
ok(mestres.modelos.contrato.blocos.length === MODELOS_DOC_SEMENTE.contrato.blocos.length, 'normalizarModelos(null) devolve a semente');
const comHist = DOCS.normalizarModelos({ modelos: { contrato: { blocos: [{ tipo: 'paragrafo', texto: 'x' }], historico: [{ em: '2026-01-01', blocos: [] }] } } });
ok(comHist.modelos.contrato.historico.length === 1 && comHist.modelos['roteiro-entrega'].blocos.length > 0, 'normalização preserva histórico e completa os mestres que faltam');

// ——— Bloco 2: selos no editor ———
console.log('Selos protegidos (textoParaEditor):');
const comSelo = DOCS.textoParaEditor('Olá, {{nome-cliente}}!');
ok(comSelo.includes('class="selo-campo"') && comSelo.includes('data-campo="nome-cliente"') && comSelo.includes('contenteditable="false"'), 'campo vira selo protegido com a origem');
ok(DOCS.textoParaEditor('{{manual|CPF da cliente}}').includes('data-campo="manual"'), 'campo manual vira selo com o rótulo');
const emTag = DOCS.textoParaEditor('<a href="https://wa.me/{{whatsapp}}">falar</a>');
ok(emTag.includes('href="https://wa.me/{{whatsapp}}"') && !emTag.includes('selo-campo'), 'campo dentro de atributo NÃO vira selo (o link continua substituível)');
const htmlFicha = DOCS.gerarDocumentoHTML(
  { nome: 'Ficha', blocos: MODELOS_DOC_SEMENTE['ficha-campanha'].blocos }, valores);
ok(htmlFicha.includes('wa.me/5500000000000'), 'o link de WhatsApp da ficha é substituído de verdade (número da ficha, só dígitos com DDI)');

// ——— Bloco 3: banco de mídia (lógica pura) ———
console.log('Banco de mídia:');
ok(tipoDeMidia('filme.mp4') === 'video' && tipoDeMidia('foto.jpg') === 'foto', 'tipoDeMidia distingue vídeo de foto');
ok(nomeDeMidia('https://x.com/fotos/minha%20foto.jpg') === 'minha foto.jpg', 'nomeDeMidia extrai e decodifica o nome');
ok(coletarMidiasDoSite(beatriz).length === 0, 'Beatriz sem fotos = banco derivado vazio');
const comFoto = estadoDemoBeatriz();
comFoto.fotos.hero.src = 'https://exemplo.com/hero.jpg';
comFoto.fotos.sobre.src = 'https://exemplo.com/hero.jpg';
const col = coletarMidiasDoSite(comFoto);
ok(col.length === 1 && col[0].usos.length === 2, 'o mesmo src em dois slots vira UM item com dois usos');
const retrato = JSON.parse(readFileSync(new URL('../estados/jonas/fotografia-retrato.json', import.meta.url), 'utf8'));
const midiasRetrato = coletarMidiasDaPaginaJonas(retrato);
ok(midiasRetrato.length >= 10, `galeria do retrato rende ${midiasRetrato.length} itens derivados (≥10)`);
ok(midiasRetrato.every(i => i.usos.length >= 1), 'todo item derivado diz onde está usado');
ok(usosDaMidia(retrato, midiasRetrato[0].src).length >= 1, 'usosDaMidia responde pelo src');
const banco = juntarBanco(midiasRetrato, [{ src: 'data:image/jpeg;base64,AAA', tipo: 'foto', nome: 'Nova.jpg' }]);
ok(banco[0].origem === 'banco' && banco.some(i => i.origem === 'pagina'), 'juntarBanco marca registro × derivado sem duplicar');

// ——— Bloco 3: enquadramento fino nas galerias ———
console.log('Enquadramento por foto nas galerias do Jonas:');
const globaisJonas = JSON.parse(readFileSync(new URL('../estados/jonas/globais.json', import.meta.url), 'utf8'));
const semFoco = gerarPaginaJonasHTML(retrato, globaisJonas);
ok(!/object-position/.test(semFoco), 'sem foco definido, a página sai SEM object-position (fidelidade da migração)');
const comFoco = JSON.parse(JSON.stringify(retrato));
const blocoGal = comFoco.conteudo.blocos.find(b => Array.isArray(b.fotos) && b.fotos.length);
blocoGal.fotos[0].foco = { x: 20, y: 80 };
blocoGal.fotos[0].zoom = 2;
const htmlFoco = gerarPaginaJonasHTML(comFoco, globaisJonas);
ok(htmlFoco.includes('object-position:20% 80%'), 'foco {20,80} vira object-position:20% 80%');
ok(htmlFoco.includes('transform:scale(2)'), 'zoom 2 vira transform:scale(2)');

// ——— Privacidade: o arquivo assinado não vai para o repo público ———
console.log('Publicação higienizada:');
const comDoc = estadoDemoBeatriz();
comDoc.documentos = documentosDoEstado(comDoc);
comDoc.documentos.contrato.arquivo = { nome: 'contrato-assinado.pdf', tipo: 'application/pdf', tamanho: 12345, dados: 'data:application/pdf;base64,SEGREDO' };
const pub = estadoParaPublicar(comDoc);
ok(!JSON.stringify(pub).includes('SEGREDO'), 'estadoParaPublicar remove os dados do arquivo assinado');
ok(pub.documentos.contrato.arquivo.nome === 'contrato-assinado.pdf' && pub.documentos.contrato.arquivo.local === true, 'metadados do arquivo ficam, com a marca "local"');
ok(comDoc.documentos.contrato.arquivo.dados.includes('SEGREDO'), 'o estado original (no aparelho) não é tocado');

console.log(falhas ? `\n✗ ${falhas} falha(s)` : '\n✓ Fase 3: tudo certo');
process.exit(falhas ? 1 : 0);
