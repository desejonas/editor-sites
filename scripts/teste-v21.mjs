// Teste da rodada v21 — MODO ESTRUTURA PROFUNDO + PUBLICAÇÃO
// DAS PÁGINAS DELE. Três frentes, três blocos de prova:
//  1. Árvore de contêineres: funções puras de estrutura.js
//     (endereços, mover entre listas, destinos válidos), o
//     contêiner no gerador livre (direção, colunas, lacuna,
//     comportamento por bloco, empilhar no celular) e a ponte
//     endereçando filhos de contêiner.
//  2. Resíduos da v17: Moda com grade--c23 e o par justo da
//     Fotografia em fileiras 3 + 5 — a saída gerada casa com o ar
//     em texto/imagens/links (conferir-migracao) E na estrutura
//     de classes do <main> e das seções; a classe do <main> e a
//     foto-item--hero foram promovidas à publicação.
//  3. Publicar as páginas dele: destino resolvido, HTML de
//     publicação sem marcas do editor, proteções da campanha e o
//     ENSAIO com um publicador dublê — publicar de verdade,
//     NENHUMA página.
import { readFileSync } from 'node:fs';
import {
  analisarEnderecoLivre, caminhoListaLivre, caminhoBlocoLivre,
  caminhoListaDestinoLivre, destinoValidoLivre, moverEntreListas,
  fileirasDaJusta, dividirEmFileiras, analisarFileiras,
  blocoConteinerNovo, arvoreDaPagina
} from '../js/estrutura.js';
import { TIPOS_BLOCO_LIVRE, blocoLivreNovo, estadoLivreJonas } from '../js/estado.js';
import { gerarPaginaLivreHTML } from '../js/gerador-livre.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { destinoPublicacao, montarPublicacaoPagina, verificarProtegidosCampanha } from '../js/publicar-jonas.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const lerTxt = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const globais = ler('../estados/jonas/globais.json');

console.log('\n— Frente 1a: endereços e mover entre listas (estrutura.js) —');
{
  const topo = analisarEnderecoLivre('0:2');
  ok(topo && topo.secao === 0 && topo.bloco === 2 && topo.filho === null, 'endereço de topo S:B');
  const filho = analisarEnderecoLivre('1:0:3');
  ok(filho && filho.secao === 1 && filho.bloco === 0 && filho.filho === 3, 'endereço aninhado S:B:K');
  ok(analisarEnderecoLivre('x') === null && analisarEnderecoLivre('0:1:2:3') === null, 'endereço inválido é null');
  ok(caminhoListaLivre(topo) === 'secoesLivre.0.blocos', 'caminho da lista do topo');
  ok(caminhoListaLivre(filho) === 'secoesLivre.1.blocos.0.blocos', 'caminho da lista do contêiner');
  ok(caminhoBlocoLivre(filho) === 'secoesLivre.1.blocos.0.blocos.3', 'caminho do bloco aninhado');
  ok(caminhoListaDestinoLivre('secao:2') === 'secoesLivre.2.blocos', 'destino: fim da seção');
  ok(caminhoListaDestinoLivre('cont:1:0') === 'secoesLivre.1.blocos.0.blocos', 'destino: fim do contêiner');
  ok(caminhoListaDestinoLivre('nada') === null, 'destino inválido é null');

  // moverEntreListas recebe as LISTAS e devolve { origem,
  // destino, item } — as entradas não são tocadas.
  const listaTopo = [{ tipo: 'titulo', texto: 'A' }, { tipo: 'conteiner', blocos: [{ tipo: 'texto', texto: 'dentro' }] }];
  const listaCont = listaTopo[1].blocos;
  const r = moverEntreListas(listaTopo, listaCont, 0);
  ok(r.item && r.item.texto === 'A' && r.origem.length === 1 && r.destino.length === 2 && r.destino[1].texto === 'A', 'mover do topo para dentro do contêiner (vai para o fim)');
  ok(listaTopo.length === 2 && listaCont.length === 1, 'moverEntreListas não muta as listas de entrada');
  const listaUnica = [{ tipo: 'botao', texto: 'B' }, { tipo: 'texto', texto: 'C' }];
  const rMesma = moverEntreListas(listaUnica, listaUnica, 0);
  ok(rMesma.item.texto === 'B' && rMesma.origem.length === 2 && rMesma.origem[1].texto === 'B', 'na mesma lista (mesma referência), o item vai para o fim');
  ok(moverEntreListas([], [], 0).item === null, 'índice fora da lista devolve item null');

  ok(destinoValidoLivre(analisarEnderecoLivre('0:1'), 'cont:0:1') === false, 'um contêiner não é destino de si mesmo');
  ok(destinoValidoLivre(analisarEnderecoLivre('0:1:0'), 'cont:0:1') === true, 'o próprio contêiner é destino válido para o filho dele (vai ao fim)');
  ok(destinoValidoLivre(analisarEnderecoLivre('0:0'), 'secao:0') === true, 'a própria seção é destino válido');
  ok(destinoValidoLivre(analisarEnderecoLivre('0:0'), 'lixo') === false, 'destino malformado é inválido');

  const novo = blocoConteinerNovo();
  ok(novo.tipo === 'conteiner' && novo.colunas === 2 && novo.direcao === 'horizontal' && novo.lacuna === 16 && novo.empilhaMobile === true && Array.isArray(novo.blocos), 'a fábrica do contêiner nasce horizontal, 2 colunas, lacuna 16, empilhando');
  ok(TIPOS_BLOCO_LIVRE.some(([t]) => t === 'conteiner'), 'o Contêiner está na biblioteca de blocos');
  const viaEstado = blocoLivreNovo('conteiner');
  ok(JSON.stringify(viaEstado) === JSON.stringify(novo), 'a fábrica do estado e a de estrutura.js são a mesma forma');
}

