# Correção: Formato de `contractVersion` (Problema 3)

## Sintoma

Ao importar um material com `contractVersion: "2.1.0"`, o importador (`js/core.js`)
exibe um aviso não-bloqueante:

```
⚠️ contractVersion "2.1.0" não corresponde ao formato esperado da família 2.x
```

O campo é ignorado e a importação continua normalmente.

## Causa-Raiz

O importador espera o formato curto `"MAJOR.MINOR"` (ex.: `"2.1"`),
não o formato semver completo `"MAJOR.MINOR.PATCH"` (ex.: `"2.1.0"`).

## Correção (lado do dado — sem tocar em arquivos protegidos)

Sempre use `"2.1"` ao criar ou exportar materiais do tipo `mathlab.material/2`:

```json
{
  "tipo": "mathlab.material/2",
  "contractVersion": "2.1",
  ...
}
```

**Formato aceito:**  `"2.1"` ✅  
**Formato com aviso:** `"2.1.0"` ⚠️ (funciona, mas gera warning)

## Onde Corrigir nos Dados de Teste

Se seus arquivos de teste usam `"2.1.0"`, localize e substitua:

```bash
# No repositório, a partir da raiz:
grep -rl '"contractVersion": "2.1.0"' . --include="*.json" \
  | xargs sed -i 's/"contractVersion": "2.1.0"/"contractVersion": "2.1"/g'
```

## Correção Definitiva (requer Etapa futura)

Para tornar o importador tolerante a ambos os formatos, seria necessário
alterar `js/core.js` (arquivo **protegido**). A mudança seria:

```js
// Trecho hipotético no importador:
// Antes:
if (data.contractVersion !== expectedVersion) { ... }

// Depois (tolerante a semver):
const normalizeVer = v => v ? v.split('.').slice(0, 2).join('.') : null;
if (normalizeVer(data.contractVersion) !== normalizeVer(expectedVersion)) { ... }
```

Essa alteração só pode ser feita com **autorização expressa** do mantenedor.
