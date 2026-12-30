// Teste da rodada v35 — A RODADA DO PAINEL (pedidos dele de
// 2026-12-30):
//  1. Navegação em pastas (grade de pastas → vista com abas e
//     volta) — a fiação mora aqui; o comportamento, no
//     cenario-v35.
//  2. Ciclo de pedidos completo: a mescla com LÁPIDES (o apagar
//     de verdade não ressuscita na sincronização).
//  3. Criações no cabeçalho (+ Novo site com 3 modos e destino;
//     Novo grupo) — fiação.
//  4. Renomear: modelos de fábrica por registro de nomes, com a
//     PROVA da amarração do briefing (o casamento é pelo número);
//     páginas por rotuloStudio, que a publicação remove da cópia.
//  5. Datas de criação: a tabela da pesquisa (18 ids, conferida
//     contra os estados do disco), o carimbo aditivo idempotente
//     e os rótulos (original × migrada × Studio).
// Uso: node scripts/teste-v35.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { MODELOS, modeloPorId, todosOsModelos, registrarNomesModelos } from '../js/presets.js';
import { idModeloDoFormulario, estadoDoPedido, cardapioDoModelo, normalizarOpcoesCliente, mesclarPedidosDoc } from '../js/pedidos.js';
import { DATAS_CRIACAO_ORIGINAL, carimbarDatasOriginais, rotuloDataCriacao, formatarDataISO } from '../js/datas-criacao.js';
import { estadoParaPublicar } from '../js/intermediario.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const lerTxt = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));

const app = lerTxt('../js/app.js');
const html = lerTxt('../index.html');
const css = lerTxt('../css/editor.css');
const sw = lerTxt('../sw.js');

console.log('\n— A. Datas: a tabela da pesquisa —');
{
  const idsTabela = Object.keys(DATAS_CRIACAO_ORIGINAL).sort();
  ok(idsTabela.length === 18, 'a tabela tem as 18 linhas da pesquisa (17 páginas dele + Raiza)');
  // Os ids da tabela são os ids REAIS dos estados do disco.
  const idsDisco = [];
  for (const f of readdirSync(new URL('../estados/jonas/', import.meta.url))) {
    if (!f.endsWith('.json') || f === 'globais.json') continue;
    const j = JSON.parse(readFileSync(new URL('../estados/jonas/' + f, import.meta.url), 'utf8'));
    if (j.id) idsDisco.push(j.id);
  }
  idsDisco.push(ler('../estados/clientes/raiza-cardoso.json').id);
  ok(JSON.stringify(idsDisco.sort()) === JSON.stringify(idsTabela), 'os ids da tabela são exatamente os ids dos estados do disco');
  ok(DATAS_CRIACAO_ORIGINAL['jonas-inicio'].em === '2025-08-11', 'Início: existência pública em 11/08/2025 (Wayback)');
  ok(DATAS_CRIACAO_ORIGINAL['raiza-cardoso'].em === '2026-12-19', 'Raiza: existência pública em 19/12/2026');
  ok(DATAS_CRIACAO_ORIGINAL['jonas-psicoterapia'].em === '2026-12-20', 'Psicoterapia: existência pública em 20/12/2026');
  ok(Object.values(DATAS_CRIACAO_ORIGINAL).every(d => d.em && d.significado && d.fonte), 'toda linha carrega data + significado + fonte (nada estimado)');
  ok(formatarDataISO('2026-12-21T17:37') === '21/12/2026' && formatarDataISO('2025-08-11') === '11/08/2025', 'a formatação mostra a data registrada, sem conversão de fuso');
}

