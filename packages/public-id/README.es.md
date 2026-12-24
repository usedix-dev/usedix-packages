# @usedix/public-id

Genera, valida y tipa **IDs públicos** con prefijo, como `usr_2Vh8kQm4TzXa`. Un core sin dependencias y un subpath por librería de schemas (Standard Schema, Valibot, Zod), así que solo cargas la integración que importas.

[Read in English](./README.md)

- **Tuyo**: tú declaras los prefijos; el paquete no trae ninguno.
- **Tipado**: cada ID es un tipo template literal (`usr_${string}`), y cada error trae un código legible por máquina.
- **Sin sesgo**: unos 70 bits aleatorios por ID desde `crypto.getRandomValues`, con todos los caracteres igual de probables.
- **Liviano**: el core pesa menos de 1,1 kB minificado y comprimido con gzip, y no tiene efectos secundarios.

Úsalo cuando tus claves primarias no deban salir de la base de datos: un UUIDv7, por ejemplo, contiene su fecha de creación, y un número correlativo revela cuántos registros tienes.

## Instalación

```sh
# npm
npm install @usedix/public-id

# yarn
yarn add @usedix/public-id

# pnpm
pnpm add @usedix/public-id
```

El paquete es solo ESM y requiere Node.js 20 o superior, o cualquier navegador o bundler moderno. Las librerías de schemas son peer dependencies opcionales: instala solo las que uses (`valibot` `^1`, `zod` `^4`), por ejemplo `npm install zod`, `yarn add zod` o `pnpm add zod`.

## Uso rápido

Declara tu registro una sola vez:

```ts
// public-ids.ts
import { definePublicIds, type PublicId } from "@usedix/public-id";

export const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });

export type UserId = PublicId<typeof publicIds, "user">; // `usr_${string}`
export type AnyId = PublicId<typeof publicIds>; // `usr_${string}` | `wsp_${string}`
```

Y úsalo en todas partes:

```ts
import { publicIds } from "./public-ids.js";

publicIds.generate("user"); // p. ej. "usr_2Vh8kQm4TzXa"

const result = publicIds.parse(input, "user");
if (result.success) {
  result.value.id; // con tipo `usr_${string}`
} else {
  result.issue.code; // p. ej. "unexpected_prefix"
}
```

En el schema de un formulario o una API, usa `publicIdSchema` desde el subpath de tu librería:

```ts
import * as z from "zod";
import { publicIdSchema } from "@usedix/public-id/zod";

import { publicIds } from "./public-ids.js";

const Params = z.object({ userId: publicIdSchema(publicIds, "user") });
Params.parse({ userId: "usr_2Vh8kQm4TzXa" }); // { userId: "usr_2Vh8kQm4TzXa" }
```

### Dónde poner el registro

Ten un solo registro por proyecto, en un módulo que todos puedan importar: un archivo como `src/public-ids.ts`, o un paquete compartido en un monorepo. No importes ahí tu cliente de base de datos ni otro código exclusivo del servidor, para que el navegador pueda validar IDs con el mismo módulo.

## Términos

La API usa estos términos en inglés:

- **ID público** (_Public ID_): un identificador pensado para verse fuera de la aplicación, en lugar de la clave primaria interna: un prefijo, un guion bajo y una parte aleatoria.
- **Tipo de recurso** (_Resource type_): una clase de cosa que tiene IDs públicos, con el nombre que usa tu código: `user`, `workspace`.
- **Prefijo** (_Prefix_): la parte que indica el tipo de recurso: `usr`.
- **Parte aleatoria** (_Random part_): los 12 caracteres aleatorios después del guion bajo: `2Vh8kQm4TzXa`.

## Formato

- Un prefijo tiene de 1 a 8 letras minúsculas o dígitos ASCII y empieza con una letra. Cada uno pertenece a un solo tipo de recurso.
- La parte aleatoria siempre tiene 12 caracteres de `123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz`: dígitos y letras sin `0`, `I`, `O` ni `l`, que se confunden con facilidad.
- Los IDs **distinguen mayúsculas de minúsculas**, y la validación nunca recorta ni cambia el input.

Con `{ user: "usr", workspace: "wsp" }`, al pedir un `user`:

| Input                          | Resultado                                                        |
| ------------------------------ | ---------------------------------------------------------------- |
| `usr_2Vh8kQm4TzXa`             | válido                                                           |
| `wsp_2Vh8kQm4TzXa`             | `unexpected_prefix`: válido solo cuando se acepta cualquier tipo |
| `ord_2Vh8kQm4TzXa`             | `unexpected_prefix`: el prefijo no está registrado               |
| `usr_2Vh8`, `USR_2Vh8kQm4TzXa` | `invalid_format`                                                 |
| `" usr_2Vh8kQm4TzXa"`          | `invalid_format`: no se quitan los espacios                      |
| `42`, `null`                   | `invalid_type`: solo se aceptan strings                          |

### Códigos de error