console.log('\n— Frente 1b: fileiras do par justo (estrutura.js) —');
{
  ok(JSON.stringify(fileirasDaJusta({ fotos: [1, 2, 3] })) === '[3]', 'sem campo: uma fileira com tudo');
  ok(JSON.stringify(fileirasDaJusta({ fotos: [1, 2, 3, 4, 5, 6, 7, 8], fileiras: [3, 5] })) === '[3,5]', 'campo válido é respeitado');
  ok(JSON.stringify(fileirasDaJusta({ fotos: [1, 2], fileiras: [0, -1, 'x'] })) === '[2]', 'campo lixo cai para uma fileira');
  const partes = dividirEmFileiras([1, 2, 3, 4, 5, 6, 7, 8], [3, 5]);
  ok(partes.length === 2 && partes[0].length === 3 && partes[1].length === 5, 'dividir 8 em 3 + 5');
  const sobra = dividirEmFileiras([1, 2, 3, 4, 5, 6], [2, 2]);
  ok(sobra.flat().length === 6 && sobra.length === 3, 'a sobra vira fileira final — nenhuma foto se perde');
  ok(JSON.stringify(analisarFileiras('3 + 5')) === '[3,5]', 'o painel lê "3 + 5"');
  ok(JSON.stringify(analisarFileiras('3,5')) === '[3,5]', 'o painel lê "3,5"');
  ok(analisarFileiras('abc') === null && analisarFileiras('') === null, 'texto inválido é null (não grava)');
}

