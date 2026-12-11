import { mountChrome } from "../ui/chrome.js";
import { initTabs } from "../ui/tabs.js";
import { escapeHtml, qs, qsa, readoutGrid } from "../ui/dom.js";
import { getCalculatorInputs, setCalculatorInputs, getSettings } from "../core/storage.js";
import {
  equilibriumCantMm,
  cantDeficiencyMm,
  permissibleSpeedKmh,
  minRadiusForSpeedM,
  transitionLengthM,
  arcLengthM,
  chordLengthM,
  degreeOfCurve,
  curveResistancePctFromRadius,
  curveResistanceNPerTonne,
  gradeResistanceNPerTonne,
  verticalCurve,
  brakingDecelMps2,
  stoppingDistanceM,
  requiredBrakeRatioPct,
  headwayTrainsPerHour,
} from "../core/geometry.js";
import {
  CREATE,
  metresToBlocks,
  kmhToBlocksPerSecond,
  createMinRadiusM,
  createCurveCheck,
  createSlopeCheck,
  createSCurveCheck,
  createTopSpeedKmh,
} from "../core/minecraft.js";
import {
  LOCOMOTIVES,
  getLoco,
  tractiveEffortLbf,
  adhesionLimitedTeLbf,
  factorOfAdhesion,
  powerHp,
  powerKW,
  teComparison,
  locoLengthM,
} from "../core/locomotives.js";
import {
  COMPASS_DIRECTIONS,
  fitBend,
  createBendCheck,
  bendRealism,
  suggestBendAngles,
  endpointForBend,
  endpointForRadius,
} from "../core/bend.js";
import { ROUTE_CLASSES } from "../core/evaluate.js";
import { renderBendFigure } from "../ui/bend-figure.js";
import { toast } from "../ui/toast.js";
import { fmt, fmtSigned, lbfToKN, kmhToMph, round } from "../core/units.js";

mountChrome("calculators");

const app = qs("#calculatorsApp");
const settings = getSettings();

/* ------------------------------------------------------------------ */
/* Small form helpers                                                  */
/* ------------------------------------------------------------------ */

function field(key, label, value, opts = {}) {
  const {
    unit = "",
    type = "number",
    step = "any",
    min = "",
    max = "",
    hint = "",
    span = false,
    options = null,
  } = opts;
  const id = `${key}`;
  if (options) {
    return `<div class="field${span ? " field-span-2" : ""}">
      <label for="${id}">${escapeHtml(label)}</label>
      <select class="select" id="${id}" data-key="${key}">
        ${options
          .map(
            (option) =>
              `<option value="${escapeHtml(option.value)}"${
                String(option.value) === String(value) ? " selected" : ""
              }>${escapeHtml(option.label)}</option>`
          )
          .join("")}
      </select>
      ${hint ? `<span class="hint">${escapeHtml(hint)}</span>` : ""}
    </div>`;
  }
  return `<div class="field${span ? " field-span-2" : ""}">
    <label for="${id}">${escapeHtml(label)}</label>
    <div class="input-group">
      <input class="input" id="${id}" data-key="${key}" type="${type}" step="${step}" ${
    min !== "" ? `min="${min}"` : ""
  } ${max !== "" ? `max="${max}"` : ""} value="${escapeHtml(value)}">
      ${unit ? `<span class="unit">${escapeHtml(unit)}</span>` : ""}
    </div>
    ${hint ? `<span class="hint">${escapeHtml(hint)}</span>` : ""}
  </div>`;
}

function readValues(host) {
  const values = {};
  qsa("[data-key]", host).forEach((input) => {
    const key = input.dataset.key;
    if (input.type === "checkbox") values[key] = input.checked;
    else if (input.tagName === "SELECT") values[key] = input.value;
    else {
      const raw = input.value.trim();
      values[key] = raw === "" ? "" : Number(raw);
    }
  });
  return values;
}

function fillValues(host, values) {
  qsa("[data-key]", host).forEach((input) => {
    const key = input.dataset.key;
    if (!(key in values)) return;
    if (input.type === "checkbox") input.checked = Boolean(values[key]);
    else input.value = values[key];
  });
}

function bindTool(toolId, host, defaults, compute) {
  const saved = getCalculatorInputs(toolId);
  fillValues(host, { ...defaults, ...(saved || {}) });
  const result = qs("[data-result]", host);
  const run = () => {
    const values = readValues(host);
    result.innerHTML = compute(values);
    try {
      setCalculatorInputs(toolId, values);
    } catch {
      /* storage may be unavailable */
    }
  };
  host.addEventListener("input", run);
  host.addEventListener("change", run);
  run();
  return run;
}

function working(rows) {
  return `<details class="working">
    <summary>How this was worked</summary>
    <div class="working__body">
      <dl>
        ${rows
          .map(
            ([label, value]) =>
              `<div class="working__row"><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`
          )
          .join("")}
      </dl>
    </div>
  </details>`;
}

/* ------------------------------------------------------------------ */
/* Page shell                                                          */
/* ------------------------------------------------------------------ */

