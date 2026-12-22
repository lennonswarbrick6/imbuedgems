# Imbue Lab

A Path of Exile 1 Soul Core imbued-support probability calculator.

## Run locally

Serve the repository root with any static web server (for example, VS Code Live Server or `python -m http.server`). Open `index.html`.

The calculator fetches these JSON files at runtime:
- `data/skill-gems.json`
- `data/support-gems.json`
- `data/level-requirements.json`
- `data/import-metadata.json`

Opening `index.html` directly as a `file://` URL may prevent browser JSON fetches; use a local server instead.

## Probability model

The model supplied for Soul Core imbuing is:
- 1/3 chance of a detrimental modifier.
- 2/3 chance of a normal support.
- Normal eligible supports within the selected Core pool are equally likely.
- Detrimental modifiers are not selectable in the UI.

For a selected Core pool with `N` eligible normal supports and `A` selected acceptable supports:

`P(success per attempt) = (2/3) × (A/N)`

Repeated attempts are treated as independent:
`P(at least one success in k attempts) = 1 - (1 - P)^k`

Soul Core pools:
- Might: red / Strength supports
- Finesse: green / Dexterity supports
- Intellect: blue / Intelligence supports
- Instability: red, green and blue supports combined

Support costs are not used.

## Data and compatibility

The current gem import is marked Path of Exile 1 game data version 3.30 and sourced from RePoE. Level restrictions are extracted from RePoE's `gems.min.json`: skill required level at gem level 20 and any explicit maximum supported-skill requirement at support level 1.

Skill/support compatibility is inferred from RePoE `allowed_types` and `excluded_types`, including RPN AND/OR/NOT expressions, minion types, and several weapon/melee restrictions. The catalogue excludes Vaal and Royale skills, unreleased/legacy entries, and placeholder [UNUSED]/[DNT] entries. Awakened, Exceptional, Royale and most Greater supports are excluded; Greater Multiple Projectiles and Greater Volley are retained.

**Important:** this is a data-driven compatibility estimate, not yet a fully hand-verified in-game list. Some bespoke support restrictions or game-specific imbue exclusions may require manual validation. The probability model follows the assumptions above; it does not use support costs or hidden cost weights.

## Sources

- RePoE: https://github.com/repoe-fork/repoe-fork.github.io
- Imbued gem reference: https://www.poewiki.net/wiki/Imbued_gem
- Compatibility data reference: https://github.com/zgeoff/poe-skill-support-reference

Independent community project; not affiliated with Grinding Gear Games.

Entirely vibecoded (if u can even call it that) by ChatGPT 6.3 Astra
Hopefully my sources don't mind me taking their works, if people request i can update this maybe idk. Feel free to use it in any other community tools if you so please, might make more stuff like this in the future.
