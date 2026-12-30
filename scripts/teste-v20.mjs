// Testes da rodada v20 do Studio — PEDIDOS AUTOMÁTICOS:
// o briefing vira site sozinho no Studio, dentro do cardápio
// que o Jonas libera por modelo. Três peças:
//  1. CARDÁPIO por modelo (Ajustes do modelo → "Opções da
//     cliente"): ligar/desligar e configurar o que a cliente
//     pode escolher — só dimensões com lastro no gerador
//     (destaque, papel, formaFoto, cantos, botão, tipografia,
//     públicos). Persiste como documento próprio
//     (opcoes-cliente.json) pelo intermediário, irmão dos
//     ajustes de modelo — restaurar preset NÃO apaga cardápio.
//  2. BRIEFING (pacote de troca, NÃO aplicado em produção): a
//     página ganha a etapa 4 alimentada pelo cardápio publicado,
//     com padrões embutidos se a leitura falhar; o envio carrega
//     `escolhas` estruturado; o script v15 encaminha o pedido
//     ao intermediário em try/catch (falha não derruba o envio).
//  3. FÁBRICA + PEDIDOS: o intermediário (v6) recebe e guarda
//     pedidos (pedidos.json); o Studio lista no bloco Pedidos,
//     converte (conversora pura em js/pedidos.js) e aprova —
//     virando rascunho normal. A conversão NUNCA publica e os
//     dados privados (e-mail, observações, verba, domínio)
//     NÃO entram no estado.
// A prova de navegador (envio local interceptado → pedido →
// prévia → aprovar → rascunho editável) está relatada no
// Inventário; aqui ficam as asserções de fonte e as puras.
// Rode: node scripts/teste-v20.mjs
import { readFileSync, existsSync } from 'node:fs';
import { gerarSiteHTML } from '../js/gerador.js';
import {
  cardapioPadrao, normalizarCardapio, normalizarOpcoesCliente, cardapioDoModelo,
  estadoDoPedido, resumoEscolhas, idModeloDoFormulario, whatsappDoFormulario,
  duracaoDoFormulario, MODOS_PUBLICOS, ROTULOS_CANTOS
} from '../js/pedidos.js';
import { MODELOS } from '../js/presets.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const app = ler('../js/app.js');
const lerPedidosJs = ler('../js/pedidos.js');
const inter = ler('../js/intermediario.js');
const gs = ler('../intermediario/apps-script-editor.gs');
const html = ler('../index.html');
const sw = ler('../sw.js');

console.log('— Versão —');
ok(/editor-sites-v35/.test(sw), 'cache do service worker na v31 (pino atualizado na v31)');
ok(app.includes('Studio v35'), 'o programa diz a versão corrente (Configurações)');
ok(sw.includes("'./js/pedidos.js'"), 'a casca do SW inclui o módulo de pedidos');

console.log('— Peça 3a: o intermediário v6 (fonte) —');
ok(gs.includes('var VERSAO_INTERMEDIARIO = 7'), 'o .gs está na versão 7 (fonte da v30; a implantação é o passo seguinte)');
ok(gs.includes("'pedidos'") && gs.includes("'opcoes-cliente'"), 'os recursos pedidos e opcoes-cliente estão na lista');
ok(gs.includes("d.tipo === 'receber-pedido'"), 'o tipo receber-pedido existe (pré-autenticação, chamado pelo briefing)');
ok(gs.includes("d.tipo === 'ler-pedidos'") && gs.includes("d.tipo === 'gravar-pedidos'"), 'os tipos ler/gravar-pedidos existem');
ok(gs.includes("d.tipo === 'ler-opcoes-cliente'") && gs.includes("d.tipo === 'gravar-opcoes-cliente'"), 'os tipos ler/gravar-opcoes-cliente existem');
ok(gs.includes('PEDIDOS_CHAVE'), 'a chave compartilhada opcional (PEDIDOS_CHAVE) está prevista');
ok(gs.includes("ARQ_PEDIDOS = 'pedidos.json'") && gs.includes("ARQ_OPCOES_CLIENTE = 'opcoes-cliente.json'"), 'os documentos têm nome próprio no studio-documentos');
ok(inter.includes('VERSAO_INTERMEDIARIO_ESPERADA = 6'), 'o Studio espera o intermediário v6');
ok(inter.includes("post('ler-pedidos'") && inter.includes("post('gravar-pedidos'"), 'o cliente do Studio fala ler/gravar-pedidos');
ok(inter.includes("post('ler-opcoes-cliente'") && inter.includes("post('gravar-opcoes-cliente'"), 'o cliente do Studio fala ler/gravar-opcoes-cliente');

