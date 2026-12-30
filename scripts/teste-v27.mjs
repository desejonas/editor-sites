// Teste da rodada v27 — Publicação Segura Ampliada.
// O que esta suíte prova, sem navegador:
//  A. Os validadores (js/validacao.js): CRP e WhatsApp brasileiro,
//     com o problema ESPECÍFICO de cada desvio.
//  B. O checklist compartilhado (js/checklist.js): os itens novos
//     (frase F1, descrição F3, fotos F11), os validadores ligados
//     aos itens antigos, a reexportação pelo estado.js e o script
//     confere-publicacao.mjs rodando o mesmo checklist em Node.
//  C. A fábrica (js/pedidos.js): a descrição derivada (F3) e as
//     seções vazias omitidas no HTML (F2, via gerador).
//  D. Os limites de caracteres (js/limites.js): a tabela responde
//     pelos caminhos da espinha e devolve null fora dela.
//  E. A decisão pura do otimizador (js/otimizar.js).
//  F. Os documentos (F5/F6): o e-mail vem do registro (extras) e o
//     Anexo I se preenche do pacote/pedido — sem tocar no estado.
//  G. A fiação no app/sw: imports, ganchos de publicação, versão.
// Uso: node scripts/teste-v27.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { problemaCRP, problemaWhatsApp } from '../js/validacao.js';
import { checklistPublicacao } from '../js/checklist.js';
import { checklistPublicacao as checklistViaEstado, estadoNovo, estadoDemoBeatriz } from '../js/estado.js';
import { derivarDescricao, estadoDoPedido } from '../js/pedidos.js';
import { gerarSiteHTML } from '../js/gerador.js';
import { limiteDoCampo, LIMITES_CAMPOS } from '../js/limites.js';
import { precisaOtimizar, tetoDoSlot, DIM_MAX_SLOT } from '../js/otimizar.js';
import { valoresDoEstado, camposFaltantes, gerarDocumentoHTML, modelosPadrao } from '../js/documentos.js';

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };
const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = ler('../js/app.js');
const sw = ler('../sw.js');
const item = (itens, id) => itens.find(i => i.id === id);

// ——— A. Validadores ———
console.log('A. Validadores (problema específico, nunca "inválido"):');
ok(problemaCRP('02/20053') === null, 'CRP 02/20053 é válido');
ok(problemaCRP('06/123456') === null, 'CRP com 6 dígitos é válido');
ok(problemaCRP('') === 'CRP vazio', 'CRP vazio é nomeado');
ok(/formato/.test(problemaCRP('0220053') || ''), 'CRP sem barra: o problema nomeia o formato');
ok(/formato/.test(problemaCRP('02/123') || ''), 'CRP curto demais: o problema nomeia o formato');
ok(problemaWhatsApp('5581999887766') === null, 'WhatsApp completo (55+DDD+9+8) é válido');
ok(problemaWhatsApp('+55 81 99988-7766') === null, 'a máscara é ignorada — só os dígitos contam');
ok(/sem o DDI/.test(problemaWhatsApp('81999887766') || ''), 'sem DDI: o problema diz que falta o 55');
ok(/sem o 9 inicial/.test(problemaWhatsApp('558199887766') || ''), '55+DDD+8 dígitos: "sem o 9 inicial do celular"');
ok(/começar com 9/.test(problemaWhatsApp('5581889887766') || ''), 'celular sem começar com 9 é nomeado');
ok(/DDD/.test(problemaWhatsApp('5500999887766') || ''), 'DDD com zero é nomeado');
ok(/diferente de 55/.test(problemaWhatsApp('3481999887766') || ''), 'outro DDI é nomeado');
ok(problemaWhatsApp('') === 'WhatsApp vazio', 'WhatsApp vazio é nomeado');

