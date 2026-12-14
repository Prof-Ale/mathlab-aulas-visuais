# Registro de homologação da integração MRD, Motion Lab e Aulas Visuais

**Data do registro:** 14 de dezembro de 2026
**Responsável:** Alessandro Barbosa dos Santos (Prof. Alê Chocolate)
**Redação:** Claude, a pedido do responsável, a partir do que foi verificado no GitHub nesta data
**Escopo:** integração entre a Biblioteca MRD (privada), o MathLab Motion Lab e o MathLab Aulas Visuais

## 1. Papéis

| Repositório | Papel | Visibilidade |
| --- | --- | --- |
| MathLab Aulas Visuais | Nave mãe: produção autoral de material, apostila, slides e vídeo curto | Público (GitHub Pages) |
| MathLab (plataforma) | Centro de controle: fixação com exercícios | Público |
| MathLab Biblioteca de Referências (MRD) | Catálogo e mapas de conteúdo das obras. Os PDFs ficam no Google Drive | Privado |
| MathLab Motion Lab | Sonda acoplada: animações matemáticas importáveis pelo Aulas Visuais | Público |

A ponte da MRD para o Aulas Visuais é de uma via e controlada pelo professor: a MRD gera o arquivo `mathlab.biblioteca-export/1`, o professor o importa no navegador, e nada da biblioteca é publicado no site. Detalhes em `docs/INTEGRACAO_MRD_MOTION_LAB.md`.

## 2. Evidências verificadas no GitHub em 14/12/2026

| Repositório | Estado da `main` | Integração | Execução de CI |
| --- | --- | --- | --- |
| Aulas Visuais | `38c0d82` | PR 95 (`02eb424`), PR 96 (README com a versão 1.11.0) | `testes-completos` e publicação no Pages concluídos com sucesso |
| Motion Lab | `11560b0` | PR 15 (documentação e fixture), PR 16 (remoção da pendência 7:3 obsoleta) | `MathLab Motion Lab Tests` concluído com sucesso |
| MRD | `bca2446` (v0.4.3) | Exportador e sincronização com o Drive integrados à `main` | `MRD Catalog and Exporter Validation` concluído com sucesso |

Contagens de testes que eu executei nesta data:

- Aulas Visuais: 607 aprovados, 0 falhas, com o pacote em `1.11.0`.
- Motion Lab: 57 aprovados, 0 falhas, depois de `npm ci`.
- MRD: o relatório de conferência informa 48 testes aprovados. Eu não reexecutei a suíte da MRD.

## 3. O que a PR 95 do Aulas Visuais corrigiu

Os três bloqueios da homologação foram cobertos por `tests/homologacao-integracao.test.js`:

1. **Referência MRD nas saídas.** Um projeto Motion com referência MRD gera `references[]` legível. A referência aparece no HTML (`toSlides`) e no PPTX, e a reimportação não duplica.
2. **Escala 7:3 do Motion Lab.** O SVG do adaptador e o runtime Canvas preservam a razão de 7:3 entre os eixos, sem alterar a matemática. No PPTX, o teste garante que a figura é encaixada sem distorcer a proporção da imagem.
3. **Standalone atualizado.** Um teste compara o arquivo commitado com uma nova compilação, para que uma reconstrução durante a suíte não esconda uma versão defasada.

Foi sincronizada também a fixture do Motion com a correção `7364a2c` do Motion Lab.

## 4. Resíduos documentais corrigidos

- README do Aulas Visuais: versão do pacote `1.10.1` corrigida para `1.11.0` (PR 96).
- README de integração do Motion Lab: pendência antiga sobre a escala 7:3 removida (PR 16).

## 5. Limites da evidência

Estes pontos não estão comprovados pelo que consta nos repositórios e não devem ser lidos como comprovados:

1. **CI da MRD não prova o gate do Drive.** A execução de CI do exportador usou `--admin-override`, porque o runner não tem acesso ao Google Drive. Ela comprova a geração estrutural e a validação do export, mas não a sincronização real.
2. **Homologação local do professor.** Os 395 segmentos e o resultado de zero divergências foram informados pelo professor, a partir do ambiente com acesso ao Drive. Não foram reproduzidos por quem redigiu este registro.
3. **Conferência visual das saídas.** A razão 7:3 é medida por teste no SVG e no Canvas. No PowerPoint, o teste cobre a ausência de distorção da imagem. A conferência visual das três saídas (prévia, HTML e PowerPoint) segue sendo do professor.
4. **Pacote da MRD.** A suíte da MRD não foi reexecutada nesta data.

## 6. Veredito

**Homologação técnica aprovada, com as ressalvas da seção 5.** A integração entre os três repositórios está incorporada às `main`, com CI verde e publicação do Aulas Visuais confirmada.

**Condições para encerrar a etapa:**

- [ ] Conferência visual das três saídas do Motion Lab no Aulas Visuais (prévia, HTML e PowerPoint)
- [ ] Execução do gate de sincronização com o Drive em ambiente com acesso, com o resultado anexado a este registro
- [ ] Aceite do responsável

**Aceite do responsável:** pendente (data e assinatura)

Encerrada esta etapa, o próximo passo previsto é o IsoLab.
