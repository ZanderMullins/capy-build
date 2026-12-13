# Add-ons

An add-on is a JSON or TypeScript manifest plus whatever files it needs. The host
validates it, shows its install steps, and fires the hooks it declared.

```json
{
  "name": "my-addon",
  "version": "1.0.0",
  "kind": "automation",
  "description": "What it does, in one sentence long enough to be useful.",
  "tags": ["automation"],
  "author": "you",
  "hooks": ["schedule.tick"],
  "permissions": ["automations"],
  "files": [],
  "install": {
    "steps": [
      { "kind": "note", "note": "Explain what the user is about to enable." },
      { "kind": "command", "command": "capy-build automations create ..." }
    ],
    "env": ["GITHUB_TOKEN"],
    "requires": ["reviews"]
  }
}
```

Rules the validator enforces:

- `name` is kebab-case, unique, 2–49 characters.
- `version` is semver.
- `install.steps` only uses `write` (needs `from`/`to`), `command` (needs `command`) or `note`.
- Anything that touches the platform goes through documented API operations — add-ons
  never get a private hook into the client.

UI contributions are optional and declarative:

```json
"ui": {
  "theme": { "id": "sunset", "label": "Sunset riverbank", "tokens": { "accent": "#4f7a3a" } },
  "palettes": [
    { "id": "review", "label": "Review this PR", "action": { "kind": "prompt", "text": "Review #{{number}}" } }
  ]
}
```

Built-ins live in `web/lib/builtin-addons.ts` so they type-check with the runtime;
third-party manifests can be loaded from a URL or a file and installed at runtime.
