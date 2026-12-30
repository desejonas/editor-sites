// Forma das fotos da campanha — v32 (paridade de edição).
// Nas páginas de modelo, a forma da foto principal é parâmetro
// (design.livre.formaFoto → FORMAS_FOTO de presets.js → --raio-foto).
// Na Psicoterapia a forma morava cravada no CSS da página: a foto
// da abertura nasce redonda no computador (border-radius:50%) e
// arredondada no celular (24px); a do Sobre e as do Espaço,
// arredondadas (24px). Esta rodada tira a forma dessa família:
// cada foto da campanha ganha o campo `forma` no PRÓPRIO objeto
// (onde já moram foco/zoom/P&B), com o mesmo vocabulário dos
// modelos — arco, circular, reta, arredondada — e o gerador emite
// um bloco de sobreposição no <head> SÓ quando alguma forma foi
// escolhida. Sem escolha (campo ausente ou null), o bloco não
// existe e a página sai byte a byte como sempre saiu: o padrão é
// o desenho atual da página, não um valor do vocabulário.
//
// Os raios são os FORMAS_FOTO dos modelos com o --raio resolvido
// nos 24px que a folha da campanha usa para os cantos dela (a
// folha da campanha não tem --raio; 24px é o raio dela).

export const FORMAS_CAMPANHA = {
  arco: '999px 999px 24px 24px',
  circular: '50%',
  reta: '0',
  arredondada: '24px'
};

// As opções do seletor, na mesma ordem e com os mesmos nomes dos
// modelos; a primeira é o padrão da página (sem campo gravado).
export const OPCOES_FORMA_CAMPANHA = [
  ['', 'Da página (como está hoje)'],
  ['arco', 'Arco'],
  ['circular', 'Circular'],
  ['reta', 'Reta'],
  ['arredondada', 'Arredondada']
];

// raioFormaCampanha(v) → o border-radius da forma, ou null
// quando a forma não é do vocabulário (valor de fora não vira
// CSS: é ignorado, como se não houvesse escolha).
export function raioFormaCampanha(v) {
  return Object.prototype.hasOwnProperty.call(FORMAS_CAMPANHA, v) ? FORMAS_CAMPANHA[v] : null;
}

// cssFormasCampanha(conteudo) → as regras de sobreposição das
// formas escolhidas, uma por linha, na ordem abertura → sobre →
// espaço. '' quando nenhuma foto tem forma escolhida (o caso do
// padrão: o gerador não emite bloco nenhum).
// Seletores: os mesmos da folha da página. A regra da abertura
// vale para os dois tamanhos de tela (nos modelos a forma também
// é uma só; a altura é que aceita valor por aparelho). As fotos
// do espaço são endereçadas pela posição (nth-of-type): a regra
// é gerada do estado a cada renderização, então acompanha a
// ordem atual da lista.
export function cssFormasCampanha(conteudo) {
  const c = conteudo || {};
  const regras = [];
  const raioHero = raioFormaCampanha(c.hero && c.hero.foto && c.hero.foto.forma);
  if (raioHero) regras.push(`.hero img{border-radius:${raioHero}}`);
  const raioSobre = raioFormaCampanha(c.sobre && c.sobre.foto && c.sobre.foto.forma);
  if (raioSobre) regras.push(`.colunas .foto-lado{border-radius:${raioSobre}}`);
  const fotos = (c.espaco && c.espaco.fotos) || [];
  fotos.forEach((f, i) => {
    const r = raioFormaCampanha(f && f.forma);
    if (r) regras.push(`.espaco-fotos img:nth-of-type(${i + 1}){border-radius:${r}}`);
  });
  return regras.join('\n');
}
