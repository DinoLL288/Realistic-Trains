import { mountChrome } from "../ui/chrome.js";
import { escapeHtml, qs, qsa, readoutGrid, emptyState } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import {
  getCalculatorInputs,
  setCalculatorInputs,
  getSettings,
  saveDesign,
  getDesigns,
  deleteDesign,
} from "../core/storage.js";
import {
  evaluateDesign,
  countFindings,
  severityLabel,
  ROUTE_CLASSES,
  DEFAULT_DESIGN,
} from "../core/evaluate.js";
import { LOCOMOTIVES } from "../core/locomotives.js";
import { getReference } from "../data/references.js";
import { fmt, fmtSigned } from "../core/units.js";

mountChrome("evaluator");

const app = qs("#evaluatorApp");
const settings = getSettings();
let currentDesignId = null;

/* ------------------------------------------------------------------ */
/* Form helpers                                                        */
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
  const id = `eval-${key}`;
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

function check(key, label, checked) {
  return `<label class="check field-span-2">
    <input type="checkbox" data-key="${key}" ${checked ? "checked" : ""}>
    <span>${escapeHtml(label)}</span>
  </label>`;
}

function readForm(form) {
  const values = {};
  qsa("[data-key]", form).forEach((input) => {
    const key = input.dataset.key;
    if (input.type === "checkbox") values[key] = input.checked;
    else if (input.tagName === "SELECT") values[key] = input.value;
    else if (input.type === "number") {
      const raw = input.value.trim();
      values[key] = raw === "" ? 0 : Number(raw);
    } else values[key] = input.value;
  });
  return values;
}

function fillForm(form, values) {
  qsa("[data-key]", form).forEach((input) => {
    const key = input.dataset.key;
    if (!(key in values)) return;
    if (input.type === "checkbox") input.checked = Boolean(values[key]);
    else input.value = values[key];
  });
  updateCustomVisibility();
}

function updateCustomVisibility() {
  const select = qs('[data-key="locoId"]');
  const host = qs("#customLocoFields");
  if (!select || !host) return;
  host.hidden = select.value !== "custom";
}

/* ------------------------------------------------------------------ */
/* Page shell                                                          */
/* ------------------------------------------------------------------ */

const initialValues = {
  ...DEFAULT_DESIGN,
  scaleMPerBlock: settings.scaleMPerBlock || DEFAULT_DESIGN.scaleMPerBlock,
  ...(getCalculatorInputs("evaluator") || {}),
};