| Código              | Significado                                                                          |
| ------------------- | ------------------------------------------------------------------------------------ |
| `invalid_type`      | El valor no es un string.                                                            |
| `invalid_format`    | El string no tiene la forma de un ID público.                                        |
| `unexpected_prefix` | Bien formado, pero el prefijo no está registrado o pertenece a otro tipo de recurso. |

Traduce los códigos a tus propios mensajes; los mensajes por defecto están en inglés. Los errores nunca contienen el valor enviado.

## Qué no protege un ID público

Un ID público oculta tu clave interna. **No es autorización ni es un secreto**:

- **Comprueba el acceso en cada request.** Los IDs son difíciles de adivinar, pero terminan en URLs, logs, capturas de pantalla y enlaces compartidos. Quien tenga uno igual debe estar autorizado a ver el registro.
- **No lo uses como credencial.** Los tokens de sesión, las API keys y los enlaces de invitación o para restablecer una contraseña necesitan un secreto dedicado.
- **El prefijo es público.** Cualquiera que vea un ID sabe su tipo de recurso.

### Cómo guardarlos

- Pon una **restricción de unicidad** en la columna. Las colisiones son muy improbables (cerca de una posibilidad en un millón después de 54 millones de IDs de un mismo tipo de recurso), no imposibles: si ocurre una, genera otro ID y reintenta.
- Usa una **collation que distinga mayúsculas**. MySQL y SQL Server suelen traer por defecto una que no lo hace, y trataría como iguales a IDs distintos.
- **Mantén estable el prefijo** una vez que existan IDs que lo usan: cambiarlo invalida todos los IDs guardados y los enlaces compartidos.

## API del core: `@usedix/public-id`

### `definePublicIds(prefixes)`

Crea el registro a partir del prefijo de cada tipo de recurso. Lanza un `RangeError` que enumera todos los prefijos inválidos o duplicados. Las funciones del registro se pueden separar de él: `const { generate } = publicIds`.

```ts
definePublicIds({ user: "USR", order: "ord", organization: "ord" });
// RangeError: definePublicIds: invalid prefixes.
// - "user": a prefix must be 1 to 8 lowercase letters or digits, starting with a letter
// - "order", "organization": share the prefix "ord"
```

`generate`, `is` y `parse` lanzan un `RangeError` si reciben un tipo de recurso que no está registrado: eso es un bug del código, no un input inválido.

### `publicIds.generate(type)`

Devuelve un ID público nuevo de ese tipo de recurso, desde el `crypto.getRandomValues` de la plataforma.

### `publicIds.is(value, type?)`

Un type guard: si `value` es un ID público de `type`, o de cualquier tipo registrado si lo omites. En un método de array, envuélvelo, porque `filter` también pasa el índice: `values.filter((value) => publicIds.is(value))`.

### `publicIds.parse(value, type?)`

Nunca lanza por un input inválido. Devuelve `{ success: true, value: { id, type } }` o `{ success: false, issue: { code, message } }`. Sin `type` acepta cualquier tipo registrado y te dice cuál encontró:

```ts
const result = publicIds.parse("wsp_2Vh8kQm4TzXa");
if (result.success && result.value.type === "workspace") {
  result.value.id; // acotado a `wsp_${string}`
}
```

### `publicIds.types` y `publicIds.prefixes`

Los tipos de recurso registrados, `["user", "workspace"]`, y el prefijo de cada uno, `{ user: "usr", workspace: "wsp" }`. Ambos están congelados.

### Tipos

- `PublicId<typeof publicIds, "user">` es `` `usr_${string}` ``; sin el segundo argumento, la unión de todos los tipos de recurso. Es un template literal, no un tipo con marca (branded), así que los IDs calzan con columnas y fixtures tipadas igual. Solo comprueba el prefijo (`usr_x` es asignable): valida en runtime los strings que no controlas.
- `ResourceType<typeof publicIds>` es `"user" | "workspace"`.
- También se exportan `PublicIds`, `PublicIdPrefixes`, `PublicIdRegistry`, `ParsedPublicId`, `ParsePublicIdResult` (`ParsePublicIdSuccess | ParsePublicIdFailure`), `PublicIdIssue` y `PublicIdIssueCode`.

## Adapters de schemas

Cada subpath exporta `publicIdSchema`, que delega en tu registro y deja el valor sin cambios:

```ts
publicIdSchema(publicIds, "user"); // un tipo de recurso
publicIdSchema(publicIds); // cualquier tipo registrado
publicIdSchema(publicIds, "user", { message: "ID de usuario inválido" });
publicIdSchema(publicIds, { message: "ID inválido" });
```

`message` reemplaza el texto por defecto, y cada issue expone el código del core. Un tipo de recurso que no está registrado lanza un `RangeError` al crear el schema.

### `@usedix/public-id/standard-schema`