app.innerHTML = `
  <section class="tool-hero">
    <div class="page">
      <p class="eyebrow">The workshop</p>
      <h1>Calculators that show their working</h1>
      <p class="lede">
        Six calculators for the questions that decide a layout: how sharp a curve can be,
        whether a bend fitted through real coordinates works, what a grade costs, how long a train
        takes to stop, what a block scale really means, and how the preserved locomotives compare.
      </p>
      <div class="tool-meta">
        <span>Formulas on screen</span>
        <span>Inputs saved in this browser</span>
        <span>Metric first, imperial where the source is imperial</span>
      </div>
    </div>
  </section>

  <div class="page tool-section" data-tabs>
    <div class="tabs" role="tablist" aria-label="Calculators">
      <button class="tab" data-tab="curve" aria-selected="true">Curves &amp; cant</button>
      <button class="tab" data-tab="bend">Bend studio</button>
      <button class="tab" data-tab="gradient">Gradient &amp; power</button>
      <button class="tab" data-tab="braking">Braking &amp; signals</button>
      <button class="tab" data-tab="scale">Scale &amp; Create</button>
      <button class="tab" data-tab="loco">Locomotive comparison</button>
    </div>

    <!-- Curves ------------------------------------------------------ -->
    <section class="tab-panel" data-panel="curve" id="calc-curve">
      <div class="calc-layout">
        <div class="panel calc-form">
          <div class="panel__head"><h3>Inputs</h3></div>
          <div class="panel__body">
            <div class="form-grid">
              ${field("curve-speed", "Design speed", 70, { unit: "km/h", min: 0 })}
              ${field("curve-radius", "Curve radius", 500, { unit: "m", min: 0 })}
              ${field("curve-cant", "Provided cant", 60, { unit: "mm", min: 0, max: 250 })}
              ${field("curve-def", "Permitted cant deficiency", 75, { unit: "mm", min: 0 })}
              ${field("curve-centres", "Track centres", 1.5, {
                unit: "m",
                min: 1,
                step: 0.01,
                hint: "Effective lateral distance between the running lines. 1.5 m is the usual planning value.",
              })}
              ${field("curve-cantrate", "Cant gradient rate", 30, {
                unit: "mm/s",
                min: 1,
                hint: "Used for the transition length. Lower rates give a longer, gentler spiral.",
              })}
            </div>
            <p class="calc-note" style="margin-top:.8rem">
              Cant is a design choice, not a Create setting. Minecraft has no physical cant;
              the number is here to keep the alignment honest on paper.
            </p>
          </div>
        </div>
        <div class="calc-results" data-result></div>
      </div>
    </section>

    <!-- Bend studio ------------------------------------------------ -->
    <section class="tab-panel" data-panel="bend" id="calc-bend" hidden>
      <div class="calc-layout">
        <div class="panel calc-form">
          <div class="panel__head"><h3>Fit a bend to coordinates</h3></div>
          <div class="panel__body">
            <div class="form-grid">
              ${field("bend-start-x", "Start X", 0, { step: 1 })}
              ${field("bend-start-z", "Start Z", 0, { step: 1 })}
              ${field("bend-end-x", "End X", 20, { step: 1 })}
              ${field("bend-end-z", "End Z", 20, { step: 1 })}
              ${field("bend-heading", "Start heading", 90, {
                unit: "°",
                min: 0,
                max: 359.9,
                step: 0.1,
                hint: "0° north, 90° east. Use the tangent the track is running on as it enters the bend.",
              })}
              ${field("bend-scale", "Block scale", settings.scaleMPerBlock || 2, {
                unit: "m/block",
                min: 0.1,
                step: 0.1,
                hint: "Used to turn the block radius into real metres.",
              })}
              ${field(
                "bend-class",
                "Line class",
                "branch",
                {
                  options: Object.entries(ROUTE_CLASSES).map(([value, meta]) => ({
                    value,
                    label: meta.label,
                  })),
                }
              )}
            </div>
            <div class="bend-compass" role="group" aria-label="Set start heading to a compass point">
              <span class="bend-compass__label">Quick heading</span>
              ${COMPASS_DIRECTIONS.map(
                (direction) =>
                  `<button class="bend-compass__btn" type="button" data-bend-heading="${direction.value}" title="${escapeHtml(
                    direction.label
                  )}">${direction.short}</button>`
              ).join("")}
            </div>
            <p class="calc-note" style="margin-top:.8rem">
              Minecraft: <strong>+X is east</strong> and <strong>+Z is south</strong>. Heading 0° is
              north, 90° east. The start heading is the direction the track is already running when
              the bend begins.
            </p>
          </div>
        </div>
        <div class="calc-results" data-result></div>
      </div>
    </section>

    <!-- Gradient ---------------------------------------------------- -->
    <section class="tab-panel" data-panel="gradient" id="calc-gradient" hidden>
      <div class="calc-layout">
        <div class="panel calc-form">
          <div class="panel__head"><h3>Inputs</h3></div>
          <div class="panel__body">
            <div class="form-grid">
              ${field("grad-mass", "Train mass", 300, { unit: "t", min: 0, hint: "Locomotive plus coaches or wagons." })}
              ${field("grad-grade", "Ruling grade", 2, { unit: "%", step: 0.1, hint: "Use the steepest sustained grade." })}
              ${field("grad-radius", "Worst curve radius", 300, { unit: "m", min: 1, hint: "Used for curve resistance. Set very large for straight track." })}
              ${field("grad-rolling", "Rolling resistance", 25, { unit: "N/t", min: 0, hint: "15–30 N/t is a useful planning range for good track." })}
              ${field(
                "grad-loco",
                "Locomotive",
                "black-five",
                {
                  options: LOCOMOTIVES.map((loco) => ({ value: loco.id, label: `${loco.name} (${loco.whyte})` })),
                }
              )}
              ${field("grad-speed", "Speed for power estimate", 60, { unit: "km/h", min: 1 })}
              ${field("grad-change", "Grade change at a vertical curve", 1, {
                unit: "pp",
                min: 0,
                hint: "Percentage points between two grades.",
              })}
              ${field("grad-comfort", "Vertical comfort limit", 0.4, { unit: "m/s²", min: 0.05, step: 0.05 })}
            </div>
          </div>
        </div>
        <div class="calc-results" data-result></div>
      </div>
    </section>

    <!-- Braking ----------------------------------------------------- -->
    <section class="tab-panel" data-panel="braking" id="calc-braking" hidden>
      <div class="calc-layout">
        <div class="panel calc-form">
          <div class="panel__head"><h3>Inputs</h3></div>
          <div class="panel__body">
            <div class="form-grid">
              ${field("brake-speed", "Design speed", 70, { unit: "km/h", min: 1 })}
              ${field("brake-ratio", "Brake ratio", 75, { unit: "%", min: 1, hint: "Braked weight as a percentage of train weight." })}
              ${field("brake-grade", "Falling grade in direction of travel", 1.5, {
                unit: "%",
                step: 0.1,
                hint: "A falling grade lengthens the stop. Use 0 for level track.",
              })}
              ${field("brake-friction", "Effective wheel/rail friction", 0.15, {
                step: 0.01,
                min: 0.05,
                max: 0.4,
                hint: "0.10–0.18 is a planning range; wet rails are lower.",
              })}
              ${field("brake-reaction", "Driver reaction time", 3, { unit: "s", min: 0, step: 0.5 })}
              ${field("brake-spacing", "Signal spacing", 1000, { unit: "m", min: 0 })}
            </div>
          </div>
        </div>
        <div class="calc-results" data-result></div>
      </div>
    </section>

    <!-- Scale ------------------------------------------------------- -->
    <section class="tab-panel" data-panel="scale" id="calc-scale" hidden>
      <div class="calc-layout">
        <div class="panel calc-form">
          <div class="panel__head"><h3>Inputs</h3></div>
          <div class="panel__body">
            <div class="form-grid">
              ${field("scale-value", "Block scale", settings.scaleMPerBlock || 2, {
                unit: "m/block",
                min: 0.1,
                step: 0.1,
                hint: "One number for the running line. Station detail can be finer.",
              })}
              ${field("scale-radius", "Curve radius", 120, { unit: "m", min: 1 })}
              ${field("scale-angle", "Bend angle", 90, { unit: "°", min: 1, max: 360 })}
              ${field("scale-speed", "Design speed", 70, { unit: "km/h", min: 1 })}
              ${field("scale-grade", "Gradient", 1.5, { unit: "%", step: 0.1 })}
              ${field("scale-straight", "Gradient length", 1000, { unit: "m", min: 1 })}
              ${field("scale-train", "Train length", 150, { unit: "m", min: 1 })}
              ${field("scale-offset", "S-curve lateral offset", 2, { unit: "blocks", min: 0 })}
              ${field("scale-along", "S-curve length available", 12, { unit: "blocks", min: 0 })}
            </div>
          </div>
        </div>
        <div class="calc-results" data-result></div>
      </div>
    </section>

    <!-- Locomotives ------------------------------------------------- -->
    <section class="tab-panel" data-panel="loco" id="calc-loco" hidden>
      <div class="panel">
        <div class="panel__head"><h3>Preserved locomotive data</h3></div>
        <div class="panel__body">
          <div class="loco-speed-row">
            ${field("loco-speed", "Speed for power estimate", 70, { unit: "km/h", min: 1 })}
            ${field("loco-friction", "Design friction coefficient", 0.25, {
              min: 0.05,
              max: 0.5,
              step: 0.01,
              hint: "0.25 is the traditional 4:1 design factor.",
            })}
          </div>
          <p class="calc-note">
            Tractive effort is computed from the published boiler pressure, cylinder and wheel
            dimensions using the standard 0.85 approximation, and compared with the published
            figure. Adhesive weights marked <strong>est.</strong> are engineering estimates, not
            published values.
          </p>
        </div>
      </div>
      <div data-result></div>
    </section>
  </div>