console.log('\n— B. Datas: o carimbo aditivo —');
{
  const registros = {
    'jonas-inicio': {
      rascunho: { id: 'jonas-inicio', criadoEm: '2026-12-25T00:00:00.000Z', migradoEm: '2026-12-25T00:00:00.000Z', atualizadoEm: '2026-12-25T00:00:00.000Z' },
      publicado: { id: 'jonas-inicio', criadoEm: '2026-12-25T00:00:00.000Z', migradoEm: '2026-12-25T00:00:00.000Z', atualizadoEm: '2026-12-25T00:00:00.000Z' }
    },
    'jonas-lente': {
      rascunho: { id: 'jonas-lente', criadoEm: '2026-12-25T00:00:00.000Z', atualizadoEm: '2026-12-25T00:00:00.000Z', criadoOriginalEm: '2020-01-01', criadoOriginalSignificado: 'carimbo anterior' },
      publicado: null
    },
    'desconhecido': { rascunho: { id: 'desconhecido' }, publicado: null }
  };
  const gravados = [];
  const lerFalso = id => registros[id] ? clone(registros[id]) : null;
  const gravarFalso = (id, reg) => { registros[id] = clone(reg); gravados.push(id); };
  const feitas = carimbarDatasOriginais(lerFalso, gravarFalso, '2026-12-30T12:00:00.000Z');
  const ini = registros['jonas-inicio'];
  ok(ini.rascunho.criadoOriginalEm === '2025-08-11' && ini.publicado.criadoOriginalEm === '2025-08-11', 'o carimbo entra nas DUAS metades');
  ok(ini.rascunho.criadoOriginalSignificado === 'existência pública' && /Wayback/.test(ini.rascunho.criadoOriginalFonte), 'significado e fonte viajam com a data');
  ok(ini.rascunho.criadoEm === '2026-12-25T00:00:00.000Z' && ini.rascunho.migradoEm === '2026-12-25T00:00:00.000Z', 'criadoEm/migradoEm NÃO são sobrescritos');
  ok(ini.rascunho.atualizadoEm === '2026-12-30T12:00:00.000Z', 'a metade carimbada ganha o bump de atualizadoEm (vence a sincronização)');
  ok(registros['jonas-lente'].rascunho.criadoOriginalEm === '2020-01-01', 'carimbo existente NUNCA é sobrescrito');
  ok(!('criadoOriginalEm' in registros['desconhecido'].rascunho), 'id fora da tabela não é carimbado (sem prova = sem data)');
  const gravadosAntes = gravados.length;
  const feitas2 = carimbarDatasOriginais(lerFalso, gravarFalso, '2026-12-30T13:00:00.000Z');
  ok(feitas.length >= 1 && feitas2.length === 0 && gravados.length === gravadosAntes, 'idempotente: a segunda rodada não escreve nada');
}

console.log('\n— C. Datas: os rótulos da tela —');
{
  const r1 = rotuloDataCriacao({ criadoOriginalEm: '2025-08-11', criadoOriginalSignificado: 'existência pública', criadoOriginalFonte: 'Wayback Machine' });
  ok(r1.tipo === 'original' && r1.curto === 'Criada em 11/08/2025' && /existência pública/.test(r1.longo) && /Wayback/.test(r1.longo), 'com prova: "Criada em" + significado + fonte');
  const r2 = rotuloDataCriacao({ migradoEm: '2026-12-25T00:00:00.000Z', criadoEm: '2026-12-25T00:00:00.000Z' });
  ok(r2.tipo === 'migrada' && r2.curto === 'Migrada em 25/12/2026' && /não tem prova/.test(r2.longo), 'sem prova: a de migração aparece ROTULADA como migração');
  const r3 = rotuloDataCriacao({ criadoEm: '2026-12-30T10:00:00.000Z' });
  ok(r3.tipo === 'studio' && r3.curto === 'Criado em 30/12/2026', 'nascido no Studio: a data é a do criadoEm');
  ok(rotuloDataCriacao({}) === null && rotuloDataCriacao(null) === null, 'sem nenhuma data: a tela omite (null)');
  ok(app.includes('carimbarDatasOriginais(carregarRegistro, salvarRegistro'), 'o boot chama o carimbo com os registros reais');
  ok(app.includes('rotuloDataCriacao(e)'), 'cartões e fichas leem o rótulo pelo helper único');
}

