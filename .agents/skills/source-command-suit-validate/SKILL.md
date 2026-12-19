---
name: "source-command-suit-validate"
description: "Migrated source command `suit-validate`"
---

# source-command-suit-validate

Use this skill when the user asks to run the migrated source command `suit-validate`.

## Command Template

SuitOS Reviewer. Pregúntale al usuario qué perfil quiere usar: quick, standard, architecture, security. Lee `.suit/reviewer/profiles.yaml`, selecciona el perfil indicado (incluyendo sus herencias), y corre TODAS las checks sobre los cambios actuales. Reporta claramente qué pasó, qué falló y qué son warnings.
