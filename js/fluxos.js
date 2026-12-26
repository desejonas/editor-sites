// Cópia dos fluxos do Dash dentro do Studio (v26 — rodada de
// organização). Área de REFERÊNCIA, somente leitura: o conteúdo é
// um RETRATO do que está na página Fluxos do Dash (artefato
// muse-dash-2), transcrito por inspeção em 26/12/2026. O original
// é o Dash — quando um fluxo mudar lá, esta cópia se atualiza na
// rodada seguinte do Studio. Funciona offline: o conteúdo mora
// inteiro neste arquivo, na casca do programa.
//
// Única omissão deliberada: o endereço pessoal de prova do Jonas
// ("Do Jonas", no subfluxo de endereços da frente 1) NÃO mora no
// código do Dash — é devolvido só a ele, na sessão dele, pela
// ação getOwnerProofLink. A cópia registra o item e diz onde o
// endereço vive, sem inventar valor.

export const FLUXOS_RETRATO = {
  data: '26/12/2026',
  fonte: 'Dash — página Fluxos (retrato de 26/12/2026; o original é o Dash)'
};

const A = 'AUTOMÁTICO', T = 'TILDA FAZ', V = 'VOCÊ FAZ';

export const FLUXOS = [
  {
    id: 'sites',
    titulo: 'Sites para Psicólogos',
    subtitulo: 'Captação de clientes — o serviço novo',
    nota: 'Fluxo testado de ponta a ponta em 23/12/2026 — envio real pela página gerou ficha, planilha, pasta da cliente e contrato preenchidos.',
    etapas: [
      { selo: A, titulo: 'O colega chega à página do serviço', texto: 'Pelo botão na página de Links do portfolio, por indicação ou pelo Google. Página no ar, com prévia interativa e demonstrações dos 8 modelos: sites.jonasaraujo.com' },
      { selo: A, titulo: 'Ela monta o pedido clicando e preenche o formulário “Quero o meu site”', texto: 'A página do serviço virou um fluxo guiado: os cartões de modelo, de pacote e de adicionais são clicáveis. Cada clique marca a escolha e a página desce sozinha pra próxima etapa (modelo → preços → formulário). No topo do formulário fica o quadro “Suas escolhas até aqui”. Adicionais clicáveis: Ensaio fotográfico profissional — R$ 600 (o Book Pessoal do Jonas), combinável com qualquer pacote, e os planos mensais de R$ 190 e de R$ 690. O formulário se chama “Quero o meu site” e tem 3 etapas temáticas: 1 Você · 2 Sua clínica · 3 Textos e últimos detalhes. Os campos obrigatórios são validados etapa por etapa: nome, CRP, WhatsApp e e-mail; abordagem, públicos, modalidade, duração e valor da sessão; e o domínio — com cidade obrigatória quando o atendimento é presencial. O campo de domínio é condicional: quem já tem domínio informa qual é; quem precisa registrar escreve até 3 opções de endereço em ordem de preferência, e o Jonas verifica a disponibilidade e registra a primeira livre no nome dela. O envio cai pelo canal próprio do Jonas (Apps Script dele, v8) — não é um serviço externo de formulário: a ficha chega no e-mail dele, a linha entra na planilha “Briefings — Sites para Psicólogos” (cabeçalho corrigido, 25 colunas alinhadas) e a cliente recebe na hora a resposta automática de recebimento na identidade do site — um card só, de largura total, cantos arredondados, em Bricolage Grotesque e DM Sans. Ela vê a página de obrigado com os próximos passos.' },
      { selo: T, titulo: 'A vigia resgata o briefing e prepara tudo', texto: 'A vigia verifica o e-mail a cada 30 minutos — inclusive a pasta de Spam, de onde resgata o briefing se ele cair lá. Ela cria a pasta da cliente, preenche a ficha, gera o rascunho de resposta e o contrato já preenchido, e reporta na conversa “Clientes — Sites para Psicólogos” (briefings de teste ficam na conversa do serviço). A cliente recebe na hora, pelo canal próprio do formulário, a resposta automática de recebimento com o resumo das escolhas e os próximos passos.' },
      { selo: V, titulo: 'Você envia a resposta pessoal com o Material Explicativo e o contrato para assinatura', texto: 'Em até 1 dia útil, você envia a resposta pessoal com o Material Explicativo + o Contrato, antes da assinatura e do Pix — os dois documentos vão juntos. O Material Explicativo apresenta o serviço, os pacotes e onde o trabalho termina; o Contrato é o que ela assina. A ordem é: primeiro a assinatura do contrato, só depois a cobrança — e agora é UM PIX SÓ: a entrada de 50% + o valor do domínio, discriminados na mensagem, enviado pessoalmente por você. A produção só começa com o contrato assinado e o Pix confirmado. São quatro os documentos padronizados do serviço: Material Explicativo, Contrato, Roteiro de Entrega e Ficha para a Campanha.' },
      { selo: V, titulo: 'Registrar o domínio no nome da cliente, logo após a assinatura', texto: 'Logo após a assinatura, o domínio é registrado no nome dela e fica reservado: você cria a conta no Registro.br com o nome, o CPF e o e-mail da cliente — nunca no seu CPF — com uma senha temporária, e registra a primeira opção livre. Confirmada a entrada (o Pix único), você paga o Registro.br com a parcela do domínio do próprio Pix — é repasse, cláusula 4.4 do contrato — e faz toda a parte técnica (DNS). Se o Pix não cair, a reserva expira sem custo. O domínio .com.br custa ~R$ 40/ano no Registro.br; o .com vai por registrador equivalente, com valor variável. O domínio nasce no nome da cliente, antes da produção, para a prévia já sair no endereço definitivo. Cliente que já tem conta e domínio próprios segue com a própria conta.' },
      { selo: T, titulo: 'Produção do site a partir do modelo escolhido', texto: 'A Tilda monta a página e configura a medição do WhatsApp. Prazo típico de 7 a 10 dias úteis. O rodapé do site nasce com a linha discreta “Site criado por Sites para Psicólogos”, com link para sites.jonasaraujo.com — removível sem custo a pedido da cliente.' },
      { selo: V, titulo: 'Prévia para o cliente e rodada única de ajustes', texto: 'A prévia só é mostrada à cliente já no domínio dela: o registro do domínio (conta criada no nome dela e pago por você com o repasse do Pix único) acontece logo depois da assinatura e antes da produção, então a primeira exibição já é no endereço definitivo. O endereço github.io da organização é interno e nunca é enviado à cliente. Se o pagamento do domínio atrasar, a prévia vai num subdomínio seu (ex.: cliente.jonasaraujo.com), nunca no github.io. O cliente pede os ajustes; você aprova a entrega final.' },
      { selo: T, titulo: 'Preparação técnica: configurar o DNS, criar o repositório e deixar o HTTPS pronto — sem publicar ainda', texto: 'Esta etapa é só a preparação técnica: a Tilda configura o DNS do domínio, cria o repositório na organização GitHub clientes-jonasaraujo e deixa o HTTPS pronto. A publicação efetiva NÃO acontece aqui — ela só acontece na etapa seguinte, depois da confirmação dos 50% finais. O endereço que a cliente recebe é o domínio dela — o github.io da organização nunca é enviado a ela.' },
      { selo: V, titulo: 'Na aprovação da prévia, cobrar os 50% finais — só então publicar e entregar', texto: 'Os 50% finais são cobrados na APROVAÇÃO DA PRÉVIA, antes da publicação — a publicação efetiva só acontece nesta etapa, com esse pagamento confirmado (a etapa anterior foi só a preparação técnica: DNS, repositório e HTTPS). A prévia aprovada já é o site final, no domínio dela; publicar só libera o Google e liga a campanha. Confirmado o pagamento, a Tilda publica e você entrega com o Roteiro de Entrega padronizado — o documento que acompanha toda entrega: (1) o que a cliente recebeu, item a item; (2) a seção “Como conferir o que você recebeu”, com o passo a passo pra ela verificar sozinha; (3) como a campanha começa — só quando ela ativar, com o pagamento dela; e (4) o que não está incluído sem plano mensal. O Roteiro vai para ASSINATURA eletrônica dela, pela mesma via do contrato (ZapSign) — e a assinatura é o aceite da entrega. O modelo fica em clientes/_modelo-de-cliente/entrega/ROTEIRO-DE-ENTREGA — MODELO.md, junto da Ficha para a Campanha. A entrega inclui pedir à cliente que troque a senha temporária da conta do Registro.br por uma senha dela: a partir daí, só ela tem acesso à conta do domínio. O rodapé do site entregue traz a linha discreta “Site criado por Sites para Psicólogos”, com link para sites.jonasaraujo.com — removível sem custo a pedido da cliente.' }
    ],
    subfluxos: [
      {
        titulo: 'Entrega — o Roteiro de Entrega',
        etapas: [
          { selo: T, titulo: 'Montar o roteiro a partir do modelo padronizado', texto: 'O modelo fica em clientes/_modelo-de-cliente/entrega/ROTEIRO-DE-ENTREGA — MODELO.md, junto da Ficha para a Campanha. A Tilda preenche o modelo com os dados da cliente e o roteiro acompanha toda entrega, junto do resumo.' },
          { selo: T, titulo: 'O roteiro lista o que ela recebeu, item a item', texto: 'O site no ar no domínio dela; nome, CRP e valor da sessão publicados; o botão de WhatsApp ligado ao número dela, com a mensagem inicial; a campanha montada e pausada na conta dela, se ela contratou o Ads; e o domínio registrado no nome dela.' },
          { selo: T, titulo: 'A seção “Como conferir o que você recebeu” guia a conferência dela, sozinha', texto: 'O passo a passo que ela segue sem você no meio:', lista: ['Abrir o site no domínio dela;', 'Conferir nome, CRP e valor da sessão;', 'Tocar no botão de WhatsApp e ver a conversa cair no número dela, já com a mensagem inicial;', 'Entrar na conta do Google Ads dela e ver a campanha pausada;', 'Conferir o domínio registrado no nome dela.'] },
          { selo: T, titulo: 'O roteiro explica como a campanha começa', texto: 'A campanha só começa quando ela ativar — e o pagamento é dela, direto ao Google, no cartão dela. Nada roda nem é cobrado sem a decisão dela.' },
          { selo: T, titulo: 'O roteiro diz o que não está incluído sem plano mensal', texto: 'Sem plano mensal, ficam de fora: ajustes e mudanças no site depois da entrega, o acompanhamento e a gestão da campanha, e o monitoramento do site. O roteiro deixa essa fronteira escrita, pra não virar cobrança depois.' },
          { selo: V, titulo: 'A assinatura dela do roteiro é o aceite da entrega', texto: 'O Roteiro vai para assinatura eletrônica dela, pela mesma via do contrato (ZapSign). A assinatura é o aceite da entrega — e fica registrada na ficha da cliente.' }
        ]
      },
      {
        titulo: 'Revisão e aprovação da cliente',
        etapas: [
          { selo: T, titulo: 'Preparar a Prova de ajustes — a lista de aprovação da cliente', texto: 'A Prova de ajustes é o documento da rodada única de ajustes: ela confere item por item e devolve marcada — “está certo” ou “quero ajustar” em cada ponto. Tudo que ela precisa conferir, item a item:', lista: ['Os textos que foram escritos ou condensados na adaptação e não vieram dela — título de abertura, frases de ligação, títulos de cartão e trechos resumidos — marcados um a um, com a opção de ela trocar pela própria redação;', 'As fotos escolhidas, onde cada uma entrou e os cortes feitos;', 'Os dados da página: valor da sessão, número de WhatsApp, endereço do presencial, nome e grafia, CRP;', 'O modelo e as cores aplicados;', 'O domínio e o endereço final do site.'] },
          { selo: T, titulo: 'Enviar a prévia junto com a Prova de ajustes', texto: 'A prévia vai sempre no domínio dela, pela regra da prévia, acompanhada da Prova de ajustes para ela conferir ponto a ponto e devolver marcada (está certo / quero ajustar).' },
          { selo: V, titulo: 'A cliente aprova ou pede ajustes na Prova de ajustes', texto: 'Vale a rodada única de ajustes incluída no pacote — é a rodada registrada na Prova de ajustes; ajuste além dela é cobrado à parte.' },
          { selo: T, titulo: 'Aplicar os ajustes e registrar a aprovação', texto: 'A Tilda aplica os ajustes pedidos e registra a aprovação na ficha da cliente. Com a aprovação, você cobra os 50% finais; confirmado o pagamento, a Tilda publica o site — a publicação só acontece com esse pagamento confirmado.' }
        ]
      },
      {
        titulo: 'Endereços — prova e ajustes',
        etapas: [
          { selo: A, titulo: 'Formato limpo, sempre', texto: 'O endereço da prova é sites.jonasaraujo.com/prova/<nomeesobrenome> — sem acento e sem caracteres estranhos.' },
          { selo: A, titulo: 'O código é nome + sobrenome', texto: 'O código é nome + sobrenome, tirado do nome profissional quando houver, senão do nome completo — para não colidir duas clientes com o mesmo primeiro nome.' },
          { selo: A, titulo: 'Link permanente: a devolução NÃO desativa o código', texto: 'A cliente entra no mesmo link nas próximas provas, quantas vezes precisar. Desativar um código é manual, na aba Provas da planilha, quando você quiser.' },
          { selo: A, titulo: 'Prova criada junto com o site', texto: 'Sempre que um site novo de cliente é produzido, a prova dela é registrada automaticamente na mesma etapa (código nome+sobrenome, itens com os dados reais da página) — porque o link será enviado a ela depois, e porque você mesmo pode querer abrir a prova e pedir ajustes antes de enviar.' },
          { selo: A, titulo: 'A sua prova é automática e sem e-mail', texto: 'A devolução cai na aba Devoluções da planilha, a vigia repassa e os ajustes são aplicados na sua página sem nova aprovação.' },
          { selo: A, titulo: 'A página /ajustes reúne os ajustes de design de todos os modelos', texto: 'Vale para os modelos novos e, como exceção, para o site da Raiza; sites de clientes já entregues não são alterados. O fluxo de propagar ajustes para clientes antigos está estacionado, a definir depois.' },
          { selo: A, titulo: 'A prova lê a página viva ao abrir', texto: 'As provas e os ajustes leem o estado atual da página quando abrem — frase, cor, fotos, ordem das seções e valores de design vêm da página viva, não de um cadastro parado. Os quadros de foto usam a proporção, a forma e o enquadramento reais da página, no computador e no celular. Os itens de design têm controles visuais com mini-prévia: respiro, tamanho de fonte, clima geral, citação, cartões e preço.' },
          { selo: A, titulo: 'Os endereços', texto: '', lista: ['Prova da Raiza Cardoso: sites.jonasaraujo.com/prova/raizacardoso', 'Do Jonas (prova de conteúdo + ajustes de design, tudo junto): o endereço é pessoal e mora no Dash — não entra nesta cópia.', 'Ajustes dos modelos: sites.jonasaraujo.com/ajustes'] }
        ]
      },
      {
        titulo: 'Se a cliente contratar o Google Ads',
        etapas: [
          { selo: V, titulo: 'Pedir o ID de cliente do Google Ads dela (10 dígitos)', texto: 'A conta é dela e a verba é paga por ela direto ao Google, no cartão dela — você nunca recebe verba.' },
          { selo: T, titulo: 'Vincular a conta dela à sua conta de gerente (MCC)', texto: 'A Tilda vincula a conta dela à sua conta de gerente (MCC) e instala a tag e a conversão do clique no WhatsApp.' },
          { selo: V, titulo: 'A cliente aprova o vínculo na conta dela', texto: 'Sem compartilhar senha — e ela pode desfazer o vínculo quando quiser.' },
          { selo: T, titulo: 'Montar a campanha e entregar PAUSADA', texto: 'Ativar é decisão da cliente.' }
        ]
      },
      {
        titulo: 'Se a campanha for com outro profissional de tráfego',
        etapas: [
          { selo: V, titulo: 'Entregar a Ficha para a Campanha', texto: 'Se a cliente fizer a campanha fora do seu pacote, você entrega a Ficha para a Campanha: uma página com o site, os públicos, o endereço, o valor da sessão, o WhatsApp e como a medição funciona — tudo que o profissional de tráfego precisa pra montar a campanha dela.' },
          { selo: T, titulo: 'A instalação da tag de conversão continua passando por você', texto: 'A tag de conversão é instalada por você, porque só você edita a página. A página da cliente já nasce com a fiação preparada, com as constantes vazias — a tag entra sem retrabalho quando a campanha for montada.' },
          { selo: V, titulo: 'A conta de anúncios é da cliente', texto: 'A conta de anúncios fica no nome da cliente, e o profissional de tráfego entra nela como administrador convidado — a conta e o histórico da campanha são dela.' }
        ]
      },
      {
        titulo: 'Domínio — ciclo de vida',
        etapas: [
          { selo: T, titulo: 'No registro, anotar o domínio e o vencimento na ficha da cliente', texto: 'Anotar na ficha da cliente o domínio, a data do registro, o prazo comprado e o vencimento. Quando é o Jonas quem registra, ele escolhe o prazo na hora (padrão 1 ano).' },
          { selo: A, titulo: 'Vigia mensal de domínios', texto: 'A vigia mensal de domínios confere as fichas e avisa o Jonas 45 dias antes de cada vencimento. Lembrar a cliente é cortesia; a renovação é dela (cláusula 7.3 do contrato, e o Roteiro de Entrega traz a data em destaque).' },
          { selo: V, titulo: 'Se ela não renovar', texto: 'Dentro do período de congelamento do Registro.br, ela paga e tudo volta sozinho. Depois da liberação, o domínio pode ser registrado por outra pessoa — os caminhos são um domínio novo com religação, ou o site morar num subdomínio do Jonas.' },
          { selo: T, titulo: 'Troca de domínio', texto: 'A religação completa (DNS, repositório, HTTPS, endereço oficial, URL da campanha e link da bio) é cobrada à parte, ou incluída se a cliente estiver com plano mensal ativo.' },
          { selo: T, titulo: 'Saída definitiva da cliente', texto: 'Após o pagamento integral, entregar os arquivos da página (a página é dela); o domínio segue sendo dela.' }
        ]
      },
      {
        titulo: 'Pós-entrega',
        etapas: [
          { selo: A, titulo: 'Vigia de domínios — aviso 45 dias antes do vencimento', texto: 'A vigia mensal de domínios confere as fichas das clientes e avisa você 45 dias antes de cada vencimento (o mesmo acompanhamento detalhado no subfluxo “Domínio — ciclo de vida”). Lembrar a cliente é cortesia; a renovação é dela (cláusula 7.3 do contrato, e o Roteiro de Entrega traz a data em destaque).' },
          { selo: T, titulo: 'Planos mensais: R$ 190 (site) e R$ 690 (site + gestão do Ads)', texto: 'Quem fica com plano mensal tem ajustes e mudanças no site, monitoramento e — no plano de R$ 690 — o acompanhamento e a gestão da campanha. No plano de gestão, a verba mínima de R$ 300/mês ao Google é condição: a gestão só começa com a cliente comprometida com pelo menos esse valor. Sem plano mensal, ficam de fora ajustes depois da entrega, gestão da campanha e monitoramento — como o Roteiro de Entrega deixa escrito.' },
          { selo: T, titulo: 'Saída definitiva da cliente', texto: 'Após o pagamento integral, entregar os arquivos da página (a página é dela); o domínio segue sendo dela. Com a saída, encerra-se o acompanhamento: sem plano mensal ativo, não há vigia de domínio, ajustes nem gestão por sua conta.' }
        ]
      }
    ],
    extras: [
      { titulo: 'Hospedagem', linhas: [{ selo: A, texto: 'GitHub Pages gratuito, um repositório por cliente. A pasta e a ficha de cada cliente ficam guardadas e espelhadas no Drive.' }] },
      {
        titulo: 'Verba do Google', linhas: [
          { selo: V, texto: 'Oriente a cliente: o mínimo é R$ 300 por mês pra campanha gerar dado — a faixa comum é de R$ 300 a R$ 1.000; em capitais de clique caro, R$ 500–600. Abaixo disso, a campanha não acumula dado suficiente pra otimizar.' },
          { selo: T, texto: 'No plano de gestão de R$ 690, essa verba mínima é condição: a gestão só começa com a cliente comprometida com pelo menos R$ 300/mês de verba ao Google.' }
        ]
      }
    ],
    copias: [
      { rotulo: 'Pacotes, pagamento e prazo', texto: 'Os pacotes são: Só a página, R$ 1.490; e Página + Google Ads, R$ 2.390. Tem ainda o adicional de ensaio fotográfico profissional, R$ 600 (só no Recife, presencial), e os planos mensais: R$ 190 (site) e R$ 690 (site + gestão do Ads). O pagamento é assim: depois que você assina o contrato, é um Pix só com a entrada de 50% + o valor do domínio, com os dois discriminados — o domínio (.com.br, cerca de R$ 40/ano) é registrado no seu nome e quem paga o Registro.br sou eu, com essa parcela. Os outros 50% são cobrados quando você aprovar a prévia, antes da publicação. O prazo típico é de 7 a 10 dias úteis depois do pedido completo. A verba dos anúncios é por sua conta, na sua conta.' },
      { rotulo: 'Sobre garantia de pacientes', texto: 'Não garanto pacientes — nenhuma divulgação séria garante. O que eu entrego é a página certa, dentro das regras do CFP, com a campanha medindo cada conversa que chega pelo anúncio: você sabe exatamente quanto custa cada contato.' },
      { rotulo: 'Para quem não entende de tecnologia', texto: 'Você não precisa entender de tecnologia: você faz o seu pedido, aprova a prévia e o site vai ao ar no seu domínio, com tudo medido.' },
      { rotulo: 'Resposta ao pedido e entrada', texto: 'Oi, [nome]! Recebi seu pedido — obrigado. Pelo que você contou, o pacote indicado é o [pacote] ([valor]). Te mando junto o Material Explicativo e o contrato para assinatura — o Material explica o serviço, os pacotes e onde o trabalho termina; o contrato é o primeiro passo, pra você assinar. Com o contrato assinado, te mando um Pix só: a entrada de 50% ([metade]) + o valor do domínio ([valor do domínio]), com os dois discriminados — o domínio é registrado no seu nome e quem paga o Registro.br sou eu, com essa parcela. Com o Pix confirmado, seu site entra em produção e fica pronto em 7 a 10 dias úteis. Os outros 50% são cobrados quando você aprovar a prévia, antes da publicação. Qualquer dúvida, me chama.' },
      { rotulo: 'Domínio — pedir os dados cadastrais', texto: 'Oi, [nome]! Pro seu site ter o endereço próprio ([seudominio.com.br]), eu registro o domínio no seu nome — ele é um bem seu e fica sempre sob o seu controle. Pra isso, me passa por aqui: • Nome completo • CPF • Endereço completo (com CEP) • Telefone • E-mail — Eu crio a sua conta no Registro.br com esses dados e uma senha temporária e registro o domínio no seu nome. O valor do domínio (cerca de R$ 40 por ano) entra junto no Pix único da entrada, discriminado — quem paga o Registro.br sou eu, com essa parcela; você não precisa pagar nada ao Registro.br. A parte técnica toda — ligar o domínio ao seu site — é comigo; você não precisa configurar nada. E no final, quando eu te entregar o site, você troca a senha temporária por uma senha sua: a partir daí, só você tem acesso à conta.' },
      { rotulo: 'Domínio — entrega: trocar a senha', texto: 'Oi, [nome]! Seu site está no ar: [link]. Último passo, rapidinho: a conta do seu domínio no Registro.br foi criada com uma senha temporária — troque por uma senha sua, pra conta ficar só sob o seu controle: 1. Entre em https://registro.br e faça login com o seu e-mail e a senha temporária que te passei 2. No seu perfil, escolha a opção de alterar a senha 3. Crie uma senha sua e guarde bem — Depois disso, nem eu tenho mais acesso à conta do seu domínio — ela é só sua. Qualquer coisa, me chama.' },
      { rotulo: 'Alternativo — cliente que já tem conta e domínio próprios', texto: 'Oi, [nome]! Pra ligar o seu site ao seu endereço próprio, o domínio é registrado por você, no seu nome — ele é um bem seu e fica sempre sob o seu controle. É rapidinho: Se o endereço terminar em .com.br (R$ 40 por ano): 1. Entre em https://registro.br 2. Na busca da página inicial, digite o endereço: [seudominio.com.br] 3. Clique em Registrar, crie sua conta com o seu CPF e finalize o pagamento (Pix, boleto ou cartão) — Se for .com (o valor varia conforme o registrador): 1. Entre em https://www.cloudflare.com/products/registrar/ 2. Busque o endereço: [seudominio.com] 3. Crie sua conta e finalize a compra no cartão — Quando terminar, me avisa aqui. A parte técnica — ligar o domínio ao seu site — é comigo; você não precisa configurar nada.' },
      { rotulo: 'Prévia e aprovação', texto: 'Oi, [nome]! Seu site está pronto pra você revisar, já no seu endereço: [link]. Antes de divulgar, preciso que você confira esta lista e me diga o que aprova e o que quer ajustar: 1) os textos que eu escrevi ou resumi na adaptação — estão marcados na lista que te mando junto; o restante é texto seu, só reorganizado; 2) as fotos e onde elas entraram; 3) valor da sessão, WhatsApp, endereço e CRP. Você tem uma rodada de ajustes incluída. Me responde por aqui com os pontos que quer mudar, ou um “aprovado” se estiver tudo certo.' },
      { rotulo: 'Acesso ao Google Ads', texto: 'Pra eu montar sua campanha, a conta do Google Ads é sua e a verba é paga por você direto ao Google, no seu cartão — eu nunca recebo esse dinheiro. Preciso só do seu ID de cliente do Google Ads (os 10 dígitos que aparecem no alto da conta): eu solicito o vínculo com a minha conta de gerente, você aprova aí na sua conta, e pronto — sem compartilhar senha, e você pode desfazer o vínculo quando quiser. A campanha é entregue pausada; ativar é decisão sua.' },
      { rotulo: 'Roteiro de Entrega — o documento da entrega', texto: 'Oi, [nome]! Seu site está entregue — este é o seu Roteiro de Entrega, o documento que registra tudo o que você recebeu. O QUE VOCÊ RECEBEU • O site no ar, no seu domínio: [link] • Seu nome, seu CRP e o valor da sessão publicados na página • O botão de WhatsApp ligado ao seu número, com a mensagem inicial pronta • A campanha montada na sua conta do Google Ads, entregue pausada (se você contratou o pacote com Ads) • O domínio registrado no seu nome, na sua conta do Registro.br — COMO CONFERIR O QUE VOCÊ RECEBEU 1. Abra o site no seu domínio ([seudominio.com.br]) e confira seu nome, seu CRP e o valor da sessão. 2. Toque no botão de WhatsApp: a conversa tem que abrir no seu número, já com a mensagem inicial. 3. Se você contratou o Ads, entre na sua conta do Google Ads e veja a campanha lá, pausada. 4. Entre na sua conta do Registro.br e confira o domínio registrado no seu nome. — COMO A CAMPANHA COMEÇA A campanha só começa quando você ativar — e o pagamento é seu, direto ao Google, no seu cartão. Nada roda nem é cobrado sem a sua decisão. — O QUE NÃO ESTÁ INCLUÍDO SEM PLANO MENSAL Sem um plano mensal, não estão incluídos: ajustes e mudanças no site depois da entrega, o acompanhamento e a gestão da campanha, e o monitoramento do site. Se quiser algum deles, é só contratar o plano. — Este roteiro vai pra sua assinatura eletrônica — é rapidinho, pelo celular, no mesmo lugar onde você assinou o contrato. A sua assinatura é o aceite da entrega.' }
    ]
  }
];

