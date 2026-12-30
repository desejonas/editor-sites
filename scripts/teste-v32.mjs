// Teste da rodada v32 — FORMA DA FOTO NA PÁGINA DE CAMPANHA.
// Fricção real do Jonas (2026-12-30): editando a Psicoterapia,
// selecionou a "Foto da abertura" e não encontrou onde mudar o
// formato dela — nas páginas de modelo a forma é parâmetro
// (design.livre.formaFoto); na campanha ela morava cravada no
// CSS da página, e a aba Seus ajustes era um beco sem saída.
// Três blocos de prova:
//  A. O módulo js/forma-campanha.js: o vocabulário é o dos
//     modelos (arco, circular, reta, arredondada) com os raios
//     resolvidos nos 24px da folha da campanha; sem escolha,
//     nenhuma regra; forma de fora do vocabulário é ignorada.
//  B. O gerador: sem o campo (ou com ele null), a Psicoterapia
//     sai byte a byte como na v31; com a forma escolhida, o
//     <head> ganha o bloco de sobreposição — e REMOVER o bloco
//     devolve o render padrão byte a byte (a forma muda só o
//     raio, nada mais). Vale no publicado e na prévia.
//  C. Fiação: os seletores no painel (junto das fotos e na aba
//     Seus ajustes), o handler próprio, o módulo na casca e a
//     versão v32.
// Uso: node scripts/teste-v32.mjs
import { readFileSync } from 'node:fs';
import { FORMAS_CAMPANHA, OPCOES_FORMA_CAMPANHA, raioFormaCampanha, cssFormasCampanha } from '../js/forma-campanha.js';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';

let falhas = 0;
const ok = (cond, nome) => { console.log((cond ? '  ✓ ' : '  ✗ ') + nome); if (!cond) falhas++; };
const ler = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const lerTxt = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const globais = ler('../estados/jonas/globais.json');
const psicoDisco = ler('../estados/jonas/psicoterapia.json');
// O carimbo do rodapé da página gerada é o instante da geração:
// comparar renders pede normalizá-lo (a régua das rodadas).
const norm = h => h.replace(/estado v\d+ · [^·]+ ·/, 'estado vN · INSTANTE ·');

console.log('\n— A. O módulo de forma da campanha —');
{
  ok(Object.keys(FORMAS_CAMPANHA).join(',') === 'arco,circular,reta,arredondada', 'o vocabulário é o dos modelos: arco, circular, reta, arredondada');
  ok(FORMAS_CAMPANHA.circular === '50%' && FORMAS_CAMPANHA.reta === '0', 'circular = 50% e reta = 0, como nos modelos');
  ok(FORMAS_CAMPANHA.arredondada === '24px' && FORMAS_CAMPANHA.arco === '999px 999px 24px 24px', 'arco e arredondada resolvem o --raio nos 24px da folha da campanha');
  ok(OPCOES_FORMA_CAMPANHA[0][0] === '' && OPCOES_FORMA_CAMPANHA.length === 5, 'o seletor abre no padrão "Da página" e tem as 4 formas');
  ok(raioFormaCampanha('oval') === null && raioFormaCampanha(null) === null && raioFormaCampanha('') === null, 'forma fora do vocabulário (ou vazia) não vira CSS');
  ok(cssFormasCampanha({}) === '' && cssFormasCampanha(psicoDisco.conteudo) === '', 'sem escolha em foto nenhuma: nenhuma regra (o estado do disco está no padrão)');
  const soHero = cssFormasCampanha({ hero: { foto: { forma: 'arco' } } });
  ok(soHero === '.hero img{border-radius:999px 999px 24px 24px}', 'só a abertura em arco: uma regra, no seletor da folha');
  const tudo = cssFormasCampanha({
    hero: { foto: { forma: 'reta' } },
    sobre: { foto: { forma: 'circular' } },
    espaco: { fotos: [{ forma: null }, { forma: 'arredondada' }, {}] }
  });
  ok(tudo === '.hero img{border-radius:0}\n.colunas .foto-lado{border-radius:50%}\n.espaco-fotos img:nth-of-type(2){border-radius:24px}',
    'abertura + sobre + espaço (só a 2ª foto): três regras, na ordem e nos seletores certos');
}

