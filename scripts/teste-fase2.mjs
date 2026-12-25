// Asserções da Fase 2 (páginas do Jonas no Studio). Roda com:
//   node scripts/teste-fase2.mjs
// Cobre: os 17 estados migrados + globais carregam; o gerador gera
// todas as páginas nos dois modos (publicação e editor); a ponte do
// editor (data-ed) só existe no modo editor; os campos protegidos da
// Psicoterapia chegam ao HTML (WhatsApp, valor do FAQ, tag do Ads);
// o checklist sinaliza o que falta; os globais de reserva batem com
// o arquivo migrado.
import { readFileSync, readdirSync } from 'node:fs';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';
import { GLOBAIS_RESERVA, secoesDaPagina, checklistPaginaJonas } from '../js/estado-jonas.js';

const DIR = new URL('../estados/jonas/', import.meta.url).pathname;
let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FALHA') + ' ' + msg); if (!cond) falhas++; };

const globais = JSON.parse(readFileSync(DIR + 'globais.json', 'utf8'));
ok(JSON.stringify(GLOBAIS_RESERVA.menu) === JSON.stringify(globais.menu), 'globais de reserva == globais migrados (menu)');
ok(globais.menu.frentes.length === 6, 'menu global tem 6 frentes');
ok(globais.categoriasFoto.length === 7, 'globais têm as 7 categorias da Fotografia');

const arquivos = readdirSync(DIR).filter(f => f.endsWith('.json') && f !== 'globais.json');
ok(arquivos.length === 17, `17 estados migrados (achados: ${arquivos.length})`);

for (const arq of arquivos.sort()) {
  const e = JSON.parse(readFileSync(DIR + arq, 'utf8'));
  const pub = gerarPaginaJonasHTML(e, globais);
  const ed = gerarPaginaJonasHTML(e, globais, { editor: true });
  ok(pub.length > 200 && pub.includes('</html>'), `${e.pagina.caminho}: gera HTML completo`);
  ok(!pub.includes('data-ed='), `${e.pagina.caminho}: modo publicação sem a ponte do editor`);
  if (e.pagina.formato !== 'redirecionamento' && e.pagina.formato !== 'preservada') {
    ok(ed.includes('data-ed='), `${e.pagina.caminho}: modo editor com a ponte (data-ed)`);
  }
  const minSecoes = (e.pagina.formato === 'redirecionamento' || e.pagina.formato === 'preservada') ? 1 : 2;
  ok(secoesDaPagina(e).length >= minSecoes, `${e.pagina.caminho}: seções do editor (${secoesDaPagina(e).map(s => s.id).join(',')})`);
}

// Psicoterapia: os protegidos chegam ao HTML gerado.
const psico = JSON.parse(readFileSync(DIR + 'psicoterapia.json', 'utf8'));
const htmlPsico = gerarPaginaJonasHTML(psico, globais);
const p = psico.conteudo.protegido;
ok(htmlPsico.includes('phone=' + p.whatsapp), 'psicoterapia: WhatsApp protegido nos links');
ok(htmlPsico.includes(p.valorFaq), 'psicoterapia: valor do FAQ no HTML');
ok(htmlPsico.includes(p.adsId) && htmlPsico.includes(p.adsRotulo), 'psicoterapia: tag do Ads (ID + rótulo) no HTML');
ok(!htmlPsico.includes('{{ADS_ID}}') && !htmlPsico.includes('{{WHATSAPP}}'), 'psicoterapia: nenhum token sem substituir');
const itensPsico = checklistPaginaJonas(psico);
ok(itensPsico.filter(i => i.rotulo.startsWith('PROTEGIDO')).length === 3, 'psicoterapia: checklist tem os 3 itens protegidos');
ok(itensPsico.every(i => i.ok), 'psicoterapia: checklist completa (nada faltando)');

// Checklist sinaliza falta: estado sem descrição/og.
const semMeta = JSON.parse(readFileSync(DIR + 'lente.json', 'utf8'));
semMeta.cabeca.descricao = ''; semMeta.cabeca.ogImagem = '';
const itensSem = checklistPaginaJonas(semMeta);
ok(itensSem.some(i => !i.ok && /Descrição/.test(i.rotulo)), 'checklist: descrição faltando é sinalizada');
ok(itensSem.some(i => !i.ok && /compartilhamento/.test(i.rotulo)), 'checklist: og faltando é sinalizada');

// Globais de verdade: trocar uma frente no global muda o HTML gerado.
const g2 = JSON.parse(JSON.stringify(globais));
g2.menu.frentes[0].rotulo = 'Psicologia TESTE';
const musica = JSON.parse(readFileSync(DIR + 'musica.json', 'utf8'));
ok(gerarPaginaJonasHTML(musica, g2).includes('Psicologia TESTE'), 'globais: editar o menu global muda a página gerada');
ok(!gerarPaginaJonasHTML(musica, globais).includes('Psicologia TESTE'), 'globais: sem a edição, o rótulo de teste não aparece');

console.log(falhas ? `\n${falhas} asserção(ões) falharam.` : '\nTodas as asserções da Fase 2 passaram.');
process.exit(falhas ? 1 : 0);
