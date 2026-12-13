# MathLab Illustrated Engine v1.0

## Objetivo
Gerar ilustrações vetoriais pedagógicas determinísticas, acessíveis e offline, integradas ao renderizador editorial existente. O motor não substitui a validação docente nem presume equivalência entre palavras e conceitos.

## Pipeline
1. Recebe título, conteúdo, disciplina e tema do bloco.
2. Identifica padrões explícitos com regras conservadoras.
3. Registra tipo, confiança e evidência textual.
4. Renderiza SVG acessível apenas para padrões suportados.
5. O renderizador editorial aplica sanitização, paginação e exportação existentes.

## Representações iniciais
- Fração unitária ou própria com numerador e denominador inteiros, denominador até 12.
- Reta numérica para números inteiros.
- Razão/proporção com duas partes positivas.
- Triângulo, quadrado, retângulo e círculo.

## Segurança pedagógica
- Sem evidência suficiente, o motor não gera imagem.
- Não usa rede, APIs externas, fontes remotas ou imagens de terceiros.
- Os SVGs incluem título e descrição acessíveis.
- Valores fora dos limites retornam saída vazia.
- As representações são esquemáticas e não substituem demonstrações ou explicações textuais.

## Evolução
A expansão para outras disciplinas exige padrões documentados, evidência de entrada, limites de validade e testes positivos/negativos próprios. Novos padrões não devem ser ativados por correspondência lexical ambígua.