// ——— B. Checklist compartilhado ———
console.log('B. Checklist (módulo puro + itens novos):');
ok(checklistViaEstado === checklistPublicacao, 'o estado.js reexporta o MESMO checklist do módulo compartilhado');
{
  const beatriz = estadoDemoBeatriz();
  const itens = checklistPublicacao(beatriz, true);
  ok(item(itens, 'frase').ok === true, 'Beatriz: a frase de abertura está preenchida');
  ok(item(itens, 'descricao').ok === true, 'Beatriz: a descrição está preenchida');
  ok(item(itens, 'foto-hero').ok === false && item(itens, 'foto-sobre').ok === false && item(itens, 'foto-espaco').ok === false,
    'Beatriz (sem foto nenhuma): os três itens de foto avisam, nomeados por seção (F11)');
  ok(item(itens, 'nome-crp').ok === true, 'Beatriz: nome+CRP ok');
  ok(item(itens, 'dominio').ok === true && item(itens, 'dominio').bloqueia === true, 'o domínio segue o único item que bloqueia');
}
{
  // Persona de fábrica (briefing): frase vazia, sem fotos, com domínio.
  const { estado } = estadoDoPedido({ respostas: {
    nome: 'Marina Duarte Almeida', crp: '06/123456', whatsapp: '5511987654321',
    cidade: 'São Paulo, SP', modalidade: 'Online e presencial', modelo: 'Modelo 5',
    pacote: 'Página + Google Ads', abordagem: 'Psicoterapia com orientação psicanalítica',
    sobre: 'Texto sobre a profissional, com uma primeira frase completa. E uma segunda.'
  } }, null);
  const itens = checklistPublicacao(estado, false);
  ok(item(itens, 'frase').ok === false && /Abertura/.test(item(itens, 'frase').dica), 'F1: a frase vazia vira pendência nomeada, com o caminho na dica');
  ok(item(itens, 'frase').bloqueia === false, 'F1: a frase avisa, não trava (só o endereço bloqueia)');
  ok(item(itens, 'descricao').ok === true, 'F3: a descrição derivada pela fábrica já nasce ok no checklist');
  ok(item(itens, 'foto-hero').ok === false, 'F11: sem foto principal, pendência nomeada');
  estado.ficha.modalidade = 'online';
  ok(!item(checklistPublicacao(estado, false), 'foto-espaco'), 'modalidade on-line: o item das fotos do espaço nem entra na lista');
  estado.ficha.whatsapp = '11987654321';
  ok(/sem o DDI/.test(item(checklistPublicacao(estado, false), 'whatsapp').dica), 'o item do WhatsApp carrega o problema específico na dica');
  estado.ficha.crp = '123';
  ok(/formato/.test(item(checklistPublicacao(estado, false), 'nome-crp').dica), 'o item do CRP carrega o problema de formato na dica');
}
// O script de linha de comando roda o mesmo checklist.
{
  const beatriz = estadoDemoBeatriz();
  const arq = '/tmp/estado-v27-beatriz.json';
  writeFileSync(arq, JSON.stringify(beatriz));
  const saida = execFileSync('node', ['scripts/confere-publicacao.mjs', arq, '--mobile'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  ok(saida.includes('✓ Título da aba') && saida.includes('⚠ Foto principal definida'), 'confere-publicacao: roda o checklist da Beatriz e relata ✓/⚠');
  const semDominio = estadoNovo(3);
  writeFileSync('/tmp/estado-v27-sem-dominio.json', JSON.stringify(semDominio));
  let codigo = 0;
  try { execFileSync('node', ['scripts/confere-publicacao.mjs', '/tmp/estado-v27-sem-dominio.json'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8', stdio: 'pipe' }); }
  catch (e) { codigo = e.status; }
  ok(codigo === 1, 'confere-publicacao: sem endereço de publicação, sai com código 1 (o bloqueio)');
}

// ——— C. Fábrica: descrição derivada + seções vazias ———
console.log('C. Fábrica e gerador (F2/F3):');
{
  const e = estadoNovo(3);
  e.abertura.titulo = 'Um lugar para dar vazão ao que pesa.';
  e.abertura.abordagem = 'Psicoterapia com orientação psicanalítica para adultos.';
  const d = derivarDescricao(e);
  ok(d.startsWith('Um lugar para dar vazão') && d.length <= 160, 'a descrição nasce do título + abordagem');
  const longo = estadoNovo(3);
  longo.sobre.texto = 'Palavra '.repeat(80) + 'fim.';
  const d2 = derivarDescricao(longo);
  ok(d2.length <= 160 && !/\s$/.test(d2) && !d2.endsWith('Palavr'), 'o truncamento é limpo: limite de palavra, sem cortar no meio');
  ok(derivarDescricao(estadoNovo(3)) === '', 'sem texto nenhum, a derivação devolve vazio (nada é inventado)');
  const html = gerarSiteHTML(e, {});
  ok(!html.includes('id="faq"') && !html.includes('id="como-funciona"'), 'estado novo (FAQ e passos vazios): as seções não renderizam na publicação');
  const htmlEd = gerarSiteHTML(e, { editor: true, aparelho: 'desktop' });
  ok(htmlEd.includes('id="faq"') && htmlEd.includes('id="como-funciona"') && htmlEd.includes('id="espaco"'), 'na PRÉVIA do editor, as seções vazias continuam presentes — são a superfície de edição');
  e.faq = [{ p: 'Você atende on-line?', r: 'Atendo.', r2: '' }];
  e.comoFunciona.passos = [{ titulo: 'Primeiro contato', texto: 'Uma conversa inicial.' }];
  const html2 = gerarSiteHTML(e, {});
  ok(html2.includes('id="faq"') && html2.includes('id="como-funciona"'), 'com conteúdo, as seções voltam a renderizar');
  e.espaco.texto = '';
  ok(!gerarSiteHTML(e, {}).includes('id="espaco"'), 'O espaço sem texto e sem foto não renderiza — nem com a cidade na linha de endereço');
  e.espaco.texto = 'Um consultório acolhedor no Pina.';
  ok(gerarSiteHTML(e, {}).includes('id="espaco"'), 'O espaço com texto renderiza');
}

// ——— D. Limites ———
console.log('D. Limites de caracteres (a tabela é a fonte):');
ok(limiteDoCampo('abertura.titulo') === 110, 'o título da abertura tem limite');
ok(limiteDoCampo('faq.2.p') === 110 && limiteDoCampo('faq.0.r') === 300, 'os índices de lista casam pelo padrão com *');
ok(limiteDoCampo('paraQuem.cartoes.1.texto') === 280, 'cartões da Para quem é casam pelo padrão');
ok(limiteDoCampo('design.destaque') === null, 'campo fora da tabela: sem limite (null)');
ok(LIMITES_CAMPOS.length >= 35, `a tabela cobre a espinha (${LIMITES_CAMPOS.length} padrões)`);

// ——— E. Otimizador (decisão pura) ———
console.log('E. Otimizador de imagens (decisão):');
ok(precisaOtimizar({ dataUrl: 'data:image/png;base64,AAAA', largura: 2000, altura: 1500 }, 1600) === true, 'PNG acima do teto: otimiza');
ok(precisaOtimizar({ dataUrl: 'data:image/png;base64,AAAA', largura: 900, altura: 700 }, 1600) === true, 'PNG dentro do teto: ainda vira JPEG de web');
ok(precisaOtimizar({ dataUrl: 'data:image/jpeg;base64,AAAA', largura: 900, altura: 700 }, 1600) === false, 'JPEG dentro do teto: já é a forma de web');
ok(precisaOtimizar({ dataUrl: 'data:image/jpeg;base64,AAAA', largura: 2400, altura: 1200 }, 1600) === true, 'JPEG acima do teto: reduz');
ok(precisaOtimizar({ dataUrl: 'data:image/svg+xml;base64,AAAA', largura: 2400, altura: 1200 }, 1600) === false, 'SVG nunca é tocado');
ok(precisaOtimizar({ dataUrl: 'https://exemplo.com/foto.jpg', largura: 2400, altura: 1200 }, 1600) === false, 'URL externa nunca é tocada');
ok(tetoDoSlot('hero') === 1600 && tetoDoSlot('og') === 1200 && tetoDoSlot('qualquer') === DIM_MAX_SLOT.generico, 'os tetos por slot respondem');

// ——— F. Documentos (F5/F6) ———
console.log('F. Documentos bebem da fonte certa:');
{
  const e = estadoNovo(5);
  e.ficha.nomeCompleto = 'Marina Duarte Almeida';
  e.ficha.crp = '06/123456';
  e.ficha.pacote = 'pagina-ads';
  const contrato = modelosPadrao().modelos['contrato'];
  const semRegistro = valoresDoEstado(e);
  ok(camposFaltantes(contrato.blocos, semRegistro).some(f => f.chave === 'email'), 'sem registro: o e-mail falta (a ficha pública não o tem)');
  ok(semRegistro['valor-total'] === 'R$ 2.390', 'o total deriva do pacote da ficha (tabela do serviço)');
  const extras = { temPedido: true, email: 'marina@exemplo.com.br', adicional: 'Ensaio fotográfico profissional — R$ 600', ensaio: true };
  const comRegistro = valoresDoEstado(e, extras);
  ok(comRegistro.email === 'marina@exemplo.com.br', 'F5: o e-mail vem do registro (pedido), passado por fora do estado');
  ok(!camposFaltantes(contrato.blocos, comRegistro).some(f => f.chave === 'email'), 'F5: o Contrato para de marcar o e-mail como faltante');
  ok(comRegistro['valor-total'] === 'R$ 2.990' && comRegistro['valor-entrada'] === 'R$ 1.495' && comRegistro['valor-restante'] === 'R$ 1.495',
    'F6: total = pacote + ensaio; entrada e restante = 50% cada');
  ok(comRegistro.modelo === 'Orgânico e fluido' && comRegistro.pacote === 'Página + Google Ads', 'F6: modelo e pacote se preenchem sozinhos');
  const htmlDoc = gerarDocumentoHTML({ nome: 'Contrato', blocos: contrato.blocos }, comRegistro, { 'paga/a pagar': 'a pagar' });
  ok(htmlDoc.includes('R$ 2.990') && htmlDoc.includes('marina@exemplo.com.br'), 'o documento gerado carrega os valores e o e-mail do registro');
  ok(!('email' in e.ficha && e.ficha.email), 'nada do registro vazou para o estado público');
}

// ——— G. Fiação ———
console.log('G. Fiação no app e na casca:');
ok(app.includes("from './limites.js'") && app.includes("from './validacao.js'") && app.includes("from './otimizar.js'"), 'o app importa os três módulos novos');
ok(app.includes('contadorHTML') && app.includes('atualizarContador(el)'), 'o contador está no campo() e nos binders');
ok(app.includes('dicaValidacaoHTML') && app.includes('dicaAlerta'), 'a dica de validação e o alerta da frase vazia estão fiados');
ok(app.includes('otimizarEstadoParaPublicacao(e)') && app.includes('otimizarEstadoParaPublicacao(estadoPub)'), 'a otimização está nos dois fluxos de publicação');
ok(app.includes('extrasDoc') && app.includes('DOCS.valoresDoEstado(e, extrasDoc)'), 'os documentos recebem os extras do registro');
// ATUALIZADO NA V28: a versão corrente é a v28 (a v27 foi a
// rodada em que estes módulos nasceram).
ok(app.includes('Studio v34'), 'o programa diz a versão corrente (v31)');
ok(/editor-sites-v34/.test(sw) && sw.includes("'./js/checklist.js'") && sw.includes("'./js/validacao.js'") && sw.includes("'./js/limites.js'") && sw.includes("'./js/otimizar.js'"), 'o SW está na versão corrente com os módulos da v27 na casca');
ok(ler('../js/gerador.js').includes('padding:.5rem .15rem'), 'o alvo do link do crédito está no gerador (item 11)');
ok(ler('../js/documentos-semente.js').includes('"texto": "{{valor-total}}"'), 'a semente do Anexo I usa os campos automáticos');

console.log(falhas ? `\n✗ v27: ${falhas} asserção(ões) falharam` : '\n✓ v27: tudo certo');
process.exit(falhas ? 1 : 0);
