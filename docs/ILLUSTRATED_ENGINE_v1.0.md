# MathLab Illustrated Engine v1.1

## Objetivo
Gerar ilustrações vetoriais pedagógicas determinísticas, acessíveis e offline, integradas ao renderizador editorial existente. O motor não substitui a validação docente nem presume equivalência entre palavras e conceitos.

## Pipeline
1. Recebe título, conteúdo, disciplina e tema do bloco.
2. Identifica padrões explícitos com regras conservadoras.
3. Registra tipo, confiança e evidência textual.
4. Renderiza SVG acessível apenas para padrões suportados.
5. O renderizador editorial aplica sanitização, paginação e exportação existentes.

## Representações disponíveis
- Matemática: frações com valores explícitos, reta numérica de inteiros, razão/proporção com dois valores explícitos e figuras geométricas nomeadas (triângulo, quadrado, retângulo e círculo).
- História: linha do tempo com dois ou mais anos explícitos entre 1000 e 2100.
- Química: molécula de água somente quando a fórmula H2O aparece explicitamente.
- Biologia: esquemas distintos de célula vegetal e célula animal, apenas quando o tipo celular é nomeado.
- Física: vetor com componentes explícitas na notação vetor (x, y) e pêndulo simples nomeado.

## Segurança pedagógica
- Sem evidência suficiente, o motor não gera imagem.
- Não usa rede, APIs externas, fontes remotas ou imagens de terceiros.
- Os SVGs incluem título e descrição acessíveis.
- Valores fora dos limites retornam saída vazia.
- As representações são esquemáticas e não substituem demonstrações ou explicações textuais.

## Evolução
A expansão para outras disciplinas exige padrões documentados, evidência de entrada, limites de validade e testes positivos/negativos próprios. Novos padrões não devem ser ativados por correspondência lexical ambígua.


## Critério de expansão multidisciplinar
Cada representação nova exige vocabulário de identificação inequívoco, limites de entrada, descrição acessível e testes que demonstrem tanto a geração correta quanto a recusa diante de evidência insuficiente. Os esquemas não substituem modelos científicos completos nem diagramas específicos fornecidos pelo professor.
