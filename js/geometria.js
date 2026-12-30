// Geometria compartilhada — campanha × modelos (v34).
//
// A v33 igualou a campanha e os modelos "no papel" (mesma
// proporção, mesma largura de slot no mobile, respiro simétrico
// nos dois geradores) e o Jonas mediu na página: continuava
// diferente. A causa estrutural: os valores gêmeos moravam
// DIGITADOS EM DOIS LUGARES (o respiro da barra era .95rem num
// gerador e 1rem no outro; o teto da foto da campanha vivia
// cravado no CSS dela) — gêmeos digitados divergem. Este módulo
// é a ÚNICA fonte dos tokens de geometria que as duas páginas
// compartilham; os dois geradores o consomem:
//
//   · PROPORCAO_SLOT_ABERTURA — a proporção do slot da foto de
//     abertura (a altura deriva da largura que o layout der).
//     Nos modelos é o valor do degrau "padrao" de ALTURAS_FOTO
//     (presets.js importa daqui); na campanha, o bloco de
//     diretrizes a reafirma sobre a folha da página.
//   · COLUNAS_HERO — as colunas da grade de abertura. O
//     minmax(0, …) é parte do token: sem ele, um conteúdo que
//     não quebra (o eyebrow em nowrap da campanha) infla a
//     coluna do texto pelo mínimo de conteúdo e encolhe a
//     coluna da foto — foi o que encolheu a foto da campanha
//     no tablet (222,7px contra 288,3px dos modelos a 768px).
//   · A barra de WhatsApp no mobile (≤760px): respiro vertical
//     e métricas do texto. O respiro é max(base, área segura)
//     DOS DOIS LADOS — a distância de cima igual à de baixo,
//     com a área segura do aparelho contada dos dois lados
//     (diretriz dele, v33). A altura total da barra é
//     2 × respiro + fonte × linha: com os três tokens iguais
//     nos dois geradores, a altura medida é a mesma.
//   · No desktop, a barra vira a pílula flutuante, cuja altura
//     é a do botão da página (.9rem × 1.55rem de respiro, a
//     régua histórica dos dois lados — 55,1px medidos nos
//     dois). Nenhum dos geradores a sobrescreve.
//
// Medido e provado no cenario-v34 (páginas renderizadas lado a
// lado, 390/768/1440): slot da foto e barra iguais ao pixel.

export const PROPORCAO_SLOT_ABERTURA = '4/4';
export const COLUNAS_HERO = 'minmax(0, 1.15fr) minmax(0, 0.85fr)';
export const BARRA_WA_RESPIRO = '1rem';
export const BARRA_WA_FONTE = '1rem';
export const BARRA_WA_LINHA = '1.5';

// O respiro vertical da barra mobile, como valor de padding:
// a base do token ou a área segura do aparelho, o que for maior.
export const respiroBarraWA = () => `max(${BARRA_WA_RESPIRO}, env(safe-area-inset-bottom))`;