console.log('\n— B. O gerador: padrão byte a byte, forma só no bloco —');
{
  const padrao = norm(gerarPaginaJonasHTML(clone(psicoDisco), globais));
  ok(!padrao.includes('Forma das fotos escolhida'), 'no padrão, o bloco de sobreposição não existe no publicado');
  const comNull = clone(psicoDisco);
  comNull.conteudo.hero.foto.forma = null;
  comNull.conteudo.sobre.foto.forma = null;
  ok(norm(gerarPaginaJonasHTML(comNull, globais)) === padrao, 'forma null explícita rende o mesmo que a ausência do campo');
  const BLOCO = /\n<style>\/\* Forma das fotos escolhida no Studio \(v32\)[^<]*<\/style>/;
  for (const [forma, raio] of Object.entries(FORMAS_CAMPANHA)) {
    const e = clone(psicoDisco);
    e.conteudo.hero.foto.forma = forma;
    const html = norm(gerarPaginaJonasHTML(e, globais));
    ok(html.includes(`.hero img{border-radius:${raio}}`), `abertura em ${forma}: a prévia/publicação carrega o raio ${raio}`);
    ok(norm(html.replace(BLOCO, '')) === padrao, `abertura em ${forma}: sem o bloco, o render é o padrão byte a byte`);
    const previa = norm(gerarPaginaJonasHTML(e, globais, { editor: true }));
    ok(previa.includes(`.hero img{border-radius:${raio}}`), `abertura em ${forma}: a prévia (editor) também honra a forma`);
  }
  const eSobre = clone(psicoDisco);
  eSobre.conteudo.sobre.foto.forma = 'circular';
  const htmlSobre = norm(gerarPaginaJonasHTML(eSobre, globais));
  ok(htmlSobre.includes('.colunas .foto-lado{border-radius:50%}') && norm(htmlSobre.replace(BLOCO, '')) === padrao, 'sobre em circular: a regra é a do seletor da foto do Sobre, e só ela muda');
  const eEsp = clone(psicoDisco);
  eEsp.conteudo.espaco.fotos[0].forma = 'reta';
  const htmlEsp = norm(gerarPaginaJonasHTML(eEsp, globais));
  ok(htmlEsp.includes('.espaco-fotos img:nth-of-type(1){border-radius:0}') && norm(htmlEsp.replace(BLOCO, '')) === padrao, 'espaço: a forma da foto 1 sai endereçada pela posição, e só ela muda');
  const eFora = clone(psicoDisco);
  eFora.conteudo.hero.foto.forma = 'oval';
  ok(norm(gerarPaginaJonasHTML(eFora, globais)) === padrao, 'forma fora do vocabulário no estado: o gerador ignora e o padrão se mantém');
}

console.log('\n— C. Fiação do painel e da casca —');
{
  const app = lerTxt('../js/app.js');
  const sw = lerTxt('../sw.js');
  const ger = lerTxt('../js/gerador-jonas.js');
  ok(app.includes("from './forma-campanha.js'") && ger.includes("from './forma-campanha.js'"), 'app e gerador importam o módulo da rodada');
  ok(app.includes('function seletorFormaFotoCampanha'), 'o seletor de forma existe no painel');
  ok(app.includes('seletorFormaFotoCampanha(caminho, \'Forma da foto\', true)'), 'o seletor mora junto da foto única (abertura e sobre)');
  ok(app.includes("seletorFormaFotoCampanha(cam, 'Forma da foto')"), 'o seletor mora junto de cada foto do espaço');
  ok(app.includes('function htmlAjustesCampanha') && app.includes("grupo('Forma das fotos'"), 'a aba Seus ajustes da campanha ganhou o grupo Forma das fotos');
  ok(app.includes("seletorFormaFotoCampanha('conteudo.hero.foto', 'Foto da abertura')") && app.includes("seletorFormaFotoCampanha('conteudo.sobre.foto', 'Foto da seção Sobre')"), 'os Seus ajustes trazem os seletores da abertura e do Sobre');
  ok(app.includes('[data-forma-foto]') && app.includes("sel.dataset.formaFoto + '.forma'"), 'o handler escreve foto.forma pelo caminho da foto (vazio = null)');
  ok(!app.includes('o equivalente é o CSS do próprio site — fora do alcance desta fase. Nada aqui muda a página aberta.</p>`);\n}\n// Seus ajustes da campanha') || app.includes("if (estado().pagina.formato === 'campanha') return htmlAjustesCampanha();"), 'o beco sem saída ficou para trás da campanha (os outros formatos mantêm o texto)');
  ok(app.includes('Studio v32'), 'o programa diz a versão corrente (v32)');
  ok(/editor-sites-v32/.test(sw) && sw.includes("'./js/forma-campanha.js'"), 'o SW está na v32 com o módulo novo na casca');
}

console.log(falhas ? `\n✗ teste-v32: ${falhas} falha(s)` : '\n✓ teste-v32 verde');
process.exit(falhas ? 1 : 0);
