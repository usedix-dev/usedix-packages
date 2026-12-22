# Inferred kind is experimental and outside semver

No official source (SII or Registro Civil) publishes a rule that tells a natural person's RUT from a legal entity's; the widely repeated "body ≥ 50,000,000 means legal entity" is an unofficial convention. So `inferRutKind` and its threshold constant live only in `@usedix/rut/experimental`, are marked `@experimental`, and may change or be removed in a minor release. Nothing stable (validators, adapters, the generator) depends on it: adapters have no `kind` option, and `generateRut` takes a body range instead.
