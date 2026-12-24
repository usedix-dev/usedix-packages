// Imports the specifier given as the first argument and prints, as JSON, every
// specifier Node was asked to resolve along the way, even if the import fails.
import { registerHooks } from "node:module";

const resolved = [];
registerHooks({
  resolve(specifier, context, nextResolve) {
    resolved.push(specifier);
    return nextResolve(specifier, context);
  },
});

try {
  await import(process.argv[2]);
} finally {
  process.stdout.write(JSON.stringify(resolved));
}
