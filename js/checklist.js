// Checklist pré-publicar (Inventário §1.11) — módulo PURO
// compartilhado (v27): a mesma lista roda no app (modal Publicar,
// js/app.js) e fora dele (scripts/confere-publicacao.mjs, o caminho
// das publicações programáticas). Antes morava em js/estado.js; a
// extração é desta rodada — o estado.js reexporta para os imports
// antigos seguirem valendo.
//
// Desde 2026-12-25 a lista AVISA, não bloqueia: quem decide publicar
// com pendências é o Jonas. Só o endereço de publicação bloqueia
// (sem ele, não há onde publicar). Cada item pendente carrega a
// dica de onde se resolve.
import { problemaCRP, problemaWhatsApp } from './validacao.js';

export function checklistPublicacao(estado, previaMobileConferida) {
  const f = estado.ficha || {};
  const pub = estado.publicacao || {};
  const fotos = estado.fotos || {};
  const temFoto = o => !!(o && o.src);
  const probCRP = problemaCRP(f.crp);
  const probWhats = problemaWhatsApp(f.whatsapp);
  const itens = [
    { id: 'nome-crp', rotulo: 'Nome completo e CRP preenchidos', ok: !!(f.nomeCompleto && !probCRP), bloqueia: false,
      dica: !f.nomeCompleto
        ? 'Seção Ficha da cliente → Nome completo e CRP.'
        : `${probCRP}. Seção Ficha da cliente → CRP.` },
    { id: 'whatsapp', rotulo: 'WhatsApp válido (só dígitos, com DDI)', ok: !probWhats, bloqueia: false,
      dica: `${probWhats}. Seção Ficha da cliente → WhatsApp.` },
    { id: 'frase', rotulo: 'Frase de abertura preenchida', ok: !!String((estado.abertura || {}).titulo || '').trim(), bloqueia: false,
      dica: 'Seção Conteúdo → Abertura → Título (a promessa). É o título grande do topo da página — sem ela, a página nasce com o topo vazio.' },
    { id: 'dominio', rotulo: 'Domínio/endereço de publicação definido', ok: !!(f.dominio || pub.endereco), bloqueia: true,
      dica: 'Seção Ficha da cliente → Domínio, ou seção Publicação → Endereço de publicação. Sem endereço, não há onde publicar.' },
    { id: 'titulo', rotulo: 'Título da aba (padrão: Psicóloga | Nome)', ok: !!(pub.tituloAba || f.nomeProfissional || f.nomeCompleto), bloqueia: false,
      dica: 'Seção Publicação → Título da aba — ou preencha o nome na Ficha da cliente e o padrão cobre.' },
    { id: 'descricao', rotulo: 'Descrição de compartilhamento preenchida', ok: !!String(pub.descricao || '').trim(), bloqueia: false,
      dica: 'Seção Publicação → Descrição (meta). É o texto que acompanha o link quando a cliente compartilha o próprio site; nos sites que nascem de briefing, a fábrica a preenche a partir da abertura.' },
    { id: 'og', rotulo: 'Imagem de compartilhamento definida', ok: temFoto(fotos.og), bloqueia: false,
      dica: 'Seção Publicação → Imagem de compartilhamento.' },
    { id: 'foto-hero', rotulo: 'Foto principal definida', ok: temFoto(fotos.hero), bloqueia: false,
      dica: 'Seção Conteúdo → Abertura → Foto principal — ou clique duas vezes na foto, na prévia. Sem foto, o topo mostra um contorno vazio.' },
    { id: 'foto-sobre', rotulo: 'Foto da profissional definida', ok: temFoto(fotos.sobre) || temFoto((estado.comoFunciona || {}).foto), bloqueia: false,
      dica: 'Seção Conteúdo → Sobre → Foto da seção — ela aparece no Sobre ou no Como funciona, conforme o ajuste da seção.' }
  ];
  // As fotos do espaço só existem quando a modalidade tem presencial.
  if (f.modalidade !== 'online') {
    itens.push({ id: 'foto-espaco', rotulo: 'Fotos do espaço definidas', ok: temFoto(fotos.espaco1) || temFoto(fotos.espaco2), bloqueia: false,
      dica: 'Seção Conteúdo → O espaço → Fotos do consultório.' });
  }
  itens.push({ id: 'mobile', rotulo: 'Prévia mobile conferida', ok: !!previaMobileConferida, bloqueia: false,
    dica: 'Ícone do celular na barra da prévia — abra a prévia em formato de celular para conferir.' });
  return itens;
}
