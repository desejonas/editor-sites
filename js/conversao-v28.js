// Conversão v28 — os conversores da rodada de editabilidade.
// Funções puras: recebem um estado das páginas do Jonas no
// formato do sync 35 e devolvem uma CÓPIA no formato novo — os
// campos de HTML cru viram dados (segmentos de texto rico,
// seções decompostas, ordem de seções, o campo de fotos do
// túnel). Quem usa: as correções de abertura (js/correcoes.js),
// sobre os registros que já moram nos aparelhos, e a conversão
// dos arquivos de estado (a semeadura nova já nasce convertida).
//
// A rede de segurança é a de sempre: parte que a decomposição
// não reconhece (divergiu do esqueleto) fica como está — os
// leitores (gerador e painel) aceitam os dois formatos, então
// nada quebra e nenhum byte se perde.
import { analisarTextoRico } from './texto-rico.js';
import { decomporEstudio, decomporCabecalhoIndice, decomporCitacaoContato } from './secoes-inicio.js';
import { SECOES_INICIO_MEIO } from './estado-jonas.js';

// O banco de fotos do campo do túnel COMO ELE É HOJE: a lista
// que a build do site gera das pastas public/fluxo e
// public/trabalhos (a mesma conta do plugin banco-fotos do
// vite.config.js — fluxo primeiro, depois trabalhos, sem
// repetir), congelada em 2026-12-26. É o PADRÃO com que o campo
// nasce no estado: a partir da conversão, a fonte da lista é o
// estado, e o motion/campo.js do site a lê da página.
export const CAMPO_FOTOS_PADRAO = [

  "./fluxo/001.jpg",
  "./fluxo/002.jpg",
  "./fluxo/003.jpg",
  "./fluxo/004.jpg",
  "./fluxo/005.jpg",
  "./fluxo/006.jpg",
  "./fluxo/007.jpg",
  "./fluxo/008.jpg",
  "./fluxo/009.jpg",
  "./fluxo/010.jpg",
  "./fluxo/011.jpg",
  "./fluxo/012.jpg",
  "./fluxo/013.jpg",
  "./fluxo/014.jpg",
  "./fluxo/015.jpg",
  "./fluxo/016.jpg",
  "./fluxo/017.jpg",
  "./fluxo/018.jpg",
  "./fluxo/019.jpg",
  "./fluxo/020.jpg",
  "./fluxo/021.jpg",
  "./fluxo/022.jpg",
  "./fluxo/023.jpg",
  "./fluxo/024.jpg",
  "./fluxo/025.jpg",
  "./fluxo/026.jpg",
  "./fluxo/027.jpg",
  "./fluxo/028.jpg",
  "./fluxo/029.jpg",
  "./fluxo/030.jpg",
  "./fluxo/031.jpg",
  "./fluxo/032.jpg",
  "./fluxo/033.jpg",
  "./fluxo/034.jpg",
  "./fluxo/035.jpg",
  "./fluxo/036.jpg",
  "./fluxo/037.jpg",
  "./fluxo/043.jpg",
  "./fluxo/044.jpg",
  "./fluxo/045.jpg",
  "./fluxo/047.jpg",
  "./fluxo/048.jpg",
  "./fluxo/049.jpg",
  "./fluxo/050.jpg",
  "./fluxo/051.jpg",
  "./fluxo/052.jpg",
  "./fluxo/053.jpg",
  "./fluxo/055.jpg",
  "./fluxo/056.jpg",
  "./fluxo/057.jpg",
  "./fluxo/058.jpg",
  "./fluxo/059.jpg",
  "./fluxo/060.jpg",
  "./fluxo/061.jpg",
  "./fluxo/062.jpg",
  "./fluxo/063.jpg",
  "./fluxo/064.jpg",
  "./fluxo/065.jpg",
  "./fluxo/066.jpg",
  "./fluxo/067.jpg",
  "./fluxo/068.jpg",
  "./fluxo/069.jpg",
  "./fluxo/070.jpg",
  "./fluxo/071.jpg",
  "./fluxo/072.jpg",
  "./fluxo/073.jpg",
  "./fluxo/074.jpg",
  "./fluxo/075.jpg",
  "./fluxo/076.jpg",
  "./fluxo/077.jpg",
  "./fluxo/078.jpg",
  "./fluxo/079.jpg",
  "./fluxo/080.jpg",
  "./fluxo/081.jpg",
  "./fluxo/082.jpg",
  "./fluxo/083.jpg",
  "./fluxo/084.jpg",
  "./fluxo/085.jpg",
  "./fluxo/086.jpg",
  "./fluxo/087.jpg",
  "./fluxo/088.jpg",
  "./fluxo/089.jpg",
  "./fluxo/090.jpg",
  "./fluxo/091.jpg",
  "./fluxo/092.jpg",
  "./fluxo/093.jpg",
  "./fluxo/094.jpg",
  "./fluxo/095.jpg",
  "./fluxo/096.jpg",
  "./fluxo/097.jpg",
  "./fluxo/098.jpg",
  "./fluxo/099.jpg",
  "./fluxo/100.jpg",
  "./trabalhos/apsique.webp",
  "./trabalhos/composicao.webp",
  "./trabalhos/consultorio.webp",
  "./trabalhos/dig.webp",
  "./trabalhos/encontros.webp",
  "./trabalhos/escrita.webp",
  "./trabalhos/espaco2.webp",
  "./trabalhos/espaco3.webp",
  "./trabalhos/fotografia.webp",
  "./trabalhos/galeria1.webp",
  "./trabalhos/galeria3.webp",
  "./trabalhos/galeria4.webp",
  "./trabalhos/galeria5.webp",
  "./trabalhos/gamba.webp",
  "./trabalhos/heroi.webp",
  "./trabalhos/metodo-escuta.webp",
  "./trabalhos/metodo-insta-01.webp",
  "./trabalhos/metodo-insta-02.webp",
  "./trabalhos/metodo-insta-03.webp",
  "./trabalhos/metodo-insta-04.webp",
  "./trabalhos/metodo-insta-05.webp",
  "./trabalhos/metodo-insta-06.webp",
  "./trabalhos/metodo-insta-07.webp",
  "./trabalhos/metodo-insta-08.webp",
  "./trabalhos/metodo-insta-09.webp",
  "./trabalhos/metodo-violino.webp",
  "./trabalhos/musica.webp",
  "./trabalhos/ophelia.webp",
  "./trabalhos/orquestra.webp",
  "./trabalhos/pastel.webp",
  "./trabalhos/psicoterapia.webp",
  "./trabalhos/psique2.webp",
  "./trabalhos/psique3.webp",
  "./trabalhos/rio.webp",
  "./trabalhos/risco.webp",
  "./trabalhos/sala1.webp",
  "./trabalhos/sala2.webp",
  "./trabalhos/sobre.webp",
  "./trabalhos/tatuagem.webp",
  "./trabalhos/violino.webp"

];