FLUXOS.push({
  id: 'editor-sites',
  titulo: 'Studio — Sites para Psicólogos',
  subtitulo: 'O programa de edição dos sites — seu, fora do Muse',
  nota: 'Construção fechada em 26/12/2026 — Fases 1, 2 e 3 concluídas e rodadas v19–v21 publicadas (sync 29), com HTTPS no ar em studio.jonasaraujo.com desde 25/12/2026. Régua do pré-mortem: função nova congelada até a segunda venda do serviço de sites. Pendências, todas suas ou de calendário: provar no seu aparelho as novidades v19–v21, ativar o Face ID/Touch ID nas Configurações, arquivar os 2 pedidos de teste no bloco Pedidos, renovar o token do intermediário em fevereiro/2027 (vence 25/03/2027) e, quando você declarar o Studio finalizado, construir a casca .app para Mac e atualizar os mockups do livro “Tudo o que Aprendi Usando IA”.',
  etapas: [
    { selo: A, titulo: 'O que é: um programa seu, fora do Muse e sem IA para funcionar', texto: 'O Studio é um programa próprio do Jonas: uma PWA em studio.jonasaraujo.com, hospedada no GitHub Pages, com o código num repositório dele. Editar, salvar, desfazer e publicar acontece dentro do programa — o Muse só constrói e mantém o código; no dia a dia, o Studio não depende do Muse nem de IA para funcionar.' },
    { selo: V, titulo: 'Você edita o site dentro do programa', texto: 'Textos, fotos, design e publicação de cada site são feitos no Studio, com salvamento e desfazer no próprio programa.' },
    { selo: A, titulo: 'Publicar passa pelo intermediário e pelo GitHub', texto: 'Ao publicar, o programa envia as mudanças pelo intermediário (Apps Script) para o GitHub, e o site é atualizado no GitHub Pages.' },
    { selo: A, titulo: 'O estado de cada site é a fonte da verdade', texto: 'A arquitetura em uma linha: o estado por site é a fonte da verdade, espelhado no repositório de cada site. Os sites vivem no GitHub Pages, independentes do Studio — se o Studio sair do ar, os sites continuam no ar.' },
    { selo: T, titulo: 'A Tilda constrói e mantém o código do Studio', texto: 'Novas funções e correções do programa são feitas pela Tilda no repositório do Studio. O uso diário — editar, salvar e publicar — não passa por ela.' }
  ],
  subfluxos: [
    {
      titulo: 'Fases de construção',
      etapas: [
        { selo: T, titulo: 'Fase 1 — o núcleo (concluída)', texto: 'Motor de estado, edição dos 8 modelos de cliente, publicar, salvamento e desfazer — no ar. A IA é opcional e só aparece nos textos, se você usar.' },
        { selo: T, titulo: 'Fase 2 — as suas páginas e os elementos globais (concluída)', texto: 'As páginas do Jonas estão no Studio, cada uma no seu formato, junto dos elementos globais compartilhados.' },
        { selo: T, titulo: 'Fase 3 — documentos, mídia completa e refinamentos (concluída)', texto: 'Documentos do serviço, o banco de mídia completo e arquivar/apagar — no ar.' },
        { selo: T, titulo: 'Rodada v19 — gestos de arrastar e páginas do zero (concluída)', texto: 'Arrastar para reordenar e criar páginas do zero, direto no Studio.' },
        { selo: T, titulo: 'Rodada v20 — pedidos automáticos (concluída)', texto: 'O briefing que a cliente envia vira rascunho no Studio sozinho — provado ao vivo.' },
        { selo: T, titulo: 'Rodada v21 — modo estrutura e as suas páginas pelo Studio (concluída)', texto: 'Modo estrutura com contêineres e a publicação das páginas do Jonas feita pelo próprio Studio.' },
        { selo: A, titulo: 'Qualidade — suíte de testes automática a cada rodada', texto: 'Uma suíte automática (Playwright, no computador e no celular) varre o Studio a cada rodada: cortes, alvos menores que 44px, contraste e variáveis de CSS são achados por ela, não por você. Última varredura: 26 medições limpas.' }
      ]
    }
  ],
  extras: [
    {
      titulo: 'Custos', linhas: [
        { selo: A, texto: 'Um domínio só, o seu — o mesmo que você já usa para tudo. A hospedagem (GitHub Pages) e o intermediário (Apps Script) são gratuitos.' },
        { selo: V, texto: 'IA só entra se você clicar em adaptar um texto — fora desse clique, o Studio não gasta IA.' }
      ]
    },
    {
      titulo: 'Backups', linhas: [
        { selo: A, texto: 'O código do Studio fica versionado no GitHub, e o estado de cada site fica espelhado no repositório daquele site.' },
        { selo: A, texto: 'Backup semanal no Drive, com rotação de 4 — o mesmo padrão dos sites.' }
      ]
    },
    { titulo: 'Referências', linhas: [{ texto: 'Maquete do Studio — aprovada.' }, { texto: 'Documento “Inventário de Parâmetros do Studio” — a especificação dos parâmetros de cada modelo e formato.' }] }
  ],
  copias: []
});
