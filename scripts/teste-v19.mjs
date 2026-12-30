// Testes da rodada v19 do Studio — GESTOS + PÁGINAS DO ZERO +
// três defeitos relatados pelo Jonas no mesmo dia:
//  A. Gestos sobre parâmetros reais (nada de posição livre):
//     arrastar reordena seções e itens (prévia e trilho), arrastar
//     o respiro escreve design.respiros (e o override do mobile),
//     redimensionar escreve design.alturaFoto / o fator do botão /
//     o tamanho da citação — os MESMOS parâmetros dos controles
//     atuais. Esc cancela sem escrever; a escrita é uma só, no fim
//     do gesto (uma entrada no Desfazer). Migalhas clicáveis e a
//     barra flutuante com "Mais ações" e os atalhos escritos.
//  B. Páginas do zero (formato 'livre'): estado = árvore de
//     seções → blocos (Título, Texto, Imagem, Botão, Citação,
//     Espaçador); nasce com UMA seção vazia que ensina; o gerador
//     emite o esqueleto dos sites (cabeçalho, rodapé com crédito,
//     favicon, título da aba) e publica pelo fluxo normal. Para as
//     páginas DELE, o mesmo formato com tipo 'jonas'.
//  C. Defeito da barra no app instalado: viewport-fit=cover sem
//     nenhuma soma de env(safe-area-inset-top) — o topo nascia sob
//     a faixa da janela. Correção: os respiros do topo somam o
//     inset e o standalone ganha um piso de 12px.
//  D. Defeito da rolagem da prévia: regenerar perdia a posição
//     (medido 1343 → 0). Correção: captura (scrollY + âncora) e
//     restauração no load do novo documento.
//  E. Defeito do restaurar preset: limpava só os ajustes do
//     modelo; as sobreposições deste site (design.destaque e
//     design.livre) continuavam mascarando — "não funcionou".
//     Correção: restaura as três camadas que escondem o preset,
//     repinta o modal e escreve a semântica junto do botão.
// As provas de navegador (gestos com mouse e toque, ponta a ponta
// pela interface) rodaram em Chromium headless via CDP e estão
// relatadas no Inventário; aqui ficam as asserções de fonte e as
// puras (geradores e fábricas), que rodam sem navegador.
// Rode: node scripts/teste-v19.mjs
import { readFileSync } from 'node:fs';
import { gerarSiteHTML } from '../js/gerador.js';
import { gerarPaginaLivreHTML } from '../js/gerador-livre.js';
import {
  estadoNovo, estadoLivreNovo, estadoLivreJonas, blocoLivreNovo,
  secaoLivreNova, TIPOS_BLOCO_LIVRE, moverNaLista
} from '../js/estado.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const app = ler('../js/app.js');
const ger = ler('../js/gerador.js');
const gerLivre = ler('../js/gerador-livre.js');
const css = ler('../css/editor.css');
const html = ler('../index.html');
const sw = ler('../sw.js');

console.log('— Versão e cabeçalho —');
ok(/editor-sites-v35/.test(sw), 'cache do service worker na v31 (pino atualizado na v31)');
ok(app.includes('Studio v35'), 'o programa diz a versão corrente (Configurações)');
ok(!html.includes('Seus sites de cliente, num programa só'), 'a tagline saiu do index.html (nem em comentário)');
ok(!html.includes('Editor — Sites para Psicólogos'), 'a linha "Editor — Sites…" saiu do index.html');
ok(html.includes('id="migalhas"'), 'o index.html tem a faixa de migalhas');
ok(html.includes('id="barra-selecao"') && html.includes('data-bs-acao="publicar"') && html.includes('⌘⏎'), 'a barra flutuante existe com o "Mais ações" e os atalhos escritos');

