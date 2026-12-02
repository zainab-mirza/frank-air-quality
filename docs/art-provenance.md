# Art provenance

All art currently in the project is hand-authored SVG written in code. No raster, AI-generated or third-party assets are used.

| Asset | Prompt | Tool | Date | Licence | Location |
|---|---|---|---|---|---|
| Creature renderers: Wisp, Haze, Wraith, Banshee, Leviathan, Dormant (plus faces, auras, silhouettes, shared parts) | Not applicable, hand-authored SVG | Hand-authored in code (React SVG components) | 2026-12-02 | Project-owned, hand-authored; no third-party assets | `src/features/arena/creatureRenderers/` |
| City scene and tier layers | Not applicable, hand-authored SVG | Hand-authored in code | 2026-12-02 | Project-owned, hand-authored; no third-party assets | `src/features/arena/CityScene.jsx`, `CityTierLayers.jsx` |
| Ability / intervention visuals | Not applicable, hand-authored SVG | Hand-authored in code | 2026-12-02 | Project-owned, hand-authored; no third-party assets | `src/features/arena/interventionResponseEffects/`, `src/features/arsenal/` |

Dates are the date this record was written, not necessarily the authoring date of each file.

## Future work

Raster or illustrated replacements can be plugged in through the creature renderer registry (`registry.js`). Each added asset must add a row here with its prompt, tool, date and licence.