console.log('\n— D. Pedidos: a mescla com lápides —');
{
  const p = (id, situacao) => ({ id, situacao, respostas: { nome: 'Cliente ' + id } });
  const local = { versao: 1, pedidos: [p('a', 'novo'), p('b', 'arquivado')], apagados: [] };
  const remoto = { versao: 1, pedidos: [p('b', 'novo'), p('c', 'novo')], apagados: [] };
  const m = mesclarPedidosDoc(local, remoto);
  ok(m.pedidos.length === 3 && m.pedidos.find(x => x.id === 'b').situacao === 'arquivado', 'união por id, o local manda nos que conhece');
  // O apagar: 'a' some do local e ganha lápide; o remoto (outro
  // aparelho, desatualizado) ainda o tem — ele NÃO pode voltar.
  const local2 = { versao: 1, pedidos: [p('b', 'arquivado')], apagados: ['a'] };
  const m2 = mesclarPedidosDoc(local2, remoto);
  ok(!m2.pedidos.some(x => x.id === 'a'), 'pedido apagado NÃO ressuscita da cópia desatualizada');
  ok(m2.apagados.includes('a'), 'a lápide fica no documento mesclado (e viaja na gravação)');
  const m3 = mesclarPedidosDoc(m2, { versao: 1, pedidos: [p('a', 'novo')], apagados: [] });
  ok(!m3.pedidos.some(x => x.id === 'a') && m3.apagados.includes('a'), 'a lápide sobrevive às mesclas seguintes, dos dois lados');
  ok(app.includes('function abrirApagarPedido(') && app.includes('apg-pedido-confirmar') && app.includes('pedidosDoc.apagados'), 'o apagar de verdade existe, com confirmação forte e lápide');
  ok(app.includes('function moverPedidoParaLixeira(') && app.includes('function restaurarPedidoDaLixeira(') && app.includes('function abrirEsvaziarLixeiraPedidos('), 'o ciclo do pedido espelha o dos sites: arquivar → lixeira → apagar');
  ok(app.includes("p.situacao === 'novo' && !p.lixeira"), 'pedido na lixeira não conta como pendência ("Precisa de você")');
}

console.log('\n— E. Renomear modelo de fábrica × o briefing —');
{
  ok(modeloPorId(3) === MODELOS[2], 'sem registro de nomes, modeloPorId devolve o preset idêntico');
  registrarNomesModelos({ 3: 'Claro da Casa' });
  const renomeado = modeloPorId(3);
  ok(renomeado.nome === 'Claro da Casa' && renomeado.nomeCanonico === 'Claro e acolhedor', 'com registro: nome novo na exibição + nomeCanonico guardado');
  ok(MODELOS[2].nome === 'Claro e acolhedor', 'o preset canônico NÃO é tocado');
  ok(todosOsModelos()[2].nome === 'Claro da Casa' && todosOsModelos()[0] === MODELOS[0], 'a biblioteca mostra o nome novo; os demais seguem idênticos');
  // A AMARRAÇÃO: o briefing referencia pelo NÚMERO. O texto que a
  // página do serviço gravou ("3 — Claro e acolhedor", com o nome
  // ANTIGO) e o texto com o nome novo casam o mesmo modelo.
  ok(idModeloDoFormulario('3 — Claro e acolhedor') === 3, 'o briefing com o nome antigo casa o modelo 3');
  ok(idModeloDoFormulario('3 — Claro da Casa') === 3, 'o briefing com o nome novo casa o modelo 3');
  const pedido = {
    id: 'ped-v35', recebidoEm: '2026-12-30T10:00:00.000Z', escolhas: null,
    respostas: {
      nome: 'Amostra Trinta e Cinco', nome_profissional: '', crp: '02/99998', whatsapp: '81 97777-6666',
      email: '', foto: '', modelo: '3 — Claro e acolhedor', pacote: 'Só a página', adicionais: '',
      abordagem: 'Abordagem.', publicos: 'adultos', modalidade: 'On-line', cidade: 'Recife',
      valor: '200', duracao: '50 minutos', pacotes: '', sobre: 'Sobre.', sobre_atendimento: '',
      dominio: '', dominio_atual: '', verba: '', observacoes: '', escolhas_na_previa: ''
    }
  };
  const conv = estadoDoPedido(pedido, modeloPorId(3));
  ok(conv.estado.modelo === 3, 'a conversão do pedido segue para o modelo 3 com ele renomeado');
  const cardapio = cardapioDoModelo(normalizarOpcoesCliente(null), 3);
  ok(!!cardapio, 'o cardápio do briefing resolve o modelo 3 pelo id, com ele renomeado');
  registrarNomesModelos({});
  ok(modeloPorId(3) === MODELOS[2], 'esvaziar o registro devolve o preset idêntico (voltar ao nome de fábrica)');
  ok(app.includes('function abrirRenomearModelo(') && app.includes('ajustesModelos.nomes'), 'o Renomear de modelo mora no documento de ajustes (que sincroniza)');
}

