---
"@usedix/rut": patch
---

Fix `isRutZodIssue` matching issues of other schemas that share a code name, like those of `@usedix/public-id`. The `params` of a RUT Zod issue now include `type: "rut"`.
