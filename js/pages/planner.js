import { mountChrome } from "../ui/chrome.js";
import { escapeHtml, qs, qsa, emptyState, download, debounce } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import {
  setCalculatorInputs,
  getCalculatorInputs,
  savePlannerDraft,
  getPlannerDrafts,
  deletePlannerDraft,
  getSettings,
} from "../core/storage.js";
import {
  computePlan,
  createDemoPlan,
  newElement,
  moveElement,
  duplicateElement,
  elementLengthM,
  planToMarkdown,
  ELEMENT_TYPES,
  DEFAULT_PLAN_OPTIONS,
} from "../core/planner-model.js";
import { ROUTE_CLASSES } from "../core/evaluate.js";
import { REFERENCES_BY_ID } from "../data/references.js";
import { fmt } from "../core/units.js";

mountChrome("planner");

const app = qs("#plannerApp");
const settings = getSettings();
const WORKING_KEY = "planner-working";

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

function normalisePlan(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const elements = Array.isArray(source.elements)
    ? source.elements
        .filter((element) => element && ELEMENT_TYPES[element.type])
        .map((element) => ({ ...structuredCloneSafe(ELEMENT_TYPES[element.type].defaults), ...element }))
    : createDemoPlan().elements;
  return {
    id: source.id || null,
    name: source.name || "Untitled route",
    notes: source.notes || "",
    options: { ...DEFAULT_PLAN_OPTIONS, ...(source.options || {}) },
    elements,
  };
}

