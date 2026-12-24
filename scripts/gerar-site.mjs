// Gera o HTML de um site a partir do arquivo de estado (JSON).
// Uso: node scripts/gerar-site.mjs <estado.json> <saida.html>
// É o mesmo gerador do editor (js/gerador.js) — serve de teste e de
// caminho de publicação manual/emergência sem abrir o editor.
import { readFileSync, writeFileSync } from 'node:fs';
import { gerarSiteHTML } from '../js/gerador.js';

const [entrada, saida] = process.argv.slice(2);
if (!entrada || !saida) {
  console.error('Uso: node scripts/gerar-site.mjs <estado.json> <saida.html>');
  process.exit(1);
}
const estado = JSON.parse(readFileSync(entrada, 'utf8'));
const html = gerarSiteHTML(estado);
writeFileSync(saida, html);
console.log(`OK: ${saida} gerado do estado "${estado.id}" (modelo ${estado.modelo}) — ${html.length} bytes.`);