console.log('— Peça 1: o cardápio (lógica pura) —');
{
  const padrao = cardapioPadrao();
  ok(padrao.destaque.opcoes.length === 8 && padrao.papel.opcoes.length === 8, 'o padrão oferece as 8 cores de destaque e os 8 fundos dos modelos');
  ok(padrao.destaque.opcoes.every(o => MODELOS.some(m => m.destaque === o.valor)), 'toda cor de destaque do padrão é o destaque de um modelo real');
  ok(padrao.papel.opcoes.every(o => MODELOS.some(m => m.papel === o.valor)), 'toda cor de fundo do padrão é o papel de um modelo real');
  ok(MODOS_PUBLICOS.map(m => m[0]).join() === 'ambos,sugeridos,livres', 'os modos de públicos são ambos/sugeridos/livres');
  ok(Object.keys(ROTULOS_CANTOS).join() === 'curvado,reto', 'os cantos do cardápio são o vocabulário real do gerador (curvado/reto)');
  const norm = normalizarCardapio({ destaque: { ativa: false, opcoes: [{ valor: '#ABCDEF', rotulo: 'X' }, { valor: 'lixo' }] }, publicos: { modo: 'livres' } });
  ok(norm.destaque.ativa === false && norm.destaque.opcoes.length === 1 && norm.destaque.opcoes[0].valor === '#abcdef', 'a normalização filtra cor inválida e baixa a caixa do hex');
  ok(norm.publicos.modo === 'livres' && norm.formaFoto.ativa === true, 'a normalização completa o que falta com o padrão');
  const tudo = normalizarOpcoesCliente(null);
  ok(Object.keys(tudo.modelos).length === 8, 'o documento normalizado cobre os 8 modelos');
  ok(cardapioDoModelo(tudo, 5).destaque.opcoes.length === 8, 'o cardápio de qualquer modelo sai do documento');
}

console.log('— Peça 1: o cardápio (no Studio) —');
ok(app.includes('Opções da cliente — o cardápio deste modelo no briefing'), 'Ajustes do modelo tem a área "Opções da cliente"');
ok(app.includes('data-opc-ativa') && app.includes('data-opc-add') && app.includes('data-opc-remover') && app.includes('data-opc-publicos'), 'os controles do cardápio existem (ligar, amostras, públicos)');
ok(app.includes("CHAVE_OPCOES_CLIENTE = 'editor-sites:opcoes-cliente'"), 'o cardápio tem armazenamento próprio');
ok(app.includes('gravarOpcoesCliente(opcoesCliente)'), 'o cardápio sincroniza pelo intermediário');
ok(app.includes('opcoesCliente.modelos[base.id] = card'), 'gravar o cardápio não toca nos ajustes do modelo (documentos separados)');

