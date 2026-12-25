# RUNBOOK — Studio

Operação do editor: implantação, publicação, backups e manutenção.
A especificação do que o editor cobre é o
`../Inventário de Parâmetros do Editor.md`. Fases 1, 2 e 3 entregues
(modelos de cliente; páginas do Jonas; documentos, banco de mídia e
arquivar de verdade).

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

Ele é a porta de entrada do Studio: sem ele não há login nem
publicação. Com ele: login, publicação real e sincronização. (O antigo
"modo local" — rascunhos no aparelho e publicação baixando arquivos —
foi aposentado em 2026-12-25.)

1. Em script.google.com, criar um projeto novo e colar o conteúdo de
   `intermediario/apps-script-editor.gs`.
2. Configurações do projeto → **Propriedades do script**:
   - `SEGREDO` — uma senha combinada; ela mora **só** no servidor
     (protege a página de configuração da senha) e **não** é digitada
     no editor;
   - `GITHUB_TOKEN` — token fine-grained do GitHub com acesso de
     leitura/escrita de conteúdo aos repositórios da organização
     `clientes-jonasaraujo`;
   - *(opcional, IA nos textos)* `IA_PROVEDOR` (`anthropic` | `openai` |
     `gemini`), `IA_CHAVE`, `IA_MODELO` (modelo pequeno/barato).
3. Implantar → Nova implantação → **Web app**: executar como "Eu",
   acesso "Qualquer pessoa". Copiar a URL `/exec`.
4. A URL `/exec` é **constante do programa** (`URL_INTERMEDIARIO` em
   `js/intermediario.js` e em `js/gate.js` — manter as duas iguais).
   Nada se cola no editor: se a implantação mudar de URL, troca-se a
   constante no código e publica-se uma versão nova do editor.
5. Para cada cliente nova, o repositório é criado pelo intermediário na
   primeira publicação; **ativar o GitHub Pages** do repositório dela
   (Settings → Pages → branch `main`) e ligar o domínio personalizado
   pelo fluxo normal do serviço (domínio no nome da cliente, DNS pelo
   Jonas — RUNBOOK do serviço).

> O token do GitHub e a chave de IA moram **só** nas Propriedades do
> Script — nunca no código do editor, nunca no navegador, nunca em chat.

**Atualizar o código do intermediário** (quando o `.gs` mudar): colar o
conteúdo novo no projeto e publicar uma **nova versão da implantação**
(Implantar → Gerenciar implantações → editar → Versão: "Nova versão").
A URL `/exec` não muda. Sem nova versão, o código novo não entra no
ar.

**PENDENTE (2026-12-25) — a versão 6 do intermediário.** As versões
4 (ajustes de modelo, globais, publicar-pagina, modelos-documentos,
apagar-repo, versao) e 5 (rascunhos sincronizados entre aparelhos)
já foram publicadas e confirmadas por ping. O `.gs` local está na
**versão 6**, que acrescenta os pedidos automáticos da rodada v20:
(1) `receber-pedido` (chamado pelo script do briefing, não pelo
Studio; aceita a chave compartilhada da propriedade opcional
`PEDIDOS_CHAVE`);
(2) `ler-pedidos`/`gravar-pedidos` (documento `pedidos.json`);
(3) `ler-opcoes-cliente`/`gravar-opcoes-cliente` (documento
`opcoes-cliente.json` — o cardápio que a página do briefing lê).
**Falta só o Jonas publicar essa nova versão da implantação** — uma
vez, pelo mesmo caminho de sempre. Até lá: o bloco Pedidos do
Painel mostra o aviso de que a lista espera a nova versão e o
cardápio vale só no aparelho (sem erro, só sem sincronizar); os
pedidos seguem chegando por e-mail e pela planilha. Depois de
publicar, o rodapé passa a "Intermediário atualizado" sozinho, na
abertura seguinte. O script do briefing v15 (que encaminha os
pedidos) é uma troca separada e posterior — pacote pronto, com o
passo a passo, em `~/workspace/sites-para-psicologos/v20-pacote-troca/`.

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

**Aparelho novo (ou navegador novo): é só abrir o Studio e entrar com
a senha** — não há nada para configurar, colar ou ativar. A trava local
por aparelho que existia antes do intermediário (senha criada no
primeiro uso de cada aparelho, código de ativação, troca local) foi
**aposentada em 2026-12-25**: a entrada é sempre o login acima, e as
chamadas do editor ao intermediário vão com a sessão desse login.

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
5. **Publicar**: o modal mostra nome + endereço em destaque e a lista
   pré-publicar (nome+CRP, WhatsApp, domínio, título da aba, imagem de
   compartilhamento, prévia mobile). A lista **avisa, não bloqueia**:
   cada pendência aparece em laranja com a dica de onde se resolve, e
   publicar com pendências é decisão do Jonas. Só o **endereço de
   publicação** bloqueia — sem ele, não há onde publicar.
6. Publicar grava `index.html` + `estado.json` no repositório da cliente;
   o Pages reflete em ~1–2 min. O selo do site vira "Publicado" e a
   saúde registra a data.
7. **Aprovação da cliente**: registrar o estado no campo da aba
   Publicação (aguardando/aprovado/pediu alterações) — o Painel lista o
   que precisa dele na faixa "Precisa de você".

Desfazer/Refazer: botões na barra e Ctrl+Z / Ctrl+Shift+Z — a pilha
vive na memória durante o uso; no armazenamento do aparelho persistem
só as **últimas 3 posições** (a pilha inteira multiplicava o peso do
estado e estourou a cota do Safari em 2026-12-25). O que sincroniza
entre aparelhos é o estado **publicado**, via intermediário.

Tema do programa: Configurações → Aparência —
**Automático** (segue o sistema, inclusive ao vivo) · **Claro** ·
**Escuro**; a escolha persiste por aparelho e o atalho **⌘⇧M** circula
pelos três estados. O tema muda só a interface; a prévia mantém as
cores reais de cada site.

**Documentos (Fase 3).** Na ficha de cada cliente, a seção
**Documentos** acompanha os quatro documentos do serviço (situação,
datas, versão assinada anexada — **só neste aparelho**: ela nunca vai
para o repositório público do site). Os textos-mestre se editam em
Configurações → **Modelos de documentos** (blocos + campos variáveis
como selos; histórico de versões; editar o mestre não toca em
documento já enviado/assinado). Gerar = abrir o documento preenchido
e imprimir/salvar em PDF pelo navegador.

**Banco de mídia (Fase 3).** Botão na barra do editor: grade com
busca, filtro e o lugar de uso de cada item. É uma visão sobre os
estados + um registro de itens ainda não usados (na cliente, dentro
do estado dela; nas páginas do Jonas, registro do programa neste
aparelho). Excluir do banco nunca tira a foto de uma página.

**Arquivar e apagar (Fase 3, Bloco 4).** **Arquivar** move o item
para a área **Arquivados** do Painel (rascunho intacto, **Restaurar**
a um toque). **Excluir deste aparelho** só existe nos Arquivados,
digitando o nome — e não afeta o que está publicado. **Apagar site
publicado** (só nos Arquivados de cliente) apaga o repositório via
intermediário e tira o endereço do ar; fica desabilitado até a
versão 4 do intermediário estar publicada (§2).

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