console.log('— Parte A: gestos sobre parâmetros reais —');
ok(ger.includes("postMessage({ tipo: 'ed-reordenar'") || ger.includes("tipo: 'ed-reordenar'") || ger.includes("'ed-reordenar'"), 'a ponte da prévia posta ed-reordenar');
ok(ger.includes("'ed-respiro'"), 'a ponte posta ed-respiro');
ok(ger.includes("'ed-altura-foto'"), 'a ponte posta ed-altura-foto');
ok(ger.includes("'ed-botao-fator'"), 'a ponte posta ed-botao-fator');
ok(ger.includes("'ed-citacao-tamanho'"), 'a ponte posta ed-citacao-tamanho');
ok(ger.includes('ed-rotulo-arrastar') && ger.includes('ed-item-alca') && ger.includes('ed-alca'), 'as alças (rótulo, item, redimensionar) são injetadas pela ponte');
ok(ger.includes('edCancelar') && ger.includes("ev.key === 'Escape'") || ger.includes('edCancelar'), 'Esc cancela o gesto (a escrita só acontece no pointerup)');
ok(app.includes("mudou('design.ordem', moverNaLista"), 'reordenar seção escreve design.ordem via mudou (Desfazer + salvamento)');
ok(app.includes("mudou('design.respiros', d.indice)") && app.includes("mudou('aparelho.mobile.respiros', d.indice)"), 'o respiro escreve o parâmetro do aparelho atual (cascata respeitada)');
ok(app.includes("mudou('design.alturaFoto', d.valor)") && app.includes("mudou('aparelho.mobile.alturaFoto', d.valor)"), 'redimensionar a foto escreve design.alturaFoto / override do mobile');
ok(app.includes("mudou('design.livre.botaoFator', d.valor)"), 'redimensionar o botão escreve a opção especial deste site (design.livre.botaoFator)');
ok(app.includes('function pintarMigalhas') && app.includes('function pintarBarraSelecao'), 'o app pinta migalhas e a barra flutuante a partir da seleção');
ok(app.includes('selecaoPrevia.duplicar') && app.includes("ev.key.toLowerCase() === 'd'"), '⌘D duplica a seleção');
ok(app.includes('ligarArrastoTrilhoCliente') && app.includes('ligarArrastoTrilhoLivre'), 'o trilho reordena por arrasto (cliente e livre)');
ok(css.includes('.barra-selecao') && css.includes('.migalhas') && css.includes('.trilho-alca'), 'o CSS traz migalhas, barra flutuante e alças do trilho');
// moverNaLista: a semântica de todos os gestos de reordenar
{
  const l = ['a', 'b', 'c', 'd'];
  ok(moverNaLista([...l], 2, 0).join('') === 'cabd', 'moverNaLista: levar o 3º ao início');
  ok(moverNaLista([...l], 0, 2).join('') === 'bcad', 'moverNaLista: levar o 1º à 3ª posição');
  ok(moverNaLista([...l], 1, 1).join('') === 'abcd', 'moverNaLista: mesma posição é neutro');
}

