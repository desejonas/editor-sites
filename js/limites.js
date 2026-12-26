// Limites de caracteres por campo (v27) — lógica PURA.
// A lacuna registrada no Inventário desde a Fase 1 ("os limites
// existem na prática do desenho, mas os números exatos precisam ser
// definidos") ganha fonte: esta tabela. Cada número nasce da
// tolerância de layout dos modelos — o título do hero cabe em ~2
// linhas na medida da página, o botão não passa de uma linha, o
// cartão lê bem até ~280 caracteres na coluna dele — e a tabela
// inteira está reproduzida no Inventário como fonte do desenho.
//
// A régua de uso (skill de design): o limite se ANUNCIA junto do
// campo (contador), avisa ao exceder e NUNCA corta o texto — quem
// decide é o Jonas; o programa não trunca em silêncio. Campo fora
// da tabela não tem limite (devolve null).
//
// As chaves são padrões de caminho do estado; `*` casa um segmento
// (o índice de um item de lista: faq.2.p, paraQuem.cartoes.0.texto).

export const LIMITES_CAMPOS = [
  // Ficha
  ['ficha.nomeCompleto', 80],
  ['ficha.nomeProfissional', 40],
  ['ficha.crp', 12],
  ['ficha.cidade', 60],
  ['ficha.endereco', 120],
  // Abertura (o hero: título ~2 linhas, abordagem uma respiração)
  ['abertura.rotulo', 70],
  ['abertura.titulo', 110],
  ['abertura.abordagem', 140],
  ['abertura.pacotes', 120],
  ['abertura.botaoHero', 30],
  ['abertura.valor', 6],
  // Para quem é
  ['paraQuem.tituloSecao', 40],
  ['paraQuem.intro', 220],
  ['paraQuem.cartoes.*.frase', 60],
  ['paraQuem.cartoes.*.titulo', 50],
  ['paraQuem.cartoes.*.texto', 280],
  // Citação
  ['citacao.frase', 140],
  ['citacao.autoria', 50],
  // Como funciona
  ['comoFunciona.tituloSecao', 40],
  ['comoFunciona.passos.*.titulo', 50],
  ['comoFunciona.passos.*.texto', 280],
  ['comoFunciona.botaoMeio', 40],
  // O espaço
  ['espaco.titulo', 40],
  ['espaco.texto', 600],
  ['espaco.enderecoLinha', 90],
  // Sobre
  ['sobre.titulo', 60],
  ['sobre.texto', 1500],
  ['sobre.botao', 40],
  // FAQ
  ['faqTitulo', 40],
  ['faq.*.p', 110],
  ['faq.*.r', 300],
  ['faq.*.r2', 220],
  // Convite
  ['convite.titulo', 60],
  ['convite.texto', 320],
  ['convite.botaoFinal', 40],
  // Publicação
  ['publicacao.tituloAba', 70],
  ['publicacao.descricao', 170],
  ['publicacao.mensagemWhats', 200],
  ['publicacao.botaoFlutuante', 20],
  ['publicacao.creditoTexto', 60],
  ['publicacao.linhaOnline', 50]
];

const PARA_RE = LIMITES_CAMPOS.map(([padrao, limite]) => ({
  limite,
  re: new RegExp('^' + padrao.replace(/\./g, '\\.').replace(/\*/g, '[^.]+') + '$')
}));

// O limite do caminho, ou null quando o campo não tem limite.
export function limiteDoCampo(caminho) {
  const c = String(caminho || '');
  for (const { re, limite } of PARA_RE) if (re.test(c)) return limite;
  return null;
}
