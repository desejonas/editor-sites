// ————————————————— Datas de criação originais (v35) —————————————————
// A data em que cada página/site NASCEU — não a da migração para o
// Studio (25/12/2026, que mora em criadoEm/migradoEm e não prova
// nascimento nenhum). A tabela abaixo é a pesquisa de 2026-12-30
// (~/workspace/sites-para-psicologos/datas-criacao-original.md):
// cada data carrega a FONTE e o SIGNIFICADO junto — "existência
// pública" (a página já estava no ar naquela data) não é "criação
// do arquivo" (o dia em que o arquivo nasceu no Git), e a tela
// mostra os dois fatos sem misturar. Onde a pesquisa não achou
// prova, NÃO há linha na tabela: o campo fica vazio e a tela mostra
// a data de migração ROTULADA como migração — nunca uma estimativa.
//
// O preenchimento é um CARIMBO ADITIVO (não usa a máquina de
// correções por impressão digital de js/correcoes.js: as páginas
// foram editadas além da semente, a digital não casaria): por id
// conhecido, em cada metade presente do registro (rascunho e
// publicado) que ainda NÃO tem o campo, grava criadoOriginalEm +
// significado + fonte, sem tocar em nenhum outro campo e sem
// sobrescrever um carimbo existente. Idempotente: rodar de novo
// não escreve nada. O bump de atualizadoEm da metade carimbada
// segue o precedente das correções de abertura — é ele que faz o
// carimbo vencer a próxima sincronização.

export const DATAS_CRIACAO_ORIGINAL = {
  'jonas-inicio': {
    em: '2025-08-11', significado: 'existência pública',
    fonte: 'Wayback Machine — captura de 11/08/2025, 23:02 UTC'
  },
  'jonas-psicoterapia': {
    em: '2026-12-20', significado: 'existência pública',
    fonte: 'Registro da casa — a página já estava no ar em 20/12/2026'
  },
  'jonas-psicologia': {
    em: '2026-12-21T17:37', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit 6c86ba8c'
  },
  'jonas-musica': {
    em: '2026-12-21T17:37', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit 6c86ba8c'
  },
  'jonas-artes-cenicas': {
    em: '2026-12-21T17:37', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit 6c86ba8c'
  },
  'jonas-artes-visuais': {
    em: '2026-12-21T17:37', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit 6c86ba8c'
  },
  'jonas-fotografia': {
    em: '2026-12-21T16:25', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit ab535215'
  },
  'jonas-fotografia-ensaio': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-fotografia-evento': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-fotografia-moda': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-fotografia-natureza': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-fotografia-produto': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-fotografia-retrato': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-fotografia-rua': {
    em: '2026-12-21T17:14', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit f9004e26'
  },
  'jonas-escrita': {
    em: '2026-12-21T20:19', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit fffe0193'
  },
  'jonas-lente': {
    em: '2026-12-21T20:49', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit 15862647'
  },
  'jonas-links': {
    em: '2026-12-21T20:49', significado: 'criação do arquivo',
    fonte: 'Git do site jonasaraujo.com — commit 15862647'
  },
  'raiza-cardoso': {
    em: '2026-12-19', significado: 'existência pública',
    fonte: 'Auditoria datada de 19/12/2026 — a versão no Wix Studio já estava no ar'
  }
};

export function dataCriacaoOriginal(id) {
  return DATAS_CRIACAO_ORIGINAL[id] || null;
}

// DD/MM/AAAA a partir do ISO gravado (data ou data+hora local, sem
// conversão de fuso: o que a pesquisa registrou é o que se mostra).
export function formatarDataISO(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function formatarDataLongaISO(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  return `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

// O carimbo: ids da tabela × registros locais. ler(id) devolve o
// registro {rascunho, publicado} ou null; gravar(id, reg) persiste.
// Devolve a lista do que foi carimbado [{id, partes}] — vazia
// quando não havia nada a fazer (idempotência).
export function carimbarDatasOriginais(ler, gravar, agoraISO) {
  const feitas = [];
  for (const [id, d] of Object.entries(DATAS_CRIACAO_ORIGINAL)) {
    let reg = null;
    try { reg = ler(id); } catch (e) { /* registro ilegível: pula */ }
    if (!reg) continue;
    const partes = [];
    for (const metade of ['rascunho', 'publicado']) {
      const e = reg[metade];
      if (!e || typeof e !== 'object') continue;
      if (e.criadoOriginalEm) continue; // já carimbada: nunca sobrescreve
      e.criadoOriginalEm = d.em;
      e.criadoOriginalSignificado = d.significado;
      e.criadoOriginalFonte = d.fonte;
      e.atualizadoEm = agoraISO;
      partes.push(metade);
    }
    if (partes.length) { gravar(id, reg); feitas.push({ id, partes }); }
  }
  return feitas;
}

// O rótulo da data de criação para cartões e fichas. A precedência
// é a da prova: data original pesquisada > migração (rotulada) >
// nascimento no Studio. Sem nenhuma das três, null (a tela omite).
export function rotuloDataCriacao(e) {
  if (!e || typeof e !== 'object') return null;
  if (e.criadoOriginalEm) {
    return {
      tipo: 'original',
      curto: 'Criada em ' + formatarDataISO(e.criadoOriginalEm),
      longo: 'Criada em ' + formatarDataLongaISO(e.criadoOriginalEm) +
        (e.criadoOriginalSignificado ? ' (' + e.criadoOriginalSignificado + (e.criadoOriginalFonte ? ' — ' + e.criadoOriginalFonte : '') + ')' : '')
    };
  }
  if (e.migradoEm) {
    return {
      tipo: 'migrada',
      curto: 'Migrada em ' + formatarDataISO(e.migradoEm),
      longo: 'Migrada para o Studio em ' + formatarDataLongaISO(e.migradoEm) + ' — a data de criação original não tem prova registrada'
    };
  }
  if (e.criadoEm) {
    return {
      tipo: 'studio',
      curto: 'Criado em ' + formatarDataISO(e.criadoEm),
      longo: 'Criado no Studio em ' + formatarDataLongaISO(e.criadoEm)
    };
  }
  return null;
}
