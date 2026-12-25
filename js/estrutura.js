// Modo estrutura (v21) — a árvore Seção → Contêiner → Blocos.
// Funções PURAS sobre os estados: nenhum acesso a DOM, rede ou
// armazenamento. Duas famílias de árvore, o mesmo vocabulário:
//
//  1. Páginas de estrutura livre (formato 'livre', da v19): a
//     seção guarda blocos; um bloco pode ser um CONTÊINER com os
//     próprios blocos dentro (endereço 'S:B:K' — seção S, bloco B,
//     filho K). O contêiner tem direção (vertical/horizontal),
//     colunas (2–3, na horizontal), lacuna entre os blocos e o
//     comportamento de empilhar no celular; cada bloco filho tem
//     o seu comportamento de tamanho (fixo / proporcional /
//     preencher) — tudo parâmetro que o gerador-livre emite.
//
//  2. Páginas dele migradas (formatos fixos): a árvore é uma
//     LEITURA do estado real — na galeria, cada bloco de fotos é
//     um contêiner e as fotos são os blocos dele. As operações
//     escrevem nos campos que o gerador-jonas já emite (colunas,
//     proporção, recorte, fileiras, fotos entre blocos).

// ————————————————— Contêiner das páginas livres —————————————————
export const LACUNAS_CONTEINER = [0, 8, 16, 24, 32];
export const COLUNAS_CONTEINER = [2, 3];
export const COMPORTAMENTOS_BLOCO = [
  ['proporcional', 'Proporcional — divide o espaço em partes iguais'],
  ['fixo', 'Fixo — fica do tamanho do conteúdo'],
  ['preencher', 'Preencher — cresce para ocupar o que sobra']
];

export function blocoConteinerNovo() {
  return {
    tipo: 'conteiner', colunas: 2, direcao: 'horizontal',
    lacuna: 16, empilhaMobile: true, blocos: []
  };
}

// Endereço de um bloco livre: 'S:B' no topo da seção, 'S:B:K'
// dentro do contêiner B. Devolve { secao, bloco, filho } ou null.
export function analisarEnderecoLivre(texto) {
  const partes = String(texto || '').split(':');
  if (partes.length !== 2 && partes.length !== 3) return null;
  const nums = partes.map(Number);
  if (nums.some(n => !Number.isInteger(n) || n < 0)) return null;
  return { secao: nums[0], bloco: nums[1], filho: partes.length === 3 ? nums[2] : null };
}

// Caminho (notação de pontos do app) da LISTA de blocos onde o
// endereço mora, e do bloco em si.
export function caminhoListaLivre(end) {
  if (!end) return null;
  return end.filho === null
    ? `secoesLivre.${end.secao}.blocos`
    : `secoesLivre.${end.secao}.blocos.${end.bloco}.blocos`;
}
export function caminhoBlocoLivre(end) {
  if (!end) return null;
  const lista = caminhoListaLivre(end);
  return lista + '.' + (end.filho === null ? end.bloco : end.filho);
}
// Destino de um "Mover para…": 'secao:S' (fim da seção) ou
// 'cont:S:B' (fim do contêiner B da seção S).
export function caminhoListaDestinoLivre(dest) {
  const m = /^cont:(\d+):(\d+)$/.exec(String(dest || ''));
  if (m) return `secoesLivre.${m[1]}.blocos.${m[2]}.blocos`;
  const s = /^secao:(\d+)$/.exec(String(dest || ''));
  if (s) return `secoesLivre.${s[1]}.blocos`;
  return null;
}
// Um bloco não pode ser movido para dentro de si mesmo (nem para
// dentro de um descendente — aqui, para o próprio contêiner).
// endOrigem é o objeto de analisarEnderecoLivre.
export function destinoValidoLivre(endOrigem, dest) {
  if (!endOrigem || !dest) return false;
  if (dest === 'secao:' + endOrigem.secao && endOrigem.filho === null) {
    // mover para o fim da própria seção é válido (reordena ao fim)
    return true;
  }
  // Só barra quando o bloco É o contêiner (filho === null): um
  // FILHO pode ir para o fim do próprio contêiner (reordena ao fim).
  if (endOrigem.filho === null && dest === `cont:${endOrigem.secao}:${endOrigem.bloco}`) return false;
  return /^(secao:\d+|cont:\d+:\d+)$/.test(dest);
}