`;

initTabs(qs("[data-tabs]"));

/* ------------------------------------------------------------------ */
/* Curve calculator                                                    */
/* ------------------------------------------------------------------ */

bindTool(
  "curve",
  qs("#calc-curve"),
  {
    "curve-speed": 70,
    "curve-radius": 500,
    "curve-cant": 60,
    "curve-def": 75,
    "curve-centres": 1.5,
    "curve-cantrate": 30,
  },
  (v) => {
    const speed = Number(v["curve-speed"]);
    const radius = Number(v["curve-radius"]);
    const cant = Number(v["curve-cant"]);
    const defLimit = Number(v["curve-def"]);
    const centres = Number(v["curve-centres"]);
    const cantRate = Number(v["curve-cantrate"]);

    if (!(speed >= 0) || !(radius > 0)) {
      return `<div class="empty"><strong>Enter a speed and a radius</strong>The calculator needs positive values to work.</div>`;
    }

    const eq = equilibriumCantMm(speed, radius, centres);
    const def = cantDeficiencyMm(speed, radius, cant);
    const permitted = permissibleSpeedKmh(radius, cant, defLimit);
    const minRadius = minRadiusForSpeedM(speed, cant, defLimit);
    const transition = transitionLengthM(speed, cant, Math.max(0, def), cantRate, 40);
    const arc = arcLengthM(radius, 90);
    const chord = chordLengthM(radius, 90);
    const degree = degreeOfCurve(radius);
    const curveRes = curveResistanceNPerTonne(radius);
    const curvePct = curveResistancePctFromRadius(radius);

    let alert = "";
    if (cant > 180) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Cant above 180 mm.</strong> That is beyond the usual European maximum for mixed traffic. Slow trains would lean inward and unload the inner rail.</div>`;
    }
    if (def > defLimit) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>The design speed is too high for this cant.</strong> It uses about ${fmt(
        def,
        0
      )} mm of deficiency against a ${fmt(defLimit, 0)} mm allowance. Lower the speed, enlarge the radius or add cant.</div>`;
    } else if (def > defLimit * 0.85) {
      alert += `<div class="calc-alert"><strong>Little deficiency margin.</strong> ${fmt(
        def,
        0
      )} mm of the ${fmt(defLimit, 0)} mm allowance is used. A faster train or poorer track would exhaust it.</div>`;
    }
    if (def < 0) {
      alert += `<div class="calc-alert"><strong>Over-canted for this speed.</strong> The cant is greater than equilibrium, so a slow train would lean into the curve. That is uncomfortable and unloads the inner rail.</div>`;
    }

    return `
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Result</h3><span class="tag tag--${
          def > defLimit ? "critical" : def > defLimit * 0.85 ? "caution" : "ok"
        }">${def > defLimit ? "over limit" : def > defLimit * 0.85 ? "tight" : "within allowance"}</span></div>
        <div class="calc-result-panel__body">
          ${readoutGrid([
            { label: "Equilibrium cant", value: `${fmt(eq, 0)} <small>mm</small>` },
            { label: "Deficiency at speed", value: `${fmt(def, 0)} <small>mm</small>`, kind: def > defLimit ? "bad" : def > defLimit * 0.85 ? "warn" : "good" },
            { label: "Permissible speed", value: `${fmt(permitted, 0)} <small>km/h</small>` },
            { label: "Minimum radius at design speed", value: `${fmt(minRadius, 0)} <small>m</small>` },
            { label: "90° arc length", value: `${fmt(arc, 0)} <small>m</small>` },
            { label: "90° chord", value: `${fmt(chord, 0)} <small>m</small>` },
            { label: "Transition length", value: `${fmt(transition, 0)} <small>m</small>`, note: `At ${fmt(cantRate, 0)} mm/s cant rate.` },
            { label: "Degree of curve", value: `${fmt(degree, 1)}<small>°</small>`, note: `Equivalent grade ${fmt(curvePct, 2)}%.` },
          ])}
          ${alert}
          ${working([
            ["Equilibrium cant", `h = ${centres} × (${fmt(speed / 3.6, 3)})² × 1000 / (9.80665 × ${fmt(radius, 0)}) = ${fmt(eq, 1)} mm`],
            ["Deficiency", `d = ${fmt(eq, 1)} − ${fmt(cant, 0)} = ${fmt(def, 1)} mm`],
            ["Permissible speed", `V = √((${fmt(cant, 0)} + ${fmt(defLimit, 0)}) × ${fmt(radius, 0)} / 11.82) = ${fmt(permitted, 1)} km/h`],
            ["Transition", `L = max(${fmt(cant, 0)} × ${fmt(speed / 3.6, 3)} / ${fmt(cantRate, 0)}, ${fmt(Math.max(0, def), 1)} × ${fmt(speed / 3.6, 3)} / 40) = ${fmt(transition, 1)} m`],
            ["Curve resistance", `D = 5729.58 / ${fmt(radius / 0.3048, 0)} ft = ${fmt(degree, 2)}°; equivalent grade ≈ 0.04 × D = ${fmt(curvePct, 3)}% (${fmt(curveRes, 1)} N/t)`],
          ])}
        </div>
      </div>
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Reading it</h3></div>
        <div class="calc-result-panel__body calc-note">
          <p><strong>Equilibrium cant</strong> exactly balances centrifugal force at the chosen speed.
          <strong>Deficiency</strong> is the part not balanced: it is felt as body roll and flange force.
          A small amount is normal; a large amount is a speed restriction or a derailment risk.</p>
          <p>The formula uses 9.80665 m/s² and a track-centres value of ${fmt(centres, 2)} m, which
          reduces to the familiar <code>h ≈ 11.82 · V² / R</code>. Real designs also consider vehicle
          roll, gauge widening, the actual cant deficiency permitted for the stock, and the rate of
          change through the transition. Those are beyond a sketch model.</p>
        </div>
      </div>`;
  }
);

/* ------------------------------------------------------------------ */
/* Bend studio                                                         */
/* ------------------------------------------------------------------ */

const BEND_DEFAULTS = {
  "bend-start-x": 0,
  "bend-start-z": 0,
  "bend-end-x": 20,
  "bend-end-z": 20,
  "bend-heading": "90",
  "bend-scale": settings.scaleMPerBlock || 2,
  "bend-class": "branch",
};

function bendVerdict({ title, label, severity, body }) {
  return `<article class="bend-verdict bend-verdict--${severity}">
    <div class="bend-verdict__head">
      <span class="bend-verdict__title">${escapeHtml(title)}</span>
      <span class="tag tag--${severity}">${escapeHtml(label)}</span>
    </div>
    <p>${body}</p>
  </article>`;
}

function bendEndAttribute(x, z) {
  return `${round(x, 1).toFixed(1)}|${round(z, 1).toFixed(1)}`;
}

function fmtAngle(value) {
  return fmt(value, Math.abs(value % 1) > 0.05 ? 1 : 0);
}

const runBend = bindTool("bend", qs("#calc-bend"), BEND_DEFAULTS, (v) => {
  const startX = Number(v["bend-start-x"]);
  const startZ = Number(v["bend-start-z"]);
  const endX = Number(v["bend-end-x"]);
  const endZ = Number(v["bend-end-z"]);
  const heading = Number(v["bend-heading"]);
  const scale = Number(v["bend-scale"]);
  const routeClass = v["bend-class"];

  if (![startX, startZ, endX, endZ, heading, scale].every(Number.isFinite) || scale <= 0) {
    return `<div class="empty"><strong>Enter two points, a heading and a scale</strong>All of them are needed to draw and check the bend.</div>`;
  }

  const fit = fitBend({ startX, startZ, endX, endZ, headingDeg: heading });
  if (!fit.ok) {
    return `<div class="empty"><strong>That bend cannot be fitted</strong>${escapeHtml(fit.reason)}</div>`;
  }

  const route = ROUTE_CLASSES[routeClass] || ROUTE_CLASSES.branch;
  const radiusM = fit.straight ? Infinity : fit.radiusBlocks * scale;
  const create = createBendCheck(fit);
  const realism = bendRealism({ radiusM, routeClass });
  const speed = fit.straight ? NaN : permissibleSpeedKmh(radiusM, 60, 75);
  const figure = renderBendFigure(fit, { metresPerBlock: scale });

  let createBody;
  if (create.straight) {
    createBody = create.placementOk
      ? "Straight track has no bend, and the span fits one default Create placement."
      : `Straight track has no bend, but the ${fmt(
          fit.chordBlocks,
          1
        )}-block span needs ${create.placementsNeeded} default placements.`;
  } else if (create.ok) {
    createBody = `One connection can place this bend. The required turn size is ${fmt(
      create.requiredTurnBlocks,
      2
    )} blocks (minimum ${fmt(create.minTurnBlocks, 2)}), and the ${fmt(
      fit.chordBlocks,
      1
    )}-block span fits Create's ${create.placementBlocks}-block default placement length.`;
  } else {
    createBody = create.reasons.map((reason) => escapeHtml(reason)).join(" ");
  }

  const bandNote = `<span class="bend-bands">Typical ${fmt(realism.typicalM, 0)} m · practical minimum ${fmt(
    realism.possibleM,
    0
  )} m · recommended ${fmt(realism.recommendedM, 0)} m</span>`;

  const createCard = bendVerdict({
    title: "Create single connection",
    label: create.label,
    severity: create.severity,
    body: createBody,
  });

  const realismCard = bendVerdict({
    title: "Real-world fit",
    label: realism.label,
    severity: realism.severity,
    body: `${realism.reasons.map((reason) => escapeHtml(reason)).join(" ")}${bandNote}`,
  });

  const readouts = [
    {
      label: "Turn angle",
      value: fit.straight ? "0 <small>°</small>" : `${fmt(fit.angleDeg, 1)} <small>°</small>`,
      note: fit.straight ? "No bend." : `${fit.hand === "right" ? "Right" : "Left"}-hand bend.`,
    },
    {
      label: "Radius",
      value: fit.straight ? "∞" : `${fmt(fit.radiusBlocks, 1)} <small>blk</small>`,
      note: fit.straight ? "Straight." : `${fmt(radiusM, 1)} m at ${fmt(scale, 2)} m/block.`,
    },
    {
      label: "Chord",
      value: `${fmt(fit.chordBlocks, 1)} <small>blk</small>`,
      note: `${fmt(fit.chordBlocks * scale, 1)} m start to end.`,
    },
    {
      label: "Arc length",
      value: `${fmt(fit.arcBlocks, 1)} <small>blk</small>`,
      note: `${fmt(fit.arcBlocks * scale, 1)} m along the bend.`,
    },
    {
      label: "Tangent length",
      value: Number.isFinite(fit.tangentBlocks) ? `${fmt(fit.tangentBlocks, 1)} <small>blk</small>` : "—",
      note: "R · tan(θ/2).",
    },
    {
      label: "Create turn size",
      value:
        Number.isFinite(create.requiredTurnBlocks) && create.requiredTurnBlocks > 0
          ? `${fmt(create.requiredTurnBlocks, 2)} <small>blk</small>`
          : "—",
      note: fit.straight
        ? "No bend."
        : Number.isFinite(create.minTurnBlocks) && create.minTurnBlocks > 0
          ? `Minimum ${fmt(create.minTurnBlocks, 2)} blk.`
          : "Not evaluated beyond 180°.",
    },
    {
      label: "Placement span",
      value: `${fmt(fit.chordBlocks, 1)} / ${fmt(
        create.placementBlocks,
        0
      )} <small>blk</small>`,
      note: create.placementOk
        ? "Fits one default placement."
        : `${create.placementsNeeded} placements needed.`,
      kind: create.placementOk ? "good" : "warn",
    },
    {
      label: "Class bands",
      value: `${fmt(realism.possibleM, 0)} / ${fmt(realism.recommendedM, 0)} <small>m</small>`,
      note: "Practical / recommended radius.",
    },
    {
      label: "Permissible speed",
      value: Number.isFinite(speed) ? `${fmt(speed, 0)} <small>km/h</small>` : "—",
      note: "At 60 mm cant and 75 mm deficiency.",
    },
  ];

  const workingRows = fit.straight
    ? [
        [
          "Bearing to end",
          `atan2(${fmt(fit.endX - fit.startX, 1)}, −(${fmt(fit.endZ - fit.startZ, 1)})) = ${fmt(
            fit.bearingDeg,
            1
          )}°`,
        ],
        [
          "Deflection",
          `${fmt(fit.bearingDeg, 1)}° − ${fmt(fit.headingDeg, 0)}° = 0°; the points are straight ahead.`,
        ],
        ["Create bend", "A straight run has no bend check."],
        [
          "Placement span",
          `${fmt(fit.chordBlocks, 2)} blocks between the points; default limit ${
            create.placementBlocks
          } blocks; ${
            create.placementOk ? "fits one placement" : `needs ${create.placementsNeeded} placements`
          }.`,
        ],
      ]
    : [
        [
          "Bearing to end",
          `atan2(${fmt(fit.endX - fit.startX, 1)}, −(${fmt(fit.endZ - fit.startZ, 1)})) = ${fmt(
            fit.bearingDeg,
            1
          )}°`,
        ],
        [
          "Deflection",
          `${fmt(fit.bearingDeg, 1)}° − ${fmt(fit.headingDeg, 0)}° = ${fmt(
            fit.deltaDeg,
            1
          )}°; θ = 2 × |δ| = ${fmt(fit.angleDeg, 1)}°`,
        ],
        [
          "Radius",
          `c / (2 sin|δ|) = ${fmt(fit.chordBlocks, 2)} / (2 × ${fmt(
            Math.sin((Math.abs(fit.deltaDeg) * Math.PI) / 180),
            3
          )}) = ${fmt(fit.radiusBlocks, 2)} blocks`,
        ],
        [
          "Create turn size",
          create.proxyReliable
            ? `${fmt(fit.radiusBlocks, 2)} × tan(${fmt(fit.angleDeg / 2, 1)}°) = ${fmt(
                create.requiredTurnBlocks,
                2
              )} blocks (minimum ${fmt(create.minTurnBlocks, 2)})`
            : "Not evaluated beyond 180°; split the bend into two or more placements.",
        ],
        [
          "Placement span",
          `${fmt(fit.chordBlocks, 2)} blocks between the points; default limit ${
            create.placementBlocks
          } blocks; ${
            create.placementOk ? "fits one placement" : `needs ${create.placementsNeeded} placements`
          }.`,
        ],
        [
          "Real-world radius",
          `${fmt(fit.radiusBlocks, 2)} blocks × ${fmt(scale, 2)} m/block = ${fmt(radiusM, 2)} m`,
        ],
      ];

  /* Suggestions ---------------------------------------------------- */

  const radiusTargets = [];
  if (!fit.straight && create.radiusOk === false && Number.isFinite(create.minRadiusBlocks)) {
    radiusTargets.push({
      label: `Create minimum at ${fmt(fit.angleDeg, 0)}°`,
      radiusBlocks: create.minRadiusBlocks,
    });
  }
  if (!fit.straight && realism.severity !== "ok") {
    if (realism.severity === "critical") {
      radiusTargets.push({
        label: `Practical minimum for ${route.label}`,
        radiusBlocks: metresToBlocks(realism.possibleM, scale),
      });
    }
    radiusTargets.push({
      label: `Recommended for ${route.label}`,
      radiusBlocks: metresToBlocks(realism.recommendedM, scale),
    });
  }

  const seenRadii = new Set();
  const usableRadiusTargets = radiusTargets
    .filter(
      (target) =>
        Number.isFinite(target.radiusBlocks) && target.radiusBlocks > fit.radiusBlocks + 0.01
    )
    .filter((target) => {
      const key = target.radiusBlocks.toFixed(1);
      if (seenRadii.has(key)) return false;
      seenRadii.add(key);
      return true;
    })
    .slice(0, 2);

  const radiusActions = usableRadiusTargets
    .map((target) => {
      const next = endpointForRadius({
        startX: fit.startX,
        startZ: fit.startZ,
        endX: fit.endX,
        endZ: fit.endZ,
        currentRadiusBlocks: fit.radiusBlocks,
        targetRadiusBlocks: target.radiusBlocks,
      });
      return `<button class="bend-action" type="button" data-bend-end="${bendEndAttribute(
        next.x,
        next.z
      )}">
        <span class="bend-action__label">${escapeHtml(target.label)}</span>
        <span class="bend-action__value">${fmt(target.radiusBlocks, 1)} blk · end ${fmt(
          next.x,
          1
        )}, ${fmt(next.z, 1)}</span>
      </button>`;
    })
    .join("");

  const angleCandidates = fit.straight
    ? []
    : suggestBendAngles({ radiusBlocks: fit.radiusBlocks, targetAngleDeg: fit.angleDeg });

  const angleChips = angleCandidates
    .map((candidate) => {
      const next = endpointForBend({
        startX: fit.startX,
        startZ: fit.startZ,
        headingDeg: fit.headingDeg,
        hand: fit.hand,
        radiusBlocks: fit.radiusBlocks,
        angleDeg: candidate.angleDeg,
      });
      return `<button class="bend-chip" type="button" data-bend-end="${bendEndAttribute(
        next.x,
        next.z
      )}">
        <strong>${fmtAngle(candidate.angleDeg)}°</strong>
        <span>end ${fmt(next.x, 1)}, ${fmt(next.z, 1)}</span>
      </button>`;
    })
    .join("");

  const angleNeedsChange =
    !fit.straight && (!create.angleOk || create.radiusOk === false || !create.proxyReliable);
  const placementNeedsChange = !create.placementOk;
  const realismNeedsChange = !fit.straight && realism.severity !== "ok";
  const needsChange = angleNeedsChange || placementNeedsChange || realismNeedsChange;
  let suggestions = "";

  if (!needsChange && !fit.straight) {
    suggestions += `<p class="bend-good">This bend works as drawn. No angle or radius change is needed.</p>`;
  }
  if (fit.straight && !placementNeedsChange) {
    suggestions += `<p class="bend-good">No bend to change: the two points lie on the start heading.</p>`;
  }

  if (placementNeedsChange) {
    const subject = fit.straight ? "run" : "bend";
    suggestions += `<div class="bend-suggest__group">
      <h4>Placement span</h4>
      <p>The two points are ${fmt(fit.chordBlocks, 1)} blocks apart. Create's default single
      placement length is ${create.placementBlocks} blocks, so lay this ${subject} in at least
      ${create.placementsNeeded} connections, or raise <code>maxTrackPlacementLength</code> in the
      config.${
        fit.straight ? "" : " Splitting along the same arc keeps the radius."
      }</p>
    </div>`;
  }

  if (radiusActions) {
    suggestions += `<div class="bend-suggest__group">
      <h4>Make the radius work</h4>
      <p>These keep the start point, heading and angle. Applying one rewrites the end coordinates.${
        placementNeedsChange ? " A larger radius also lengthens the span." : ""
      }</p>
      <div class="bend-radius-actions">${radiusActions}</div>
    </div>`;
  }

  if (angleChips) {
    const chipTitle = angleNeedsChange ? "Similar legal angles" : "Other single-bend angles";
    const chipNote = angleNeedsChange
      ? `These keep the radius and start heading. Each one moves the end point; the tool offers 60–180° because the radius proxy is not reliable beyond 180°.${
          placementNeedsChange ? " They do not change the placement span; split the bend as well." : ""
        }`
      : "Changing the angle alone keeps the same radius. Use the radius choices above to improve the real-world fit.";
    const chipGroup = `<div class="bend-suggest__group">
      <h4>${chipTitle}</h4>
      <p>${chipNote}</p>
      <div class="bend-chips">${angleChips}</div>
    </div>`;
    suggestions += angleNeedsChange
      ? chipGroup
      : `<details class="bend-explore"><summary>Explore other single-bend angles</summary>${chipGroup}</details>`;
  } else if (angleNeedsChange) {
    suggestions += `<p class="calc-note">No single-bend angle within 25° of this one passes the Create turn-size check at this radius. Increase the radius, or split the bend into more connections.</p>`;
  }

  if (!suggestions) {
    suggestions = `<p class="bend-good">No changes are needed.</p>`;
  }

  return `${figure}
    <div class="bend-verdicts">${createCard}${realismCard}</div>
    <div class="calc-result-panel">
      <div class="calc-result-panel__head"><h3>Measured bend</h3></div>
      <div class="calc-result-panel__body">
        ${readoutGrid(readouts)}
        ${working(workingRows)}
      </div>
    </div>
    <div class="calc-result-panel">
      <div class="calc-result-panel__head"><h3>What to change</h3></div>
      <div class="calc-result-panel__body">${suggestions}</div>
    </div>
    <p class="bend-caveat"><strong>Model:</strong> one circular arc fitted to the start heading and end
    point. Minecraft track has no cant or transition spiral, and Create's turn size is a placement
    distance, so the radius shown is a planning proxy, not a claim about Create's internal curve.
    Create's track graph sits on block positions, so a fractional target is a guide: place the
    nearest workable block alignment in game.</p>`;
});

