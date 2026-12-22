# Arkenda Snippets

A `snippet-pack` package: data only, no code and no permissions. It is the model for a snippet pack.

- `package/arkenda-plugin.json`: the manifest (`kind: "snippet-pack"`).
- `package/snippets.json`: six snippets with dates (`{{date}}`, `{{date+7d}}`, `{{date:dddd D MMMM YYYY}}`), fields to fill
  (`{{field:Name}}`, `{{field:Mood=Calm|Tired}}`) and a final `{{cursor}}`.

| Trigger | Snippet |
|---------|---------|
| `;meeting` | Meeting notes |
| `;1on1` | 1:1 |
| `;weekly` | Weekly review |
| `;journal` | Daily journal |
| `;brief` | Project brief |
| `;decision` | Decision record |

The pack is in English: the snippet format has no per-language texts (a text is one string), so a translated pack would be a second
pack. A pack cannot carry HTML, links with a host or script addresses; the check refuses them.
