# Studio — Sites para Psicólogos

Programa web próprio do Jonas (**fora do Muse, sem IA no uso**), instalável
como **PWA** no iPhone e no Mac, para criar, editar e publicar os sites de
cliente do serviço Sites para Psicólogos a partir dos 8 modelos.

## Arquitetura (decisão do Jonas — não desviar)

- **O arquivo de estado (JSON) é a fonte da verdade** de cada site.
  O HTML é sempre **gerado** dele por `js/gerador.js` — nunca editado à mão.
  A prévia do editor usa o mesmo gerador da publicação: prévia = publicado.
- **Rascunho × publicado separados.** Salvar é automático e só mexe no
  rascunho; publicar é manual. A lista pré-publicar **avisa** (só o
  endereço de publicação bloqueia) — publicar com pendências é decisão
  do Jonas.
- **Publicação via intermediário** (Apps Script): o editor não guarda
  segredos; o intermediário guarda o token do GitHub nas Propriedades do
  Script e faz o commit de `index.html` + `estado.json` no repositório da
  cliente (organização `clientes-jonasaraujo`, GitHub Pages).
- **Entrada = login do intermediário**, em qualquer aparelho: abrir o
  Studio e digitar a senha (sessão de 30 dias por aparelho). A URL do
  intermediário é constante do programa — nada se configura por
  aparelho. Sem conexão, o rascunho continua no aparelho e o Publicar
  avisa que precisa de conexão.
- **IA é módulo opcional e isolado** (adaptar textos, via intermediário,
  com a chave guardada lá). Desligada, o editor inteiro funciona.
- **Backups em três camadas:** código versionado no GitHub; estado de cada
  site espelhado como `estado.json` no repositório daquele site a cada
  publicação; backup semanal com rotação de 4 espelhado no Drive
  (`scripts/backup.mjs`).

## Estrutura

```
index.html · manifest.webmanifest · sw.js · icon.svg   casca PWA
css/editor.css                                          interface grafite
js/presets.js     os 8 modelos (7 parâmetros reais de cada um)
js/estado.js      esquema do estado + demonstração fictícia + checklist
js/gerador.js     estado + preset → HTML do site (navegador e Node)
js/intermediario.js  cliente do Apps Script (publicar/estado/IA)
js/mensagens.js   mensagens ao usuário em português (causa + próximo passo)
js/gate.js        tela de entrada (login, esqueci a senha, Face ID)
js/app.js         a aplicação do editor
intermediario/apps-script-editor.gs   o intermediário (implantar 1 vez)
scripts/gerar-site.mjs   gera um site pela linha de comando (teste/emergência)
scripts/backup.mjs       backup semanal com rotação de 4
scripts/servir.mjs       servidor local de desenvolvimento
estados/                 estados versionados (ex.: exemplo-beatriz.json)
RUNBOOK.md               implantação, publicação, backups, manutenção
```

## Rodar localmente

```
node scripts/servir.mjs        → http://localhost:8377
node scripts/gerar-site.mjs estados/exemplo-beatriz.json saida.html
```

Na primeira abertura, o editor semeia um site de demonstração com a
personagem fictícia Beatriz Lemos (modelo 3) — dados fictícios, como nas
demonstrações do serviço.
