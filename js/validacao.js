// Validações de formato (v27) — lógica PURA (sem DOM, sem rede).
// Cada validador devolve null quando está tudo certo, ou a frase do
// problema ESPECÍFICO quando não está — nunca um "inválido" genérico:
// quem lê precisa saber O QUE corrigir ("WhatsApp sem o 9 inicial",
// não "WhatsApp inválido"). Os dois consumidores são a Ficha da
// cliente (a dica nasce debaixo do campo) e o checklist pré-publicar
// (js/checklist.js), pela mesma régua: avisa, não trava.

// CRP: o formato do registro profissional é NN/NNNN(NN) — dois
// dígitos da região, barra, e o número de 4 a 6 dígitos
// (ex.: 02/20053). Espaços das pontas não contam.
export function problemaCRP(crp) {
  const v = String(crp ?? '').trim();
  if (!v) return 'CRP vazio';
  if (!/^\d{2}\/\d{4,6}$/.test(v)) {
    return 'CRP fora do formato — o padrão é região/número, como 02/20053';
  }
  return null;
}

// WhatsApp brasileiro de celular: 55 (DDI) + DDD (2 dígitos, nenhum
// zero — DDD com zero não existe no Brasil) + 9 + 8 dígitos = 13
// dígitos. Cada desvio ganha a sua frase:
//   10–11 dígitos        → falta o DDI 55
//   55 + 10 (número c/ 8) → falta o 9 inicial do celular
//   55 + 11 c/ outro nº  → o celular começa com 9
//   DDD com zero         → DDD errado
//   outro DDI            → confira (o serviço é brasileiro)
export function problemaWhatsApp(whats) {
  const d = String(whats ?? '').replace(/\D/g, '');
  if (!d) return 'WhatsApp vazio';
  if (d.length === 10 || d.length === 11) {
    return 'WhatsApp sem o DDI — falta o 55 do Brasil na frente';
  }
  if (!d.startsWith('55')) {
    return 'WhatsApp com DDI diferente de 55 — o atendimento é no Brasil; confira o número';
  }
  const ddd = d.slice(2, 4);
  if (!/^[1-9][1-9]$/.test(ddd)) {
    return 'DDD parece errado — confira os dois dígitos da região (DDD não tem zero)';
  }
  const numero = d.slice(4);
  if (numero.length === 8) {
    return 'WhatsApp sem o 9 inicial do celular';
  }
  if (numero.length !== 9) {
    return `WhatsApp com ${d.length} dígitos — o esperado é 55 + DDD + 9 + número (13 dígitos)`;
  }
  if (numero[0] !== '9') {
    return 'O número do celular deve começar com 9, depois do DDD';
  }
  return null;
}
