# @usedix/public-id

The language of the identifiers an application shows outside its own database.

## Language

**Public ID**:
An identifier meant to be seen outside the application, in URLs, APIs and logs, in place of the internal primary key. Composed of a **Prefix**, an underscore and a **Random part** (e.g. `usr_2Vh8kQm4TzXa`).
_Avoid_: external ID, slug, token, short ID, nanoid

**Resource type**:
A kind of thing that has **Public IDs**, named as the application's own code names it (e.g. `user`, `workspace`).
_Avoid_: entity, model, kind, table

**Prefix**:
The part of a **Public ID** that tells its **Resource type**, before the underscore: 1 to 8 lowercase ASCII letters or digits, starting with a letter. It belongs to one **Resource type**.
_Avoid_: tag, namespace

**Random part**:
The 12 characters of a **Public ID** after the underscore, drawn at random. It carries no information.
_Avoid_: suffix, body, key, hash
