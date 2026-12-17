# Permanent Way JourneyMap Bridge

A client-only NeoForge 1.21.1 mod that draws a line survey exported by
[The Permanent Way](../line.html) as JourneyMap polygon overlays. It can also export Create's
client-side railway graph as sampled track points for the line page's **Import track export** button.

It is a file handoff, not a live connection. The website downloads JSON; this mod reads the JSON
from disk and registers the polygons with JourneyMap. `/pwline export` writes a separate JSON file
that you choose in the browser.

## Requirements

- Minecraft 1.21.1 with NeoForge 21.1.x
- Java 21 to build
- [JourneyMap](https://modrinth.com/mod/journeymap) 6.0.x for 1.21.1 (soft dependency)
- [Create](https://modrinth.com/mod/create) 6.0.x for 1.21.1 (only needed for `/pwline export`)

JourneyMap is optional at runtime. Without it, the mod still loads and registers `/pwline`, but
there is no map to draw on. Create is also optional; without it, the overlay commands still work and
`/pwline export` reports that there is no track graph.

## Use

1. In the line survey, set the world origin, datum Y, dimension and overlay width.
2. Press **Download line.json**. The site validates the file against the same rules as
   `LineDocument` before it lets you download it, so an invalid alignment cannot silently
   produce a broken export.
3. Save it as `.minecraft/config/permanent-way/line.json` (or use `/pwline load <file>`).
4. Run one of:

| Command | Effect |
| --- | --- |
| `/pwline` or `/pwline reload` | Read `config/permanent-way/line.json` and redraw |
| `/pwline status` | Report whether JourneyMap is ready and what is loaded |
| `/pwline clear` | Remove the overlays this mod registered |
| `/pwline load <file>` | Read a specific file, relative to the game directory or absolute |
| `/pwline export` | Write sampled Create track paths to `config/permanent-way/track-export.json` for Import track export |
| `/pwline export <file>` | Write the track export to a specific file |

The line appears in the JourneyMap fullscreen map, minimap and local webmap. The webmap addon
serialises registered polygon overlays at its `/polygons` route, so no separate webmap integration
is needed.

## File format

The site writes format `permanent-way-line`, version `1`. Coordinates are whole blocks. A point is
`[x, z]`, and every polygon uses the document's `datumY`.

```json
{
  "format": "permanent-way-line",
  "version": 1,
  "name": "Ashfield & Moorland survey",
  "dimension": "minecraft:overworld",
  "datumY": 64,
  "scaleMPerBlock": 2,
  "origin": { "x": 0, "z": 0 },
  "overlays": [
    {
      "label": "Ashfield & Moorland survey",
      "kind": "line",
      "points": [[0, 6], [400, 6], [400, 0], [0, 0]],
      "strokeColor": "#9fb383",
      "fillColor": "#9fb383",
      "labelColor": "#e9e5d8",
      "strokeOpacity": 0.9,
      "fillOpacity": 0.18,
      "strokeWidth": 2
    }
  ]
}
```

Validation is deliberately strict, because the file is user-editable:

- `format` and `version` must match.
- `dimension` must be a namespaced id such as `minecraft:overworld`.
- Each overlay needs at least three points and a non-zero area.
- Coordinates must be finite and inside the vanilla world border.
- Colours are `#rrggbb`; opacities are `0..1`; stroke width is `0.25..8`.
- At most 256 overlays and 50,000 points in total.

Unknown fields are ignored. A hand-edited clockwise ring is reversed before drawing, because
JourneyMap treats clockwise rings as holes.

### Track export format

`/pwline export` writes format `permanent-way-track-export`, version `1`:

```json
{
  "format": "permanent-way-track-export",
  "version": 1,
  "name": "World track",
  "dimension": "minecraft:overworld",
  "source": "Create client railway graph",
  "paths": [
    {
      "name": "Track 1",
      "points": [{ "x": 10, "y": 64, "z": -20 }, { "x": 30, "y": 64, "z": -20 }]
    }
  ]
}
```

The website's **Import track export** button accepts this file, turns each consecutive point pair
into a coordinate-defined survey section, and recalculates the map and speed profile. It is still a
file handoff: the command writes a local file and the browser imports it when you choose the file.

The export reads `CreateClient.RAILWAYS` reflectively (falling back to `Create.RAILWAYS` when the
client graph is empty), so Create stays optional at build and load time. It includes only track in
the dimension of the world you are in, de-duplicates Create's two
directional edges, samples straight track with two points and curves at about one block intervals,
and adds a short tangent lead-in to curves so the site can measure the first curved section. No
JourneyMap API or purple-line renderer is involved in this direction of the handoff.

## Limits

- JourneyMap polygons are flat in XZ. The overlay shows the alignment at one datum Y, not the
  elevation profile or the speed colours.
- The overlay is not scoped to a save. Once loaded, it appears in every world of the matching
  dimension until cleared.
- A ribbon around a very tight loop can self-intersect. The export mitres and caps the offset, but
  it cannot guarantee a simple polygon for every possible sketch.
- The mod does not push data to the website, does not read the survey from `localStorage`, and does
  not simulate trains or signalling.
- `/pwline export` reads Create's client graph, not JourneyMap's rendered line. It only includes the
  current dimension, and curve sampling is an approximation of Create's Bézier geometry.

## Build

```bash
cd journeymap-bridge
./gradlew test
./gradlew build
```

The jar is written to `build/libs/`. The build uses the Gradle wrapper (Gradle 9.2.1), Java 21,
NeoForge 21.1.268 and JourneyMap API `2.0.0-1.21.1` from `maven.blamejared.com`.

## Source layout

| Path | Responsibility |
| --- | --- |
| `PermanentWayBridge.java` | Client mod entry point and `/pwline` commands |
| `BridgeState.java` | Optional-applier boundary, file loading and status |
| `overlay/LineDocument.java` | Gson document model and validation; no game imports |
| `overlay/JourneyMapLineApplier.java` | Builds and shows/removes `PolygonOverlay`s |
| `overlay/JourneyMapBridgePlugin.java` | JourneyMap `@JourneyMapPlugin` entry point |
| `export/CreateTrackGraphExporter.java` | Reflective reader for Create's client railway graph |
| `export/TrackExportDocument.java` | Sampled track JSON model and validation; no game imports |

Only the `overlay` package imports JourneyMap, and only `CreateTrackGraphExporter` reflects into
Create, which keeps the mod loadable when either is absent.
