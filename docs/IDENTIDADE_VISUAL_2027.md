# Identidade visual 2027 — MathLab Aulas Visuais

## Posicionamento
Ambiente interno de autoria, revisão, auditoria e publicação de materiais didáticos. A interface deve comunicar precisão editorial, domínio pedagógico e controle docente. Não é uma interface para estudantes nem uma vitrine pública.

## Direção visual
Preservar a identidade existente: azul-marinho como estrutura, dourado como acento editorial, superfícies claras para leitura prolongada. A evolução deve reduzir ruído visual, reforçar hierarquia e tornar estados e ações mais previsíveis.

## Tokens de referência
- Azul estrutural: #0D2B5B
- Azul secundário: #1A3D7C
- Azul de apoio: #2F6FA8
- Dourado: #F7B500
- Creme editorial: #F8F3E6
- Fundo claro: #EDF1F6
- Superfície: #FFFFFF
- Texto principal: #0D2B5B
- Texto secundário: #36486E
- Linha: #D2DCEB
- Sucesso: #147041
- Atenção: #8F5400
- Erro: #B3261E

Os tokens já existentes em css/styles.css são a fonte de verdade inicial. Não duplicar paletas em módulos isolados.

## Tipografia
Manter Nunito para interface e leitura funcional, Fredoka apenas em títulos de destaque e fontes manuscritas somente em materiais pedagógicos quando semanticamente adequadas. Não usar fonte decorativa em formulários, tabelas, alertas ou conteúdo extenso.

## Princípios de interface
1. Hierarquia clara entre área de trabalho, navegação, contexto e ação primária.
2. Densidade informacional controlada: priorizar agrupamento e espaçamento, não reduzir fonte.
3. Estados editoriais explícitos: gerado, validado estruturalmente, auditado automaticamente, revisado por especialista e validado pelo responsável editorial.
4. Ações destrutivas ou irreversíveis devem pedir confirmação e explicar consequência.
5. Estados vazios devem orientar a próxima ação sem parecer erro.
6. Componentes reutilizáveis devem usar os tokens centrais.
7. Respeitar teclado, foco visível, contraste WCAG 2.2 AA como meta e movimento reduzido.
8. Manter desempenho e operação local no navegador; a identidade visual não pode introduzir dependências externas.

## Áreas prioritárias de refinamento
- Cabeçalho e identificação da sessão.
- Navegação por grupos e subtabs.
- Painéis de autoria e revisão.
- Tabelas, formulários e estados de validação.
- Visualização de materiais, portfólio e linha do tempo.
- Modais, mensagens, estados vazios e responsividade.

## Critérios de aceite visual
- Layout utilizável em 360 px, 768 px, 1024 px e desktop amplo.
- Nenhuma rolagem horizontal global em telas pequenas.
- Foco de teclado sempre perceptível.
- Contraste de texto e controles conforme WCAG 2.2 AA, exceto conteúdo editorial de terceiros que deve ser sinalizado.
- Nenhum estado comunicado somente por cor.
- Tema claro e escuro sem texto ilegível ou componentes inconsistentes.
- Capturas de tela antes/depois nas áreas alteradas.
- Testes existentes permanecem verdes e testes de navegador cobrem os fluxos modificados.

## Limites
Não alterar o contrato mathlab.material/2 apenas para fins visuais. Não misturar mudanças de identidade com refatorações sem relação. Não publicar ou expor conteúdo interno de autoria docente como parte do redesign.
