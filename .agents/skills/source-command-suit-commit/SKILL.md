---
name: "source-command-suit-commit"
description: "Migrated source command `suit-commit`"
---

# source-command-suit-commit

Use this skill when the user asks to run the migrated source command `suit-commit`.

## Command Template

SuitOS Commit. Primero pregúntale al usuario el tipo (feature|bugfix|docs|refactor|chore) y la descripción del commit. Ejecuta git status y git diff para revisar los cambios. Confirma con el usuario qué archivos incluir. Luego ejecuta git add -A (excluyendo secrets) y git commit -m "{emoji} {tipo}: {desc} (v{X.Y.Z})" desde WSL. El emoji debe corresponder al tipo: feature: ✨, bugfix: 🐛, docs: 📝, refactor: ♻️, chore: 🔧.