// Move o item i de uma lista para o FIM de outra (as duas listas
// novas são devolvidas; as de entrada não são tocadas). Se origem
// e destino forem a mesma lista, o item vai para o fim dela.
export function moverEntreListas(origem, destino, i) {
  const o = [...(origem || [])];
  if (i < 0 || i >= o.length) return { origem: o, destino: [...(destino || [])], item: null };
  const [item] = o.splice(i, 1);
  if (origem === destino) { o.push(item); return { origem: o, destino: o, item }; }
  const d = [...(destino || [])];
  d.push(item);
  return { origem: o, destino: d, item };
}

// ————————————————— Galeria dele: justa e recorte —————————————————
// O bloco 'justa' no ar quebra as fotos em fileiras (ex.: 3 + 5).
// O estado guarda os tamanhos em `fileiras`; sem o campo (ou com
// ele inválido), é UMA fileira com todas — a saída de antes da v21.
export function fileirasDaJusta(bloco) {
  const total = (bloco && bloco.fotos ? bloco.fotos.length : 0);
  const brutas = bloco && Array.isArray(bloco.fileiras) ? bloco.fileiras : null;
  if (!brutas || !brutas.length) return total ? [total] : [];
  const limpas = brutas.map(Number).filter(n => Number.isInteger(n) && n > 0);
  if (!limpas.length) return total ? [total] : [];
  return limpas;
}
// Divide as fotos nas fileiras: consome em ordem; o que sobrar
// dos tamanhos vira uma fileira final; tamanho além das fotos é
// truncado. Nunca perde foto.
export function dividirEmFileiras(fotos, tamanhos) {
  const lista = [...(fotos || [])];
  const fileiras = [];
  let resto = lista;
  for (const t of (tamanhos || [])) {
    if (!resto.length) break;
    fileiras.push(resto.slice(0, t));
    resto = resto.slice(t);
  }
  if (resto.length) fileiras.push(resto);
  return fileiras;
}
// Lê "3 + 5" (ou "3,5" / "3 5") e devolve os tamanhos; texto
// vazio = sem quebra (null). Qualquer lixo = null.
export function analisarFileiras(texto) {
  const t = String(texto || '').trim();
  if (!t) return null;
  const partes = t.split(/[+,\s]+/).filter(Boolean).map(Number);
  if (!partes.length || partes.some(n => !Number.isInteger(n) || n <= 0)) return null;
  return partes;
}

// ————————————————— A árvore, como leitura —————————————————
// Descreve a estrutura de uma página dele ou livre no vocabulário
// Seção → Contêiner → Blocos, sem mudar estado nenhum. O painel
// usa para a visão de estrutura; os testes usam para provar que a
// leitura bate com o estado.
export function arvoreDaPagina(estado) {
  if (!estado) return [];
  if (estado.pagina && estado.pagina.formato === 'galeria') {
    return (estado.conteudo.blocos || []).map((b, i) => ({
      id: 'bloco:' + i,
      rotulo: b.rotulo || ('Bloco ' + (i + 1)),
      tipo: b.tipo,
      conteiner: {
        colunas: b.colunas ?? null, proporcao: b.proporcao ?? null,
        recorte: b.recorte ?? null,
        fileiras: b.tipo === 'justa' ? fileirasDaJusta(b) : null
      },
      itens: (b.fotos || []).length
    }));
  }
  if (estado.secoesLivre) {
    return estado.secoesLivre.map((s, i) => ({
      id: 'secao:' + i,
      rotulo: 'Seção ' + (i + 1),
      tipo: 'secao',
      conteiner: { respiro: s.respiro ?? 1 },
      itens: (s.blocos || []).length,
      filhos: (s.blocos || []).map((b, j) => b.tipo === 'conteiner'
        ? {
            id: `conteiner:${i}:${j}`, rotulo: 'Contêiner ' + (j + 1), tipo: 'conteiner',
            conteiner: {
              colunas: b.colunas ?? 2, direcao: b.direcao || 'horizontal',
              lacuna: b.lacuna ?? 16, empilhaMobile: b.empilhaMobile !== false
            },
            itens: (b.blocos || []).length
          }
        : { id: `bloco:${i}:${j}`, rotulo: b.tipo, tipo: b.tipo, conteiner: null, itens: 1 })
    }));
  }
  return [];
}
