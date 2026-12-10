# Content policy

The site teaches real railway engineering and applies it to a Minecraft mod stack. That only works
if the reader can tell what is fact, what is estimate, and what is a modelling choice.

## Non-negotiables

- **No invented numbers.** Dimensions, speeds, pressures, tractive efforts, limits and dates must
  come from a source in `js/data/references.js` or be clearly derived on screen from sourced inputs.
- **No invented mod behaviour.** Create claims must be checked against the Create source for the
  stated Minecraft version. Loconautics claims must be checked against its source/documentation and
  project page for the stated release.
- **No fake precision.** If a value is an approximation, label it as one. Examples: the 85%
  tractive-effort formula, transition-length estimates, friction coefficients, and the Create
  radius proxy.
- **No hidden estimates.** Where a source does not state a value (for example an adhesive weight),
  the UI must mark it `est.` or `estimated` and the note must say why.
- **No uncited history.** Historical examples need a source entry. Do not add colourful details that
  cannot be supported.
- **No "AI voice".** Write like a careful handbook: concrete nouns, short sentences, explicit
  units, and direct warnings.

## Required lesson shape

Every handbook lesson keeps the same structure:

1. Concept / principle
2. Real railway application
3. Historical example
4. Steam locomotive relevance
5. Minecraft / Create / Loconautics implementation
6. Common mistakes
7. Key numbers / worked values
8. Knowledge check
9. Sources

The point is consistency: a reader should never get theory without practice, or Minecraft advice
without the real reason.

## Evaluator wording

Every finding must answer four questions:

- **What is wrong / right?** (detail, with the measured values)
- **Why does it matter?** (engineering consequence)
- **What is the basis?** three readings:
  - historically typical
  - technically possible
  - recommended for this class
- **What should the user do?** (action)

Avoid vague verdicts such as "bad design" without a mechanism. Prefer "this cannot start on the
grade because the required tractive effort exceeds starting effort" over "underpowered".

## Minecraft claims

The site currently targets:

- Minecraft 1.21.1
- NeoForge
- Create 6.0.10
- Sable 2.0.6
- Create Aeronautics 1.3.3
- Create: Loconautics 0.1.4BETA

When these change:

- update `js/data/mods.js` and the version table;
- update affected calculator/planner limits in `js/core/minecraft.js`;
- update the reference notes and access dates;
- keep old claims out of the UI unless they are explicitly marked as historical.

## What not to claim

- That Loconautics simulates full steam thermodynamics, valve gear, cutoff, coal burn rate, or
  realistic water consumption.
- That Create signals provide distant/aspect signalling or full interlocking.
- That Minecraft models cant, transition curves, flange climb or wheel slip.
- That a single block scale can make both prototype train length and prototype main-line curvature
  realistic in Create without compromise.

## Sources

Primary source files:

- `js/data/references.js` — the catalogue and IDs.
- `reference.html` / `js/pages/reference.js` — the rendered source list.

When adding a source, include:

- stable id (`ref-...`)
- title
- publisher
- URL
- access date
- a short note describing what the source is used for

Prefer primary/official material for mod behaviour (source, docs, project page). Use Wikipedia for
well-known historical/engineering background only where it is adequate and the page is the thing
being cited; do not launder uncited claims through it.