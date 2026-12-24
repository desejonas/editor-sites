# RUNBOOK — Studio

Operação do editor: implantação, publicação, backups e manutenção.
A especificação do que o editor cobre é o
`../Inventário de Parâmetros do Editor.md`. Escopo desta fase: **Fase 1**
(modelos de cliente). Fase 2 (páginas do Jonas) e Fase 3 (documentos)
são construções seguintes, fora deste runbook por enquanto.

## 1. Hospedar o editor (GitHub Pages)

O editor é um site estático: qualquer hospedagem serve; o padrão do
serviço é GitHub Pages.

1. **[Jonas]** Criar o repositório do editor (conta dele — ex.:
   `desejonas/editor-sites`) e enviar esta pasta (`git push`).
   *(Na construção da Fase 1 o `gh` não estava logado nesta máquina;
   o repositório local já está iniciado e comitado — falta só o push.)*
2. No repositório: Settings → Pages → publicar da branch `main`, raiz.
3. Endereço sugerido: subdomínio próprio (ex.: `editor.jonasaraujo.com`
   via CNAME) ou o endereço `*.github.io` do repositório.
4. Abrir o endereço no iPhone e no Mac e **instalar como PWA**
   (Compartilhar → Adicionar à Tela de Início / Adicionar ao Dock).

Atualizar o editor = alterar o código, comitar e dar push; o Pages
republica sozinho e o service worker troca a casca na abertura seguinte.

## 2. Implantar o intermediário (uma vez) — **[passo do Jonas]**

Sem ele, o editor roda em **modo local** (rascunhos no aparelho;
publicar baixa os arquivos). Com ele: publicação real e sincronização.

1. Em script.google.com, criar um projeto novo e colar o conteúdo de
   `intermediario/apps-script-editor.gs`.
2. Configurações do projeto → **Propriedades do script**:
   - `SEGREDO` — uma senha combinada (a mesma que vai no editor);
   - `GITHUB_TOKEN` — token fine-grained do GitHub com acesso de
     leitura/escrita de conteúdo aos repositórios da organização
     `clientes-jonasaraujo`;
   - *(opcional, IA nos textos)* `IA_PROVEDOR` (`anthropic` | `openai` |
     `gemini`), `IA_CHAVE`, `IA_MODELO` (modelo pequeno/barato).
3. Implantar → Nova implantação → **Web app**: executar como "Eu",
   acesso "Qualquer pessoa". Copiar a URL `/exec`.
4. No editor: Painel → Configurações → colar URL e segredo → Salvar.
5. Para cada cliente nova, o repositório é criado pelo intermediário na
   primeira publicação; **ativar o GitHub Pages** do repositório dela
   (Settings → Pages → branch `main`) e ligar o domínio personalizado
   pelo fluxo normal do serviço (domínio no nome da cliente, DNS pelo
   Jonas — RUNBOOK do serviço).

> O token do GitHub e a chave de IA moram **só** nas Propriedades do
> Script — nunca no código do editor, nunca no navegador, nunca em chat.

### 2.1 Login do Studio (senha única, qualquer aparelho)

Com o intermediário implantado, a entrada do Studio vira login de
verdade — usuário único, sem criação de conta:

1. Nas **Propriedades do Script**, além de `SEGREDO` e `GITHUB_TOKEN`,
   definir `EMAIL_DONO` (o e-mail do Jonas — destino do link de
   redefinição; ele nunca aparece no editor nem nas respostas).
2. Abrir a URL `/exec` no navegador: a página de configuração pede o
   `SEGREDO` e a senha nova (mínimo 6 caracteres). Definida a senha, a
   página trava para sempre — troca de senha, só pela redefinição.
3. No Studio, a tela de entrada passa a pedir essa senha em qualquer
   aparelho; entrar cria uma **sessão de 30 dias** naquele aparelho.
