// Backup do Editor de Sites (pedido do Jonas, 2026-12-24) — mesmo padrão
// dos backups dos sites dele: SEMANAL, ROTAÇÃO DE 4, espelhado no Drive.
//
// O que entra no backup:
//   1. o código do editor (esta pasta inteira, sem testes gerados);
//   2. os arquivos de estado de exemplo/versionados (estados/);
//   3. um manifesto com data, arquivos e tamanhos.
// Os estados VIVOS de cada site têm ainda o espelho contínuo: o
// estado.json commitado no repositório de cada site a cada publicação
// (ver intermediario/apps-script-editor.gs) — backup por site, no GitHub.
//
// Uso: node scripts/backup.mjs
// Saída: ~/workspace/sites-para-psicologos/backups-editor/backup-<data>.zip
// (mantém só os 4 mais recentes). O envio ao Drive é o passo da vigia
// semanal — ver RUNBOOK do editor, seção Backups.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, unlinkSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const raizEditor = fileURLToPath(new URL('..', import.meta.url));
const destino = join(homedir(), 'workspace', 'sites-para-psicologos', 'backups-editor');
mkdirSync(destino, { recursive: true });

const data = new Date();
const carimbo = data.toISOString().slice(0, 10);
const nomeZip = `backup-editor-${carimbo}.zip`;
const staging = join(destino, `.staging-${carimbo}`);
rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

// Manifesto
const arquivos = [];
(function varrer(dir, base) {
  for (const nome of readdirSync(dir)) {
    if (nome === 'testes' || nome === 'node_modules') continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) varrer(p, base);
    else arquivos.push({ arquivo: p.slice(base.length + 1), bytes: statSync(p).size });
  }
})(raizEditor, raizEditor);
writeFileSync(join(staging, 'MANIFESTO.json'), JSON.stringify({
  tipo: 'backup-editor-sites', data: data.toISOString(), totalArquivos: arquivos.length, arquivos
}, null, 2));

execFileSync('zip', ['-qr', join(destino, nomeZip), '.'], { cwd: raizEditor });
execFileSync('cp', [join(staging, 'MANIFESTO.json'), join(destino, `manifesto-${carimbo}.json`)]);
rmSync(staging, { recursive: true, force: true });

// Rotação: mantém os 4 zips mais recentes
const zips = readdirSync(destino).filter(f => f.startsWith('backup-editor-') && f.endsWith('.zip')).sort();
while (zips.length > 4) {
  const velho = zips.shift();
  unlinkSync(join(destino, velho));
  console.log('rotação: removido', velho);
}
console.log(`Backup criado: ${join(destino, nomeZip)} (${arquivos.length} arquivos). Próximo passo: espelhar no Drive (vigia semanal).`);