app.innerHTML = `
  <section class="tool-hero">
    <div class="page">
      <p class="eyebrow">Design check</p>
      <h1>What will bite you, and why</h1>
      <p class="lede">
        Enter the route and the train. The evaluator checks curvature, cant, gradients, power,
        adhesion, braking, platforms, loops, servicing and Create's placement limits. Each finding
        separates what was <strong>historically typical</strong>, what is <strong>technically
        possible</strong> and what is <strong>recommended</strong> for this class of line.
      </p>
      <div class="tool-meta">
        <span>Conservative combined worst case</span>
        <span>Explainable findings</span>
        <span>Saved designs stay in this browser</span>
      </div>
    </div>
  </section>

  <div class="page tool-section">
    <div class="eval-layout">
      <aside class="panel eval-form">
        <div class="panel__head"><h3>Route and train</h3></div>
        <div class="panel__body">
          <form id="designForm" autocomplete="off">
            <fieldset class="fieldset">
              <legend>Identity</legend>
              <div class="form-grid">
                ${field("designName", "Design name", "My railway", { type: "text", span: true })}
                ${field(
                  "routeClass",
                  "Route class",
                  initialValues.routeClass,
                  {
                    options: Object.entries(ROUTE_CLASSES).map(([value, meta]) => ({
                      value,
                      label: meta.label,
                    })),
                    span: true,
                  }
                )}
              </div>
            </fieldset>

            <fieldset class="fieldset">
              <legend>Alignment</legend>
              <div class="form-grid">
                ${field("scaleMPerBlock", "Block scale", initialValues.scaleMPerBlock, {
                  unit: "m/block",
                  min: 0.1,
                  step: 0.1,
                })}
                ${field("speedKmh", "Design speed", initialValues.speedKmh, { unit: "km/h", min: 1 })}
                ${field("minRadiusM", "Minimum radius", initialValues.minRadiusM, { unit: "m", min: 1 })}
                ${field("maxGradePct", "Maximum grade", initialValues.maxGradePct, { unit: "%", step: 0.1 })}
                ${field("cantMm", "Cant", initialValues.cantMm, { unit: "mm", min: 0, max: 250 })}
                ${field("cantDeficiencyMm", "Cant deficiency limit", initialValues.cantDeficiencyMm, { unit: "mm", min: 0 })}
                ${field("longestStraightM", "Longest straight", initialValues.longestStraightM, { unit: "m", min: 0 })}
              </div>
            </fieldset>

            <fieldset class="fieldset">
              <legend>Train</legend>
              <div class="form-grid">
                ${field(
                  "locoId",
                  "Locomotive",
                  initialValues.locoId,
                  {
                    options: [
                      ...LOCOMOTIVES.map((loco) => ({ value: loco.id, label: `${loco.name} (${loco.whyte})` })),
                      { value: "custom", label: "Custom locomotive" },
                    ],
                    span: true,
                  }
                )}
                <div id="customLocoFields" class="form-grid field-span-2" hidden>
                  ${field("customLocoName", "Custom name", initialValues.customLocoName, { type: "text" })}
                  ${field("customTeLbf", "Tractive effort", initialValues.customTeLbf, { unit: "lbf", min: 0 })}
                  ${field("customAdhesiveWeightLT", "Adhesive weight", initialValues.customAdhesiveWeightLT, {
                    unit: "long tons",
                    min: 0,
                    hint: "Weight on the driving wheels.",
                  })}
                </div>
                ${field("trainMassT", "Train mass", initialValues.trainMassT, { unit: "t", min: 0 })}
                ${field("trainLengthM", "Train length", initialValues.trainLengthM, { unit: "m", min: 0 })}
                ${field("coachLengthM", "Coach length", initialValues.coachLengthM, { unit: "m", min: 1 })}
                ${field("brakeRatioPct", "Brake ratio", initialValues.brakeRatioPct, { unit: "%", min: 1 })}
                ${field("rollingResistanceNPerTonne", "Rolling resistance", initialValues.rollingResistanceNPerTonne, {
                  unit: "N/t",
                  min: 0,
                  hint: "15–30 N/t is a planning range for good track.",
                })}
              </div>
            </fieldset>

            <fieldset class="fieldset">
              <legend>Stations, loops and blocks</legend>
              <div class="form-grid">
                ${field("platformLengthM", "Platform length", initialValues.platformLengthM, { unit: "m", min: 0 })}
                ${field("loopLengthM", "Passing loop", initialValues.loopLengthM, { unit: "m", min: 0 })}
                ${field("signalSpacingM", "Signal spacing", initialValues.signalSpacingM, { unit: "m", min: 0 })}
                ${field("stationSpacingM", "Station spacing", initialValues.stationSpacingM, { unit: "m", min: 0 })}
                ${field("junctionSpacingM", "Junction spacing", initialValues.junctionSpacingM, { unit: "m", min: 0 })}
              </div>
            </fieldset>

            <fieldset class="fieldset">
              <legend>Layout questions</legend>
              <div class="form-grid">
                ${check("hasJunctions", "The route has junctions or turnouts", initialValues.hasJunctions)}
                ${check("junctionOnCurve", "At least one turnout sits on a curve", initialValues.junctionOnCurve)}
                ${check("curveAndGrade", "A curve and a gradient share the same track piece", initialValues.curveAndGrade)}
                ${check("hasReverseCurves", "Reverse curves follow one another directly", initialValues.hasReverseCurves)}
              </div>
            </fieldset>

            <div class="btn-row">
              <button class="btn btn--primary" type="submit">Check design</button>
              <button class="btn" type="button" id="saveDesign">Save</button>
              <button class="btn btn--ghost" type="button" id="saveAsNew">Save as new</button>
              <button class="btn btn--ghost" type="button" id="newDesign">New</button>
            </div>
            <p class="calc-note" style="margin:.7rem 0 0">
              Inputs are remembered in this browser. The evaluator combines the steepest grade,
              sharpest curve and rolling resistance even if they occur in different places, and it
              uses starting tractive effort for the climb. That is deliberately conservative.
            </p>
          </form>
        </div>
      </aside>

      <div class="eval-results">
        <div id="resultSummary"></div>
        <div class="panel">
          <div class="panel__head">
            <h3>Inside the evaluation</h3>
            <span class="tag tag--info" id="metricBadge">—</span>
          </div>
          <div class="panel__body" id="resultMetrics"></div>
        </div>
        <div>
          <div class="tool-head" style="margin-bottom:.7rem">
            <h2 style="font-size:1.25rem">Findings</h2>
            <p>Sorted by severity. “Checks out” findings are kept visible so the reasoning is symmetric.</p>
          </div>
          <div id="resultFindings"></div>
        </div>
        <div class="panel">
          <div class="panel__head"><h3>Saved designs</h3><span class="tag" id="savedCount">0</span></div>
          <div class="panel__body">
            <div id="savedDesigns"></div>
            <p class="calc-note" style="margin:.7rem 0 0">
              Saved designs live in localStorage. Export everything from the
              <a href="reference.html#data">reference page</a> before clearing browser data.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
`;

