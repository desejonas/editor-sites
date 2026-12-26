// Confere-publicação (v27) — o checklist pré-publicar FORA do app.
//
// Uso: node scripts/confere-publicacao.mjs <estado.json> [--mobile]
//
// Roda o MESMO checklist do modal Publicar (js/checklist.js, módulo
// puro compartilhado) sobre um estado de site de cliente salvo em
// JSON e imprime o relatório: ✓ ok · ⚠ pendência (avisa, não trava)
// · ⛔ bloqueio (só o endereço de publicação bloqueia). É o caminho
// que as publicações programáticas (fora do app) passam a usar
// antes de publicar — a guarda não mora mais só no modal.
//
// --mobile marca a prévia mobile como conferida (o item 'mobile'
// vira ✓). Sem a flag, ele aparece como pendência — é uma
// conferência humana; quem roda declara se a fez.
//
// Saída: código 1 quando há item BLOQUEANTE pendente; 0 nos demais
// casos (pendências comuns não derrubam o processo — a régua da
// casa é avisar, não travar).
import { readFileSync } from 'node:fs';
import { checklistPublicacao } from '../js/checklist.js';

const args = process.argv.slice(2);
const arquivo = args.find(a => !a.startsWith('--'));
const mobileOk = args.includes('--mobile');

if (!arquivo) {
  console.error('Uso: node scripts/confere-publicacao.mjs <estado.json> [--mobile]');
  process.exit(2);
}

let estado;
try {
  estado = JSON.parse(readFileSync(arquivo, 'utf8'));
} catch (e) {
  console.error(`Não consegui ler o estado em ${arquivo}: ${e.message}`);
  process.exit(2);
}

if (estado && estado.tipo === 'jonas') {
  console.log('Aviso: este estado é de uma página do Jonas — o checklist aqui é o dos sites de cliente; as páginas dele têm a lista própria no app (Publicar página sua).');
}

const itens = checklistPublicacao(estado, mobileOk);
let bloqueios = 0, pendencias = 0;
console.log(`Checklist pré-publicar — ${arquivo}${mobileOk ? ' (prévia mobile declarada conferida)' : ''}`);
for (const i of itens) {
  if (i.ok) {
    console.log(`  ✓ ${i.rotulo}`);
  } else if (i.bloqueia) {
    bloqueios++;
    console.log(`  ⛔ ${i.rotulo} — BLOQUEIA\n     ${i.dica}`);
  } else {
    pendencias++;
    console.log(`  ⚠ ${i.rotulo}\n     ${i.dica}`);
  }
}
console.log(bloqueios
  ? `\nResultado: ${bloqueios} bloqueio(s) — não publicar até resolver.`
  : `\nResultado: sem bloqueios${pendencias ? `; ${pendencias} pendência(s) que avisam, não travam` : '; tudo certo'}.`);
process.exit(bloqueios ? 1 : 0);