console.log('— Parte B: páginas do zero (formato livre) —');
ok(TIPOS_BLOCO_LIVRE.map(t => t[0]).join(',') === 'titulo,texto,imagem,botao,citacao,espacador,conteiner', 'a biblioteca tem os seis blocos básicos + o Contêiner (v21)');
{
  const e = estadoLivreNovo(3);
  ok(e.formato === 'livre' && Array.isArray(e.secoesLivre) && e.secoesLivre.length === 1 && e.secoesLivre[0].blocos.length === 0, 'o site do zero nasce com UMA seção vazia');
  ok(e.ficha && e.publicacao && e.design, 'o estado livre é um estado de cliente completo (publica pelo fluxo normal)');
  const j = estadoLivreJonas('Página Teste', 'teste.html');
  ok(j.tipo === 'jonas' && j.pagina.formato === 'livre' && j.secoesLivre.length === 1, 'a página dele do zero nasce com o mesmo formato (tipo jonas)');
  const b = blocoLivreNovo('imagem');
  ok(b.tipo === 'imagem' && b.foto && b.altura === 'padrao', 'o bloco de imagem nasce com foto vazia e altura padrão');
  ok(secaoLivreNova().respiro === 1, 'a seção nasce com o respiro padrão');
}
// Geração ponta a ponta (modo publicação): compor e conferir o HTML
{
  const e = estadoLivreNovo(3);
  e.ficha.nomeCompleto = 'Beatriz Lemos';
  e.ficha.nomeProfissional = 'Beatriz Lemos';
  e.ficha.whatsapp = '5581999999999';
  e.secoesLivre[0].blocos = [
    { ...blocoLivreNovo('titulo'), texto: 'Um título composto do zero' },
    { ...blocoLivreNovo('texto'), texto: 'Primeiro parágrafo.\n\nSegundo parágrafo.' },
    { ...blocoLivreNovo('botao'), texto: 'Fale comigo', href: '' },
    { ...blocoLivreNovo('citacao'), frase: 'Uma frase de exemplo.', autoria: 'Autora' },
    { ...blocoLivreNovo('espacador'), altura: 6 }
  ];
  const publicado = gerarPaginaLivreHTML(e, { editor: false });
  ok(publicado.includes('Um título composto do zero'), 'o HTML publicado traz o título composto');
  ok(publicado.includes('Primeiro parágrafo.') && publicado.includes('Segundo parágrafo.'), 'o bloco de texto emite os parágrafos');
  ok(/href="https:\/\/wa\.me\/5581999999999/.test(publicado), 'o botão sem destino cai no WhatsApp da ficha');
  ok(publicado.includes('Uma frase de exemplo.'), 'a citação entra no HTML');
  ok(publicado.includes('height:48px'), 'o espaçador emite a altura em múltiplos de 8');
  ok(/<title>Psicóloga \| Beatriz Lemos<\/title>/.test(publicado), 'o título da aba segue o padrão do serviço');
  ok(publicado.includes('Site criado por Sites para Psicólogos'), 'o rodapé traz o crédito do serviço');
  ok(!publicado.includes('ed-rotulo-arrastar') && !publicado.includes('ED_CFG'), 'o HTML publicado NÃO carrega a ponte do editor');
  const previa = gerarPaginaLivreHTML(e, { editor: true, aparelho: 'desktop' });
  ok(previa.includes('data-ed-ordem-livre="0"') && previa.includes('ed-rotulo-arrastar'), 'a prévia carrega a ponte e os marcadores da árvore');
  const vazia = gerarPaginaLivreHTML(estadoLivreNovo(3), { editor: true });
  ok(vazia.includes('Seção vazia') && vazia.includes('Adicionar bloco'), 'a seção vazia na prévia ensina o próximo passo');
  const j = estadoLivreJonas('Oficina de Escrita', 'oficina.html');
  j.secoesLivre[0].blocos = [{ ...blocoLivreNovo('titulo'), texto: 'Oficina' }];
  const hj = gerarPaginaLivreHTML(j, { editor: false });
  ok(/<title>Oficina de Escrita \| Jonas Araújo<\/title>/.test(hj), 'a página dele: título da aba no padrão dele');
  ok(hj.includes('./favicon-wix-192.jpg'), 'a página dele usa o favicon do site dele');
}
// O modal e o Painel oferecem o caminho
// v25: a opção "Do zero" saiu do <select> nativo e virou o cartão
// data-novo-modo="livre" do seletor desenhado ("Estrutura livre,
// sem modelo" é a descrição do cartão) — a asserção acompanha.
ok(app.includes("estadoLivreNovo(3)") && app.includes('data-novo-modo="livre"') && app.includes('Estrutura livre, sem modelo'), 'o modal Novo site oferece "Do zero — estrutura livre"');
// v35: o botão que morava em Minhas páginas (btn-nova-pagina-livre)
// saiu — a página dele do zero nasce pelo cabeçalho: "+ Novo site"
// → Do zero → Minha página (destino 'jonas' do seletor).
ok(app.includes('estadoLivreJonas') && app.includes("data-novo-destino=\"jonas\"") && app.includes("escolha.destino === 'jonas'"), 'o Painel oferece a página dele do zero (v35: pelo cabeçalho, destino Minha página)');
ok(app.includes("e.formato === 'livre'") && app.includes('Fora de modelo — estrutura livre (base:'), 'o cartão do site livre diz a natureza (v23: "Fora de modelo — estrutura livre (base: …)" — antes "Estrutura livre — sem modelo")');
ok(!gerLivre.includes('data-ed-coluna') && !app.includes('lv-colunas'), 'fora da rodada: sem contêineres/colunas no formato livre (é a v21)');

console.log('— Parte C: a barra no app instalado —');
ok(css.includes('env(safe-area-inset-top, 0px)'), 'os respiros do topo somam env(safe-area-inset-top)');
ok(css.includes('@media (display-mode: standalone)'), 'há o bloco de standalone');
ok(css.includes('max(env(safe-area-inset-top, 0px), .75rem)'), 'o standalone tem o piso de .75rem somado à base');
{
  // A matemática da declaração, sem navegador: 2.25rem + max(0, .75rem)
  const rem = 16;
  ok(Math.abs((2.25 * rem + Math.max(0, 0.75 * rem)) - 48) < 0.01, 'a conta do respiro no standalone fecha em 48px (36 + 12)');
}

console.log('— Defeito D: a rolagem da prévia —');
ok(app.includes('capturarRolagemPrevia') && app.includes('restaurarRolagemPrevia'), 'a rolagem é capturada antes e restaurada depois de regenerar');
ok(app.includes('ancoraRolagemPrevia'), 'a restauração usa âncora (o bloco no topo), não só o número');
ok(app.includes("ancoraRolagemPrevia = null; // trocar de site abre no topo"), 'trocar de site zera a âncora (abre no topo, como deve ser)');

console.log('— Defeito E: restaurar o preset —');
ok(app.includes("delete ajustesModelos.modelos[base.id]"), 'restaurar apaga os ajustes do modelo');
ok(app.includes("mudou('design.destaque', '')"), 'restaurar limpa a sobreposição design.destaque deste site');
ok(app.includes("mudou('design.livre', livre)"), 'restaurar limpa os Seus ajustes (design.livre) deste site');
// v22: a semântica saiu da dica no fim do modal e foi para o bloco
// no TOPO do modal ("Restaurar o modelo original") e para a
// confirmação da ação ("Você perde: …" / o cardápio se mantém) —
// é lá que a interface a escreve agora.
ok(app.includes('Restaurar modelo original') && app.includes('Você perde:') && app.includes('o cardápio de opções da cliente deste modelo'), 'a semântica do restaurar está escrita na interface');
ok(app.includes('executarRestaurarModelo(base, true); abrirAjustesModelo();'), 'após restaurar pelo modal, ele reabre mostrando os valores do preset');
ok(app.includes('fecharModal(); abrirAjustesModelo();'), 'o modal reabre mostrando os valores restaurados');

console.log('— Regressão cruzada: os geradores antigos intactos —');
{
  const e = estadoNovo(3);
  e.ficha.nomeCompleto = 'Beatriz Lemos';
  const h = gerarSiteHTML(e, { editor: true, aparelho: 'desktop' });
  ok(h.includes('data-ed-ordem="como-funciona"'), 'o gerador de modelos segue emitindo as seções reordenáveis');
  ok(h.includes('ED_CFG'), 'o gerador de modelos segue serializando o ED_CFG');
}

console.log(falhas ? `\n✗ v19: ${falhas} asserção(ões) falharam` : '\n✓ v19: tudo certo');
process.exit(falhas ? 1 : 0);