function structuredCloneSafe(value) {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      /* fall through */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

const savedWorking = getCalculatorInputs(WORKING_KEY);
let plan = normalisePlan(
  savedWorking && Array.isArray(savedWorking.elements)
    ? savedWorking
    : {
        ...createDemoPlan(),
        options: {
          ...DEFAULT_PLAN_OPTIONS,
          scaleMPerBlock: settings.scaleMPerBlock || DEFAULT_PLAN_OPTIONS.scaleMPerBlock,
        },
      }
);
let editingId = null;
let model = computePlan(plan.elements, plan.options);

const persistWorking = debounce(() => {
  try {
    setCalculatorInputs(WORKING_KEY, plan);
  } catch {
    /* storage can be unavailable */
  }
}, 260);

/* ------------------------------------------------------------------ */
/* Small form helpers                                                  */
/* ------------------------------------------------------------------ */

function numberField(value, attrs = "", label = "", unit = "") {
  return `<label class="field">
    ${label ? `<span class="label">${escapeHtml(label)}</span>` : ""}
    <span class="input-group">
      <input class="input" type="number" step="any" value="${escapeHtml(value)}" ${attrs}>
      ${unit ? `<span class="unit">${escapeHtml(unit)}</span>` : ""}
    </span>
  </label>`;
}

function optionField(key, label, value, opts = {}) {
  const { unit = "", step = "any", min = "", hint = "", options = null } = opts;
  if (options) {
    return `<div class="field">
      <label for="opt-${key}">${escapeHtml(label)}</label>
      <select class="select" id="opt-${key}" data-option="${key}">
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
  return `<div class="field">
    <label for="opt-${key}">${escapeHtml(label)}</label>
    <div class="input-group">
      <input class="input" id="opt-${key}" data-option="${key}" type="number" step="${step}" ${
    min !== "" ? `min="${min}"` : ""
  } value="${escapeHtml(value)}">
      ${unit ? `<span class="unit">${escapeHtml(unit)}</span>` : ""}
    </div>
    ${hint ? `<span class="hint">${escapeHtml(hint)}</span>` : ""}
  </div>`;
}

function editorInput(element, field, label, opts = {}) {
  const { unit = "", step = "any", type = "number", min = "", options = null } = opts;
  const value = element[field] ?? "";
  if (options) {
    return `<label class="field">
      <span class="label">${escapeHtml(label)}</span>
      <select class="select" data-field="${field}">
        ${options
          .map(
            (option) =>
              `<option value="${escapeHtml(option.value)}"${
                String(option.value) === String(value) ? " selected" : ""
              }>${escapeHtml(option.label)}</option>`
          )
          .join("")}
      </select>
    </label>`;
  }
  return `<label class="field">
    <span class="label">${escapeHtml(label)}</span>
    ${
      type === "checkbox"
        ? `<span class="check"><input type="checkbox" data-field="${field}" ${
            value ? "checked" : ""
          }><span>Yes</span></span>`
        : `<span class="input-group">
            <input class="input" type="${type}" step="${step}" ${
            min !== "" ? `min="${min}"` : ""
          } data-field="${field}" value="${escapeHtml(value)}">
            ${unit ? `<span class="unit">${escapeHtml(unit)}</span>` : ""}
          </span>`
    }
  </label>`;
}

function editorFields(element) {
  const name = editorInput(element, "name", "Name", { type: "text" });
  switch (element.type) {
    case "straight":
      return `${name}
        ${editorInput(element, "lengthM", "Length", { unit: "m", min: 0 })}
        ${editorInput(element, "gradePct", "Gradient", { unit: "%", step: 0.1 })}`;
    case "curve":
      return `${name}
        ${editorInput(element, "radiusM", "Radius", { unit: "m", min: 0 })}
        ${editorInput(element, "angleDeg", "Turn angle", { unit: "°", min: 0, step: 1 })}
        ${editorInput(element, "direction", "Direction", {
          options: [
            { value: "right", label: "Right" },
            { value: "left", label: "Left" },
          ],
        })}
        ${editorInput(element, "gradePct", "Gradient", { unit: "%", step: 0.1 })}`;
    case "station":
      return `${name}
        ${editorInput(element, "platformM", "Platform", { unit: "m", min: 0 })}
        ${editorInput(element, "coachCount", "Coaches", { min: 0, step: 1 })}`;
    case "loop":
      return `${name}
        ${editorInput(element, "lengthM", "Loop length", { unit: "m", min: 0 })}`;
    case "junction":
      return `${name}
        ${editorInput(element, "branchAngleDeg", "Branch angle", { unit: "°", min: 1, step: 1 })}`;
    case "siding":
      return `${name}
        ${editorInput(element, "lengthM", "Siding length", { unit: "m", min: 0 })}
        ${editorInput(element, "branchAngleDeg", "Branch angle", { unit: "°", min: 1, step: 1 })}`;
    case "signal":
      return name;
    case "turntable":
      return `${name}
        ${editorInput(element, "diameterM", "Table diameter", { unit: "m", min: 0 })}`;
    default:
      return name;
  }
}

function elementMeta(element) {
  if (element.type === "straight") return `${fmt(Number(element.lengthM) || 0, 0)} m · ${fmt(Number(element.gradePct) || 0, 1)}%`;
  if (element.type === "curve")
    return `R ${fmt(Number(element.radiusM) || 0, 0)} m · ${fmt(Number(element.angleDeg) || 0, 0)}° ${element.direction || "right"}`;
  if (element.type === "station") return `platform ${fmt(Number(element.platformM) || 0, 0)} m · ${fmt(Number(element.coachCount) || 0, 0)} coaches`;
  if (element.type === "loop") return `${fmt(Number(element.lengthM) || 0, 0)} m loop`;
  if (element.type === "siding") return `${fmt(Number(element.lengthM) || 0, 0)} m siding`;
  if (element.type === "junction") return `${fmt(Number(element.branchAngleDeg) || 0, 0)}° branch`;
  if (element.type === "turntable") return `${fmt(Number(element.diameterM) || 0, 0)} m table`;
  return ELEMENT_TYPES[element.type]?.summary || "";
}

/* ------------------------------------------------------------------ */
/* Page shell                                                          */
/* ------------------------------------------------------------------ */

app.innerHTML = `
  <section class="tool-hero">
    <div class="page">
      <p class="eyebrow">Route planner</p>
      <h1>Sketch the line before you lay it</h1>
      <p class="lede">
        Build a route from straights, curves, stations, loops, junctions, sidings, signals and
        turntables. The sketch shows chainage, curvature and gradient, then checks the result
        against real practice and Create's placement limits.
      </p>
      <div class="tool-meta">
        <span>Metres and blocks side by side</span>
        <span>Sketch geometry, not CAD</span>
        <span>Drafts saved in this browser</span>
      </div>
    </div>
  </section>

  <div class="page planner-shell">
    <div class="planner-top">
      <div class="plan-title-card">
        <label class="field">
          <span class="label">Route name</span>
          <input class="input" id="planName" type="text" value="${escapeHtml(plan.name)}">
        </label>
        <label class="field">
          <span class="label">Notes</span>
          <textarea class="textarea" id="planNotes" placeholder="Purpose, traffic, constraints, compromises…">${escapeHtml(
            plan.notes
          )}</textarea>
        </label>
        <div class="plan-actions">
          <button class="btn btn--primary btn--sm" type="button" id="saveDraft">Save draft</button>
          <button class="btn btn--sm" type="button" id="exportMd">Export Markdown</button>
          <button class="btn btn--sm" type="button" id="loadDemo">Load example</button>
          <button class="btn btn--ghost btn--sm" type="button" id="clearPlan">Clear</button>
        </div>
      </div>

      <div class="plan-panel plan-options">
        <div class="plan-panel__head"><h2>Plan options</h2></div>
        <div class="plan-panel__body">
          <div class="form-grid">
            ${optionField("scaleMPerBlock", "Block scale", plan.options.scaleMPerBlock, {
              unit: "m/block",
              min: 0.1,
              step: 0.1,
            })}
            ${optionField("routeClass", "Route class", plan.options.routeClass, {
              options: Object.entries(ROUTE_CLASSES).map(([value, meta]) => ({
                value,
                label: meta.label,
              })),
            })}
            ${optionField("speedKmh", "Design speed", plan.options.speedKmh, { unit: "km/h", min: 1 })}
            ${optionField("trainLengthM", "Train length", plan.options.trainLengthM, { unit: "m", min: 0 })}
            ${optionField("coachLengthM", "Coach length", plan.options.coachLengthM, { unit: "m", min: 1 })}
            ${optionField("locoLengthM", "Locomotive length", plan.options.locoLengthM, { unit: "m", min: 0 })}
            ${optionField("brakeRatioPct", "Brake ratio", plan.options.brakeRatioPct, { unit: "%", min: 1 })}
            ${optionField("brakeFriction", "Wheel/rail friction", plan.options.brakeFriction, {
              min: 0.05,
              max: 0.4,
              step: 0.01,
            })}
            ${optionField("reactionS", "Reaction time", plan.options.reactionS, { unit: "s", min: 0, step: 0.5 })}
          </div>
          <p class="calc-note" style="margin:.75rem 0 0">
            The sketch uses one block scale for the whole route. Changing it alters the block
            length of every element and the Create checks, not the metre geometry.
          </p>
        </div>
      </div>
    </div>

    <div class="planner-layout">
      <aside class="planner-side">
        <div class="plan-panel">
          <div class="plan-panel__head"><h2>Elements</h2><span class="tag" id="elementCount">0</span></div>
          <div class="element-add">
            <select class="select" id="elementType" aria-label="Element type">
              ${Object.entries(ELEMENT_TYPES)
                .map(
                  ([value, meta]) =>
                    `<option value="${value}">${escapeHtml(meta.label)} — ${escapeHtml(meta.group)}</option>`
                )
                .join("")}
            </select>
            <button class="btn btn--sm" type="button" id="addElement">Add</button>
          </div>
          <div class="plan-panel__body plan-panel__body--flush">
            <ul class="element-list" id="elementList"></ul>
          </div>
        </div>

        <div class="plan-panel" style="margin-top:1.2rem">
          <div class="plan-panel__head"><h2>Saved drafts</h2><span class="tag" id="draftCount">0</span></div>
          <div class="plan-panel__body">
            <div id="savedDrafts"></div>
            <p class="calc-note" style="margin:.7rem 0 0">
              Drafts are kept in localStorage. Export Markdown for a durable copy, or use the
              <a href="reference.html#data">reference page</a> to back up all site data.
            </p>
          </div>
        </div>
      </aside>

      <div class="planner-main">
        <div class="plan-panel">
          <div class="plan-panel__head">
            <h2>Route sketch</h2>
            <span class="tag tag--info" id="mapBadge">—</span>
          </div>
          <div class="plan-map" id="planMap"></div>
          <div class="map-legend">
            <span><i></i>Station / loop / junction</span>
            <span><i class="is-signal"></i>Signal</span>
            <span><i class="is-turntable"></i>Turntable</span>
            <span><i class="is-curve"></i>Curve</span>
          </div>
        </div>

        <div class="plan-panel">
          <div class="plan-panel__head">
            <h2>Gradient profile</h2>
            <span class="tag" id="profileBadge">—</span>
          </div>
          <div class="elevation" id="planElevation"></div>
        </div>

        <div class="plan-panel">
          <div class="plan-panel__head"><h2>Summary</h2></div>
          <div class="plan-panel__body">
            <div class="plan-stats" id="planStats"></div>
          </div>
        </div>

        <div class="plan-panel">
          <div class="plan-panel__head">
            <h2>Checks</h2>
            <span class="tag" id="issueCount">0</span>
          </div>
          <div class="plan-panel__body">
            <div class="issue-list" id="planIssues"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
`;

/* ------------------------------------------------------------------ */
/* Rendering: element list                                             */
/* ------------------------------------------------------------------ */

function renderList() {
  const host = qs("#elementList");
  qs("#elementCount").textContent = String(plan.elements.length);
  if (!plan.elements.length) {
    host.innerHTML = `<li class="planner-empty">No elements yet. Add a straight, curve or station above.</li>`;
    return;
  }
  host.innerHTML = plan.elements
    .map((element, index) => {
      const meta = ELEMENT_TYPES[element.type];
      const editing = element.id === editingId;
      return `<li class="element-row${editing ? " is-editing" : ""} is-${element.type}" data-el-id="${escapeHtml(
        element.id
      )}">
        <div class="element-row__inner">
          <span class="element-row__type" aria-hidden="true">${escapeHtml(
            element.type.slice(0, 2)
          )}</span>
          <div class="element-row__main">
            <span class="element-row__name">${escapeHtml(element.name || meta.label)}</span>
            <span class="element-row__meta">${escapeHtml(elementMeta(element))}</span>
          </div>
          <div class="element-row__actions">
            <button class="icon-btn" type="button" data-action="up" data-id="${escapeHtml(
              element.id
            )}" title="Move up" aria-label="Move up" ${index === 0 ? "disabled" : ""}>↑</button>
            <button class="icon-btn" type="button" data-action="down" data-id="${escapeHtml(
              element.id
            )}" title="Move down" aria-label="Move down" ${
              index === plan.elements.length - 1 ? "disabled" : ""
            }>↓</button>
            <button class="icon-btn" type="button" data-action="duplicate" data-id="${escapeHtml(
              element.id
            )}" title="Duplicate" aria-label="Duplicate">⧉</button>
            <button class="icon-btn" type="button" data-action="edit" data-id="${escapeHtml(
              element.id
            )}" title="Edit" aria-label="Edit">✎</button>
            <button class="icon-btn icon-btn--danger" type="button" data-action="delete" data-id="${escapeHtml(
              element.id
            )}" title="Delete" aria-label="Delete">✕</button>
          </div>
        </div>
        ${
          editing
            ? `<div class="element-editor">
                <div class="form-grid">${editorFields(element)}</div>
                <div class="element-editor__foot">
                  <button class="btn btn--sm btn--primary" type="button" data-action="done" data-id="${escapeHtml(
                    element.id
                  )}">Done</button>
                </div>
              </div>`
            : ""
        }
      </li>`;
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Rendering: map                                                      */
/* ------------------------------------------------------------------ */

function renderMap() {
  const host = qs("#planMap");
  const badge = qs("#mapBadge");
  if (!model.segments.length) {
    host.innerHTML = emptyState("Nothing to draw", "Add a straight or curve to start the route.");
    badge.textContent = "—";
    return;
  }
  const { bounds } = model;
  const span = Math.max(bounds.width, bounds.height, 1);
  const pad = span * 0.08 + 12;
  const W = bounds.width + pad * 2;
  const H = bounds.height + pad * 2;
  const tx = (x) => x - bounds.minX + pad;
  const ty = (y) => y - bounds.minY + pad; // south (+Z) down, like Minecraft maps

  const segments = model.segments
    .map((segment) => {
      const points = segment.points.map((point) => `${tx(point.x).toFixed(2)} ${ty(point.y).toFixed(2)}`);
      const d = `M ${points.join(" L ")}`;
      return `<path class="${segment.type === "curve" ? "track-curve" : "track"}" d="${d}"></path>`;
    })
    .join("");

  const features = model.features
    .map((feature) => {
      const x = tx(feature.x);
      const y = ty(feature.y);
      if (feature.type === "signal") {
        return `<circle class="feature-signal" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="3.2"></circle>`;
      }
      if (feature.type === "turntable") {
        return `<circle class="feature-turntable" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="5"></circle>`;
      }
      if (feature.type === "station") {
        const label = `<text class="map-label map-label--station" x="${(x + 7).toFixed(
          2
        )}" y="${(y - 5).toFixed(2)}">${escapeHtml(feature.name)}</text>`;
        return `<rect class="feature-dot" x="${(x - 4).toFixed(2)}" y="${(y - 4).toFixed(
          2
        )}" width="8" height="8" rx="1"></rect>${label}`;
      }
      const label =
        feature.type === "junction"
          ? `<text class="map-label" x="${(x + 7).toFixed(2)}" y="${(y - 5).toFixed(2)}">${escapeHtml(
              feature.name
            )}</text>`
          : "";
      return `<circle class="feature-dot" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="3"></circle>${label}`;
    })
    .join("");

  const start = `<circle class="start-mark" cx="${tx(0).toFixed(2)}" cy="${ty(0).toFixed(
    2
  )}" r="3.5"></circle>`;

  host.innerHTML = `<svg viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(
    1
  )}" role="img" aria-label="Route sketch">${segments}${features}${start}</svg>`;
  badge.textContent = `${model.segments.length} track pieces · ${model.features.length} features`;
}