console.log('\n— F. Renomear páginas: o rótulo não vai ao ar —');
{
  const estado = { id: 'site-x', rotuloStudio: 'Nome do Painel', criadoOriginalEm: '2026-12-19', ficha: { nomeCompleto: 'Nome da Ficha' }, documentos: {} };
  const copia = estadoParaPublicar(estado);
  ok(!('rotuloStudio' in copia), 'a cópia publicada NÃO carrega o rótulo do Studio');
  ok(estado.rotuloStudio === 'Nome do Painel', 'o estado original não é tocado pela cópia');
  ok(copia.criadoOriginalEm === '2026-12-19', 'a data de criação original (fato da página) viaja com o estado');
  ok(app.includes('function abrirRenomearRegistro(') && app.includes('rotuloStudio'), 'o Renomear de páginas existe e grava o rótulo');
  ok(app.includes("const nomeQualquer = e => (e && e.rotuloStudio)"), 'a exibição lê o rótulo com precedência sobre o nome natural');
}

console.log('\n— G. Navegação e criações no cabeçalho: a fiação —');
{
  ok(html.includes('id="btn-novo-site"') && html.includes('id="btn-novo-grupo"') && html.includes('class="barra-criacao"'), 'os dois botões de criação moram no cabeçalho');
  ok(app.includes("data-novo-modo=\"novomodelo\"") && app.includes('function criarModeloAPartirDeModelo('), 'o modal de criação tem o terceiro modo: Novo modelo');
  ok(app.includes("data-novo-destino=\"jonas\"") && app.includes('estadoLivreJonas(nome, caminho)'), 'o Do zero tem o destino Minha página, com nome e endereço');
  ok(!app.includes('btn-nova-pagina-livre'), 'o bloco "+ Nova página do zero" dentro da lista foi aposentado (uma via só)');
  ok(!app.includes('novo-grupo-btn'), 'o botão "+ Novo grupo" no fim das listas foi aposentado (uma via só)');
  ok(app.includes("$('#btn-novo-grupo')"), 'o botão Novo grupo do cabeçalho está ligado');
  ok(app.includes('function pintarNavegacaoPainel(') && app.includes('CONTAINER_DA_ABA'), 'a navegação pinta pastas/abas e mostra um contêiner por vez');
  ok(css.includes('.pastas-grade{') && css.includes('minmax(300px,1fr)'), 'a grade de pastas usa a mesma métrica da grade de cartões');
  ok(css.includes('.acoes-icones .btn-laranja{') && css.includes('white-space:nowrap'), 'a primária do cartão não transborda a pílula (defeito das 13:09)');
  ok(app.includes("'Studio v35 · '") && /editor-sites-v35/.test(sw) && sw.includes("'./js/datas-criacao.js'"), 'a casca está na v35, com o módulo de datas');
}

console.log(falhas ? `\n✗ teste-v35: ${falhas} falha(s)` : '\n✓ teste-v35 verde');
process.exit(falhas ? 1 : 0);
