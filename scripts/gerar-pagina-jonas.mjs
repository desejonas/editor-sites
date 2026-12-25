// Gera o HTML de uma página do jonasaraujo.com a partir do arquivo de
// estado + os elementos globais. Uso:
//   node scripts/gerar-pagina-jonas.mjs <estado.json> <globais.json> <saida.html>
// É o mesmo gerador do editor (js/gerador-jonas.js) — teste e caminho
// de emergência, sem abrir o Studio. NÃO publica nada.
import { readFileSync, writeFileSync } from 'node:fs';
import { gerarPaginaJonasHTML } from '../js/gerador-jonas.js';

const [estadoArq, globaisArq, saida] = process.argv.slice(2);
if (!estadoArq || !globaisArq || !saida) {
  console.error('Uso: node scripts/gerar-pagina-jonas.mjs <estado.json> <globais.json> <saida.html>');
  process.exit(1);
}
const estado = JSON.parse(readFileSync(estadoArq, 'utf8'));
const globais = JSON.parse(readFileSync(globaisArq, 'utf8'));
const html = gerarPaginaJonasHTML(estado, globais);
writeFileSync(saida, html);
console.log(`OK: ${saida} gerado do estado "${estado.id}" (${estado.pagina.formato}) — ${html.length} bytes.`);