console.log('— Peça 3b: Pedidos no Painel (fonte) —');
// v35: Pedidos é uma PASTA (a lista mora na vista da pasta, com
// as abas Ativos · Arquivados · Lixeira) — o bloco-acordeão da
// v18/v20 foi aposentado pela diretriz das pastas.
ok(html.includes('id="lista-pedidos"') && app.includes("'pedidos', titulo: gruposDoc.secoes.pedidos"), 'a pasta Pedidos existe no Painel (v35)');
ok(app.includes('function pintarPedidos()') && app.includes('function abrirPedido('), 'a lista e o detalhe do pedido existem');
ok(app.includes('function mesclarPedidos(') && app.includes('mesclarPedidosDoc') && lerPedidosJs.includes('o local manda nos ids que conhece'), 'a gravação de pedidos é por releitura + mescla (pedido novo nunca se perde; a mescla pura mora em pedidos.js)');
ok(app.includes('Criar o site deste pedido'), 'a aprovação existe e é um gesto explícito do Jonas');
ok(app.includes('A conversão NUNCA publica'), 'a regra "a conversão nunca publica" está escrita no código');
ok(app.includes('pedidosNovos()') && app.includes('novo pedido pelo briefing'), 'pedido novo entra na faixa "Precisa de você"');

console.log('— Peça 3c: a conversora (respostas + escolhas → estado) —');
const RESP_BASE = {
  nome: 'Amostra Vinte', nome_profissional: '', crp: '02/99999', whatsapp: '81 98888-7777',
  email: 'amostra@exemplo.com', foto: '', modelo: '3 — Claro e acolhedor',
  pacote: 'Página + Google Ads — R$ 2.390', adicionais: '', abordagem: 'Abordagem da amostra.',
  publicos: 'adultos, casais', modalidade: 'Presencial e on-line', cidade: 'Recife, Boa Viagem',
  valor: '200', duracao: '50 minutos', pacotes: '', sobre: 'Sobre a amostra.',
  sobre_atendimento: 'Atendimento da amostra.', dominio: 'Sim, já tenho',
  dominio_atual: 'amostravinte.com.br', verba: '300', observacoes: 'SEGREDO-DA-AMOSTRA',
  escolhas_na_previa: 'Você é: Psicóloga · Destaque: Verde'
};
{
  const pedido = { id: 'ped-teste', recebidoEm: '2026-12-25T20:00:00.000Z', respostas: { ...RESP_BASE }, escolhas: null };
  const { estado: e, avisos } = estadoDoPedido(pedido, null);
  const M3 = MODELOS.find(m => m.id === 3);
  ok(e.modelo === 3, 'o modelo vem do prefixo do campo do formulário');
  ok(e.ficha.nomeCompleto === 'Amostra Vinte' && e.ficha.crp === '02/99999', 'nome e CRP entram na ficha');
  ok(e.ficha.whatsapp === '5581988887777', 'o WhatsApp ganha o DDI 55 e perde a máscara');
  ok(avisos.some(a => a.includes('DDI')), 'o acréscimo do DDI é avisado');
  ok(e.ficha.pacote === 'pagina-ads' && e.ficha.modalidade === 'ambos', 'pacote e modalidade são traduzidos ao vocabulário do estado');
  ok(e.ficha.genero === 'a', 'o gênero vem do texto da prévia ("Você é: Psicóloga")');
  ok(e.abertura.publicos.join() === 'adultos,casais', 'os públicos sugeridos entram como lista');
  ok(e.abertura.duracao === 50 && e.abertura.valor === '200', 'duração e valor entram na abertura');
  ok(e.sobre.texto === 'Sobre a amostra.' && e.paraQuem.intro === 'Atendimento da amostra.', 'os textos dela ocupam a espinha (sobre, para quem)');
  ok(e.ficha.dominio === 'amostravinte.com.br' && e.publicacao.endereco === 'amostravinte.com.br', 'o domínio dela entra na ficha e no endereço de publicação');
  ok(!e.design.destaque && e.design.livre.papel === "" && e.design.livre.formaFoto == null, 'sem escolhas, o estado NÃO ganha sobreposição: nasce no visual do modelo');
  const serial = JSON.stringify(e);
  ok(!serial.includes('amostra@exemplo.com') && !serial.includes('SEGREDO-DA-AMOSTRA') && !serial.includes('"verba"'), 'privacidade: e-mail, observações e verba NÃO entram no estado');
  ok(e.pedidoOrigem && e.pedidoOrigem.id === 'ped-teste', 'o estado guarda a origem (qual pedido o gerou)');
  const htmlGerado = gerarSiteHTML(e);
  ok(htmlGerado.includes('Amostra Vinte') && htmlGerado.includes('5581988887777'), 'o site gerado do estado convertido traz nome e WhatsApp');
  ok(htmlGerado.includes(M3.destaque), 'sem escolhas, o site sai na cor do próprio modelo');
}
{
  // Cada escolha do cardápio muda o campo CERTO do estado.
  const pedido = { id: 'ped-2', recebidoEm: '', respostas: { ...RESP_BASE },
    escolhas: { destaque: '#31456b', papel: '#faf7f2', formaFoto: 'arco', cantos: 'reto', botaoFator: 1.15, parTipografico: 1 } };
  const { estado: e } = estadoDoPedido(pedido, null);
  ok(e.design.destaque === '#31456b', 'escolha destaque → design.destaque');
  ok(e.design.livre.papel === '#faf7f2', 'escolha papel → design.livre.papel');
  ok(e.design.livre.formaFoto === 'arco', 'escolha formaFoto → design.livre.formaFoto');
  ok(e.design.livre.cantos === 'reto', 'escolha cantos → design.livre.cantos');
  ok(e.design.livre.botaoFator === 1.15, 'escolha botaoFator → design.livre.botaoFator');
  ok(e.design.livre.parTipografico === 1, 'escolha parTipografico → design.livre.parTipografico');
  const htmlGerado = gerarSiteHTML(e);
  ok(htmlGerado.includes('#31456b') && htmlGerado.includes('#faf7f2'), 'o site gerado reflete as cores escolhidas');
  ok(resumoEscolhas(pedido).length === 6, 'o resumo das escolhas lista as seis dimensões');
}
{
  // Escolha IGUAL ao modelo não vira sobreposição (o preset
  // futuro não pode ficar mascarado por uma "escolha" que era
  // o próprio padrão).
  const M3 = MODELOS.find(m => m.id === 3);
  const pedido = { id: 'ped-3', recebidoEm: '', respostas: { ...RESP_BASE },
    escolhas: { destaque: M3.destaque, papel: M3.papel, formaFoto: M3.fotoHero, cantos: M3.cantos, botaoFator: 1, parTipografico: 3 } };
  const { estado: e } = estadoDoPedido(pedido, null);
  ok(!e.design.destaque && e.design.livre.papel === "" && e.design.livre.formaFoto == null &&
     e.design.livre.cantos == null && e.design.livre.botaoFator == null && e.design.livre.parTipografico == null,
     'escolhas iguais ao modelo NÃO viram sobreposição no estado');
}
{
  // Parsers e bordas.
  ok(idModeloDoFormulario('8 — Neutro') === 8 && idModeloDoFormulario('Ainda não sei — quero ajuda para escolher') === null, 'o parser de modelo separa escolha de "ainda não sei"');
  ok(duracaoDoFormulario('1 hora') === 60 && duracaoDoFormulario('50 minutos') === 50 && duracaoDoFormulario('') === 50, 'o parser de duração cobre hora/minutos/vazio');
  const avisosW = []; ok(whatsappDoFormulario('(81) 3232-1010', avisosW) === '558132321010', 'o WhatsApp fixo (10 dígitos) também ganha o DDI');
  const semModelo = estadoDoPedido({ id: 'ped-4', recebidoEm: '', respostas: { ...RESP_BASE, modelo: 'Ainda não sei — quero ajuda para escolher' }, escolhas: null }, null);
  ok(semModelo.estado.modelo === 3 && semModelo.avisos.some(a => a.includes('não escolheu o modelo')), 'sem modelo escolhido: monta no Claro e acolhedor e AVISA');
  const pubsLivres = estadoDoPedido({ id: 'ped-5', recebidoEm: '', respostas: { ...RESP_BASE, publicos: 'adultos, gestantes' }, escolhas: null }, null);
  ok(pubsLivres.estado.abertura.publicos.join() === 'adultos' && pubsLivres.estado.abertura.publicosLivres.join() === 'gestantes', 'público fora da lista sugerida vai para os livres');
  const fotoUrl = estadoDoPedido({ id: 'ped-6', recebidoEm: '', respostas: { ...RESP_BASE, foto: 'https://exemplo.com/foto.jpg' }, escolhas: null }, null);
  ok(fotoUrl.estado.fotos.hero.src === 'https://exemplo.com/foto.jpg', 'o link da foto entra como foto principal');
}