4. **Esqueci a senha**: o intermediário gera um código de uso único
   (30 min) e envia o link `studio.jonasaraujo.com/#redefinir=…` para o
   `EMAIL_DONO` via MailApp. O link abre o Studio direto na tela de
   nova senha; ao redefinir, todas as sessões caem. Fluxo inteiro sem
   a Tilda e sem mexer em código.
5. **Face ID / Touch ID**: atalho por aparelho, ativado nas
   Configurações do Studio depois de entrar com a senha. A biometria
   só destrava a sessão guardada naquele aparelho — nunca substitui a
   senha — e exige o endereço em HTTPS (contexto seguro).

Enquanto o intermediário não é implantado, vale a trava local por
aparelho (a senha criada no primeiro uso de cada aparelho, com troca
nas Configurações e código de ativação para fixá-la no programa).

## 3. Fluxo de uso (por site)

1. **Novo site** no Painel (ou importar um `estado.json` em
   Configurações) → nasce rascunho com a espinha do modelo.
2. Preencher **Ficha** e **Conteúdo**; ajustar **Design** dentro das
   faixas do modelo; **Seus ajustes** só para valores livres.
3. Fotos: Trocar → **Enquadrar** (arrastar, zoom, P&B; ponto focal do
   mobile separado no botão Mobile do enquadramento).
4. Clicar na prévia seleciona o elemento e abre o campo certo; os
   aparelhos (desktop/tablet/mobile) alternam a largura da prévia.
   Conferir o mobile marca o item do checklist.
5. **Publicar**: o modal mostra nome + endereço em destaque e o
   checklist (nome+CRP, WhatsApp, domínio, título da aba, imagem de
   compartilhamento, prévia mobile). Bloqueia enquanto faltar item.
6. Publicar grava `index.html` + `estado.json` no repositório da cliente;
   o Pages reflete em ~1–2 min. O selo do site vira "Publicado" e a
   saúde registra a data.
7. **Aprovação da cliente**: registrar o estado no campo da aba
   Publicação (aguardando/aprovado/pediu alterações) — o Painel lista o
   que precisa dele na faixa "Precisa de você".

Desfazer/Refazer: botões na barra e Ctrl+Z / Ctrl+Shift+Z — a pilha é
salva junto do rascunho (dá para desfazer num aparelho o que foi feito
noutro, com o intermediário sincronizando o estado publicado).

## 4. Backups (pedido do Jonas, 2026-12-24)

Três camadas, no mesmo espírito dos backups dos sites (semanal, rotação
de 4, Drive):

| Camada | O quê | Onde | Ritmo |
|---|---|---|---|
| Código | esta pasta, versionada | repositório GitHub do editor | a cada alteração |
| Estado por site | `estado.json` de cada site | repositório daquele site (commit a cada publicação) | contínuo |
| Pacote completo | zip do editor + estados versionados + manifesto | `../backups-editor/` → **Drive** | semanal, rotação de 4 |

- Gerar o pacote: `node scripts/backup.mjs` (mantém os 4 zips mais
  recentes em `~/workspace/sites-para-psicologos/backups-editor/`).
- **Espelho no Drive [vigia semanal]:** enviar o zip mais recente e o
  manifesto para a pasta de backups do serviço no Drive, no mesmo padrão
  dos backups dos sites dele; apagar do Drive o que sair da rotação.
- Restaurar um site: baixar o `estado.json` do repositório dele (ou do
  zip) e importar em Configurações. Restaurar o editor: clonar o
  repositório.

## 5. Manutenção e limites

- Corrigir defeito ou evoluir o editor = construção no código, com
  commit; o canal de pedidos é o registro de erros e melhorias do Jonas.
- Fora do parametrizado (Inventário §5): seção nova, mudança estrutural,
  modelo novo desenhado, Ads além da fiação, DNS — continuam sendo
  trabalho de construção, não passam pelo editor.
- O editor **lê sempre o estado** — nunca importar HTML publicado de
  volta para o estado (o HTML é saída, não fonte).
