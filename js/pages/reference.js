import { mountChrome } from "../ui/chrome.js";
import { escapeHtml, qs, qsa, sourcesHTML, download } from "../ui/dom.js";
import { toast, toastError } from "../ui/toast.js";
import { GLOSSARY, FORMULAS, STANDARD_VALUES } from "../data/glossary.js";
import { REFERENCES, REFERENCE_GROUPS } from "../data/references.js";
import { LOCOMOTIVES, tractiveEffortLbf } from "../core/locomotives.js";
import {
  exportAll,
  importAll,
  resetAll,
  getDesigns,
  getPlannerDrafts,
  getSettings,
  KEY,
  VERSION,
} from "../core/storage.js";
import { fmt } from "../core/units.js";

mountChrome("reference");

const app = qs("#referenceApp");
const settings = getSettings();

/* ------------------------------------------------------------------ */
/* Rendering helpers                                                   */
/* ------------------------------------------------------------------ */

function glossaryItem(entry) {
  const tags = (entry.tags || [])
    .map((tag) => `<span class="tag tag--sm">${escapeHtml(tag)}</span>`)
    .join("");
  return `<div class="gloss-item" data-gloss>
    <div class="gloss-term"><span>${escapeHtml(entry.term)}</span>${tags}</div>
    <p>${escapeHtml(entry.definition)}</p>
  </div>`;
}

function formulaCard(formula) {
  return `<article class="formula-card">
    <div class="formula-card__head">
      <h3>${escapeHtml(formula.name)}</h3>
    </div>
    <div class="formula-card__expr">${escapeHtml(formula.expr)}</div>
    <div class="formula-card__body">
      <p class="formula-card__vars">${escapeHtml(formula.variables)}</p>
      <p>${escapeHtml(formula.note)}</p>
      ${formula.refs && formula.refs.length ? `<div class="formula-card__refs">${sourcesHTML(formula.refs, { compact: true })}</div>` : ""}
    </div>
  </article>`;
}

function standardRow(value) {
  return `<tr>
    <td><strong>${escapeHtml(value.label)}</strong></td>
    <td class="mono">${escapeHtml(value.value)}</td>
    <td>${escapeHtml(value.note)}</td>
    <td>${(value.refs || [])
      .map((id) => {
        const ref = REFERENCES.find((item) => item.id === id);
        return ref
          ? `<a href="#${escapeHtml(ref.id)}" class="faint">${escapeHtml(ref.id.replace(/^ref-/, ""))}</a>`
          : "";
      })
      .join("<br>")}</td>
  </tr>`;
}

function locoRow(loco) {
  return `<tr>
    <td><strong>${escapeHtml(loco.name)}</strong><small>${escapeHtml(loco.example)}</small></td>
    <td>${escapeHtml(loco.whyte)}</td>
    <td class="num">${fmt(loco.pressurePsi, 0)}</td>
    <td class="num">${fmt(loco.boreIn, 1)} × ${fmt(loco.strokeIn, 0)}</td>
    <td class="num">${loco.cylinders}</td>
    <td class="num">${fmt(loco.driverIn, 1)}</td>
    <td class="num">${fmt(loco.publishedTeLbf, 0)}</td>
    <td class="num">${fmt(tractiveEffortLbf(loco), 0)}</td>
    <td class="num">${fmt(loco.adhesiveWeightLT, 1)}${loco.adhesiveEstimated ? " <small>est.</small>" : ""}</td>
  </tr>`;
}

function referenceCard(ref) {
  return `<article class="ref-item" id="${escapeHtml(ref.id)}" style="padding:.7rem 0;border-bottom:1px solid var(--line-faint)">
    <h3 style="margin:0 0 .15rem;font-size:.96rem">
      <a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
        ref.title
      )}</a>
    </h3>
    <div class="mono faint" style="font-size:.66rem;letter-spacing:.04em">${escapeHtml(
      ref.publisher
    )} · accessed ${escapeHtml(ref.accessed)}</div>
    <p style="margin:.35rem 0 0;font-family:var(--font-ui);font-size:.73rem;line-height:1.55;color:var(--paper-mute)">${escapeHtml(
      ref.note
    )}</p>
  </article>`;
}

