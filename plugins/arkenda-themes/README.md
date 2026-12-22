# Arkenda Themes

A `theme` package: data only, no code and no permissions. It is the model for a theme pack.

- `package/arkenda-plugin.json`: the manifest (`kind: "theme"`, no `entry`, `integrity` or `permissions`).
- `package/theme.json`: four app themes and eight editor themes.

| Theme | Character |
|-------|-----------|
| Saltmarsh | Sage and cream, a green accent |
| Terracotta | Warm clay and paper, an orange accent |
| Tidepool | Cool sea-glass greys, a teal accent |
| Orchid Hour | Soft lilac and plum, a violet accent |

Each app theme has `mode: "both"`: `tokens` (light), `darkTokens`, and a Contrast More palette (`contrastTokens`,
`contrastDarkTokens`) that changes only text, borders and the accent. Each also has a light and a dark editor theme
(`saltmarsh-light`, `saltmarsh-dark`…), colours only. Every text colour reaches 4.5:1 on its background, which the check enforces.

See [Theme packages](https://fsegurai.github.io/arkenda-release/) in the plugin guide for the format. Check it with
`bun run ci:check` at the root.
