// Modelos-mestre dos documentos do serviço — SEMENTE.
// Convertidos dos documentos REAIS do serviço
// (clientes/_modelo-de-cliente/documentos/*.html) pelo script
// scripts/converter-documentos.py: o texto é o que o serviço já
// usa, com os [marcadores] virando campos {{campo}} do editor.
// Quem edita os mestres de verdade é o Jonas, no editor de
// modelos de documentos (Configurações do Studio) — esta
// semente só vale enquanto ele não tiver salvo versão própria.

export const MODELOS_DOC_SEMENTE = {
 "material-explicativo": {
  "blocos": [
   {
    "tipo": "titulo",
    "texto": "Seu site, explicado",
    "rotulo": "Sites para Psicólogos · Antes da contratação"
   },
   {
    "tipo": "paragrafo",
    "texto": "Material explicativo · Preparado para <strong>{{nome-cliente}}</strong>",
    "sub": true
   },
   {
    "tipo": "meta",
    "esquerda": "Recife",
    "direita": "{{data-extenso}}"
   },
   {
    "tipo": "paragrafo",
    "texto": "Um guia curto para entender o que é este serviço, como ele funciona, o que cada pacote e cada plano entregam — e onde cada um termina. Leia antes de assinar: é o mesmo combinado que vai para o contrato."
   },
   {
    "tipo": "clausula",
    "texto": "O que é"
   },
   {
    "tipo": "paragrafo",
    "texto": "Uma página na internet feita para uma coisa: quando alguém procura terapia no Google — “psicóloga em Recife”, “terapia on-line” —, encontrar você e chamar no seu WhatsApp."
   },
   {
    "tipo": "paragrafo",
    "texto": "Ela não é uma rede social nem um site grande de muitas páginas. É uma página de chegada, construída para essa busca: seu nome e seu CRP visíveis, para quem é o seu atendimento, quanto custa a sessão, um pouco sobre você e um botão que abre a conversa no seu número."
   },
   {
    "tipo": "paragrafo",
    "texto": "O Instagram continua sendo a sua vitrine. Esta página é a porta de entrada de quem já está procurando."
   },
   {
    "tipo": "clausula",
    "texto": "Como funciona, etapa por etapa"
   },
   {
    "tipo": "lista",
    "itens": [
     "<strong>Escolha e briefing.</strong> Você escolhe um dos 8 modelos e um pacote. As escolhas já montam o briefing; depois você completa seus textos, sua foto, o valor da sessão e os dados do atendimento. Se você atende presencialmente, a página ganha também a seção “O espaço”, com fotos do seu consultório — essas fotos são suas para enviar.",
     "<strong>Entrada e domínio.</strong> Você paga 50% de entrada, e só então a produção começa. O valor do domínio entra <strong>junto, no mesmo pagamento</strong>, discriminado: eu uso essa parte só para registrar o seu endereço na internet (o domínio, tipo seunome.com.br) <strong>no seu nome</strong> — ele é seu.",
     "<strong>Produção.</strong> Em 7 a 10 dias úteis, monto a sua página a partir do modelo, com a sua identidade.",
     "<strong>Sua aprovação.</strong> Você recebe a prévia no seu próprio domínio e uma lista para aprovar item a item: textos, fotos, valor, WhatsApp, CRP, cores. Tem direito a uma rodada de ajustes.",
     "<strong>Publicação.</strong> Aprovada a prévia, você paga os 50% finais — e o site entra no ar, igual ao que você aprovou. Recebe o Roteiro de Entrega, com tudo o que foi entregue e como conferir cada item por conta própria.",
     "<strong>Campanha, se o seu pacote tiver.</strong> A campanha de busca é montada na <strong>sua</strong> conta do Google Ads e entregue <strong>pausada</strong>. Ela só gasta quando você ativar."
    ]
   },
   {
    "tipo": "clausula",
    "texto": "Os pacotes"
   },
   {
    "tipo": "subtitulo",
    "texto": "Só a página — R$ 1.490"
   },
   {
    "tipo": "paragrafo",
    "texto": "A página completa em um dos modelos, com seus textos, foto e cores, publicada no seu domínio, hospedagem sem mensalidade, uma rodada de ajustes e o resumo de entrega. Termina na publicação: a página é sua e fica no ar."
   },
   {
    "tipo": "subtitulo",
    "texto": "Página + Google Ads — R$ 2.390"
   },
   {
    "tipo": "paragrafo",
    "texto": "Tudo do pacote acima, mais a campanha de busca montada na sua conta do Google, com o clique no WhatsApp medido. A campanha é entregue pausada: <strong>a gestão dela não está incluída</strong> neste pacote. Você pode tocar sozinha, chamar outro profissional (você recebe a Ficha para a Campanha, com tudo documentado) ou contratar o plano de gestão."
   },
   {
    "tipo": "subtitulo",
    "texto": "Adicional — ensaio fotográfico — R$ 600"
   },
   {
    "tipo": "paragrafo",
    "texto": "Sessão presencial comigo no estúdio, em Recife, de 1 a 2 horas, até 3 looks e 20 fotos tratadas pensadas para os espaços do site. Só para quem mora em Recife, porque o ensaio é presencial."
   },
   {
    "tipo": "clausula",
    "texto": "Os planos mensais"
   },
   {
    "tipo": "subtitulo",
    "texto": "Acompanhamento do site — R$ 190/mês"
   },
   {
    "tipo": "paragrafo",
    "texto": "O cuidado contínuo <strong>do site</strong>: pequenos ajustes de texto, foto e preço, conferência de links e do WhatsApp, uma rodada de ajustes por mês. Não inclui a campanha."
   },
   {
    "tipo": "subtitulo",
    "texto": "Site + gestão do Ads — R$ 690/mês"
   },
   {
    "tipo": "paragrafo",
    "texto": "Tudo do plano acima, mais a <strong>gestão da campanha</strong>: acompanhamento dos dados, poda do que não traz conversa, propostas de ajuste para a sua aprovação e um relatório mensal simples — cliques, conversões e custo. A verba continua sendo definida por você, e nada muda nela sem o seu sim."
   },
   {
    "tipo": "paragrafo",
    "texto": "Os dois planos podem ser cancelados sem multa, com aviso de 30 dias. Sem plano nenhum, a página continua no ar — ela é sua."
   },
   {
    "tipo": "clausula",
    "texto": "O dinheiro, sem surpresa"
   },
   {
    "tipo": "lista",
    "itens": [
     "<strong>O pacote:</strong> para mim, 50% na entrada e 50% na aprovação da prévia, antes da publicação.",
     "<strong>O domínio:</strong> cerca de R$ 40 por ano. Ele entra junto no pagamento da entrada, discriminado, e eu pago o Registro.br por você — o registro sai no seu nome. É o aluguel do seu endereço.",
     "<strong>A verba dos anúncios:</strong> paga por <strong>você, direto ao Google</strong>, da sua conta. Você define quanto por dia e pode pausar quando quiser. Um ponto de partida comum fica entre R$ 300 e R$ 1.000 por mês — e os R$ 300 são um mínimo com motivo, não um arredondamento: o Google cobra por clique de quem está procurando terapia (em geral, de R$ 2 a R$ 8 por clique). Com R$ 300, a campanha compra de 40 a 150 cliques no mês, conforme a sua cidade, e parte deles vira conversa no seu WhatsApp: é o menor volume que ainda permite saber se a campanha está funcionando. Abaixo disso, o mês passa sem dado suficiente pra concluir qualquer coisa. Em capitais onde o clique é mais caro, o ponto de partida sobe pra R$ 500 ou R$ 600. E a conta fecha do outro lado: um único paciente novo que permanece em terapia já cobre a verba do mês.",
     "<strong>Os planos mensais:</strong> só se você escolher um deles."
    ]
   },
   {
    "tipo": "clausula",
    "texto": "O que este serviço não faz"
   },
   {
    "tipo": "paragrafo",
    "texto": "Para o combinado ficar completo, os limites também por escrito:"
   },
   {
    "tipo": "lista",
    "itens": [
     "<strong>Não promete pacientes.</strong> Publicidade em psicologia não permite prometer resultado — e eu não trabalho com o que a minha própria profissão proíbe. O que entrego é a página e a campanha bem montadas e medidas; quem chega, chega porque estava procurando.",
     "<strong>Não cuida da campanha sem o plano de gestão</strong> (ver acima).",
     "<strong>Não atende quem chega.</strong> A conversa que a página gera cai no seu WhatsApp, e a resposta é sua — a velocidade dessa resposta é, depois do clique, o que mais decide se a conversa vira paciente."
    ]
   },
   {
    "tipo": "clausula",
    "texto": "Palavras que aparecem por aqui"
   },
   {
    "tipo": "dado",
    "rotulo": "Domínio",
    "texto": "O seu endereço na internet (seunome.com.br)."
   },
   {
    "tipo": "dado",
    "rotulo": "Hospedagem",
    "texto": "Onde a página fica guardada para estar no ar. Neste serviço, sem mensalidade."
   },
   {
    "tipo": "dado",
    "rotulo": "Landing page",
    "texto": "Uma página única, feita para um objetivo só — aqui, transformar a busca em conversa no WhatsApp."
   },
   {
    "tipo": "dado",
    "rotulo": "Clique",
    "texto": "Cada vez que alguém toca no seu anúncio no Google. É por clique que o Google cobra."
   },
   {
    "tipo": "dado",
    "rotulo": "Conversão",
    "texto": "O clique que interessa — aqui, a pessoa tocar no botão e abrir a conversa no seu WhatsApp. É isso que a página mede."
   },
   {
    "tipo": "clausula",
    "texto": "Para conferir depois"
   },
   {
    "tipo": "paragrafo",
    "texto": "Na entrega, você recebe o <strong>Roteiro de Entrega</strong> com a seção “Como conferir o que você recebeu”: abrir o site, conferir nome, CRP e valor, tocar no botão e ver a conversa chegar no seu número, entrar na sua conta do Google e ver a sua campanha. Tudo no seu nome, tudo conferível sem mim."
   }
  ]
 },
 "contrato": {
  "blocos": [
   {
    "tipo": "titulo",
    "texto": "Contrato de Prestação de Serviço",
    "rotulo": "Sites para Psicólogos · Contrato"
   },
   {
    "tipo": "paragrafo",
    "texto": "Criação de site e campanha · Contratante: <strong>{{nome-cliente}}</strong>",
    "sub": true
   },
   {
    "tipo": "meta",
    "esquerda": "Recife",
    "direita": "{{data-extenso}}"
   },
   {
    "tipo": "paragrafo",
    "cartao": true,
    "texto": "<strong>{{nome-cliente}}</strong>, psicóloga, CRP {{crp}}, CPF {{manual|CPF da cliente}}, e-mail {{email}}, WhatsApp {{whatsapp}}, endereço {{endereco}}.",
    "rotulo": "Contratante"
   },
   {
    "tipo": "paragrafo",
    "cartao": true,
    "texto": "<strong>José Jonas de Araújo Neto</strong>, CPF {{manual|CPF do Jonas}}, e-mail contatojonasaraujo@gmail.com, Recife/PE.",
    "rotulo": "Contratado"
   },
   {
    "tipo": "paragrafo",
    "texto": "As partes celebram o presente contrato de prestação de serviço, nas cláusulas a seguir."
   },
   {
    "tipo": "clausula",
    "texto": "Objeto"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>1.1.</strong> Criação de uma página na internet (landing page) para divulgação da prática clínica da CONTRATANTE, a partir de um dos modelos do CONTRATADO, conforme o pacote assinalado no Anexo I (o briefing, com modelo, pacote, adicionais e planos escolhidos, que integra este contrato)."
   },
   {
    "tipo": "clausula",
    "texto": "O que está incluído"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>2.1. Pacote Só a página (R$ 1.490):</strong> a página em 1 dos 8 modelos, com os textos, a foto e as cores da CONTRATANTE aplicados; publicação no domínio dela; hospedagem sem mensalidade; 1 (uma) rodada de ajustes; resumo de entrega com os acessos."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>2.2. Pacote Página + Google Ads (R$ 2.390):</strong> tudo do item 2.1, mais o clique no WhatsApp medido como conversão, a campanha de busca montada na conta de Google Ads da CONTRATANTE e os anúncios dentro das regras do Conselho Federal de Psicologia e das políticas do Google para saúde. <strong>A campanha é entregue pausada</strong> (cláusula 8)."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>2.3. Adicional — ensaio fotográfico (R$ 600):</strong> sessão presencial em estúdio, em Recife, de 1 a 2 horas, até 3 looks, com 20 fotos tratadas escolhidas em conjunto."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>2.4. Plano Acompanhamento do site (R$ 190/mês):</strong> pequenos ajustes de texto, foto e preço; conferência de links, WhatsApp e medição; 1 rodada de ajustes por mês. <strong>Este plano não inclui a campanha.</strong>"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>2.5. Plano Site + gestão do Ads (R$ 690/mês):</strong> tudo do item 2.4, mais o acompanhamento contínuo da campanha de busca, com propostas de ajuste apresentadas à CONTRATANTE e relatório mensal simples (cliques, conversões e custo). <strong>Nenhuma alteração de verba é feita sem a aprovação da CONTRATANTE.</strong>"
   },
   {
    "tipo": "clausula",
    "texto": "O que não está incluído"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>3.1.</strong> Não estão incluídos, salvo contratação expressa do plano correspondente: a gestão contínua da campanha; a leitura e a interpretação periódica dos dados; ajustes no site além da rodada prevista; mudança de estrutura, de modelo ou de identidade (novo escopo, orçado antes de executado); o registro e a renovação do domínio; e a verba dos anúncios."
   },
   {
    "tipo": "clausula",
    "texto": "Preço e pagamento"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>4.1.</strong> Pelos pacotes, a CONTRATANTE pagará o total do Anexo I em duas partes: <strong>50% de entrada</strong>, para o início da produção, e <strong>50% finais na aprovação da prévia, como condição da publicação</strong> da página."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>4.2.</strong> A produção só começa após a confirmação do pagamento da entrada."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>4.3.</strong> Os planos mensais são cobrados mensalmente, com vencimento no dia combinado quando da contratação do plano, e reajustados uma vez por ano pelo IPCA acumulado."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>4.4.</strong> O valor do primeiro registro do domínio entra <strong>junto com a entrada</strong>, num único pagamento, com os dois valores discriminados na cobrança. Essa parcela é um <strong>repasse</strong>: o CONTRATADO a usa somente para pagar o registrador, em nome da CONTRATANTE, assim que o pagamento é confirmado (cláusula 7). A verba dos anúncios não passa pelo CONTRATADO: é paga pela CONTRATANTE diretamente ao Google (cláusula 8)."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>4.5.</strong> Se a CONTRATANTE desistir antes de o registro do domínio ser pago ao registrador, a parcela do domínio é devolvida integralmente. Não confirmado o pagamento da entrada, a reserva do domínio expira sem custo para qualquer das partes."
   },
   {
    "tipo": "clausula",
    "texto": "Prazos"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>5.1.</strong> O prazo de produção é de <strong>7 a 10 dias úteis</strong>, contados do recebimento do briefing completo <strong>e</strong> da confirmação da entrada."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>5.2.</strong> O prazo fica suspenso enquanto faltar material da CONTRATANTE (textos, foto, dados, aprovações). A prévia aguarda retorno por até 10 dias úteis; passado esse prazo sem resposta, a entrega é reagendada conforme a fila de produção, sem custo adicional."
   },
   {
    "tipo": "clausula",
    "texto": "Aprovação e ajustes"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>6.1.</strong> Antes da publicação, a CONTRATANTE aprova, item a item, uma lista preparada pelo CONTRATADO: textos adaptados, fotos e recortes, dados da página (valor, WhatsApp, endereço, nome e CRP), modelo e cores, e domínio final."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>6.2.</strong> A rodada de ajustes prevista no pacote é uma única rodada, consolidada, dentro do modelo escolhido. Ajustes posteriores seguem a cláusula 3.1."
   },
   {
    "tipo": "clausula",
    "texto": "Domínio e contas"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>7.1.</strong> O domínio é registrado <strong>no nome, no CPF e no e-mail da CONTRATANTE</strong>, que é a sua titular. O CONTRATADO pode criar a conta no registrador em nome dela, com senha temporária, e fazer as configurações técnicas; na entrega, a CONTRATANTE troca a senha, e só ela passa a ter acesso."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>7.2.</strong> As contas de Google Ads e demais serviços são da CONTRATANTE. O acesso do CONTRATADO se dá pela conta de gerente dele, sem compartilhamento de senhas, e pode ser revogado pela CONTRATANTE a qualquer tempo."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>7.3.</strong> A renovação do domínio é responsabilidade exclusiva da CONTRATANTE, que paga a anuidade diretamente ao registrador. O CONTRATADO não renova nem paga domínios de clientes e não responde pela perda do domínio por falta de renovação. Vencido e não renovado, o domínio sai do ar nesse endereço e, passado o prazo de liberação do registrador, pode ser registrado por qualquer pessoa. Se isso acontecer, a religação da página em um novo domínio é trabalho à parte, orçado na ocasião — salvo se a CONTRATANTE estiver com um plano mensal ativo, caso em que a religação está incluída."
   },
   {
    "tipo": "clausula",
    "texto": "Da campanha no Google Ads"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>8.1.</strong> A campanha é montada na conta da CONTRATANTE e <strong>entregue pausada</strong>. Ativá-la é decisão e ato da CONTRATANTE, que define a verba e cadastra a própria forma de pagamento no Google."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>8.2.</strong> Os textos dos anúncios são aprovados pela CONTRATANTE antes da montagem. A responsabilidade ética e profissional pelo conteúdo anunciado é de quem anuncia."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>8.3. Nenhuma cláusula deste contrato promete pacientes, contatos ou resultados.</strong> Publicidade em psicologia não permite promessa de resultado, e as políticas do Google para saúde não permitem anúncios personalizados nem remarketing; a campanha trabalha apenas com a intenção de busca de quem procura o serviço."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>8.4.</strong> Se a CONTRATANTE optar por fazer a campanha com outro profissional, receberá a Ficha para a Campanha, com a estrutura e as configurações documentadas; as instalações técnicas na página seguem sendo feitas pelo CONTRATADO."
   },
   {
    "tipo": "clausula",
    "texto": "Responsabilidades da CONTRATANTE"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>9.1.</strong> A veracidade dos dados da página (nome, CRP, valor da sessão, endereços e contatos) e os direitos de uso dos textos e das fotos que ela fornecer."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>9.2.</strong> O atendimento às pessoas que chegarem pela página. O serviço do CONTRATADO termina na entrega do contato ao WhatsApp da CONTRATANTE; a relação clínica é inteiramente dela."
   },
   {
    "tipo": "clausula",
    "texto": "Planos mensais — vigência e cancelamento"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>10.1.</strong> Os planos mensais vigem por tempo indeterminado e podem ser cancelados por qualquer das partes, sem multa, com aviso de 30 dias, valendo até o fim do período já pago."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>10.2.</strong> Cancelado o plano, a página permanece no ar, no domínio da CONTRATANTE; cessam o acompanhamento e os ajustes incluídos."
   },
   {
    "tipo": "clausula",
    "texto": "Entrega e aceite"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>11.1.</strong> A entrega se completa com a publicação e o envio do <strong>Roteiro de Entrega</strong>, que lista o que foi entregue e como conferir cada item."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>11.2.</strong> A <strong>assinatura do Roteiro de Entrega</strong> pela CONTRATANTE, pela mesma via eletrônica deste contrato, constitui o <strong>aceite</strong> da entrega. A partir do aceite, ajustes seguem as cláusulas 3.1 e 10."
   },
   {
    "tipo": "clausula",
    "texto": "Crédito"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>12.1.</strong> A página publicada traz, no rodapé, a linha discreta “Site criado por Sites para Psicólogos”. A linha pode ser removida a pedido da CONTRATANTE, sem custo, a qualquer tempo."
   },
   {
    "tipo": "clausula",
    "texto": "Propriedade"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>13.1.</strong> Quitadas todas as parcelas, a página publicada é de uso pleno da CONTRATANTE para a sua prática clínica. Os modelos, a estrutura e o método que serviram de base permanecem do CONTRATADO e não podem ser revendidos ou cedidos a terceiros."
   },
   {
    "tipo": "clausula",
    "texto": "Rescisão"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>14.1.</strong> Se a CONTRATANTE desistir antes do início da produção, a entrada é devolvida integralmente. Após o início, é devolvida a parte proporcional ao que ainda não foi executado, descontado o trabalho já realizado e comprovado."
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>14.2.</strong> Se o CONTRATADO não entregar o objeto por motivo seu, devolve integralmente o que tiver recebido pela parte não executada."
   },
   {
    "tipo": "clausula",
    "texto": "Dados pessoais"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>15.1.</strong> Os dados que a CONTRATANTE fornecer no briefing serão usados apenas para executar este contrato. O CONTRATADO não recebe, não trata e não tem acesso a dados de pacientes da CONTRATANTE."
   },
   {
    "tipo": "clausula",
    "texto": "Assinatura eletrônica"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>16.1.</strong> As partes concordam em assinar este contrato por meio eletrônico e reconhecem a sua validade e eficácia, nos termos do art. 10, § 2º, da Medida Provisória nº 2.200-2/2001 e da Lei nº 14.063/2020. Vale como prova o registro da plataforma de assinatura utilizada (identificação dos signatários, datas e horas, e a integridade do documento assinado)."
   },
   {
    "tipo": "clausula",
    "texto": "Foro"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>17.1.</strong> Fica eleito o foro da comarca de Recife/PE para dirimir qualquer questão deste contrato."
   },
   {
    "tipo": "paragrafo",
    "texto": "Recife, {{data-extenso}}."
   },
   {
    "tipo": "assinatura",
    "rotulo": "Contratante",
    "nome": "{{nome-cliente}}",
    "detalhe": "CPF {{manual|CPF da cliente}} · e-mail {{email}}",
    "area": "<strong>Assinatura eletrônica</strong> — assinado por meio da plataforma indicada na cláusula 16, com o registro de data, hora e integridade anexo ao documento assinado."
   },
   {
    "tipo": "assinatura",
    "rotulo": "Contratado",
    "nome": "José Jonas de Araújo Neto",
    "detalhe": "CPF {{manual|CPF do Jonas}} · e-mail contatojonasaraujo@gmail.com",
    "area": "<strong>Assinatura eletrônica</strong> — assinado por meio da plataforma indicada na cláusula 16, com o registro de data, hora e integridade anexo ao documento assinado."
   },
   {
    "tipo": "paragrafo",
    "texto": "As partes assinam eletronicamente, nos termos da cláusula 16; a plataforma de assinatura (como o gov.br ou serviço equivalente) gera o comprovante com a identificação dos signatários e o código de verificação, que passa a fazer parte deste documento.",
    "nota": true
   },
   {
    "tipo": "clausula",
    "texto": "Anexo I — Briefing e escolhas",
    "numero": "A"
   },
   {
    "tipo": "dado",
    "rotulo": "Modelo",
    "texto": "{{manual|modelo: 1–8, Personalizado ou “a definir com ajuda”}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Pacote",
    "texto": "{{manual|Só a página / Página + Google Ads}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Adicional",
    "texto": "{{manual|nenhum / qual}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Plano mensal",
    "texto": "{{manual|nenhum / qual}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Total do projeto",
    "texto": "R$ {{manual|total}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Entrada (50%)",
    "texto": "R$ {{manual|entrada}} — {{manual|paga/a pagar}}"
   },
   {
    "tipo": "dado",
    "rotulo": "50% finais",
    "texto": "R$ {{manual|restante}} — {{manual|paga/a pagar}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Mensalidade",
    "texto": "—"
   }
  ]
 },
 "roteiro-entrega": {
  "blocos": [
   {
    "tipo": "titulo",
    "texto": "Roteiro de Entrega",
    "rotulo": "Entrega de site · Psicoterapia"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>{{nome-cliente}}</strong> · <a href=\"https://{{dominio}}\">{{dominio}}</a>",
    "sub": true
   },
   {
    "tipo": "meta",
    "esquerda": "Recife",
    "direita": "{{data-extenso}}"
   },
   {
    "tipo": "paragrafo",
    "texto": "Este roteiro registra a entrega do seu site. Ele lista o que você recebeu, como conferir cada item por conta própria e o que fica de fora. Guarde este documento: ele é o registro da sua entrega."
   },
   {
    "tipo": "paragrafo",
    "texto": "O seu site foi o primeiro deste serviço e nasceu de um jeito mais informal, entre nós. Este documento organiza agora, por escrito, o que foi entregue — inclusive os ajustes que entraram depois que a página foi ao ar."
   },
   {
    "tipo": "clausula",
    "texto": "O que você recebeu"
   },
   {
    "tipo": "lista",
    "itens": [
     "✓Sua página no ar, no seu domínio: <a href=\"https://{{dominio}}\">{{dominio}}</a>, com HTTPS ativo (o cadeado do navegador).",
     "✓A página construída com a sua identidade: fundo creme, verde-escuro e terracota, a partir da sua referência.",
     "✓As seções da página: apresentação com o seu público ({{manual|públicos dela}}), a citação da Lya Luft, como funciona o atendimento, o espaço, sobre você, as perguntas frequentes e o convite final.",
     "✓Botão de WhatsApp para o seu número, com a mensagem inicial “Olá! Vim pelo seu site e quero saber mais sobre a psicoterapia.”",
     "✓O valor da sua sessão ({{valor-sessao}}) no topo da página e nas perguntas frequentes.",
     "✓Foto de compartilhamento própria: quando o link do seu site é enviado no WhatsApp ou nas redes, ele aparece com a sua foto, no formato certo.",
     "✓O preparo para o Google: endereço oficial da página, dados estruturados e o mapa do site (sitemap), para o buscador encontrar e apresentar a página corretamente.",
     "✓Sua página preparada para uma futura campanha no Google: a fiação de medição está instalada, desligada. Se um dia você fizer a campanha — comigo ou com outro profissional —, a <strong>Ficha para a Campanha</strong> que acompanha esta entrega traz a estrutura e as configurações da sua página."
    ]
   },
   {
    "tipo": "clausula",
    "texto": "Como conferir o que você recebeu"
   },
   {
    "tipo": "paragrafo",
    "texto": "Cinco minutos, sem precisar de mim:"
   },
   {
    "tipo": "lista",
    "itens": [
     "1.<strong>Abra o seu site</strong> no celular e no computador, pelo seu domínio: <a href=\"https://{{dominio}}\">{{dominio}}</a>. Confira seu nome, seu CRP ({{crp}}), o valor da sessão ({{valor-sessao}}) e o endereço do consultório: é a sua página, no seu nome.",
     "2.<strong>Toque no botão de WhatsApp.</strong> A conversa abre no seu número, com a mensagem inicial já escrita. É por essa frase que você reconhece, daqui em diante, cada conversa que chegou pela página.",
     "3.<strong>Confira o seu domínio</strong> na sua conta do <a href=\"https://registro.br\">Registro.br</a>: ele está registrado no seu nome, na sua conta. Ele é seu.",
     "4.<strong>Troque o link da sua bio</strong> no Instagram para <a href=\"https://{{dominio}}\">{{dominio}}</a> — é o endereço que vale daqui em diante."
    ]
   },
   {
    "tipo": "clausula",
    "texto": "Sobre a campanha no Google"
   },
   {
    "tipo": "paragrafo",
    "texto": "Nenhuma campanha foi montada ou ativada nesta entrega — e nada está gastando. Quando você quiser, a campanha nasce numa conta do Google Ads <strong>sua</strong>, com a forma de pagamento sua, e só gasta quando você ativar. A Ficha para a Campanha guarda o que um profissional de tráfego precisa saber sobre a sua página; a instalação da tag de medição, quando ela existir, é feita por mim, porque só eu edito a página."
   },
   {
    "tipo": "clausula",
    "texto": "O que não está incluído"
   },
   {
    "tipo": "lista",
    "itens": [
     "A <strong>gestão de campanha</strong> no Google (leitura de dados, ajustes de verba e de anúncios) não faz parte desta entrega.",
     "<strong>Ajustes no site</strong> além do que foi entregue são conversados à parte.",
     "Nenhum site promete pacientes ou resultados: o que foi entregue é a página pronta, no seu domínio, medida e sua."
    ]
   },
   {
    "tipo": "paragrafo",
    "texto": "Se um dia quiser acompanhamento contínuo, os planos do serviço são o de <strong>R$ 190/mês</strong> (cuida do site) e o de <strong>R$ 690/mês</strong> (site e gestão da campanha). Sem plano, a entrega termina aqui — e está tudo bem."
   },
   {
    "tipo": "clausula",
    "texto": "Onde fica cada coisa"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>Domínio:</strong> sua conta no Registro.br, no seu nome e no seu e-mail. <strong>Site:</strong> publicado no seu domínio. No rodapé, a linha discreta “Site criado por Sites para Psicólogos” — ela pode ser removida a seu pedido, sem custo."
   },
   {
    "tipo": "paragrafo",
    "texto": "O domínio vence em {{manual|vencimento do domínio}}. A renovação é sua, paga por você ao Registro.br (cerca de R$ 40 por ano), e o Registro.br avisa no seu e-mail. Sem renovar, o site sai do ar nesse endereço e, depois de algumas semanas, o domínio pode ser registrado por outra pessoa. Guarde essa data."
   },
   {
    "tipo": "clausula",
    "texto": "Registro da entrega"
   },
   {
    "tipo": "paragrafo",
    "texto": "A sua <strong>assinatura eletrônica</strong> deste roteiro, pela mesma via do contrato, registra a entrega como concluída e vale como o <strong>aceite</strong> da entrega. Dúvidas sobre qualquer item: fale comigo antes de considerar algo errado — quase tudo se resolve com um ajuste."
   }
  ]
 },
 "ficha-campanha": {
  "blocos": [
   {
    "tipo": "titulo",
    "texto": "Ficha para a Campanha",
    "rotulo": "Entrega de site · Campanha no Google"
   },
   {
    "tipo": "paragrafo",
    "texto": "<strong>{{nome-cliente}}</strong> · <a href=\"https://{{dominio}}\">{{dominio}}</a>",
    "sub": true
   },
   {
    "tipo": "meta",
    "esquerda": "Recife",
    "direita": "{{data-extenso}}"
   },
   {
    "tipo": "paragrafo",
    "texto": "Os dados de que um profissional de tráfego pago precisa para criar a sua campanha no Google Ads. Esta ficha acompanha a entrega do seu site: guarde-a e entregue-a a quem for montar a campanha."
   },
   {
    "tipo": "clausula",
    "texto": "Os dados da campanha"
   },
   {
    "tipo": "dado",
    "rotulo": "Site",
    "texto": "<a href=\"https://{{dominio}}\">{{dominio}}</a> — é a página de destino dos anúncios."
   },
   {
    "tipo": "dado",
    "rotulo": "Profissional",
    "texto": "{{nome-cliente}} — Psicóloga Clínica · CRP {{crp}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Serviço",
    "texto": "Psicoterapia com orientação psicanalítica"
   },
   {
    "tipo": "dado",
    "rotulo": "Públicos",
    "texto": "{{manual|públicos dela}}"
   },
   {
    "tipo": "dado",
    "rotulo": "Atendimento",
    "texto": "<strong>Presencial:</strong> {{manual|endereço do consultório}}<br><strong>On-line:</strong> por videochamada, para qualquer lugar"
   },
   {
    "tipo": "dado",
    "rotulo": "Sessão",
    "texto": "{{manual|valor}} · {{manual|duração}} minutos · Somente particular — não atende por convênio; o reembolso pelo plano é possível, conforme o contrato do paciente."
   },
   {
    "tipo": "dado",
    "rotulo": "Contato e conversão",
    "texto": "WhatsApp <a href=\"https://wa.me/{{whatsapp-digitos}}\">{{whatsapp}}</a> — a campanha deve medir o clique nos botões de WhatsApp da página como conversão principal."
   },
   {
    "tipo": "clausula",
    "texto": "Medição no site"
   },
   {
    "tipo": "paragrafo",
    "texto": "A página já está preparada: o clique em qualquer botão de WhatsApp dispara o evento de conversão. Para ativar, basta o profissional fornecer ao desenvolvedor do site o <strong>ID da conta de anúncios (AW)</strong> e o <strong>rótulo da ação de conversão</strong> criada na conta dela — ou o código do contêiner do Google Tag Manager, se preferir trabalhar com GTM. A instalação é feita pelo desenvolvedor, sem custo extra dentro da manutenção do site."
   },
   {
    "tipo": "clausula",
    "texto": "Conta de anúncios"
   },
   {
    "tipo": "paragrafo",
    "texto": "A campanha deve rodar numa conta do Google Ads <strong>da própria cliente</strong>, criada com o Google e o faturamento dela; o profissional de tráfego é convidado como administrador. Assim, o histórico e os dados da conta ficam com ela."
   }
  ]
 }
};