function referenceGroup(group) {
  const refs = group.ids
    .map((id) => REFERENCES.find((ref) => ref.id === id))
    .filter(Boolean);
  if (!refs.length) return "";
  return `<div style="margin-bottom:1.6rem">
    <h3 style="font-family:var(--font-ui);font-size:.68rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:var(--brass);margin-bottom:.4rem">${escapeHtml(
      group.title
    )}</h3>
    ${refs.map(referenceCard).join("")}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Page shell                                                          */
/* ------------------------------------------------------------------ */

const designs = getDesigns();
const drafts = getPlannerDrafts();

app.innerHTML = `
  <section class="tool-hero">
    <div class="page">
      <p class="eyebrow">Reference</p>
      <h1>Terms, formulas and the source list</h1>
      <p class="lede">
        Everything the handbook and tools depend on, in one place: definitions, the formula sheet,
        standard values, verified locomotive data, the full source list, and control over the data
        this site keeps in your browser.
      </p>
      <div class="tool-meta">
        <span>${REFERENCES.length} sources</span>
        <span>${GLOSSARY.length} glossary entries</span>
        <span>${FORMULAS.length} formulas</span>
      </div>
    </div>
  </section>

  <div class="page tool-section">
    <div class="stat-strip">
      <div class="stat"><div class="stat__value">${REFERENCES.length}</div><div class="stat__label">Sources</div></div>
      <div class="stat"><div class="stat__value">${GLOSSARY.length}</div><div class="stat__label">Glossary</div></div>
      <div class="stat"><div class="stat__value">${FORMULAS.length}</div><div class="stat__label">Formulas</div></div>
      <div class="stat"><div class="stat__value">${STANDARD_VALUES.length}</div><div class="stat__label">Standard values</div></div>
      <div class="stat"><div class="stat__value">${designs.length}</div><div class="stat__label">Saved designs</div></div>
      <div class="stat"><div class="stat__value">${drafts.length}</div><div class="stat__label">Planner drafts</div></div>
    </div>

    <div class="ref-layout">
      <nav class="ref-nav" aria-label="Reference sections">
        <a href="#glossary">Glossary</a>
        <a href="#formulas">Formula sheet</a>
        <a href="#values">Standard values</a>
        <a href="#locomotives">Locomotive data</a>
        <a href="#sources">Sources</a>
        <a href="#data">Your data</a>
      </nav>

      <div class="ref-main">
        <section class="ref-block" id="glossary">
          <h2>Glossary</h2>
          <div class="gloss-tools">
            <input class="input" id="glossSearch" type="search" placeholder="Search terms and definitions…" aria-label="Search the glossary">
            <span class="mono faint" id="glossCount">${GLOSSARY.length} entries</span>
          </div>
          <div class="gloss-list" id="glossList">
            ${GLOSSARY.map(glossaryItem).join("")}
            <div class="empty gloss-empty" id="glossEmpty" hidden><strong>No matching terms</strong>Try a shorter word or a different spelling.</div>
          </div>
        </section>

        <section class="ref-block" id="formulas">
          <h2>Formula sheet</h2>
          <p class="muted" style="margin-top:-.6rem;margin-bottom:1.1rem;font-family:var(--font-ui);font-size:.82rem">
            The same formulas the calculators use. Units are stated in each entry; do not mix feet and metres without converting.
          </p>
          <div class="formula-cards">
            ${FORMULAS.map(formulaCard).join("")}
          </div>
        </section>

        <section class="ref-block" id="values">
          <h2>Standard values</h2>
          <div class="table-wrap">
            <table class="data">
              <caption>Reference values used across the site</caption>
              <thead><tr><th>Value</th><th>Figure</th><th>Notes</th><th>Sources</th></tr></thead>
              <tbody>${STANDARD_VALUES.map(standardRow).join("")}</tbody>
            </table>
          </div>
        </section>

        <section class="ref-block" id="locomotives">
          <h2>Locomotive data</h2>
          <p class="muted" style="margin-top:-.6rem;margin-bottom:1.1rem;font-family:var(--font-ui);font-size:.82rem">
            Six preserved classes with published dimensions. Computed tractive effort uses
            <code>0.85 · d² · s · p / w × (cylinders / 2)</code>; the published figure is shown
            beside it. Adhesive weights marked <strong>est.</strong> are engineering estimates because
            the cited source does not state the weight on the driving wheels.
          </p>
          <div class="table-wrap">
            <table class="data loco-table">
              <thead><tr>
                <th>Locomotive</th><th>Whyte</th><th class="num">Pressure psi</th>
                <th class="num">Bore × stroke in</th><th class="num">Cyl.</th><th class="num">Drivers in</th>
                <th class="num">TE published lbf</th><th class="num">TE computed lbf</th><th class="num">Adhesive LT</th>
              </tr></thead>
              <tbody>${LOCOMOTIVES.map(locoRow).join("")}</tbody>
            </table>
          </div>
          <p class="calc-note" style="margin-top:.8rem">
            Locomotive dimensions do not by themselves define how a model behaves in Create or
            Loconautics. The data is here for the physics, not as a build recipe.
          </p>
        </section>

        <section class="ref-block" id="sources">
          <h2>Sources</h2>
          <p class="muted" style="margin-top:-.6rem;margin-bottom:1.1rem;font-family:var(--font-ui);font-size:.82rem">
            Accessed 10 December 2026. Wikipedia is used for historical and engineering background;
            the Create and Loconautics claims come from their source repositories and project pages.
          </p>
          ${REFERENCE_GROUPS.map(referenceGroup).join("")}
        </section>

        <section class="ref-block" id="data">
          <h2>Your data</h2>
          <p class="muted" style="margin-top:-.6rem;margin-bottom:1.1rem;font-family:var(--font-ui);font-size:.82rem">
            Progress, calculator inputs, saved designs and planner drafts are stored in this
            browser under <code>${escapeHtml(KEY)}</code> (schema version ${VERSION}). Nothing is
            sent to a server. Clearing site data will remove it.
          </p>
          <div class="data-actions">
            <div class="data-action">
              <h3>Export everything</h3>
              <p>Download one JSON file containing settings, lesson progress, calculator inputs, saved designs and planner drafts.</p>
              <button class="btn btn--sm" type="button" id="exportData">Download JSON</button>
            </div>
            <div class="data-action">
              <h3>Import a backup</h3>
              <p>Restore a file made by Export. Importing replaces the current browser data after confirmation.</p>
              <button class="btn btn--sm" type="button" id="importData">Choose file…</button>
              <input type="file" id="importFile" accept="application/json,.json" hidden>
            </div>
            <div class="data-action">
              <h3>Saved designs</h3>
              <p>${designs.length} design${designs.length === 1 ? "" : "s"} and ${drafts.length} planner draft${
                drafts.length === 1 ? "" : "s"
              } are stored. Manage them on the design check and planner pages.</p>
              <a class="btn btn--sm" href="evaluator.html">Open design check</a>
            </div>
            <div class="data-action">
              <h3>Reset this browser</h3>
              <p>Delete all saved progress, calculator inputs, designs and drafts. This cannot be undone; export first if the data matters.</p>
              <button class="btn btn--sm btn--danger" type="button" id="resetData">Reset all data</button>
            </div>
          </div>
          <p class="calc-note" style="margin-top:.9rem">
            Default block scale: <strong>${fmt(settings.scaleMPerBlock, 1)} m/block</strong>. Change it
            in the calculator and planner options; it is a planning choice, not a game setting.
          </p>
        </section>
      </div>
    </div>
  </div>
`;

/* ------------------------------------------------------------------ */
/* Glossary search                                                     */
/* ------------------------------------------------------------------ */

const glossSearch = qs("#glossSearch");
const glossItems = qsa("[data-gloss]");
const glossCount = qs("#glossCount");
const glossEmpty = qs("#glossEmpty");

function filterGlossary() {
  const query = glossSearch.value.trim().toLowerCase();
  let shown = 0;
  glossItems.forEach((item) => {
    const text = item.textContent.toLowerCase();
    const match = !query || text.includes(query);
    item.hidden = !match;
    if (match) shown += 1;
  });
  glossCount.textContent = `${shown} of ${GLOSSARY.length} entries`;
  glossEmpty.hidden = shown > 0;
  if (shown === 0) glossEmpty.hidden = false;
}

glossSearch.addEventListener("input", filterGlossary);

/* ------------------------------------------------------------------ */
/* Data management                                                     */
/* ------------------------------------------------------------------ */

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

qs("#exportData").addEventListener("click", () => {
  download(`permanent-way-backup-${stamp()}.json`, exportAll(), "application/json");
  toast("Backup downloaded.");
});

const importFile = qs("#importFile");

qs("#importData").addEventListener("click", () => {
  importFile.value = "";
  importFile.click();
});

importFile.addEventListener("change", async () => {
  const file = importFile.files && importFile.files[0];
  if (!file) return;
  if (!window.confirm("Import this backup? It will replace the data currently stored in this browser.")) {
    importFile.value = "";
    return;
  }
  try {
    const text = await file.text();
    importAll(text);
    toast("Backup imported. Reloading…");
    setTimeout(() => window.location.reload(), 700);
  } catch (error) {
    toastError("That file could not be imported. It is not valid site data.");
    importFile.value = "";
  }
});

qs("#resetData").addEventListener("click", () => {
  if (!window.confirm("Delete all progress, calculator inputs, saved designs and planner drafts?")) return;
  if (!window.confirm("This cannot be undone. Reset everything?")) return;
  resetAll();
  toast("All site data reset.");
  setTimeout(() => window.location.reload(), 600);
});

filterGlossary();
