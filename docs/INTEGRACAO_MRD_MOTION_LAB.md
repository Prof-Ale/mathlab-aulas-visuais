# Integração da Biblioteca MRD com MathLab Aulas Visuais

## Arquitetura e governança

A Biblioteca MRD permanece privada. O MathLab Aulas Visuais é um sistema de produção autoral e não recebe acesso direto ao Google Drive nem ao repositório privado.

A ponte é unidirecional e controlada pelo professor:

1. A MRD gera uma exportação compacta `mathlab.biblioteca-export/1`.
2. O professor transfere o arquivo JSON localmente.
3. O Aulas Visuais valida o contrato e a lista de campos permitidos.
4. O professor seleciona uma obra e, opcionalmente, uma seção.
5. O Estúdio Motion Lab pode incluir os metadados selecionados no pedido de autoria.
6. Ao salvar, o material mantém a rastreabilidade em `meta.mrdReferences`.

## Exportação na MRD

No repositório privado `Prof-Ale/MathLab-Biblioteca-Referencias`:

```bash
npm run validate
npm test
npm run export:aulas-visuais
```

O arquivo gerado fica em `exports/aulas-visuais/mathlab-biblioteca-export.json`, diretório ignorado pelo Git. Não publicar esse arquivo nem adicioná-lo ao repositório público.

O contrato contém somente:
- identificadores bibliográficos permanentes da obra;
- título e referência bibliográfica;
- editora e ano de publicação;
- etapa e tipo de material;
- títulos das seções, páginas e tópicos;
- habilidades explicitamente declaradas no mapa;
- bimestre e limites documentais.

Não contém PDFs, texto integral, conteúdo protegido, IDs do Drive, caminhos internos, observações privadas ou credenciais.

## Importação no Aulas Visuais

1. Abra o grupo **Organizar** e acesse **Biblioteca MRD**.
2. Selecione **Importar exportação MRD (.json)** uma única vez e escolha o arquivo produzido pelo exportador privado.
3. Confira a versão, o hash de integridade e os volumes/obras disponíveis.
4. Marque as obras, volumes ou seções desejadas.
5. Utilize os módulos consumidores (**Motion Lab**, **Planejar bimestre**, **Plano por unidades**, **Criar** e **Apresentação**), que consultam o mesmo serviço global sem importação independente.
6. Salve o projeto. As referências selecionadas preservam rastreabilidade em `meta.mrdReferences` e na fila de produção.

A importação ocorre no navegador do professor via `IndexedDB` (com fallback seguro em `localStorage`) e fica armazenada localmente. O Aulas Visuais não envia o arquivo à MRD nem consulta o Drive.

## Validação de fronteira

O módulo `js/mrd.js` (serviço global `MathLabMRD.service`):
- exige `mathlab.biblioteca-export/1`;
- permite somente os campos documentados;
- rejeita propriedades desconhecidas;
- rejeita nomes de campos internos, IDs e URLs do Google Drive;
- valida tipos de páginas, tópicos, habilidades e limites;
- calcula hash SHA-256, verifica integridade local e permite limpeza explícita;
- rejeita conteúdo integral e dados binários.

Documentação detalhada da arquitetura central: [`docs/ETAPA1_MRD_CENTRAL.md`](ETAPA1_MRD_CENTRAL.md).

O limite de importação na interface é 5 MB. Uma exportação que não corresponda ao contrato é rejeitada integralmente.

## Limites epistemológicos

Uma habilidade declarada pela obra é metadado bibliográfico, não uma equivalência curricular validada. O sistema não infere habilidades, não substitui a leitura da obra e não afirma que o material produzido está alinhado apenas porque uma referência foi selecionada.

A correspondência curricular exige conferência do professor e rastreabilidade da fonte. O conteúdo do livro não é reconstruído a partir de títulos ou páginas.

## Política de atualização

Mudanças no contrato devem ser versionadas na MRD e no consumidor. Não acrescentar campos privados ao export. Não alterar `mathlab.material/2` apenas para acomodar a MRD. A rastreabilidade deve permanecer em metadados opcionais e sem quebrar materiais existentes.
