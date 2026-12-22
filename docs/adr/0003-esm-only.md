# Publish ESM only

Packages publish ES modules only (target ES2022, `engines.node >=20`), with no CommonJS build. Node 20.19+ and 22.12+ can `require()` ES modules, and a dual build risks the dual-package hazard and doubles what `publint`/`attw` must verify. A CommonJS build can be added later if a consumer genuinely needs it; that addition would be non-breaking.
