# usedix packages

Public packages for working with identifiers and data specific to Chile, starting with the national tax and identity number.

## Language

### RUT

**RUT**:
The Chilean national identifier issued to every natural person and legal entity; for a natural person it is the same number as their identity card. Composed of a **Body** and a **Verifier digit**.
_Avoid_: RUN, DNI chileno, cédula number, tax ID

**Body**:
The numeric part of a **RUT**, before the **Verifier digit**, with no separators or leading zeros.
_Avoid_: digits, number, cuerpo, mantissa

**Verifier digit**:
The single trailing character of a **RUT** (`0`–`9` or `K`), derived from the **Body** by modulo 11.
_Avoid_: DV, check digit, dígito verificador

**Canonical RUT**:
A valid **RUT** written as its **Body** followed directly by its **Verifier digit**, uppercase, with no dots, dash or spaces (e.g. `123456785`). The one form meant for storage and comparison.
_Avoid_: normalized RUT, clean RUT, raw RUT

**Display RUT**:
A valid **RUT** written for people to read, with thousands dots and a dash before the **Verifier digit** (e.g. `12.345.678-5`).
_Avoid_: formatted RUT, pretty RUT

### Holders

**Natural person**:
A human being who holds a **RUT**.
_Avoid_: person, individual, persona natural

**Legal entity**:
A company or other organization that holds a **RUT**.
_Avoid_: company, business, empresa, persona jurídica

**Inferred kind**:
A guess, made from the size of the **Body** alone, of whether a **RUT** belongs to a **Natural person** or a **Legal entity**. Not an official classification: no authority publishes the rule.
_Avoid_: RUT type, holder type