/* ------------------------------------------------------------------ */
/* Rendering: elevation                                                */
/* ------------------------------------------------------------------ */

function renderElevation() {
  const host = qs("#planElevation");
  const badge = qs("#profileBadge");
  if (!model.segments.length || model.stats.totalLengthM <= 0) {
    host.innerHTML = emptyState("No profile yet", "The gradient profile appears when track is added.");
    badge.textContent = "—";
    return;
  }

  const vertices = model.vertices;
  const total = model.stats.totalLengthM;
  let maxEl = Math.max(...vertices.map((vertex) => vertex.elevation), 0);
  let minEl = Math.min(...vertices.map((vertex) => vertex.elevation), 0);
  if (maxEl - minEl < 1) {
    maxEl += 0.5;
    minEl -= 0.5;
  }
  const W = 1000;
  const H = 240;
  const left = 54;
  const right = 18;
  const top = 18;
  const bottom = 30;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const x = (distance) => left + (distance / total) * plotW;
  const y = (elevation) => top + ((maxEl - elevation) / (maxEl - minEl)) * plotH;

  const linePoints = vertices
    .map((vertex) => `${x(vertex.distance).toFixed(2)} ${y(vertex.elevation).toFixed(2)}`)
    .join(" L ");
  const baseline = y(minEl).toFixed(2);
  const area = `M ${x(0).toFixed(2)} ${baseline} L ${linePoints} L ${x(total).toFixed(
    2
  )} ${baseline} Z`;

  const grid = [0, 0.5, 1]
    .map((fraction) => {
      const yPos = top + fraction * plotH;
      const value = maxEl - fraction * (maxEl - minEl);
      return `<line class="profile-grid" x1="${left}" y1="${yPos.toFixed(2)}" x2="${(
        W - right
      ).toFixed(2)}" y2="${yPos.toFixed(2)}"></line>
        <text class="profile-label" x="${left - 8}" y="${(yPos + 3).toFixed(2)}" text-anchor="end">${fmt(
        value,
        1
      )} m</text>`;
    })
    .join("");

  const xLabels = [0, 0.5, 1]
    .map((fraction) => {
      const distance = total * fraction;
      return `<text class="profile-label" x="${x(distance).toFixed(2)}" y="${
        H - 10
      }" text-anchor="middle">${fmt(distance, 0)} m</text>`;
    })
    .join("");

  const markers = model.features
    .map((feature) => {
      const yPos = y(feature.elevation);
      return `<circle class="profile-feature" cx="${x(feature.distance).toFixed(2)}" cy="${yPos.toFixed(
        2
      )}" r="2.6"></circle>`;
    })
    .join("");

  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gradient profile">
    ${grid}
    <path class="profile-fill" d="${area}"></path>
    <path class="profile-line" d="M ${linePoints}"></path>
    <line class="profile-base" x1="${left}" y1="${baseline}" x2="${W - right}" y2="${baseline}"></line>
    ${markers}
    ${xLabels}
  </svg>`;
  const climb = model.stats.climbM;
  const descent = model.stats.descentM;
  badge.textContent = `↑ ${fmt(climb, 1)} m · ↓ ${fmt(descent, 1)} m`;
}

/* ------------------------------------------------------------------ */
/* Rendering: stats and issues                                         */
/* ------------------------------------------------------------------ */

function renderStats() {
  const s = model.stats;
  const stats = [
    { label: "Route length", value: `${fmt(s.totalLengthM, 0)} m` },
    { label: "In blocks", value: `${fmt(s.totalLengthBlocks, 0)}` },
    { label: "Climb", value: `${fmt(s.climbM, 1)} m` },
    { label: "Descent", value: `${fmt(s.descentM, 1)} m` },
    { label: "Max grade", value: `${fmt(s.maxGradePct, 2)}%` },
    { label: "Min radius", value: s.minRadiusM ? `${fmt(s.minRadiusM, 0)} m` : "—" },
    { label: "Curve total", value: `${fmt(s.curveDegrees, 0)}°` },
    { label: "Stations", value: fmt(s.stations, 0) },
    { label: "Loops", value: fmt(s.loops, 0) },
    { label: "Junctions", value: fmt(s.junctions, 0) },
    { label: "Signals", value: fmt(s.signals, 0) },
    { label: "Turntables", value: fmt(s.turntables, 0) },
  ];
  qs("#planStats").innerHTML = stats
    .map(
      (stat) =>
        `<div class="plan-stat"><div class="plan-stat__value">${escapeHtml(
          stat.value
        )}</div><div class="plan-stat__label">${escapeHtml(stat.label)}</div></div>`
    )
    .join("");
}

const SEVERITY_LABEL = { critical: "Critical", caution: "Caution", info: "Note" };

function renderIssues() {
  const host = qs("#planIssues");
  const issues = model.issues;
  qs("#issueCount").textContent = String(issues.length);
  if (!issues.length) {
    host.innerHTML = `<div class="issue-empty">No problems found by the sketch checks. A real design would still need a site survey, a signalling plan and a locomotive weight diagram.</div>`;
    return;
  }
  host.innerHTML = issues
    .map(
      (item) => `<article class="issue issue--${item.severity}">
        <div class="issue__head">
          <span class="issue__title">${escapeHtml(item.title)}</span>
          <span class="tag tag--${item.severity}">${SEVERITY_LABEL[item.severity] || item.severity}</span>
        </div>
        <p class="issue__detail">${escapeHtml(item.detail)}</p>
        ${item.where ? `<div class="issue__where">${escapeHtml(item.where)}</div>` : ""}
        ${
          (item.refs || []).length
            ? `<div class="issue__where">Sources: ${(item.refs || [])
                .map((id) => REFERENCES_BY_ID[id])
                .filter(Boolean)
                .map(
                  (ref) =>
                    `<a href="reference.html#${escapeHtml(ref.id)}">${escapeHtml(ref.title)}</a>`
                )
                .join(" · ")}</div>`
            : ""
        }
      </article>`
    )
    .join("");
}

/* ------------------------------------------------------------------ */
/* Rendering: saved drafts                                             */
/* ------------------------------------------------------------------ */

function renderDrafts() {
  const drafts = getPlannerDrafts();
  qs("#draftCount").textContent = String(drafts.length);
  const host = qs("#savedDrafts");
  if (!drafts.length) {
    host.innerHTML = emptyState("No saved drafts", "Press Save draft to keep this route.");
    return;
  }
  host.innerHTML = `<div class="saved-drafts">${drafts
    .map(
      (draft) => `<div class="saved-draft">
        <div>
          <span class="saved-draft__name">${escapeHtml(draft.name || "Untitled route")}</span>
          <span class="saved-draft__meta">${escapeHtml(
            `${(draft.elements || []).length} elements · ${draft.options?.scaleMPerBlock ?? "?"} m/block`
          )}</span>
        </div>
        <div class="saved-item__actions">
          <button class="btn btn--sm" type="button" data-draft="load" data-id="${escapeHtml(
            draft.id
          )}">Load</button>
          <button class="btn btn--sm btn--danger" type="button" data-draft="delete" data-id="${escapeHtml(
            draft.id
          )}">Delete</button>
        </div>
      </div>`
    )
    .join("")}</div>`;
}

/* ------------------------------------------------------------------ */
/* Render all previews                                                 */
/* ------------------------------------------------------------------ */

function recompute() {
  model = computePlan(plan.elements, plan.options);
}

function renderPreviews() {
  recompute();
  renderMap();
  renderElevation();
  renderStats();
  renderIssues();
}

function renderAll() {
  renderList();
  renderPreviews();
  renderDrafts();
}

/* ------------------------------------------------------------------ */
/* Events: identity and options                                        */
/* ------------------------------------------------------------------ */

qs("#planName").addEventListener("input", (event) => {
  plan.name = event.target.value;
  persistWorking();
});

qs("#planNotes").addEventListener("input", (event) => {
  plan.notes = event.target.value;
  persistWorking();
});

qsa("[data-option]").forEach((input) => {
  input.addEventListener("input", () => {
    const key = input.dataset.option;
    if (input.tagName === "SELECT") plan.options[key] = input.value;
    else plan.options[key] = Number(input.value) || 0;
    renderPreviews();
    persistWorking();
  });
  input.addEventListener("change", () => {
    const key = input.dataset.option;
    if (input.tagName === "SELECT") plan.options[key] = input.value;
    else plan.options[key] = Number(input.value) || 0;
    renderPreviews();
    persistWorking();
  });
});

/* ------------------------------------------------------------------ */
/* Events: element list                                                */
/* ------------------------------------------------------------------ */

qs("#addElement").addEventListener("click", () => {
  const type = qs("#elementType").value;
  const element = newElement(type);
  plan.elements.push(element);
  editingId = element.id;
  renderList();
  renderPreviews();
  persistWorking();
  const row = qs(`[data-el-id="${element.id}"]`);
  if (row) row.scrollIntoView({ block: "nearest" });
  toast(`${ELEMENT_TYPES[type].label} added.`);
});

qs("#elementList").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  const element = plan.elements.find((item) => item.id === id);
  if (!element) return;
  const action = button.dataset.action;

  if (action === "edit") {
    editingId = editingId === id ? null : id;
    renderList();
    return;
  }
  if (action === "done") {
    editingId = null;
    renderList();
    renderPreviews();
    return;
  }
  if (action === "up" || action === "down") {
    plan.elements = moveElement(plan.elements, id, action === "up" ? -1 : 1);
    renderAll();
    persistWorking();
    return;
  }
  if (action === "duplicate") {
    const before = plan.elements.length;
    const result = duplicateElement(plan.elements, id);
    if (!result || result === plan.elements) return;
    plan.elements = result.elements;
    if (plan.elements.length > before) editingId = result.id;
    renderAll();
    persistWorking();
    return;
  }
  if (action === "delete") {
    if (!window.confirm(`Delete “${element.name || ELEMENT_TYPES[element.type].label}”?`)) return;
    plan.elements = plan.elements.filter((item) => item.id !== id);
    if (editingId === id) editingId = null;
    renderAll();
    persistWorking();
  }
});

qs("#elementList").addEventListener("input", (event) => {
  const input = event.target.closest("[data-field]");
  if (!input) return;
  const row = input.closest("[data-el-id]");
  if (!row) return;
  const element = plan.elements.find((item) => item.id === row.dataset.elId);
  if (!element) return;
  const field = input.dataset.field;
  if (input.type === "checkbox") element[field] = input.checked;
  else if (input.tagName === "SELECT") element[field] = input.value;
  else if (input.type === "number") element[field] = input.value === "" ? 0 : Number(input.value);
  else element[field] = input.value;

  if (field === "name") {
    const nameNode = row.querySelector(".element-row__name");
    if (nameNode) nameNode.textContent = input.value || ELEMENT_TYPES[element.type].label;
  }
  const metaNode = row.querySelector(".element-row__meta");
  if (metaNode) metaNode.textContent = elementMeta(element);
  renderPreviews();
  persistWorking();
});

qs("#elementList").addEventListener("change", (event) => {
  const input = event.target.closest("[data-field]");
  if (!input) return;
  // Changes from select/checkbox are already handled by 'input'; re-render the
  // list so the row summary reflects them when editing ends.
  if (input.tagName === "SELECT" || input.type === "checkbox") {
    const row = input.closest("[data-el-id]");
    if (row) {
      const metaNode = row.querySelector(".element-row__meta");
      const element = plan.elements.find((item) => item.id === row.dataset.elId);
      if (metaNode && element) metaNode.textContent = elementMeta(element);
    }
  }
});

/* ------------------------------------------------------------------ */
/* Events: drafts and export                                           */
/* ------------------------------------------------------------------ */

qs("#saveDraft").addEventListener("click", () => {
  plan.name = qs("#planName").value.trim() || "Untitled route";
  plan.notes = qs("#planNotes").value;
  const entry = savePlannerDraft({
    ...(plan.id ? { id: plan.id } : {}),
    name: plan.name,
    notes: plan.notes,
    options: plan.options,
    elements: plan.elements,
  });
  plan.id = entry.id;
  renderDrafts();
  toast(`Saved “${plan.name}”.`);
});

qs("#exportMd").addEventListener("click", () => {
  plan.name = qs("#planName").value.trim() || "Untitled route";
  plan.notes = qs("#planNotes").value;
  const markdown = planToMarkdown(plan);
  const slug = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "route";
  download(`${slug}.md`, markdown, "text/markdown");
  toast("Markdown exported.");
});

qs("#loadDemo").addEventListener("click", () => {
  if (!window.confirm("Replace the current route with the worked example?")) return;
  const demo = createDemoPlan();
  plan = normalisePlan({ ...demo, options: plan.options });
  editingId = null;
  syncIdentityFields();
  renderAll();
  persistWorking();
  toast("Example loaded.");
});

qs("#clearPlan").addEventListener("click", () => {
  if (!window.confirm("Remove every element from the route?")) return;
  plan.elements = [];
  plan.id = null;
  editingId = null;
  renderAll();
  persistWorking();
  toast("Route cleared.");
});

qs("#savedDrafts").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-draft]");
  if (!button) return;
  const id = button.dataset.id;
  if (button.dataset.draft === "delete") {
    if (!window.confirm("Delete this saved draft?")) return;
    deletePlannerDraft(id);
    if (plan.id === id) plan.id = null;
    renderDrafts();
    toast("Draft deleted.");
    return;
  }
  if (button.dataset.draft === "load") {
    const draft = getPlannerDrafts().find((item) => item.id === id);
    if (!draft) return;
    plan = normalisePlan(draft);
    editingId = null;
    syncIdentityFields();
    renderAll();
    persistWorking();
    toast(`Loaded “${plan.name}”.`);
  }
});

function syncIdentityFields() {
  qs("#planName").value = plan.name;
  qs("#planNotes").value = plan.notes;
  qsa("[data-option]").forEach((input) => {
    const key = input.dataset.option;
    if (key in plan.options) input.value = plan.options[key];
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

syncIdentityFields();
renderAll();
