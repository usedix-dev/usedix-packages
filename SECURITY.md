# Security policy

## Reporting a vulnerability

Report it privately through GitHub: [open a private vulnerability report](https://github.com/usedix-dev/usedix-packages/security/advisories/new). Never open a public issue, pull request or discussion for a vulnerability.

Include the affected package and version, what an attacker can do, and the smallest reproduction you have. Don't include anyone's real RUT or other personal data.

You will get an acknowledgement within 7 days. Once a fix is released, the advisory is published with credit to you, unless you prefer otherwise.

## Supported versions

Security fixes go into the latest release of each package: from 1.0.0 on, the latest major version. Releases are published from this repository's CI with npm provenance, so you can check that a version was built from this source (`npm audit signatures`).

## In scope

The published packages under `@usedix`, for example: accepting an invalid RUT as valid, leaking the submitted value through an error or issue, or anything that makes parsing slow enough to block a server. `@usedix/rut/experimental` is unofficial and outside semver, but security reports about it are still welcome.