console.log('— Peça 2: o pacote de troca do briefing (não aplicado) —');
{
  const dir = new URL('../../v20-pacote-troca/', import.meta.url);
  ok(existsSync(new URL('index.html', dir)) && existsSync(new URL('apps-script-briefing-v15.gs', dir)) && existsSync(new URL('LEIA-ME.md', dir)), 'o pacote existe: página, script v15 e LEIA-ME');
  const pag = readFileSync(new URL('index.html', dir), 'utf8');
  const prod = readFileSync(new URL('../../publicacao/index.html', import.meta.url), 'utf8');
  ok(pag.includes('Etapa 4 de 4 — O visual do seu site') && pag.includes('data-etapa="4"'), 'a página do pacote tem a etapa 4');
  ok(pag.includes('em 4 etapas curtas') && pag.includes('Etapa 1 de 4') && pag.includes('Etapa 3 de 4'), 'os títulos das etapas foram renumerados');
  ok(pag.includes('window.__escolhasBriefing') && pag.includes('dados.escolhas='), 'o envio do pacote carrega as escolhas estruturadas');
  ok(pag.includes('opcoes-cliente.json') && pag.includes('CARDAPIO_PADRAO'), 'a página lê o cardápio publicado e tem padrões embutidos');
  ok(pag.includes("modo==='livres'") && pag.includes("modo==='sugeridos'"), 'o modo de públicos é aplicado limpando o lado oculto');
  ok(!prod.includes('Etapa 4 de 4') && !prod.includes('__escolhasBriefing'), 'a página EM PRODUÇÃO segue intocada nesta rodada');
  const gsB = readFileSync(new URL('apps-script-briefing-v15.gs', dir), 'utf8');
  ok(gsB.includes("tipo: 'receber-pedido'") && gsB.includes('function encaminharPedido'), 'o script v15 encaminha o pedido ao intermediário');
  ok(gsB.includes('encaminharPedido(d);') && gsB.includes('o briefing segue normal'), 'o encaminhamento é o último passo e a falha não derruba o envio');
  ok(gsB.includes('escolhasTexto(d.escolhas)'), 'o e-mail de aviso ganha a linha das escolhas do visual');
  const gsProd = readFileSync(new URL('../../infra/apps-script-briefing.gs', import.meta.url), 'utf8');
  // Registro v27: a asserção original ("a cópia de infra/ segue na
  // v14, intocada") guardava a rodada v20; depois a cópia de infra/
  // foi atualizada para a v15 (a fricção F10 do ensaio geral pedia
  // exatamente isso). A asserção acompanha o estado certo de agora.
  ok(gsProd.includes('receber-pedido') && gsProd.includes('function encaminharPedido'), 'a cópia do script do briefing em infra/ é a v15, com o encaminhamento (F10 resolvida)');
}

console.log(falhas ? `\n✗ v20: ${falhas} asserção(ões) falharam` : '\n✓ v20: tudo certo');
process.exit(falhas ? 1 : 0);
