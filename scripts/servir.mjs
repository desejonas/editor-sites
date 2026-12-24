// Servidor local mínimo para abrir o editor no navegador (desenvolvimento/teste).
// Uso: node scripts/servir.mjs [porta]   (padrão 8377)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const porta = Number(process.argv[2] || 8377);
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.md': 'text/markdown' };

createServer(async (req, res) => {
  try {
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminho === '/') caminho = '/index.html';
    const arquivo = join(raiz, normalize(caminho).replace(/^(\.\.[/\\])+/, ''));
    const dados = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': tipos[extname(arquivo)] || 'application/octet-stream' });
    res.end(dados);
  } catch (e) {
    res.writeHead(404); res.end('Não encontrado');
  }
}).listen(porta, () => console.log(`Editor em http://localhost:${porta}`));
