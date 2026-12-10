import { mountChrome } from "../ui/chrome.js";
import { escapeHtml, qs, sourcesHTML } from "../ui/dom.js";
import { VERSIONS, CREATE_FACTS, LOCONAUTICS_FACTS, WORKFLOW, LIMITATIONS } from "../data/mods.js";
import { REFERENCE_GROUPS } from "../data/references.js";

mountChrome("mods");

const app = qs("#modsApp");

const minecraftGroup = REFERENCE_GROUPS.find((group) => group.title.startsWith("Minecraft"));
const minecraftRefs = minecraftGroup ? minecraftGroup.ids : [];

function factCards(facts, kind) {
  return facts
    .map(
      (fact) => `<article class="mod-card">
        <h3>${escapeHtml(fact.title)}</h3>
        <ul>${fact.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
        ${
          fact.refs && fact.refs.length
            ? `<div class="mod-card__refs">${sourcesHTML(fact.refs, { compact: true })}</div>`
            : ""
        }
      </article>`
    )
    .join("");
}

app.innerHTML = `
  <section class="tool-hero">
    <div class="page">
      <p class="eyebrow">Mods and limits</p>
      <h1>Only what the mods actually do</h1>
      <p class="lede">
        A steam railway in Minecraft is a compromise between real engineering and the behaviour of
        Create, Sable, Create Aeronautics and Create: Loconautics. This page records the versions
        this site was checked against, what each layer provides, and what it does not simulate.
      </p>
      <div class="tool-meta">
        <span>Verified against source and project pages</span>
        <span>Loconautics is beta</span>
        <span>No invented specifications</span>
      </div>
    </div>
  </section>

  <div class="page tool-section">
    <div class="tool-head">
      <h2>Version snapshot</h2>
      <p>Pin these versions together. Mixing a beta Loconautics build with a different Create or Sable release is the fastest way to lose a world.</p>
    </div>
    <div class="table-wrap">
      <table class="data version-table">
        <caption>Verified combination for Minecraft 1.21.1 NeoForge</caption>
        <thead><tr><th>Component</th><th>Version</th><th>Role</th><th>Note</th></tr></thead>
        <tbody>
          ${VERSIONS.map(
            (row) => `<tr>
              <td><strong>${escapeHtml(row.name)}</strong></td>
              <td class="mono">${escapeHtml(row.version)}</td>
              <td>${escapeHtml(row.role)}</td>
              <td>${escapeHtml(row.note)}</td>
            </tr>`
          ).join("")}
        </tbody>
      </table>
    </div>
    <div class="callout callout--note" style="margin-top:1.2rem">
      <div class="callout__label">Verification</div>
      <p>
        Create claims are taken from the Create source tree for Minecraft 1.21.1, not from memory.
        Loconautics claims are taken from its source and documentation for 0.1.4BETA, cross-checked
        with the Modrinth project page. Where a mechanic is not stated in those places, it is left
        out of this site rather than guessed.
      </p>
    </div>
  </div>

  <div class="page tool-section tool-section--tight">
    <div class="tool-head">
      <h2>Create 6</h2>
      <p>Track, trains, stations and signals. The limits below decide what a layout can physically contain.</p>
    </div>
    <div class="mod-grid">
      ${factCards(CREATE_FACTS, "create")}
    </div>
  </div>

  <div class="page tool-section tool-section--tight">
    <div class="tool-head">
      <h2>Create: Loconautics</h2>
      <p>A beta steam layer: boiler, steam takeoff, running gear, safety valve and turntable integration.</p>
    </div>
    <div class="mod-grid">
      ${factCards(LOCONAUTICS_FACTS, "loconautics")}
    </div>
  </div>

  <div class="page tool-section tool-section--tight">
    <div class="tool-head">
      <h2>A build order that works</h2>
      <p>Alignment first, then stations and servicing, then signalling, then scenery. Changing the order usually means rebuilding track.</p>
    </div>
    <div class="workflow">
      ${WORKFLOW.map(
        (step) => `<div class="workflow-step">
          <div class="workflow-step__num">STEP ${escapeHtml(step.step)}</div>
          <h3>${escapeHtml(step.title)}</h3>
          <p>${escapeHtml(step.body)}</p>
        </div>`
      ).join("")}
    </div>
  </div>

  <div class="page tool-section">
    <div class="tool-head">
      <h2>What these mods do not do</h2>
      <p>These limits are part of the design brief. A layout that pretends otherwise will look wrong even when the blocks are placed correctly.</p>
    </div>
    <div class="limit-grid">
      ${LIMITATIONS.map(
        (limit) => `<article class="limit-card">
          <h3>${escapeHtml(limit.title)}</h3>
          <p>${escapeHtml(limit.body)}</p>
        </article>`
      ).join("")}
    </div>
  </div>

  <div class="page tool-section tool-section--tight">
    <div class="tool-head">
      <h2>Sources</h2>
      <p>Every mod claim on this page traces to one of these entries.</p>
    </div>
    ${sourcesHTML(minecraftRefs)}
  </div>
`;

// Guard against an empty source group rather than rendering a stray heading.
if (!minecraftRefs.length) {
  qs("#modsApp .tool-section:last-child")?.remove();
}
