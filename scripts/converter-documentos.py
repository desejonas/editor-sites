#!/usr/bin/env python3
# Converte os documentos REAIS do serviço (clientes/_modelo-de-cliente/
# documentos/*.html) em blocos editáveis do editor de modelos de
# documentos do Studio (Fase 3) e emite js/documentos-semente.js.
#
# Os documentos-mestre do Studio nascem do texto real que o serviço já
# usa — nada de cláusula inventada. Os marcadores [entre colchetes] dos
# documentos viram campos variáveis {{campo}} do editor:
#   campos da ficha viram campos automáticos; o que a ficha não tem
#   (CPF, valores do projeto…) vira {{manual|rótulo}} — preenchido na
#   hora de gerar o documento da cliente.
#
# Uso: python3 scripts/converter-documentos.py
import json, re, sys
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
ORIGENS = {
    'Material Explicativo — MODELO.html': 'material-explicativo',
    'Contrato — MODELO.html': 'contrato',
    'Roteiro de Entrega — MODELO.html': 'roteiro-entrega',
    'Ficha para a Campanha — MODELO.html': 'ficha-campanha',
}

CAMPOS = {
    'Nome da cliente': 'nome-cliente',
    'Nome completo da cliente': 'nome-cliente',
    'e-mail da cliente': 'email',
    'dominio.com.br': 'dominio',
    'CRP': 'crp',
    'valor da sessão': 'valor-sessao',
    'data por extenso': 'data-extenso',
    'WhatsApp da cliente': 'whatsapp',
    'whatsapp-so-digitos': 'whatsapp-digitos',
    'endereço completo': 'endereco',
}

def tokenizar(texto):
    def sub(m):
        rotulo = m.group(1).strip()
        if rotulo in CAMPOS:
            return '{{' + CAMPOS[rotulo] + '}}'
        return '{{manual|' + rotulo + '}}'
    return re.sub(r'\[([^\[\]]{1,80})\]', sub, texto)

class No:
    def __init__(self, tag, attrs=None):
        self.tag = tag
        self.attrs = dict(attrs or [])
        self.filhos = []  # No ou str

class Parser(HTMLParser):
    VOID = {'br', 'hr', 'img', 'meta', 'link', 'input'}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.raiz = No('raiz')
        self.pilha = [self.raiz]
    def handle_starttag(self, tag, attrs):
        n = No(tag, attrs)
        self.pilha[-1].filhos.append(n)
        if tag not in self.VOID:
            self.pilha.append(n)
    def handle_startendtag(self, tag, attrs):
        self.pilha[-1].filhos.append(No(tag, attrs))
    def handle_endtag(self, tag):
        for i in range(len(self.pilha) - 1, 0, -1):
            if self.pilha[i].tag == tag:
                del self.pilha[i:]
                break
    def handle_data(self, data):
        self.pilha[-1].filhos.append(data)

def classes(no):
    return (no.attrs.get('class') or '').split()

def texto_inline(no):
    """Inner HTML limpo de um nó: mantém strong/em/a/br, desmonta spans
    e divs, tokeniza os [marcadores]."""
    partes = []
    for f in no.filhos:
        if isinstance(f, str):
            partes.append(re.sub(r'\s+', ' ', f))
        elif f.tag in ('strong', 'b', 'em', 'i', 'u'):
            partes.append(f'<{f.tag}>' + texto_inline(f) + f'</{f.tag}>')
        elif f.tag == 'a':
            href = f.attrs.get('href', '')
            partes.append(f'<a href="{href}">' + texto_inline(f) + '</a>')
        elif f.tag == 'br':
            partes.append('<br>')
        else:
            partes.append(texto_inline(f))
    return tokenizar(''.join(partes).strip())

def texto_puro(no):
    partes = []
    for f in no.filhos:
        if isinstance(f, str):
            partes.append(re.sub(r'\s+', ' ', f))
        else:
            partes.append(texto_puro(f))
    return ''.join(partes).strip()

def filhos_elementos(no):
    return [f for f in no.filhos if isinstance(f, No)]