// Ordem canônica das seções do meio da Início (entre o Túnel e o
// Contato, que são as pontas fixas) — a da página como ela nasceu.
// A definição mora em estado-jonas.js (SECOES_INICIO_MEIO); aqui
// só os ids, para a ordem que nasce no estado convertido.
export const ORDEM_INICIO_CANONICA = SECOES_INICIO_MEIO.map(s => s.id);

const clone = o => JSON.parse(JSON.stringify(o));

// Início: a conversão inteira da página — Estúdio decomposto,
// cabeçalho do Índice como dados, citação estruturada, frase do
// túnel e descrições como segmentos, ordem das seções do meio e
// o campo de fotos do túnel com os padrões de hoje.
export function converterInicioV28(estado) {
  const e = clone(estado);
  const c = e.conteudo || {};
  if (typeof c.estudioHTML === 'string') {
    const est = decomporEstudio(c.estudioHTML);
    if (est) { c.estudio = est; delete c.estudioHTML; }
  }
  if (c.indice && typeof c.indice.cabecalhoHTML === 'string') {
    const cab = decomporCabecalhoIndice(c.indice.cabecalhoHTML);
    if (cab) { c.indice.titulo = cab.titulo; c.indice.filtros = cab.filtros; delete c.indice.cabecalhoHTML; }
  }
  if (c.indice && Array.isArray(c.indice.itens)) {
    for (const it of c.indice.itens) {
      if (typeof it.descricaoHTML === 'string') { it.descricao = analisarTextoRico(it.descricaoHTML); delete it.descricaoHTML; }
    }
  }
  if (c.contato && typeof c.contato.citacaoHTML === 'string') {
    const cit = decomporCitacaoContato(c.contato.citacaoHTML);
    if (cit) { c.contato.citacao = cit; delete c.contato.citacaoHTML; }
  }
  if (c.tunel && typeof c.tunel.fraseHTML === 'string') {
    c.tunel.frase = analisarTextoRico(c.tunel.fraseHTML);
    delete c.tunel.fraseHTML;
  }
  if (c.tunel && !c.tunel.campo) {
    c.tunel.campo = { fotos: [...CAMPO_FOTOS_PADRAO], velocidade: 1 };
    // A nota antiga dizia que fotos e velocidade viviam no
    // pacote do site — com o campo no estado, ela se atualiza
    // junto (é texto de orientação do painel, não conteúdo).
    c.tunel.nota = 'As fotos do campo do hero e a velocidade dele moram no fim desta seção (O campo de fotos): a página gerada entrega a lista e a velocidade ao motion/campo.js do site, que as lê quando a página abre. Editar aqui muda o estado na hora; no ar, o campo novo vale quando o pacote do site for reconstruído com esta configuração — até lá, o campo do ar segue com as fotos e a velocidade de hoje, que são os padrões com que esta lista nasce.';
  }
  if (!Array.isArray(c.ordemSecoes)) c.ordemSecoes = [...ORDEM_INICIO_CANONICA];
  e.conteudo = c;
  return e;
}

// Os textos ricos das frentes: cada formato com o seu campo de
// HTML cru virando segmentos, item a item.
export function converterTextosV28(estado) {
  const e = clone(estado);
  const c = e.conteudo || {};
  const formato = e.pagina && e.pagina.formato;
  const trocar = (item, novo, antigo) => {
    if (item && typeof item[antigo] === 'string') { item[novo] = analisarTextoRico(item[antigo]); delete item[antigo]; }
  };
  if (formato === 'linha-do-tempo') (c.marcos || []).forEach(m => trocar(m, 'texto', 'textoHTML'));
  if (formato === 'triptico') (c.paineis || []).forEach(p => trocar(p, 'texto', 'textoHTML'));
  if (formato === 'capitulos') (c.capitulos || []).forEach(p => trocar(p, 'texto', 'textoHTML'));
  if (formato === 'dois-atos') (c.atos || []).forEach(a => {
    if (Array.isArray(a.textosHTML)) { a.textos = a.textosHTML.map(t => analisarTextoRico(t)); delete a.textosHTML; }
  });
  e.conteudo = c;
  return e;
}