console.log('\n— Frente 1c: o contêiner no gerador livre e na ponte —');
{
  const e = estadoLivreJonas(3);
  e.secoesLivre = [{ respiro: 1, blocos: [
    { tipo: 'conteiner', colunas: 3, direcao: 'horizontal', lacuna: 24, empilhaMobile: true, blocos: [
      { tipo: 'titulo', texto: 'Esquerda', tamanho: 1, comportamento: 'fixo' },
      { tipo: 'texto', texto: 'Meio', comportamento: 'preencher' },
      { tipo: 'imagem', foto: { src: 'x.jpg' }, altura: 'padrao', legenda: '' }
    ] },
    { tipo: 'texto', texto: 'Fora do contêiner' }
  ] }];
  const html = gerarPaginaLivreHTML(e, { editor: true });
  ok(html.includes('lv-cont lv-cont--horizontal lv-cont--pilha'), 'contêiner horizontal que empilha no celular');
  ok(html.includes('--lv-col:3') && html.includes('--lv-lacuna:24px'), 'colunas e lacuna viram variáveis do contêiner');
  ok(html.includes('lv-cb lv-cb--fixo') && html.includes('lv-cb lv-cb--preencher') && html.includes('lv-cb lv-cb--proporcional'), 'o comportamento de cada bloco vira a classe da célula (ausente = proporcional)');
  ok(html.includes('data-ed="livre:0:0:1"'), 'o filho do contêiner é endereçável na prévia (livre:0:0:1)');
  ok(html.includes('data-ed="livre:0:0"'), 'o contêiner também é endereçável (livre:0:0)');
  const pub = gerarPaginaLivreHTML(e, {});
  ok(pub.includes('lv-cont') && !pub.includes('data-ed'), 'a publicação leva o contêiner, sem marcas do editor');

  const vert = estadoLivreJonas(3);
  vert.secoesLivre = [{ respiro: 1, blocos: [{ tipo: 'conteiner', colunas: 2, direcao: 'vertical', lacuna: 8, empilhaMobile: false, blocos: [{ tipo: 'texto', texto: 'Um' }] }] }];
  const htmlV = gerarPaginaLivreHTML(vert, {});
  // (a busca é no MARCADO, não no CSS da página — a folha de
  // estilo sempre nomeia as classes do contêiner)
  ok(htmlV.includes('class="lv-cont lv-cont--vertical"'), 'vertical sem empilhar quando desligado');

  const sem = gerarPaginaLivreHTML(estadoLivreJonas(3), {});
  ok(!sem.includes('class="lv-cont'), 'página sem contêiner não ganha nenhum contêiner no marcado');

  // A ponte mora embutida no HTML do editor — as asserções leem
  // o `html` em modo editor gerado acima.
  ok(html.includes("indexOf('lv-cont')"), 'a ponte reconhece o contêiner pelo rótulo');
  ok(html.includes('q.slice(0, -1)'), 'reordenar dentro do contêiner filtra os irmãos pelo endereço-mãe');
  ok(html.includes('conteiner: g.conteiner'), 'os gestos da ponte carregam o contêiner');
  ok(html.includes("p.join(':')"), 'o clique na prévia manda o endereço inteiro (3 partes quando aninhado)');

  const arv = arvoreDaPagina(e);
  ok(Array.isArray(arv) && arv[0].tipo === 'secao' && arv[0].filhos[0].tipo === 'conteiner' && arv[0].filhos[0].itens === 3 && arv[0].filhos[0].conteiner.colunas === 3, 'a árvore descreve seção → contêiner → blocos');
}