def converter_corpo(pagina):
    blocos = []
    rotulo_pendente = None

    def add_paragrafo(no, **flags):
        t = texto_inline(no)
        if t:
            b = {'tipo': 'paragrafo', 'texto': t}
            b.update(flags)
            blocos.append(b)

    def processar(no):
        nonlocal rotulo_pendente
        cls = classes(no)
        if no.tag == 'p' and 'rotulo' in cls:
            rotulo_pendente = texto_puro(no)
            return
        if no.tag == 'h1':
            b = {'tipo': 'titulo', 'texto': texto_inline(no)}
            if rotulo_pendente:
                b['rotulo'] = rotulo_pendente
                rotulo_pendente = None
            blocos.append(b)
            return
        if no.tag == 'div' and 'meta' in cls:
            spans = [f for f in filhos_elementos(no) if f.tag == 'span']
            if len(spans) >= 2:
                blocos.append({'tipo': 'meta',
                               'esquerda': texto_inline(spans[0]),
                               'direita': texto_inline(spans[-1])})
            return
        if no.tag == 'p' and 'sub' in cls:
            add_paragrafo(no, sub=True)
            return
        if no.tag == 'div' and 'parte' in cls:
            quem = ''
            textos = []
            for f in filhos_elementos(no):
                if f.tag == 'p' and 'quem-rot' in classes(f):
                    quem = texto_puro(f)
                elif f.tag == 'p':
                    textos.append(texto_inline(f))
            b = {'tipo': 'paragrafo', 'cartao': True, 'texto': '<br>'.join(textos)}
            if quem:
                b['rotulo'] = quem
            blocos.append(b)
            return
        if no.tag == 'div' and 'fecho' in cls:
            return  # o fecho é fixo do renderizador (dados públicos do Jonas)
        if no.tag == 'div' and 'assinaturas' in cls:
            for f in filhos_elementos(no):
                fcls = classes(f)
                if f.tag == 'p' and 'data' in fcls:
                    add_paragrafo(f)
                elif f.tag == 'div' and 'ass' in fcls:
                    ass = {'tipo': 'assinatura', 'rotulo': '', 'nome': '', 'detalhe': '', 'area': ''}
                    for g in filhos_elementos(f):
                        gcls = classes(g)
                        if 'quem-rot' in gcls: ass['rotulo'] = texto_puro(g)
                        elif 'nome-ass' in gcls: ass['nome'] = texto_inline(g)
                        elif 'dados-ass' in gcls: ass['detalhe'] = texto_inline(g)
                        elif 'area-ass' in gcls: ass['area'] = texto_inline(g)
                    blocos.append(ass)
                elif f.tag == 'p' and 'nota-ass' in fcls:
                    add_paragrafo(f, nota=True)
                elif f.tag == 'p':
                    add_paragrafo(f)
            return
        if no.tag == 'div' and 'sec-cab' in cls:
            num = ''
            titulo = ''
            for f in filhos_elementos(no):
                if 'sec-num' in classes(f):
                    num = texto_puro(f)
                elif f.tag == 'h2':
                    titulo = texto_inline(f)
            b = {'tipo': 'clausula', 'texto': titulo}
            if num and not num.isdigit():
                b['numero'] = num
            blocos.append(b)
            return
        if no.tag == 'h2':
            blocos.append({'tipo': 'clausula', 'texto': texto_inline(no)})
            return
        if no.tag == 'h3':
            blocos.append({'tipo': 'subtitulo', 'texto': texto_inline(no)})
            return
        if no.tag in ('ul', 'ol'):
            itens = [texto_inline(li) for li in filhos_elementos(no) if li.tag == 'li']
            if itens:
                blocos.append({'tipo': 'lista', 'itens': itens})
            return
        if no.tag == 'div' and 'dado' in cls:
            rot = ''
            val = ''
            for f in filhos_elementos(no):
                if 'rot' in classes(f):
                    rot = texto_puro(f)
                elif 'val' in classes(f):
                    ps = [g for g in filhos_elementos(f) if g.tag == 'p']
                    val = '<br>'.join(texto_inline(g) for g in ps) if ps else texto_inline(f)
            blocos.append({'tipo': 'dado', 'rotulo': rot, 'texto': val})
            return
        if no.tag == 'section' or no.tag == 'div':
            for f in filhos_elementos(no):
                processar(f)
            return
        if no.tag == 'p':
            add_paragrafo(no)
            return
        if no.tag in ('hr',):
            return
        # genérico: desce nos filhos
        for f in filhos_elementos(no):
            processar(f)

    processar(pagina)
    return blocos

def main():
    modelos = {}
    for arq, id_ in ORIGENS.items():
        caminho = RAIZ / 'clientes' / '_modelo-de-cliente' / 'documentos' / arq
        html = caminho.read_text(encoding='utf-8')
        p = Parser()
        p.feed(html)
        # acha o div.pagina
        def achar(no):
            if isinstance(no, No):
                if no.tag == 'div' and 'pagina' in classes(no):
                    return no
                for f in no.filhos:
                    r = achar(f)
                    if r is not None:
                        return r
            return None
        pagina = achar(p.raiz)
        if pagina is None:
            print(f'ERRO: .pagina não achado em {arq}', file=sys.stderr)
            sys.exit(1)
        blocos = converter_corpo(pagina)
        modelos[id_] = {'blocos': blocos}
        tipos = {}
        for b in blocos:
            tipos[b['tipo']] = tipos.get(b['tipo'], 0) + 1
        print(f'{id_}: {len(blocos)} blocos — {tipos}')
    saida = Path(__file__).resolve().parents[1] / 'js' / 'documentos-semente.js'
    corpo = json.dumps(modelos, ensure_ascii=False, indent=1)
    saida.write_text(
        '// Modelos-mestre dos documentos do serviço — SEMENTE.\n'
        '// Convertidos dos documentos REAIS do serviço\n'
        '// (clientes/_modelo-de-cliente/documentos/*.html) pelo script\n'
        '// scripts/converter-documentos.py: o texto é o que o serviço já\n'
        '// usa, com os [marcadores] virando campos {{campo}} do editor.\n'
        '// Quem edita os mestres de verdade é o Jonas, no editor de\n'
        '// modelos de documentos (Configurações do Studio) — esta\n'
        '// semente só vale enquanto ele não tiver salvo versão própria.\n\n'
        'export const MODELOS_DOC_SEMENTE = ' + corpo + ';\n',
        encoding='utf-8')
    print('escrito:', saida)

if __name__ == '__main__':
    main()
