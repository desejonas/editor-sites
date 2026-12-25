// Publicação das páginas dele pelo Studio (v21) — a parte PURA
// do fluxo: destino, montagem do HTML de publicação e as
// verificações que antecedem o ato de publicar. Quem publica de
// verdade é o app (js/app.js), pelo botão que ELE toca, chamando
// publicarPaginaJonas (intermediario.js) — o tipo 'publicar-pagina'
// do intermediário, cujo contrato é dono/repo/caminho/html/estado.
// Nada aqui publica, agenda ou chama rede.
import { gerarPaginaJonasHTML } from './gerador-jonas.js';
import { gerarPaginaLivreHTML } from './gerador-livre.js';

// Para onde a página vai: as páginas migradas trazem dono/repo no
// estado; as livres criadas no Studio nascem sem — o padrão é o
// repositório do site dele, e o endereço deriva do caminho.
export function destinoPublicacao(estado) {
  const p = (estado && estado.pagina) || {};
  const dono = p.dono || 'desejonas';
  const repo = p.repo || 'jonasaraujo';
  const caminho = p.caminho || '';
  return {
    dono, repo, caminho,
    caminhoEstado: caminho.replace(/\.html$/, '.estado.json'),
    url: p.url || (caminho ? 'https://jonasaraujo.com/' + caminho.replace(/\.html$/, '') : '')
  };
}

// O HTML que substituiria a página no ar: gerado em modo de
// PUBLICAÇÃO (sem a ponte do editor, sem <base> de prévia).
export function montarPublicacaoPagina(estado, globais, opcoes = {}) {
  const destino = destinoPublicacao(estado);
  const html = estado.pagina && estado.pagina.formato === 'livre'
    ? gerarPaginaLivreHTML(estado, { ajustesModelos: opcoes.ajustesModelos })
    : gerarPaginaJonasHTML(estado, globais);
  return { destino, html };
}

// Psicoterapia (campanha): os campos protegidos têm de estar NO
// HTML gerado antes de qualquer publicação — WhatsApp que recebe
// os contatos, o valor que abre o FAQ e a tag que mede a
// conversão. Devolve a lista do que FALTA (vazia = tudo certo).
export function verificarProtegidosCampanha(estado, html) {
  const faltas = [];
  if (!estado || !estado.pagina || estado.pagina.formato !== 'campanha') return faltas;
  const p = (estado.conteudo && estado.conteudo.protegido) || {};
  const digitos = String(p.whatsapp || '').replace(/\D/g, '');
  if (!digitos || !html.includes('phone=' + digitos)) faltas.push('o WhatsApp da campanha não está nos links da página gerada');
  if (!p.valorFaq || !html.includes(p.valorFaq)) faltas.push('o valor do FAQ não está na página gerada');
  if (!p.adsId || !html.includes(p.adsId)) faltas.push('o ID do Google Ads não está na página gerada');
  if (!p.adsRotulo || !html.includes(p.adsRotulo)) faltas.push('o rótulo da conversão do Ads não está na página gerada');
  return faltas;
}