qs("#calc-bend").addEventListener("click", (event) => {
  const host = qs("#calc-bend");

  const headingButton = event.target.closest("[data-bend-heading]");
  if (headingButton) {
    const headingInput = host.querySelector('[data-key="bend-heading"]');
    if (!headingInput) return;
    headingInput.value = headingButton.dataset.bendHeading;
    headingInput.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }

  const button = event.target.closest("[data-bend-end]");
  if (!button) return;
  const [rawX, rawZ] = button.dataset.bendEnd.split("|");
  const nextX = Number(rawX);
  const nextZ = Number(rawZ);
  if (!Number.isFinite(nextX) || !Number.isFinite(nextZ)) return;
  const xInput = host.querySelector('[data-key="bend-end-x"]');
  const zInput = host.querySelector('[data-key="bend-end-z"]');
  if (!xInput || !zInput) return;
  xInput.value = String(round(nextX, 1));
  zInput.value = String(round(nextZ, 1));
  runBend();
  toast(`End point set to ${fmt(nextX, 1)}, ${fmt(nextZ, 1)}.`);
});

/* ------------------------------------------------------------------ */
/* Gradient calculator                                                 */
/* ------------------------------------------------------------------ */

bindTool(
  "gradient",
  qs("#calc-gradient"),
  {
    "grad-mass": 300,
    "grad-grade": 2,
    "grad-radius": 300,
    "grad-rolling": 25,
    "grad-loco": "black-five",
    "grad-speed": 60,
    "grad-change": 1,
    "grad-comfort": 0.4,
  },
  (v) => {
    const mass = Number(v["grad-mass"]);
    const grade = Number(v["grad-grade"]);
    const radius = Number(v["grad-radius"]);
    const rolling = Number(v["grad-rolling"]);
    const loco = getLoco(v["grad-loco"]);
    const speed = Number(v["grad-speed"]);
    const change = Number(v["grad-change"]);
    const comfort = Number(v["grad-comfort"]);

    if (!(mass > 0) || !(grade >= 0) || !(radius > 0)) {
      return `<div class="empty"><strong>Enter a train mass, a grade and a radius</strong>The resistance budget needs all three.</div>`;
    }

    const gradeRes = gradeResistanceNPerTonne(grade);
    const curveRes = curveResistanceNPerTonne(radius);
    const total = gradeRes + curveRes + rolling;
    const requiredKN = (mass * total) / 1000;
    const te = tractiveEffortLbf(loco);
    const adhesionLimit = adhesionLimitedTeLbf(loco.adhesiveWeightLT, 0.25);
    const usable = Math.min(te, adhesionLimit);
    const usableKN = lbfToKN(usable);
    const margin = requiredKN > 0 ? ((usableKN - requiredKN) / requiredKN) * 100 : Infinity;
    const hp = powerHp(usable, speed);
    const kw = powerKW(usable, speed);
    const vertical = verticalCurve(speed, 0, change, comfort);
    const factor = factorOfAdhesion(te, loco.adhesiveWeightLT);

    let alert = "";
    if (margin < 0) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>The train cannot start on this grade.</strong> The resistance budget needs ${fmt(
        requiredKN,
        1
      )} kN; ${escapeHtml(loco.name)} can put down about ${fmt(usableKN, 1)} kN. Reduce the train, ease the grade, or plan a banker.</div>`;
    } else if (margin < 20) {
      alert += `<div class="calc-alert"><strong>Thin margin.</strong> Only ${fmt(
        margin,
        0
      )}% surplus at starting effort. Good steam practice leaves 20–30% for wet rails, poor coal and restarting.</div>`;
    }
    if (grade > CREATE.maxGradePct) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Steeper than Create can place.</strong> Create needs a horizontal run of at least three times the rise for rises of four blocks or more.</div>`;
    } else if (grade > 2.65) {
      alert += `<div class="calc-alert"><strong>Steeper than the Lickey Incline.</strong> The Lickey's 2.65% (1 in 37.7) needed banking engines for two miles.</div>`;
    }

    return `
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Result</h3><span class="tag tag--${
          margin < 0 ? "critical" : margin < 20 ? "caution" : "ok"
        }">${margin < 0 ? "cannot start" : margin < 20 ? "thin margin" : "adequate"}</span></div>
        <div class="calc-result-panel__body">
          ${readoutGrid([
            { label: "Grade resistance", value: `${fmt(gradeRes, 1)} <small>N/t</small>` },
            { label: "Curve resistance", value: `${fmt(curveRes, 1)} <small>N/t</small>` },
            { label: "Total resistance", value: `${fmt(total, 1)} <small>N/t</small>` },
            { label: "Force required", value: `${fmt(requiredKN, 1)} <small>kN</small>` },
            { label: `${loco.name} TE`, value: `${fmt(usableKN, 1)} <small>kN</small>`, note: `Computed ${fmt(te, 0)} lbf; adhesion-limited at 0.25.` },
            { label: "Power margin", value: `${fmt(margin, 0)} <small>%</small>`, kind: margin < 0 ? "bad" : margin < 20 ? "warn" : "good" },
            { label: `Power at ${fmt(speed, 0)} km/h`, value: `${fmt(hp, 0)} <small>hp</small>`, note: `${fmt(kw, 0)} kW if TE held constant.` },
            { label: "Vertical curve", value: `${fmt(vertical.lengthM, 0)} <small>m</small>`, note: `For a ${fmt(change, 1)} pp change at ${fmt(comfort, 2)} m/s².` },
          ])}
          ${alert}
          ${working([
            ["Grade resistance", `${fmt(grade, 2)}% × 98.07 N/t = ${fmt(gradeRes, 1)} N/t`],
            ["Curve resistance", `D = 5729.58 / ${fmt(radius / 0.3048, 0)} ft = ${fmt(degreeOfCurve(radius), 2)}°; 0.04 × D × 98.07 = ${fmt(curveRes, 1)} N/t`],
            ["Total resistance", `${fmt(gradeRes, 1)} + ${fmt(curveRes, 1)} + ${fmt(rolling, 1)} = ${fmt(total, 1)} N/t`],
            ["Required force", `${fmt(mass, 0)} t × ${fmt(total, 1)} N/t / 1000 = ${fmt(requiredKN, 2)} kN`],
            ["Available force", `min(${fmt(te, 0)} lbf TE, ${fmt(loco.adhesiveWeightLT, 1)} LT × 2240 × 0.25 lbf) = ${fmt(usable, 0)} lbf = ${fmt(usableKN, 2)} kN`],
            ["Factor of adhesion", `${fmt(loco.adhesiveWeightLT, 2)} × 2240 / ${fmt(te, 0)} = ${fmt(factor, 2)} : 1`],
            ["Power", `${fmt(usable, 0)} lbf × ${fmt(kmhToMph(speed), 1)} mph / 375 = ${fmt(hp, 0)} hp`],
            ["Vertical curve", `R = (${fmt(speed / 3.6, 3)})² / ${fmt(comfort, 2)} = ${fmt(vertical.radiusM, 0)} m; L = R × ${fmt(change / 100, 4)} = ${fmt(vertical.lengthM, 0)} m`],
          ])}
        </div>
      </div>
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Reading it</h3></div>
        <div class="calc-result-panel__body calc-note">
          <p><strong>Resistance is a force per tonne.</strong> To move a train, the locomotive must
          produce at least the sum of grade, curve and rolling resistance multiplied by the mass.
          Starting tractive effort is the best case; sustained effort on a climb is usually lower.</p>
          <p><strong>Adhesion is the real ceiling.</strong> A locomotive may be capable of more
          tractive effort than its driving wheels can transmit. The figure here is capped by
          ${fmt(loco.adhesiveWeightLT, 1)} long tons on the drivers at μ = 0.25. For
          ${escapeHtml(loco.name)}, the published data ${loco.adhesiveEstimated ? "does not state adhesive weight, so it is an estimate" : "states the weight on drivers"}.</p>
        </div>
      </div>`;
  }
);