const form = qs("#designForm");
fillForm(form, initialValues);

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function summaryHTML(result) {
  const counts = countFindings(result.findings);
  const copy = {
    blocked: "At least one critical issue means the design cannot work as drawn. Fix those first; the cautions may change.",
    compromises: "Nothing is outright impossible, but there are compromises. Read the cautions as decisions, not failures.",
    sound: "No critical or caution findings. Keep the notes in mind if the train or the route changes.",
  };
  const title = {
    blocked: "Needs changes",
    compromises: "Workable, with compromises",
    sound: "Checks out",
  };
  return `<div class="summary summary--${result.status}">
    <div class="summary__status">
      <span class="tag tag--${result.status === "blocked" ? "critical" : result.status === "compromises" ? "caution" : "ok"}">${
        result.standards.label
      }</span>
      <h2>${title[result.status]}</h2>
      <p>${copy[result.status]}</p>
    </div>
    <div class="summary__counts">
      <span class="is-critical"><strong>${counts.critical}</strong>critical</span>
      <span class="is-caution"><strong>${counts.caution}</strong>caution</span>
      <span class="is-ok"><strong>${counts.ok}</strong>checks out</span>
      <span><strong>${counts.info}</strong>notes</span>
    </div>
  </div>`;
}

function metricsHTML(result) {
  const m = result.metrics;
  return readoutGrid([
    { label: "Locomotive", value: escapeHtml(m.locoName) },
    { label: "Tractive effort", value: `${fmt(m.teKN, 1)} <small>kN</small>`, note: `${fmt(m.teLbf, 0)} lbf computed.` },
    { label: "Force required", value: `${fmt(m.requiredTeKN, 1)} <small>kN</small>`, note: `${fmt(m.totalResistanceNPerTonne, 1)} N/t total.` },
    { label: "Power margin", value: `${fmtSigned(m.powerMarginPct, 0, "%")}`, kind: m.powerMarginPct < 0 ? "bad" : m.powerMarginPct < 20 ? "warn" : "good" },
    { label: "Factor of adhesion", value: `${fmt(m.factorOfAdhesion, 1)} : 1`, note: `μ ≈ ${fmt(m.muRequired, 2)}.` },
    { label: "Equilibrium cant", value: `${fmt(m.equilibriumCantMm, 0)} <small>mm</small>`, note: `Deficiency ${fmt(m.cantDeficiencyMm, 0)} mm.` },
    { label: "Curve in blocks", value: `${fmt(m.radiusBlocks, 1)} <small>blocks</small>`, note: `Permissible ${fmt(m.permissibleSpeedKmh, 0)} km/h.` },
    { label: "Stopping distance", value: `${fmt(m.stoppingDistanceM, 0)} <small>m</small>`, note: `Signal spacing ${fmt(m.signalSpacingM, 0)} m.` },
    { label: "Create top speed", value: `${fmt(m.createSpeedLimitKmh, 0)} <small>km/h</small>`, note: `At ${fmt(result.inputs.scaleMPerBlock, 1)} m/block.` },
    { label: "Train in blocks", value: `${fmt(m.trainBlocks, 0)} <small>blocks</small>`, note: `Acceleration ${fmt(m.createAccelerationMps2, 1)} m/s².` },
  ]);
}

function basisHTML(basis) {
  if (!basis) return "";
  const order = [
    ["typical", "Historically typical"],
    ["possible", "Technically possible"],
    ["recommended", "Recommended"],
  ];
  return `<div class="basis">${order
    .map(
      ([key, label]) =>
        `<div class="basis__item basis__item--${key}"><span class="basis__label">${label}</span>${escapeHtml(
          basis[key] || "—"
        )}</div>`
    )
    .join("")}</div>`;
}

function findingHTML(finding) {
  const refs = (finding.refs || [])
    .map((id) => getReference(id))
    .filter(Boolean)
    .map(
      (ref) =>
        `<a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          ref.title
        )}</a>`
    )
    .join("");
  return `<article class="finding finding--${finding.severity}" id="finding-${escapeHtml(finding.id)}">
    <div class="finding__head">
      <span class="tag tag--${finding.severity}">${severityLabel(finding.severity)}</span>
      <h3 class="finding__title">${escapeHtml(finding.title)}</h3>
    </div>
    <div class="finding__body">
      <p class="finding__detail">${escapeHtml(finding.detail)}</p>
      <div class="finding__why"><strong>Why</strong>${escapeHtml(finding.why)}</div>
      ${basisHTML(finding.basis)}
      <div class="finding__action"><strong>What to do</strong>${escapeHtml(finding.action)}</div>
      ${refs ? `<div class="finding__refs">${refs}</div>` : ""}
    </div>
  </article>`;
}

