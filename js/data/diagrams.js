/**
 * diagrams.js — small, hand-drawn SVG figures for the handbook.
 * They are intentionally schematic. Each string is injected inside a
 * <figure class="diagram"> by the renderer.
 */

export const DIAGRAMS = {
  cant: `
<svg viewBox="0 0 720 300" role="img" aria-labelledby="cantTitle">
  <title id="cantTitle">Cross-section of canted track</title>
  <line x1="70" y1="230" x2="650" y2="230" class="d-thin"/>
  <line x1="150" y1="220" x2="570" y2="205" class="d-line"/>
  <line x1="150" y1="220" x2="150" y2="196" class="d-line"/>
  <line x1="570" y1="205" x2="570" y2="181" class="d-line"/>
  <rect x="138" y="190" width="24" height="8" class="d-fill-accent"/>
  <rect x="558" y="175" width="24" height="8" class="d-fill-accent"/>
  <line x1="150" y1="230" x2="150" y2="250" class="d-thin"/>
  <line x1="570" y1="230" x2="570" y2="250" class="d-thin"/>
  <line x1="150" y1="245" x2="570" y2="245" class="d-thin"/>
  <text x="330" y="266" text-anchor="middle">gauge (1 435 mm)</text>
  <line x1="610" y1="205" x2="610" y2="181" class="d-accent"/>
  <text x="620" y="196" class="accent">h</text>
  <line x1="110" y1="205" x2="690" y2="182" class="d-dash d-thin"/>
  <text x="80" y="120" class="big">outer rail raised</text>
  <text x="80" y="140">cant = difference in rail height</text>
  <path d="M 300 100 q 60 -35 120 0" class="d-moss"/>
  <text x="330" y="88">centrifugal force</text>
  <text x="330" y="175">weight component</text>
</svg>`,

  curve: `
<svg viewBox="0 0 720 300" role="img" aria-labelledby="curveTitle">
  <title id="curveTitle">Chord, versine and radius of a curve</title>
  <path d="M 110 230 Q 360 20 610 230" class="d-line"/>
  <line x1="110" y1="230" x2="610" y2="230" class="d-dash d-thin"/>
  <line x1="110" y1="230" x2="360" y2="125" class="d-thin"/>
  <line x1="610" y1="230" x2="360" y2="125" class="d-thin"/>
  <line x1="360" y1="230" x2="360" y2="125" class="d-accent"/>
  <line x1="360" y1="230" x2="360" y2="125" class="d-accent"/>
  <text x="330" y="250">chord</text>
  <text x="368" y="185" class="accent">versine</text>
  <text x="185" y="170">R</text>
  <text x="500" y="170">R</text>
  <circle cx="360" cy="230" r="3" class="d-dot"/>
  <text x="365" y="245">mid-point</text>
  <text x="80" y="40" class="big">R = c² / (8v) + v / 2</text>
  <text x="80" y="58">c = chord, v = versine (mid-ordinate)</text>
</svg>`,

  grade: `
<svg viewBox="0 0 720 300" role="img" aria-labelledby="gradeTitle">
  <title id="gradeTitle">Forces on a train on a gradient</title>
  <path d="M 90 245 L 640 125" class="d-line"/>
  <path d="M 90 245 L 640 245 L 640 125" class="d-thin d-dash"/>
  <rect x="280" y="150" width="110" height="48" transform="rotate(-13 335 174)" class="d-fill"/>
  <line x1="335" y1="190" x2="335" y2="270" class="d-accent"/>
  <text x="345" y="265" class="accent">weight</text>
  <line x1="335" y1="190" x2="300" y2="235" class="d-moss"/>
  <text x="235" y="240">grade component</text>
  <line x1="335" y1="190" x2="365" y2="150" class="d-thin"/>
  <text x="372" y="150">normal force</text>
  <text x="470" y="245">run</text>
  <text x="648" y="190">rise</text>
  <text x="80" y="40" class="big">grade % = rise / run × 100</text>
  <text x="80" y="58">1 % ≈ 20 lbf per short ton ≈ 98 N per tonne</text>
  <text x="80" y="76">1 in 100 = 1 % · 1 in 40 = 2.5 %</text>
</svg>`,

  blocks: `
<svg viewBox="0 0 720 300" role="img" aria-labelledby="blockTitle">
  <title id="blockTitle">Absolute block sections between signals</title>
  <line x1="70" y1="160" x2="660" y2="160" class="d-line"/>
  <line x1="70" y1="190" x2="660" y2="190" class="d-thin"/>
  <line x1="170" y1="150" x2="170" y2="200" class="d-moss"/>
  <line x1="330" y1="150" x2="330" y2="200" class="d-moss"/>
  <line x1="490" y1="150" x2="490" y2="200" class="d-moss"/>
  <line x1="620" y1="150" x2="620" y2="200" class="d-moss"/>
  <rect x="75" y="153" width="90" height="14" class="d-fill"/>
  <rect x="175" y="153" width="150" height="14" class="d-fill-accent"/>
  <rect x="335" y="153" width="150" height="14" class="d-fill"/>
  <rect x="495" y="153" width="120" height="14" class="d-fill-accent"/>
  <text x="105" y="145">block 1</text>
  <text x="205" y="145">block 2 occupied</text>
  <text x="365" y="145">block 3</text>
  <text x="525" y="145">block 4</text>
  <circle cx="170" cy="160" r="5" class="d-dot"/>
  <circle cx="330" cy="160" r="5" class="d-dot"/>
  <circle cx="490" cy="160" r="5" class="d-dot"/>
  <text x="150" y="220">signal</text>
  <text x="310" y="220">signal</text>
  <text x="470" y="220">signal</text>
  <text x="80" y="80" class="big">one train per block</text>
  <text x="80" y="100">A signal may only be cleared when the section ahead is proved clear.</text>
  <text x="80" y="120">The overlap beyond the signal is part of the safety case.</text>
</svg>`,

  locomotive: `
<svg viewBox="0 0 760 300" role="img" aria-labelledby="locoTitle">
  <title id="locoTitle">Principal parts of a steam locomotive</title>
  <rect x="115" y="120" width="300" height="85" class="d-fill"/>
  <rect x="415" y="135" width="210" height="70" class="d-fill-accent"/>
  <rect x="115" y="120" width="70" height="85" class="d-moss"/>
  <rect x="140" y="80" width="26" height="45" class="d-line"/>
  <rect x="176" y="80" width="26" height="45" class="d-line"/>
  <circle cx="195" cy="235" r="34" class="d-line"/>
  <circle cx="300" cy="235" r="34" class="d-line"/>
  <circle cx="405" cy="235" r="34" class="d-line"/>
  <circle cx="500" cy="235" r="26" class="d-line"/>
  <circle cx="570" cy="235" r="26" class="d-line"/>
  <text x="120" y="112" class="big">firebox</text>
  <text x="270" y="112" class="big">boiler</text>
  <text x="450" y="128" class="big">tender</text>
  <text x="250" y="60">chimney / blastpipe draught</text>
  <path d="M 230 80 L 230 45 L 270 45" class="d-thin"/>
  <text x="60" y="285">cylinders drive the coupled wheels; the blastpipe pulls the fire.</text>
  <text x="520" y="285">coal and water follow behind.</text>
</svg>`,
};