/* ------------------------------------------------------------------ */
/* Braking calculator                                                  */
/* ------------------------------------------------------------------ */

bindTool(
  "braking",
  qs("#calc-braking"),
  {
    "brake-speed": 70,
    "brake-ratio": 75,
    "brake-grade": 1.5,
    "brake-friction": 0.15,
    "brake-reaction": 3,
    "brake-spacing": 1000,
  },
  (v) => {
    const speed = Number(v["brake-speed"]);
    const ratio = Number(v["brake-ratio"]);
    const falling = Number(v["brake-grade"]);
    const friction = Number(v["brake-friction"]);
    const reaction = Number(v["brake-reaction"]);
    const spacing = Number(v["brake-spacing"]);

    if (!(speed > 0) || !(ratio > 0)) {
      return `<div class="empty"><strong>Enter a speed and a brake ratio</strong>The stopping model needs both.</div>`;
    }

    const decel = brakingDecelMps2(ratio, -falling, friction);
    const stop = stoppingDistanceM(speed, ratio, -falling, friction, reaction);
    const required = requiredBrakeRatioPct(speed, spacing, -falling, friction, reaction);
    const tph = headwayTrainsPerHour(speed, spacing);
    const overlap = 200;
    const target = stop + overlap;
    const margin = spacing - stop;

    let alert = "";
    if (Number.isFinite(required) && required > ratio) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Brake ratio is too low for the signal spacing.</strong> Stopping within ${fmt(
        spacing,
        0
      )} m would need about ${fmt(required, 0)}% braked weight at this speed and gradient.</div>`;
    }
    if (margin < 0) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Signal spacing is shorter than the stopping distance.</strong> The train cannot stop before the next signal from the previous one. Lengthen the sections, reduce speed or improve braking.</div>`;
    } else if (margin < overlap) {
      alert += `<div class="calc-alert"><strong>No 200 m overlap.</strong> The stop uses ${fmt(
        stop,
        0
      )} m of the ${fmt(spacing, 0)} m section, leaving ${fmt(margin, 0)} m. A misjudged application or wet rails would overrun the signal.</div>`;
    }

    return `
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Result</h3><span class="tag tag--${
          margin < 0 ? "critical" : margin < overlap ? "caution" : "ok"
        }">${margin < 0 ? "cannot stop" : margin < overlap ? "no overlap" : "covered"}</span></div>
        <div class="calc-result-panel__body">
          ${readoutGrid([
            { label: "Retardation", value: `${fmt(decel, 2)} <small>m/s²</small>`, note: `About ${fmt((decel / 9.80665) * 100, 1)}% of g.` },
            { label: "Reaction distance", value: `${fmt((speed / 3.6) * reaction, 0)} <small>m</small>` },
            { label: "Braking distance", value: `${fmt(Math.max(0, stop - (speed / 3.6) * reaction), 0)} <small>m</small>` },
            { label: "Stopping distance", value: `${fmt(stop, 0)} <small>m</small>` },
            { label: "Signal spacing", value: `${fmt(spacing, 0)} <small>m</small>` },
            { label: "Spare before next signal", value: `${fmt(margin, 0)} <small>m</small>`, kind: margin < 0 ? "bad" : margin < overlap ? "warn" : "good" },
            { label: "Brake ratio needed for spacing", value: `${fmt(required, 0)} <small>%</small>` },
            { label: "Headway capacity", value: `${fmt(tph, 1)} <small>trains/h</small>`, note: `At ${fmt(spacing, 0)} m spacing and no dwell.` },
          ])}
          ${alert}
          ${working([
            ["Retardation", `a = 9.80665 × (${fmt(ratio, 0)}/100 × ${fmt(friction, 2)} − ${fmt(falling, 2)}/100) = ${fmt(decel, 3)} m/s²`],
            ["Stopping distance", `s = ${fmt(speed / 3.6, 2)} × ${fmt(reaction, 1)} + (${fmt(speed / 3.6, 2)})² / (2 × ${fmt(decel, 3)}) = ${fmt(stop, 1)} m`],
            ["Brake ratio for spacing", `Solve s = ${fmt(spacing, 0)} m for braked weight; result ${fmt(required, 1)}% (infinite if the reaction distance alone fills the section).`],
            ["Headway", `t = ${fmt(spacing, 0)} / ${fmt(speed / 3.6, 2)} = ${fmt(spacing / (speed / 3.6), 1)} s; 3600 / t = ${fmt(tph, 1)} trains/h`],
            ["Recommended spacing", `${fmt(stop, 0)} m stop + ${overlap} m overlap = ${fmt(target, 0)} m`],
          ])}
        </div>
      </div>
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Reading it</h3></div>
        <div class="calc-result-panel__body calc-note">
          <p>This is a planning estimate, not a brake performance calculation. It converts a brake
          ratio into an effective retardation using a single wheel/rail friction value, then adds a
          reaction time. Real continuous brakes have propagation delay, variable retardation and a
          speed-dependent friction coefficient.</p>
          <p><strong>Create has two-aspect signals.</strong> A block section is protected by a signal;
          the spacing check is about whether a driver seeing the previous signal can stop before the
          next obstruction. Create does not model braking curves, so the numbers are for layout
          planning rather than simulation.</p>
        </div>
      </div>`;
  }
);