console.log('\n— Frente 2: resíduos da v17 absorvidos —');
{
  const moda = ler('../estados/jonas/fotografia-moda.json');
  const foto = ler('../estados/jonas/fotografia.json');
  ok(moda.conteudo.blocos[0].recorte === 'c23', 'o estado da Moda guarda o recorte c23');
  ok(JSON.stringify(foto.conteudo.blocos[3].fileiras) === '[3,5]', 'o estado da Fotografia guarda as fileiras [3, 5]');

  const htmlModa = gerarPaginaJonasHTML(moda, globais, {});
  ok(htmlModa.includes('grade grade--4 grade--moda grade--c23'), 'a Moda gera grade--moda + grade--c23, como no ar');
  const htmlFoto = gerarPaginaJonasHTML(foto, globais, {});
  const fileiras = [...htmlFoto.matchAll(/<div class="justa__fileira">([\s\S]*?)<\/div>/g)];
  ok(fileiras.length === 2, 'o par justo gera DUAS fileiras');
  ok((fileiras[0][1].match(/<figure/g) || []).length === 3 && (fileiras[1][1].match(/<figure/g) || []).length === 5, 'as fileiras têm 3 e 5 fotos');

  // Estrutura de classes: <main> e as seções, em ordem — gerado ×
  // referência viva, nas duas páginas corrigidas.
  const estrutura = html => [...html.matchAll(/<(main|section)\b[^>]*\bclass="([^"]*)"/g)].map(m => m[1] + '.' + m[2]);
  const refModa = lerTxt('../testes/migracao-referencia/fotografia/moda.html');
  const refFoto = lerTxt('../testes/migracao-referencia/fotografia.html');
  ok(JSON.stringify(estrutura(htmlModa)) === JSON.stringify(estrutura(refModa)), 'Moda: estrutura de classes (main + seções) idêntica à referência');
  ok(JSON.stringify(estrutura(htmlFoto)) === JSON.stringify(estrutura(refFoto)), 'Fotografia: estrutura de classes (main + seções) idêntica à referência');

  // A promoção da classe do <main> e da foto de abertura: TODAS
  // as páginas geradas casam o <main> da referência.
  const paginas = [['inicio', 'index'], ['fotografia', 'fotografia'], ['fotografia-moda', 'fotografia/moda'], ['fotografia-rua', 'fotografia/rua'], ['links', 'links'], ['psicoterapia', 'psicoterapia'], ['lente', 'lente']];
  for (const [arq, nome] of paginas) {
    const est = ler(`../estados/jonas/${arq}.json`);
    const ref = lerTxt(`../testes/migracao-referencia/${nome}.html`);
    const mainGer = (gerarPaginaJonasHTML(est, globais, {}).match(/<main[^>]*>/) || [''])[0];
    const mainRef = (ref.match(/<main[^>]*>/) || [''])[0];
    ok(mainGer === mainRef, `${nome}: o <main> da publicação é o do ar (${mainRef || 'sem main'})`);
  }
  const rua = ler('../estados/jonas/fotografia-rua.json');
  ok(gerarPaginaJonasHTML(rua, globais, {}).includes('foto-item--hero'), 'a Rua publica com foto-item--hero');

  const arvFoto = arvoreDaPagina(foto);
  const justa = arvFoto.find(b => b.tipo === 'justa');
  ok(justa && JSON.stringify(justa.conteiner.fileiras) === '[3,5]' && justa.itens === 8, 'a árvore da Fotografia mostra as fileiras do par justo');
  const gradeModa = arvoreDaPagina(moda).find(b => b.tipo === 'grade');
  ok(gradeModa && gradeModa.conteiner.recorte === 'c23', 'a árvore da Moda mostra o recorte c23');
}

