# Imbue Lab game data

These files power the Path of Exile 1 Soul Core calculator.

| File | Purpose |
|---|---|
| `gems.min.json` | Raw RePoE gem export |
| `skill-gems.json` | Processed active skill gem records |
| `support-gems.json` | Processed support gem records and eligibility flags |
| `level-requirements.json` | Level 20 skill requirements and level 1 support caps |
| `import-metadata.json` | Source version and import metadata |
| `metadata.json` | Compatibility builder summary |
| `excluded-gems.json` | Excluded skill/support records and reasons |

Compatibility is calculated in the browser from the RePoE allowed/excluded type expressions and additional restrictions. It is data-driven and should be treated as provisional until edge cases are verified in-game.

Probability assumptions: 1/3 detrimental modifier, 2/3 normal support, and equal likelihood among eligible normal supports. Support costs are not probability weights.