/* ------------------------------------------------------------------ */
/* Scale and Create calculator                                         */
/* ------------------------------------------------------------------ */

bindTool(
  "scale",
  qs("#calc-scale"),
  {
    "scale-value": settings.scaleMPerBlock || 2,
    "scale-radius": 120,
    "scale-angle": 90,
    "scale-speed": 70,
    "scale-grade": 1.5,
    "scale-straight": 1000,
    "scale-train": 150,
    "scale-offset": 2,
    "scale-along": 12,
  },
  (v) => {
    const scale = Number(v["scale-value"]);
    const radius = Number(v["scale-radius"]);
    const angle = Number(v["scale-angle"]);
    const speed = Number(v["scale-speed"]);
    const grade = Number(v["scale-grade"]);
    const straight = Number(v["scale-straight"]);
    const trainLength = Number(v["scale-train"]);
    const offset = Number(v["scale-offset"]);
    const along = Number(v["scale-along"]);

    if (!(scale > 0) || !(radius > 0) || !(angle > 0)) {
      return `<div class="empty"><strong>Enter a scale, radius and bend angle</strong>These drive every check below.</div>`;
    }

    const radiusBlocks = metresToBlocks(radius, scale);
    const curve = createCurveCheck(radiusBlocks, angle);
    const topSpeed = createTopSpeedKmh(scale);
    const poweredSpeed = createTopSpeedKmh(scale, true);
    const speedBps = kmhToBlocksPerSecond(speed, scale);
    const rise = (straight * grade) / 100;
    const riseBlocks = metresToBlocks(rise, scale);
    const runBlocks = metresToBlocks(straight, scale);
    const slope = createSlopeCheck(riseBlocks, runBlocks);
    const trainBlocks = metresToBlocks(trainLength, scale);
    const pieces = Math.ceil(metresToBlocks(straight, scale) / CREATE.maxTrackPlacementBlocks);
    const sCurve = createSCurveCheck(offset, along);
    const min90 = createMinRadiusM(90, scale);
    const minOther = createMinRadiusM(60, scale);

    let alert = "";
    if (!curve.radiusOk) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Create cannot place this curve as a single bend.</strong> ${escapeHtml(
        curve.reasons.join(" ")
      )}</div>`;
    } else if (!curve.angleOk) {
      alert += `<div class="calc-alert"><strong>Gentle bend.</strong> ${escapeHtml(
        curve.reasons.join(" ")
      )} Chain several bends or use a larger total turn.</div>`;
    }
    if (!slope.ok) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Gradient is too steep for Create.</strong> ${escapeHtml(
        slope.reasons.join(" ")
      )}</div>`;
    }
    if (trainBlocks > 128) {
      alert += `<div class="calc-alert"><strong>Train exceeds the default assembly length.</strong> ${fmt(
        trainBlocks,
        0
      )} blocks at this scale; the default maximum is 128. Raise the config or the scale.</div>`;
    }
    if (trainBlocks > 512) {
      alert += `<div class="calc-alert calc-alert--bad"><strong>Train exceeds the absolute assembly maximum.</strong> 512 blocks is the config's upper bound.</div>`;
    }
    if (speedBps > CREATE.topSpeedBlocksPerSecond) {
      alert += `<div class="calc-alert"><strong>Design speed is above the default top speed.</strong> ${fmt(
        speedBps,
        1
      )} blocks/s is required; the default is 28 (40 powered).</div>`;
    }

    return `
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Result</h3><span class="tag tag--${
          curve.ok && slope.ok && trainBlocks <= 512 ? "ok" : "critical"
        }">${curve.ok && slope.ok && trainBlocks <= 512 ? "placeable" : "needs changes"}</span></div>
        <div class="calc-result-panel__body">
          ${readoutGrid([
            { label: "Curve radius", value: `${fmt(radiusBlocks, 1)} <small>blocks</small>`, note: `${fmt(radius, 0)} m at ${fmt(scale, 2)} m/block.` },
            { label: "Turn size required", value: `${fmt(curve.requiredTurnBlocks, 2)} <small>blocks</small>`, note: `Minimum for ${fmt(angle, 0)}° is ${fmt(curve.minTurnBlocks, 2)}.`, kind: curve.radiusOk ? "good" : "bad" },
            { label: "Default top speed", value: `${fmt(topSpeed, 0)} <small>km/h</small>`, note: `Powered: ${fmt(poweredSpeed, 0)} km/h.` },
            { label: "Design speed", value: `${fmt(speedBps, 2)} <small>blocks/s</small>`, note: `${fmt(speed, 0)} km/h at this scale.`, kind: speedBps <= 28 ? "good" : "warn" },
            { label: "Rise over gradient", value: `${fmt(riseBlocks, 1)} <small>blocks</small>`, note: `${fmt(rise, 1)} m rise over ${fmt(straight, 0)} m.` },
            { label: "Minimum run", value: `${fmt(slope.requiredRunBlocks, 1)} <small>blocks</small>`, kind: slope.ok ? "good" : "bad" },
            { label: "Train length", value: `${fmt(trainBlocks, 0)} <small>blocks</small>`, note: `Default assembly max 128; absolute max 512.` },
            { label: "Straight pieces", value: `${fmt(pieces, 0)} <small>placements</small>`, note: `At ${CREATE.maxTrackPlacementBlocks} blocks per placement.` },
          ])}
          ${alert}
          <div class="divider"></div>
          <div class="kv">
            <dt>Create 90° minimum radius</dt><dd>${fmt(min90, 1)} m at ${fmt(scale, 2)} m/block</dd>
            <dt>Create 60° minimum radius</dt><dd>${fmt(minOther, 1)} m</dd>
            <dt>S-curve required length</dt><dd>${fmt(sCurve.requiredAlongBlocks, 1)} blocks</dd>
            <dt>S-curve available</dt><dd>${fmt(along, 1)} blocks</dd>
            <dt>S-curve check</dt><dd>${sCurve.ok ? "OK" : "too short"}</dd>
          </div>
          ${working([
            ["Radius in blocks", `${fmt(radius, 0)} m / ${fmt(scale, 2)} m/block = ${fmt(radiusBlocks, 2)} blocks`],
            ["Required turn size", `T = R_blocks × tan(θ/2) = ${fmt(radiusBlocks, 2)} × tan(${fmt(angle, 0)}°/2) = ${fmt(curve.requiredTurnBlocks, 2)} blocks; minimum ${fmt(curve.minTurnBlocks, 2)}`],
            ["Speed conversion", `${fmt(speed, 0)} km/h / 3.6 / ${fmt(scale, 2)} = ${fmt(speedBps, 2)} blocks/s; default top speed 28 blocks/s = ${fmt(topSpeed, 1)} km/h`],
            ["Slope run", `Rise = ${fmt(straight, 0)} × ${fmt(grade, 2)}/100 = ${fmt(rise, 1)} m = ${fmt(riseBlocks, 2)} blocks; required run = max(3 × rise, 6) or 4 × rise under 4 blocks = ${fmt(slope.requiredRunBlocks, 2)} blocks`],
            ["Train assembly", `${fmt(trainLength, 0)} m / ${fmt(scale, 2)} = ${fmt(trainBlocks, 1)} blocks`],
            ["S-curve", `Offset ${fmt(offset, 1)} blocks needs ${fmt(sCurve.requiredAlongBlocks, 1)} blocks along the track`],
          ])}
        </div>
      </div>
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Reading it</h3></div>
        <div class="calc-result-panel__body calc-note">
          <p><strong>Create's turn size is a placement distance, not a radius.</strong> The radius
          shown here is a planning proxy from <code>R ≈ turnSize / tan(θ/2)</code>. It is not a claim
          about the mod's internal curve geometry.</p>
          <p><strong>One scale cannot do everything.</strong> At ${fmt(scale, 2)} m/block, a 120 m
          main-line curve is ${fmt(metresToBlocks(120, scale), 0)} blocks in radius, while Create's
          minimum 90° bend corresponds to about ${fmt(min90, 0)} m. Choose whether train size, route
          geometry or station detail matters most, and state the compromise.</p>
        </div>
      </div>`;
  }
);