console.log('\n— Frente 3: publicar as páginas dele (ENSAIO, dublê) —');
{
  const moda = ler('../estados/jonas/fotografia-moda.json');
  const d = destinoPublicacao(moda);
  ok(d.dono === 'desejonas' && d.repo === 'jonasaraujo', 'o destino é o repositório dele');
  ok(d.caminho === 'fotografia/moda.html' && d.caminhoEstado === 'fotografia/moda.estado.json', 'o caminho e o espelho do estado');
  ok(d.url === 'https://jonasaraujo.com/fotografia/moda', 'o endereço vivo derivado confere');

  const { html } = montarPublicacaoPagina(moda, globais, {});
  // O selo do gerador carrega o instante da geração (ISO, com
  // milissegundos) — duas gerações seguidas só são byte-idênticas
  // se caírem no mesmo milissegundo, o que tornava esta asserção
  // intermitente (falhava ~1 em cada 13 rodadas, sem defeito
  // nenhum). Normaliza o instante dos dois lados: o que se prova
  // é a igualdade de todo o resto. (Ajuste da rodada v22.)
  const semInstante = h => h.replace(/· \d{4}-\d{2}-\d{2}T[\d:.]+Z ·/g, '· <instante> ·');
  ok(semInstante(html) === semInstante(gerarPaginaJonasHTML(moda, globais, {})), 'a montagem da publicação é o gerador em modo publicação');
  ok(!html.includes('data-ed'), 'o HTML de publicação não tem marcas do editor');

  // Ensaio: um publicador DUBLÊ com o mesmo contrato de
  // intermediario.publicarPaginaJonas — captura o payload e
  // devolve um commit falso. Nada sai daqui.
  const chamadas = [];
  const publicarDuble = async (estadoPub, htmlPub) => {
    chamadas.push({ dono: estadoPub.pagina.dono, repo: estadoPub.pagina.repo, caminho: estadoPub.pagina.caminho, estado: estadoPub, html: htmlPub });
    return { ok: true, commit: 'ensaio000' };
  };
  const estadoPub = JSON.parse(JSON.stringify(moda));
  estadoPub.pagina = { ...estadoPub.pagina, dono: d.dono, repo: d.repo, caminho: d.caminho, url: d.url };
  const r = await publicarDuble(estadoPub, html);
  ok(chamadas.length === 1 && chamadas[0].caminho === 'fotografia/moda.html' && chamadas[0].html.includes('grade--c23'), 'o ensaio chamaria o intermediário UMA vez, com o HTML certo');
  ok(r.commit === 'ensaio000', 'o ensaio recebe a confirmação (dublê)');

  const psico = ler('../estados/jonas/psicoterapia.json');
  const htmlPsico = gerarPaginaJonasHTML(psico, globais, {});
  ok(verificarProtegidosCampanha(psico, htmlPsico).length === 0, 'as proteções da campanha conferem no HTML real da Psicoterapia');
  const adulterado = htmlPsico.replaceAll(/phone=\d+/g, 'phone=');
  ok(verificarProtegidosCampanha(psico, adulterado).some(f => f.includes('WhatsApp')), 'sem o WhatsApp no HTML, a proteção barra');
  const semValor = htmlPsico.replaceAll(psico.conteudo.protegido.valorFaq, 'R$ 0');
  ok(verificarProtegidosCampanha(psico, semValor).some(f => f.includes('valor')), 'sem o valor do FAQ, a proteção barra');

  const livre = estadoLivreJonas(3);
  livre.pagina.caminho = 'nova-pagina.html';
  const dLivre = destinoPublicacao(livre);
  ok(dLivre.repo === 'jonasaraujo' && dLivre.caminhoEstado === 'nova-pagina.estado.json' && dLivre.url === 'https://jonasaraujo.com/nova-pagina', 'página livre nova: destino nos padrões dele');
  const montLivre = montarPublicacaoPagina(livre, globais, {});
  ok(montLivre.html.includes('lv-') && !montLivre.html.includes('data-ed'), 'a página livre monta para publicar pelo gerador livre');
}

console.log('\n— Fiação no programa (fontes) —');
{
  const app = lerTxt('../js/app.js');
  const sw = lerTxt('../sw.js');
  // Registro v27: o modal passou a publicar o HTML REMONTADO da
  // cópia otimizada (htmlPub), não mais o html da abertura do modal.
  ok(app.includes('publicarPaginaJonas(estadoPub, htmlPub)'), 'o modal publica pelo publicarPaginaJonas (v27: o HTML remontado da cópia otimizada)');
  ok(app.includes('guardarSnapshotPagina') && app.includes('pubjonas-snapshot'), 'a cópia de segurança é guardada pelo modal, antes do confirmar');
  ok(app.includes('verificarProtegidosCampanha(e, html)'), 'o modal verifica as proteções da campanha');
  ok(!app.includes("rotulo: 'Publicar esta página', primario: true, desabilitado: true"), 'o desenho desabilitado da v14 saiu');
  ok(app.includes('data-jmoverfoto') && app.includes('data-jfileiras'), 'o painel da galeria tem mover foto e fileiras');
  ok(app.includes('data-livre-cont') && app.includes('data-livre-mover'), 'o painel livre tem parâmetros do contêiner e o Mover para');
  ok(/editor-sites-v32/.test(sw) && sw.includes("'./js/estrutura.js'") && sw.includes("'./js/publicar-jonas.js'"), 'o SW está na v31 com os módulos da v21 na casca (pino atualizado na v31)');
  ok(app.includes('Studio v32'), 'o programa diz a versão corrente (Configurações)');
}

console.log(falhas === 0 ? '\n✓ v21: tudo certo' : `\n✗ v21: ${falhas} asserção(ões) falharam`);
process.exit(falhas ? 1 : 0);
