# Capy Build add-on registry

Every directory here is one add-on. Capy Build reads `capy-addon.json` from each folder and lists it under **Add-ons**.

```json
{
  "name": "Ship it",
  "version": "1.2.0",
  "kind": "playbook",
  "description": "One sentence a builder can act on.",
  "tags": ["git", "ci"],
  "files": ["playbook.md"],
  "install": {
    "steps": [{ "kind": "write", "from": "playbook.md", "to": "playbooks/ship-it.md" }],
    "env": ["OPTIONAL_VARIABLE_NAMES_ONLY"],
    "requires": ["git"]
  }
}
```

- `kind` is one of `tool`, `mcp`, `playbook`, `automation`, `ui`.
- `install.steps` describes what happens on install: `write` copies a packaged file into the workspace, `command` shows the command a builder runs, `note` is context.
- `install.env` lists environment variable **names** the add-on reads. Never put values in a manifest.
- `ui` only applies to `kind: "ui"`: `theme`, `palettes` (command palette entries), and `panels` (declarative widgets). UI add-ons never run code inside the client.