Un [Standard Schema](https://standardschema.dev) v1 para cualquier consumidor que lo soporte (librerías de formularios, routers, tRPC). No necesita ninguna librería de schemas.

```ts
import { publicIdSchema } from "@usedix/public-id/standard-schema";

const schema = publicIdSchema(publicIds, "user");
schema["~standard"].validate("usr_2Vh8kQm4TzXa"); // { value: "usr_2Vh8kQm4TzXa" }
schema["~standard"].validate("wsp_2Vh8kQm4TzXa"); // { issues: [{ code: "unexpected_prefix", message: "Invalid public ID: unexpected prefix." }] }
```

`message` es un string. Tipos exportados: `PublicIdStandardSchema`, `PublicIdStandardResult`, `PublicIdStandardIssue` y `PublicIdSchemaOptions`.

### `@usedix/public-id/valibot`

Schemas de Valibot para `v.object`, `v.pipe` y todos los métodos de Valibot. Solo usan los tipos de Valibot, así que este subpath nunca carga `valibot` en runtime.

```ts
import * as v from "valibot";
import { publicIdSchema } from "@usedix/public-id/valibot";

const Params = v.object({ userId: publicIdSchema(publicIds, "user") });
v.parse(Params, { userId: "usr_2Vh8kQm4TzXa" }); // { userId: "usr_2Vh8kQm4TzXa" }

const result = v.safeParse(Params, { userId: "wsp_2Vh8kQm4TzXa" });
result.issues?.[0].code; // "unexpected_prefix"
```

`message` es un string o una función del issue, como cualquier mensaje de Valibot; si falta, usa el `message` de la config del parse y luego el del core. Valibot pone el objeto y el valor del campo en los items del path de los issues dentro de `v.object`: registra `v.getDotPath(issue)`, no `issue.path`. Tipos exportados: `PublicIdValibotSchema`, `PublicIdValibotIssue` y `PublicIdValibotOptions`.

### `@usedix/public-id/zod`

Schemas de Zod 4 para `z.object`, `.optional()`, `.refine()` y el resto de Zod. Este subpath importa `zod`.

```ts
import * as z from "zod";
import { isPublicIdZodIssue, publicIdSchema } from "@usedix/public-id/zod";

const Params = z.object({
  userId: publicIdSchema(publicIds, "user", { message: ({ code }) => t(`publicId.${code}`) }),
});

const result = Params.safeParse({ userId: "wsp_2Vh8kQm4TzXa" });
const issue = result.error?.issues[0];
if (issue && isPublicIdZodIssue(issue)) issue.params.code; // "unexpected_prefix", con tipo PublicIdIssueCode
```

Cada error es un issue `custom` con `params: { type: "public_id", code }`; `isPublicIdZodIssue` lo acota. `message` es un string o una función de `{ code }`, y toma el lugar de los error maps y locales de Zod. `z.toJSONSchema` no puede representar estos schemas (un tipo custom): pasa `unrepresentable: "any"` o un `override`. Tipos exportados: `PublicIdZodSchema`, `PublicIdZodIssue` y `PublicIdZodOptions`.

## Tamaño del bundle

Cada subpath tiene un presupuesto, minificado y con gzip, que el CI hace cumplir con [size-limit](https://github.com/ai/size-limit). Los adapters reciben tu registro, así que sus presupuestos no incluyen el core, y el de Zod no incluye Zod.

| Subpath                             | Presupuesto |
| ----------------------------------- | ----------- |
| `@usedix/public-id`                 | 1.1 kB      |
| `@usedix/public-id/standard-schema` | 450 B       |
| `@usedix/public-id/valibot`         | 700 B       |
| `@usedix/public-id/zod`             | 550 B       |

Importar `@usedix/public-id` nunca carga Valibot ni Zod.

## Skill para agentes

El paquete incluye una [Agent Skill](https://agentskills.io) en `node_modules/@usedix/public-id/skills/usedix-public-id`. Orienta a los agentes de código a usar un solo registro por proyecto en vez de IDs y regex escritos a mano.

El [CLI `skills`](https://github.com/vercel-labs/skills) la enlaza desde `node_modules` en las carpetas de skills de tus agentes, así se mantiene al día con la versión instalada. Vuelve a correr `sync` cuando actualices `@usedix/public-id`:

```sh
npm install -D skills && npx skills sync      # npm
pnpm add -D skills && pnpm exec skills sync   # pnpm
yarn add -D skills && yarn skills sync        # Yarn
```

Para instalarla desde GitHub, sin el paquete (sigue `main`, no tu versión instalada):

```sh
npx skills add usedix-dev/usedix-packages --skill usedix-public-id
```

O enlázala a mano. Las rutas suponen una carpeta `node_modules` en la raíz del proyecto (npm, pnpm, o Yarn con `nodeLinker: node-modules`):

```sh
# Claude Code
mkdir -p .claude/skills && ln -s ../../node_modules/@usedix/public-id/skills/usedix-public-id .claude/skills/usedix-public-id

# Agentes que leen skills desde .agents/skills
mkdir -p .agents/skills && ln -s ../../node_modules/@usedix/public-id/skills/usedix-public-id .agents/skills/usedix-public-id
```

Si tu agente no tiene carpeta de skills, agrega una línea a tu `AGENTS.md` o `CLAUDE.md`:

```md
When code generates, validates or types a public ID, or adds a resource type, read node_modules/@usedix/public-id/skills/usedix-public-id/SKILL.md first.
```

## Licencia

MIT
