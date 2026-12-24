# @usedix/rut

Parsea, valida y formatea **RUTs** chilenos. Un core sin dependencias y un subpath por librería de schemas (Standard Schema, Valibot, Zod, Joi), así que solo cargas la integración que importas.

[Read in English](./README.md)

- **Estricto**: solo acepta RUTs bien escritos y siempre comprueba el dígito verificador.
- **Tipado**: `CanonicalRut` es un tipo con marca (branded), y cada error trae un código legible por máquina.
- **Privado**: los errores nunca contienen el valor enviado.
- **Liviano**: el core pesa menos de 1,1 kB minificado y comprimido con gzip, y no tiene efectos secundarios.

## Instalación

```sh
# npm
npm install @usedix/rut

# yarn
yarn add @usedix/rut

# pnpm
pnpm add @usedix/rut
```

El paquete es solo ESM y requiere Node.js 20 o superior (o cualquier bundler moderno). Las librerías de schemas son peer dependencies opcionales: instala solo las que uses (`valibot` `^1`, `zod` `^4`, `joi` `^18`), por ejemplo `npm install zod`, `yarn add zod` o `pnpm add zod`.

## Uso rápido

```ts
import { formatRut, parseRut } from "@usedix/rut";

const result = parseRut(" 12.345.678-5 ");
if (result.success) {
  result.value.canonical; // "123456785": guarda y compara esta forma
  formatRut(result.value.canonical); // "12.345.678-5": muestra esta forma
} else {
  result.issue.code; // p. ej. "invalid_verifier"
}
```

En el schema de un formulario o una API, usa `canonicalRutSchema` desde el subpath de tu librería: valida y entrega el RUT canónico.

```ts
import * as z from "zod";
import { canonicalRutSchema } from "@usedix/rut/zod";

const Signup = z.object({ rut: canonicalRutSchema() });
Signup.parse({ rut: "12.345.678-5" }); // { rut: "123456785" }
```

## Términos

La API usa estos términos en inglés:

- **RUT**: el identificador nacional chileno, un cuerpo seguido de un dígito verificador.
- **Cuerpo** (_Body_): la parte numérica, de 1 a 8 dígitos, sin separadores ni ceros a la izquierda.
- **Dígito verificador** (_Verifier digit_): el `0`–`9` o `K` final, calculado desde el cuerpo con módulo 11.
- **RUT canónico** (_Canonical RUT_): cuerpo y dígito verificador sin puntos, guion ni espacios, en mayúscula: `123456785`. La única forma para guardar y comparar.
- **RUT para mostrar** (_Display RUT_): con puntos de miles y guion: `12.345.678-5`.
- **Persona natural** (_Natural person_) y **persona jurídica** (_Legal entity_): los dos tipos de titular de un RUT, un ser humano o una organización.
- **Tipo inferido** (_Inferred kind_): una suposición no oficial del tipo de titular a partir del cuerpo (ver [Experimental](#experimental-usedixrutexperimental)).

## Qué cuenta como un RUT válido

Un RUT es estructuralmente válido si tiene un formato reconocido, un cuerpo distinto de cero de 1 a 8 dígitos después de quitar los ceros a la izquierda y un dígito verificador que coincide con el cuerpo. Para confirmar que fue asignado a un titular, consulta una fuente autorizada.

`1-9` es estructuralmente válido y su RUT canónico es `19`. Si tu aplicación exige un cuerpo mínimo, pasa `minBody` a las funciones de validación o a los adaptadores de schemas. Por ejemplo, `canonicalRutSchema({ minBody: 1_000_000 })` rechaza `1-9`, `00000001-9` y `999.999-K`, y acepta `1.000.000-9`. El mínimo es inclusivo y se aplica después de quitar los ceros a la izquierda. Su valor por defecto es `1` y debe ser un entero entre `1` y `99_999_999`. Una configuración inválida lanza un `RangeError` al llamar a una función de validación o al crear un schema. Para generar datos de prueba dentro del mismo rango, pasa ese mínimo como `min` a `generateRut`.

Todas las funciones y schemas del paquete aplican las mismas reglas:

| Input                          | Resultado                                                                     |
| ------------------------------ | ----------------------------------------------------------------------------- |
| `123456785`                    | válido (compacto)                                                             |
| `12345678-5`                   | válido (solo guion)                                                           |
| `12.345.678-5`                 | válido (puntos y guion)                                                       |
| `" 12.345.678-5 "`             | válido: se quitan los espacios alrededor                                      |
| `1000005-k`                    | válido: `k` se lee como `K`                                                   |
| `01.000.013-0`                 | válido: se quitan los ceros a la izquierda, cuerpo `1000013`                  |
| `12.345.6785`, `1234.5678-5`   | `invalid_format`: los puntos exigen guion y grupos de tres                    |
| `12 345 678-5`, `12_345_678-5` | `invalid_format`                                                              |
| `0-0`, `123456789-2`           | `invalid_body`: el cuerpo debe tener de 1 a 8 dígitos y no ser cero           |
| `12.345.678-4`                 | `invalid_verifier`                                                            |
| `12345678`                     | `invalid_verifier`: el último carácter siempre se lee como dígito verificador |
| `12345678` (un número), `null` | `invalid_type`: solo se aceptan strings                                       |

Los cuerpos de un solo dígito repetido, como `11.111.111-1`, son válidos matemáticamente y se aceptan por defecto. Pasa `rejectRepeatedDigits: true` para rechazarlos como regla de negocio, con el código `repeated_digits`. Todas las funciones, schemas y `generateRut` aceptan esta opción, salvo `computeVerifierDigit`, que trabaja solo con un cuerpo.

### Códigos de error

| Código             | Significado                                                        |
| ------------------ | ------------------------------------------------------------------ |
| `invalid_type`     | El valor no es un string.                                          |
| `invalid_format`   | El string no tiene una forma de RUT reconocida.                    |
| `invalid_body`     | El cuerpo está fuera del rango permitido, incluido `minBody`.      |
| `invalid_verifier` | El dígito verificador no corresponde al cuerpo.                    |
| `repeated_digits`  | El cuerpo repite un solo dígito (solo con `rejectRepeatedDigits`). |

Traduce los códigos a tus propios mensajes; los mensajes por defecto están en inglés y nunca incluyen el valor enviado.

## API del core: `@usedix/rut`

### `parseRut(input, options?)`

Devuelve `{ success: true, value: { body, verifier, canonical } }` para valores válidos o `{ success: false, issue: { code, message } }` para valores inválidos.

```ts
parseRut("12.345.678-5"); // { success: true, value: { body: "12345678", verifier: "5", canonical: "123456785" } }
parseRut("12345678-4"); // { success: false, issue: { code: "invalid_verifier", message: "Invalid RUT: the verifier digit does not match." } }
```

### `isValidRut(input, options?)`

Devuelve `true` si `input` es estructuralmente válido y cumple las opciones indicadas.

### `toCanonicalRut(input, options?)`

Devuelve el RUT canónico, con tipo `CanonicalRut`. Lanza `RutError` si el input es inválido.

```ts
toCanonicalRut("01.000.013-0"); // "10000130"
```

### `formatRut(input, options?)`

Devuelve el RUT para mostrar. Por defecto el cuerpo lleva puntos de miles; con `dots: false` va sin puntos. Lanza `RutError` si el input es inválido.

```ts
formatRut("123456785"); // "12.345.678-5"
formatRut("123456785", { dots: false }); // "12345678-5"
```

### `computeVerifierDigit(body)`

Devuelve el dígito verificador de un cuerpo dado como string de dígitos. En otro caso lanza `RutError` con `invalid_type` o `invalid_body`.

```ts
computeVerifierDigit("1000005"); // "K"
```

### `RutError`

Lo lanzan `toCanonicalRut`, `formatRut` y `computeVerifierDigit` (y el experimental `inferRutKind`). Tiene `name: "RutError"`, el `code` del error y el mensaje por defecto, nunca el valor enviado.

```ts
try {
  toCanonicalRut(input);
} catch (error) {
  if (error instanceof RutError) error.code; // p. ej. "invalid_format"
}
```

### Tipos

`CanonicalRut`, `VerifierDigit`, `ParsedRut`, `ParseRutResult` (`ParseRutSuccess | ParseRutFailure`), `RutIssue`, `RutIssueCode`, `RutOptions` y `FormatRutOptions`.

## Adapters para librerías de schemas

Cada subpath exporta dos schemas que delegan en el core:

- `rutSchema(options?)` valida y entrega el valor tal como llegó.
- `canonicalRutSchema(options?)` valida y entrega el RUT canónico, con tipo `CanonicalRut`. Úsalo para todo lo que guardes.

Los dos aceptan `rejectRepeatedDigits` y un `message` que reemplaza el texto por defecto. Cada error expone el código del core.

### `@usedix/rut/standard-schema`

Un [Standard Schema](https://standardschema.dev) v1 para cualquier consumidor que lo soporte (librerías de formularios, routers, tRPC). No necesita ninguna librería de schemas.

```ts
import { canonicalRutSchema } from "@usedix/rut/standard-schema";

const schema = canonicalRutSchema({ message: "RUT inválido" });
schema["~standard"].validate("12.345.678-5"); // { value: "123456785" }
schema["~standard"].validate("1"); // { issues: [{ code: "invalid_format", message: "RUT inválido" }] }
```

`message` es un string. Tipos exportados: `RutStandardSchema`, `RutStandardResult`, `RutStandardIssue` y `RutSchemaOptions`.

### `@usedix/rut/valibot`

Schemas de Valibot para `v.object`, `v.pipe` y todos los métodos de Valibot. Usan solo los tipos de Valibot, así que este subpath nunca carga `valibot` en tiempo de ejecución.

```ts
import * as v from "valibot";
import { canonicalRutSchema } from "@usedix/rut/valibot";

const Signup = v.object({ rut: canonicalRutSchema() });
v.parse(Signup, { rut: "12.345.678-5" }); // { rut: "123456785" }

const result = v.safeParse(Signup, { rut: "12345678-4" });
result.issues?.[0].code; // "invalid_verifier"
```

`message` es un string o una función del issue, como cualquier mensaje de Valibot; si falta, usa el `message` de la configuración del parse y después el mensaje del core. Tipos exportados: `RutValibotSchema`, `RutValibotIssue` y `RutValibotOptions`.

### `@usedix/rut/zod`

Schemas de Zod 4 para `z.object`, `.optional()`, `.refine()` y el resto de Zod. Este subpath importa `zod`.

```ts
import * as z from "zod";
import { canonicalRutSchema, isRutZodIssue } from "@usedix/rut/zod";

const Signup = z.object({ rut: canonicalRutSchema({ message: ({ code }) => t(`rut.${code}`) }) });

const result = Signup.safeParse({ rut: "12345678-4" });
const issue = result.error?.issues[0];
if (issue && isRutZodIssue(issue)) issue.params.code; // "invalid_verifier", con tipo RutIssueCode
```

Cada falla es un issue `custom` con `params: { type: "rut", code }`, donde `code` es el código del core; `isRutZodIssue` lo tipa. `message` es un string o una función de `{ code }`, y reemplaza los error maps y locales de Zod. `z.toJSONSchema` no puede representar estos schemas (un tipo custom con transform): pásale `unrepresentable: "any"` o un `override`. Tipos exportados: `RutZodSchema`, `RutZodIssue` y `RutZodOptions`.

### `@usedix/rut/joi`

Schemas de Joi 18 para `Joi.object` y el resto de Joi. Este subpath importa `joi`.

```ts
import Joi from "joi";
import { canonicalRutSchema } from "@usedix/rut/joi";

const Signup = Joi.object({
  rut: canonicalRutSchema()
    .required()
    .messages({ "rut.invalid_verifier": "Dígito verificador incorrecto" }),
});

Signup.validate({ rut: "12.345.678-5" }); // { value: { rut: "123456785" } }
Signup.validate({ rut: "12345678-4" }).error?.details[0]; // type "rut.invalid_verifier", context.code "invalid_verifier"
```

El `type` de cada error es `rut.<code>` y su `context.code` es el código del core. `message` es un string que reemplaza todos los mensajes; cambia un solo código con `.messages()` de Joi. Como cualquier schema de Joi, es opcional salvo que lo marques con `.required()`. `canonicalRutSchema` entrega el RUT canónico incluso con `convert: false` de Joi, pero un valor de `.default()` sale tal como lo diste. Tipos exportados: `RutJoiSchema` y `RutJoiOptions`.

## Datos de prueba: `@usedix/rut/generate`

### `generateRut(options?)`

Devuelve un RUT canónico válido al azar, con el cuerpo entre `min` y `max` (por defecto de 1 a 99.999.999), sorteado de forma uniforme. Es para tests y datos de seed; no pretende ser impredecible.

```ts
import { generateRut } from "@usedix/rut/generate";

generateRut({ min: 1_000_000, max: 25_000_000 }); // p. ej. "147258364"
generateRut({ random: seededRandom }); // reproducible, con cualquier fuente de números en [0, 1); por defecto Math.random
generateRut({ rejectRepeatedDigits: true }); // nunca un cuerpo como 11111111
```

Lanza un `RangeError` si el rango no son enteros con `1 <= min <= max <= 99_999_999`, si el rango no tiene ningún cuerpo permitido, o si `random` devuelve un valor fuera de [0, 1). Tipo exportado: `GenerateRutOptions`.

## Experimental: `@usedix/rut/experimental`

> **No oficial y fuera de semver.** Ninguna autoridad (SII ni Registro Civil) publica una regla que distinga el RUT de una persona natural del de una persona jurídica. Todo lo de este subpath puede cambiar o desaparecer en una versión minor. Nunca bases decisiones legales o de cumplimiento en esto.

### `inferRutKind(input, options?)`

Adivina solo por el tamaño del cuerpo: `"legal-entity"` (persona jurídica) desde `LEGAL_ENTITY_BODY_THRESHOLD` (50.000.000), `"natural-person"` (persona natural) bajo ese valor. Lanza `RutError` si el input es inválido.

```ts
import { inferRutKind } from "@usedix/rut/experimental";

inferRutKind("12.345.678-5"); // "natural-person"
inferRutKind("76.086.428-5"); // "legal-entity"
```

### `LEGAL_ENTITY_BODY_THRESHOLD`

El cuerpo desde el cual `inferRutKind` adivina una persona jurídica: `50_000_000`. Tipo exportado: `InferredRutKind`.

## Privacidad

Los errores nunca contienen el valor enviado, así que este paquete no filtra un RUT a los logs ni a los trackers de errores. Dos librerías de schemas agregan el valor por su cuenta; registra el mensaje, el código y el path del issue en su lugar:

- **Valibot** pone el objeto y el valor del campo en los items del path de los issues dentro de `v.object`. Registra `v.getDotPath(issue)`, no `issue.path`.
- **Joi** guarda todo el input validado en el error (`_original`, también en lo que rechaza `validateAsync`) y lo imprime en `error.annotate()`. Registra `error.details`, no el error.

## Tamaño del bundle

Cada subpath tiene un presupuesto, minificado y con gzip, que el CI hace cumplir con [size-limit](https://github.com/ai/size-limit). Los presupuestos de Zod y Joi cubren solo el adapter, porque la librería ya la incluyes tú.

| Subpath                       | Presupuesto |
| ----------------------------- | ----------- |
| `@usedix/rut`                 | 1.1 kB      |
| `@usedix/rut/standard-schema` | 1.05 kB     |
| `@usedix/rut/valibot`         | 1.25 kB     |
| `@usedix/rut/zod`             | 1.25 kB     |
| `@usedix/rut/joi`             | 1.25 kB     |
| `@usedix/rut/generate`        | 1 kB        |
| `@usedix/rut/experimental`    | 1 kB        |

Importar `@usedix/rut` nunca carga Valibot, Zod, Joi, el generador ni las funciones experimentales.

## Skill para agentes

El paquete incluye una [Agent Skill](https://agentskills.io) en `node_modules/@usedix/rut/skills/usedix-rut`. Orienta a los agentes de código a usar `parseRut` y `canonicalRutSchema` en vez de regex escritas a mano.

El [CLI `skills`](https://github.com/vercel-labs/skills) la enlaza desde `node_modules` en las carpetas de skills de tus agentes, así se mantiene al día con la versión instalada. Vuelve a correr `sync` cuando actualices `@usedix/rut`:

```sh
npm install -D skills && npx skills sync      # npm
pnpm add -D skills && pnpm exec skills sync   # pnpm
yarn add -D skills && yarn skills sync        # Yarn
```

Para instalarla desde GitHub, sin el paquete (sigue `main`, no tu versión instalada):

```sh
npx skills add usedix-dev/usedix-packages --skill usedix-rut
```

O enlázala a mano. Las rutas suponen una carpeta `node_modules` en la raíz del proyecto (npm, pnpm, o Yarn con `nodeLinker: node-modules`):

```sh
# Claude Code
mkdir -p .claude/skills && ln -s ../../node_modules/@usedix/rut/skills/usedix-rut .claude/skills/usedix-rut

# Agentes que leen skills desde .agents/skills
mkdir -p .agents/skills && ln -s ../../node_modules/@usedix/rut/skills/usedix-rut .agents/skills/usedix-rut
```

Si tu agente no tiene carpeta de skills, agrega una línea a tu `AGENTS.md` o `CLAUDE.md`:

```md
When code validates, stores or formats a Chilean RUT, or adds a RUT field to a schema, read node_modules/@usedix/rut/skills/usedix-rut/SKILL.md first.
```

## Licencia

MIT