/* ------------------------------------------------------------------ */
/* Locomotive comparison                                               */
/* ------------------------------------------------------------------ */

bindTool(
  "loco",
  qs("#calc-loco"),
  { "loco-speed": 70, "loco-friction": 0.25 },
  (v) => {
    const speed = Number(v["loco-speed"]) || 0;
    const friction = Number(v["loco-friction"]) || 0.25;
    const rows = LOCOMOTIVES.map((loco) => {
      const computed = tractiveEffortLbf(loco);
      const comparison = teComparison(loco);
      const factor = factorOfAdhesion(computed, loco.adhesiveWeightLT);
      const adhesion = adhesionLimitedTeLbf(loco.adhesiveWeightLT, friction);
      const usable = Math.min(computed, adhesion);
      const hp = powerHp(usable, speed);
      return `<tr>
        <td><strong>${escapeHtml(loco.name)}</strong><small>${escapeHtml(loco.example)}</small></td>
        <td>${escapeHtml(loco.whyte)}</td>
        <td class="num">${fmt(computed, 0)}</td>
        <td class="num">${fmt(loco.publishedTeLbf, 0)}<small>${fmtSigned(comparison.deltaPct, 1)}%</small></td>
        <td class="num">${fmt(factor, 1)} : 1</td>
        <td class="num">${fmt(adhesion, 0)}</td>
        <td class="num">${fmt(hp, 0)}</td>
        <td class="num">${fmt(loco.adhesiveWeightLT, 2)}${loco.adhesiveEstimated ? " <small>est.</small>" : ""}</td>
        <td class="num">${fmt(locoLengthM(loco), 1)}</td>
      </tr>`;
    }).join("");

    return `
      <div class="calc-result-panel" style="margin-top:1rem">
        <div class="calc-result-panel__head"><h3>Comparison</h3><span class="tag tag--info">${fmt(speed, 0)} km/h · μ ${fmt(friction, 2)}</span></div>
        <div class="calc-result-panel__body" style="padding:0">
          <div class="table-wrap" style="margin:0;border:0;border-radius:0">
            <table class="data loco-table">
              <thead><tr>
                <th>Locomotive</th><th>Whyte</th><th class="num">TE calc</th><th class="num">TE pub.</th>
                <th class="num">F. adhesion</th><th class="num">Adhesion limit</th><th class="num">Power</th>
                <th class="num">Adhesive LT</th><th class="num">Length m</th>
              </tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="calc-result-panel">
        <div class="calc-result-panel__head"><h3>Notes</h3></div>
        <div class="calc-result-panel__body calc-note">
          <p><strong>TE calc</strong> uses <code>0.85 · d² · s · p / w × (cylinders / 2)</code>.
          <strong>TE pub.</strong> is the figure published in the cited source; the percentage is
          the difference. A few tenths of a percent is expected because published figures are rounded.</p>
          <p><strong>Power</strong> is the arithmetic product of the adhesion-limited TE and the
          chosen speed, not a measured drawbar curve. Steam TE falls with speed, so treat it as an
          upper bound. <strong>Adhesive LT</strong> is the weight on the driving wheels;
          <em>est.</em> marks values inferred from axle load or wheel arrangement because the cited
          source does not state them.</p>
          ${working(
            LOCOMOTIVES.map((loco) => [
              loco.name,
              `d ${fmt(loco.boreIn, 1)} in, s ${fmt(loco.strokeIn, 0)} in, p ${fmt(loco.pressurePsi, 0)} psi, w ${fmt(loco.driverIn, 1)} in, ${loco.cylinders} cyl → ${fmt(tractiveEffortLbf(loco), 0)} lbf`,
            ])
          )}
        </div>
      </div>`;
  }
);

// Keep the scroll position stable when the user changes tabs.
qsa("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const tabs = qs("[data-tabs]");
    if (tabs) tabs.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