function renderResults(result) {
  qs("#resultSummary").innerHTML = summaryHTML(result);
  qs("#resultMetrics").innerHTML = metricsHTML(result);
  qs("#metricBadge").textContent = `${result.findings.length} findings`;
  qs("#resultFindings").innerHTML = result.findings.map(findingHTML).join("");
}

/* ------------------------------------------------------------------ */
/* Saved designs                                                       */
/* ------------------------------------------------------------------ */

function statusTag(status) {
  const kind = status === "blocked" ? "critical" : status === "compromises" ? "caution" : "ok";
  const label = status === "blocked" ? "needs changes" : status === "compromises" ? "compromises" : "sound";
  return `<span class="tag tag--${kind}">${label}</span>`;
}

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function renderSaved() {
  const designs = getDesigns();
  qs("#savedCount").textContent = String(designs.length);
  const host = qs("#savedDesigns");
  if (!designs.length) {
    host.innerHTML = emptyState("No saved designs", "Run a check, then press Save.");
    return;
  }
  host.innerHTML = `<div class="saved-list">${designs
    .map((design) => {
      let status = "compromises";
      try {
        status = evaluateDesign(design.values || {}).status;
      } catch {
        /* keep the fallback */
      }
      return `<div class="saved-item">
        <div>
          <span class="saved-item__name">${escapeHtml(design.name || "Untitled design")}</span>
          <span class="saved-item__meta">${formatDate(design.savedAt)} · ${statusTag(status)}</span>
        </div>
        <div class="saved-item__actions">
          <button class="btn btn--sm" type="button" data-action="load" data-id="${escapeHtml(design.id)}">Load</button>
          <button class="btn btn--sm btn--danger" type="button" data-action="delete" data-id="${escapeHtml(design.id)}">Delete</button>
        </div>
      </div>`;
    })
    .join("")}</div>`;
}

qs("#savedDesigns").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  if (button.dataset.action === "delete") {
    if (!window.confirm("Delete this saved design?")) return;
    deleteDesign(id);
    if (currentDesignId === id) currentDesignId = null;
    renderSaved();
    toast("Design deleted.");
    return;
  }
  if (button.dataset.action === "load") {
    const design = getDesigns().find((item) => item.id === id);
    if (!design) return;
    currentDesignId = design.id;
    fillForm(form, { ...DEFAULT_DESIGN, ...(design.values || {}) });
    if (design.name) {
      const nameInput = qs('[data-key="designName"]');
      if (nameInput) nameInput.value = design.name;
    }
    evaluateNow();
    toast(`Loaded “${design.name || "design"}”.`);
    qs("#resultSummary").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

/* ------------------------------------------------------------------ */
/* Evaluation lifecycle                                                */
/* ------------------------------------------------------------------ */

function evaluateNow({ persist = true } = {}) {
  const values = readForm(form);
  const result = evaluateDesign(values);
  renderResults(result);
  if (persist) {
    try {
      setCalculatorInputs("evaluator", values);
    } catch {
      /* storage can be unavailable */
    }
  }
  return { values, result };
}

form.addEventListener("input", () => evaluateNow());
form.addEventListener("change", () => {
  updateCustomVisibility();
  evaluateNow();
});

qs('[data-key="locoId"]').addEventListener("change", updateCustomVisibility);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  evaluateNow();
  toast("Design checked.");
});

qs("#saveDesign").addEventListener("click", () => {
  const { values } = evaluateNow();
  const name = values.designName?.trim() || "Untitled design";
  const entry = saveDesign({
    ...(currentDesignId ? { id: currentDesignId } : {}),
    name,
    values,
  });
  currentDesignId = entry.id;
  renderSaved();
  toast(`Saved “${name}”.`);
});

qs("#saveAsNew").addEventListener("click", () => {
  const { values } = evaluateNow();
  currentDesignId = null;
  const name = values.designName?.trim() || "Untitled design";
  const entry = saveDesign({ name: `${name} (copy)`, values });
  currentDesignId = entry.id;
  renderSaved();
  toast(`Saved as “${name} (copy)”.`);
});

qs("#newDesign").addEventListener("click", () => {
  currentDesignId = null;
  fillForm(form, {
    ...DEFAULT_DESIGN,
    designName: "My railway",
    scaleMPerBlock: settings.scaleMPerBlock || DEFAULT_DESIGN.scaleMPerBlock,
  });
  evaluateNow();
  toast("Started a new design.");
});

renderSaved();
evaluateNow({ persist: false });
