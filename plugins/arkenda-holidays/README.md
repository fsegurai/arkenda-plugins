# Arkenda Holidays

A `theme` package: data only, no code and no permissions, in the same format as
[`arkenda-themes`](../arkenda-themes).

- `package/arkenda-plugin.json`: the manifest (`kind: "theme"`, no `entry`, `integrity` or `permissions`).
- `package/theme.json`: four app themes and eight editor themes.

| Theme | Character |
|-------|-----------|
| Christmas | Snow cream and pine, a cranberry accent; deep pine at night |
| Holy Week | Pale stone, a liturgical purple accent and olive greens |
| Costa Rica Independence Day | The flag's blue as the accent, white surfaces, its red for strings and warnings |
| New Year | Champagne and a gold accent; midnight blue with gold at night |

Each app theme has `mode: "both"`: `tokens` (light), `darkTokens`, and a Contrast More palette (`contrastTokens`,
`contrastDarkTokens`) that changes only text, borders and the accent. Each also has a light and a dark editor theme
(`christmas-light`, `christmas-dark`…), colours only. Every text colour reaches 4.5:1 on its background, which the
check enforces.

A theme is picked by hand in Settings ▸ Appearance: Arkenda does not switch themes by date.

Check it with `bun run ci:check` at the root.
