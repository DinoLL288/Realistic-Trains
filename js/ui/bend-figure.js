/**
 * bend-figure.js — plan-view SVG for the Bend studio.
 *
 * Pure presentation: takes a fitted bend from js/core/bend.js and returns an
 * SVG string. The drawing uses Minecraft plan coordinates directly: +X east
 * (screen right), +Z south (screen down), so north is up.
 */

import { headingVector } from "../core/bend.js";
import { escapeHtml } from "./dom.js";
import { fmt } from "../core/units.js";

const WIDTH = 760;
const HEIGHT = 460;
const PADDING = 34;

function rotateScreen(vector, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return {
    x: vector.x * cos - vector.z * sin,
    z: vector.x * sin + vector.z * cos,
  };
}

function arcCenter(fit) {
  const h = headingVector(fit.headingDeg);
  const right = { x: -h.z, z: h.x };
  const sign = fit.hand === "right" ? 1 : -1;
  return {
    x: fit.startX + sign * fit.radiusBlocks * right.x,
    z: fit.startZ + sign * fit.radiusBlocks * right.z,
  };
}

function arcPoints(fit, count = 80) {
  const center = arcCenter(fit);
  const radial = { x: fit.startX - center.x, z: fit.startZ - center.z };
  const sign = fit.hand === "right" ? 1 : -1;
  const totalRad = (fit.angleDeg * Math.PI) / 180;
  const points = [];
  for (let i = 0; i <= count; i += 1) {
    const rotated = rotateScreen(radial, sign * totalRad * (i / count));
    points.push({ x: center.x + rotated.x, z: center.z + rotated.z });
  }
  return points;
}

function gridStepFor(scale) {
  const steps = [
    1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000,
    50000, 100000, 200000, 500000, 1000000,
  ];
  return steps.find((step) => step * scale >= 28) || steps[steps.length - 1];
}

function barBlocksFor(scale) {
  const options = [
    1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000,
    50000, 100000, 200000, 500000, 1000000,
  ];
  const fitting = options.filter((blocks) => blocks * scale <= WIDTH - 2 * PADDING - 30);
  const preferred = options.find((blocks) => blocks * scale >= 80 && blocks * scale <= 180);
  return preferred || fitting[fitting.length - 1] || 1;
}

export function renderBendFigure(fit, { metresPerBlock = 2 } = {}) {
  if (!fit || !fit.ok) return "";

  const center = fit.straight ? null : arcCenter(fit);
  const worldPoints = fit.straight
    ? [
        { x: fit.startX, z: fit.startZ },
        { x: fit.endX, z: fit.endZ },
      ]
    : arcPoints(fit);

  const heading = headingVector(fit.headingDeg);
  const exitHeading = headingVector(fit.exitHeadingDeg);
  const stubWorld = fit.straight
    ? Math.max(2, fit.chordBlocks * 0.25)
    : Math.max(
        2,
        Math.min(
          fit.chordBlocks * 0.45,
          Number.isFinite(fit.tangentBlocks) ? fit.tangentBlocks : fit.chordBlocks * 0.45
        )
      );
  const entry = {
    x: fit.startX - heading.x * stubWorld,
    z: fit.startZ - heading.z * stubWorld,
  };
  const exit = {
    x: fit.endX + exitHeading.x * stubWorld,
    z: fit.endZ + exitHeading.z * stubWorld,
  };

  const boundsPoints = [
    ...worldPoints,
    { x: fit.startX, z: fit.startZ },
    { x: fit.endX, z: fit.endZ },
    entry,
    exit,
  ];

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const point of boundsPoints) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }

  const spanX = Math.max(maxX - minX, 1e-6);
  const spanZ = Math.max(maxZ - minZ, 1e-6);
  const scale = Math.min((WIDTH - 2 * PADDING) / spanX, (HEIGHT - 2 * PADDING) / spanZ);
  const offsetX = (WIDTH - spanX * scale) / 2;
  const offsetZ = (HEIGHT - spanZ * scale) / 2;
  const mapX = (x) => (x - minX) * scale + offsetX;
  const mapZ = (z) => (z - minZ) * scale + offsetZ;

  const gridStep = gridStepFor(scale);
  let grid = "";
  for (let x = Math.ceil(minX / gridStep) * gridStep; x <= maxX + 1e-9; x += gridStep) {
    const px = mapX(x).toFixed(1);
    grid += `<line class="bend-grid" x1="${px}" y1="0" x2="${px}" y2="${HEIGHT}" />`;
  }
  for (let z = Math.ceil(minZ / gridStep) * gridStep; z <= maxZ + 1e-9; z += gridStep) {
    const pz = mapZ(z).toFixed(1);
    grid += `<line class="bend-grid" x1="0" y1="${pz}" x2="${WIDTH}" y2="${pz}" />`;
  }

  const path = worldPoints
    .map((point, index) => `${index === 0 ? "M" : "L"}${mapX(point.x).toFixed(1)} ${mapZ(point.z).toFixed(1)}`)
    .join(" ");

  const startX = mapX(fit.startX);
  const startZ = mapZ(fit.startZ);
  const endX = mapX(fit.endX);
  const endZ = mapZ(fit.endZ);
  const endOnRight = endX >= startX;
  const startLabelX = startX + (endOnRight ? -12 : 12);
  const endLabelX = endX + (endOnRight ? 12 : -12);

  let radiusLines = "";
  let radiusLabel = "";
  if (center) {
    const centreX = mapX(center.x);
    const centreZ = mapZ(center.z);
    const visible =
      centreX > -WIDTH * 0.35 &&
      centreX < WIDTH * 1.35 &&
      centreZ > -HEIGHT * 0.35 &&
      centreZ < HEIGHT * 1.35;
    if (visible) {
      radiusLines = `
        <line class="bend-radius" x1="${centreX.toFixed(1)}" y1="${centreZ.toFixed(1)}" x2="${startX.toFixed(
          1
        )}" y2="${startZ.toFixed(1)}" />
        <line class="bend-radius" x1="${centreX.toFixed(1)}" y1="${centreZ.toFixed(1)}" x2="${endX.toFixed(
          1
        )}" y2="${endZ.toFixed(1)}" />
        <circle class="bend-centre" cx="${centreX.toFixed(1)}" cy="${centreZ.toFixed(1)}" r="3" />`;
      const midX = (centreX + startX) / 2;
      const midZ = (centreZ + startZ) / 2;
      radiusLabel = `<text class="bend-label" x="${midX.toFixed(1)}" y="${midZ.toFixed(
        1
      )}" text-anchor="middle" dy="-4">R</text>`;
    }
  }

  let angleLabel = "";
  if (!fit.straight && center) {
    const mid = worldPoints[Math.floor(worldPoints.length / 2)];
    const dx = mid.x - center.x;
    const dz = mid.z - center.z;
    const length = Math.hypot(dx, dz) || 1;
    const outward = 15 / scale;
    angleLabel = `<text class="bend-label bend-label--angle" x="${mapX(mid.x + (dx / length) * outward).toFixed(
      1
    )}" y="${mapZ(mid.z + (dz / length) * outward).toFixed(1)}" text-anchor="middle">θ ${fmt(
      fit.angleDeg,
      1
    )}°</text>`;
  }

  const chordMidX = (startX + endX) / 2;
  const chordMidZ = (startZ + endZ) / 2;
  const chordX = endX - startX;
  const chordZ = endZ - startZ;
  const chordLengthPx = Math.hypot(chordX, chordZ) || 1;
  let perp = { x: -chordZ / chordLengthPx, z: chordX / chordLengthPx };
  if (perp.z < 0) perp = { x: -perp.x, z: -perp.z };
  const chordLabel = `<text class="bend-label" x="${(chordMidX + perp.x * 14).toFixed(1)}" y="${(
    chordMidZ +
    perp.z * 14
  ).toFixed(1)}" text-anchor="middle">chord ${fmt(fit.chordBlocks, 1)} blk</text>`;

  const barBlocks = barBlocksFor(scale);
  const barPx = Math.max(10, Math.min(barBlocks * scale, WIDTH - 2 * PADDING));
  const barMetres = barBlocks * metresPerBlock;

  const aria = fit.straight
    ? `Plan view of a straight run from ${fit.startX}, ${fit.startZ} to ${fit.endX}, ${fit.endZ}.`
    : `Plan view of a ${fit.angleDeg.toFixed(1)} degree ${fit.hand}-hand bend with radius ${fit.radiusBlocks.toFixed(
        1
      )} blocks, from ${fit.startX}, ${fit.startZ} to ${fit.endX}, ${fit.endZ}.`;

  return `<figure class="bend-figure">
    <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${escapeHtml(aria)}">
      <defs>
        <marker id="bend-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" fill="var(--brass)" />
        </marker>
      </defs>
      ${grid}
      ${radiusLines}
      ${radiusLabel}
      <line class="bend-chord" x1="${startX.toFixed(1)}" y1="${startZ.toFixed(1)}" x2="${endX.toFixed(
        1
      )}" y2="${endZ.toFixed(1)}" />
      <line class="bend-tangent" x1="${mapX(entry.x).toFixed(1)}" y1="${mapZ(entry.z).toFixed(1)}" x2="${startX.toFixed(
        1
      )}" y2="${startZ.toFixed(1)}" marker-end="url(#bend-arrow)" />
      <line class="bend-tangent" x1="${endX.toFixed(1)}" y1="${endZ.toFixed(1)}" x2="${mapX(exit.x).toFixed(
        1
      )}" y2="${mapZ(exit.z).toFixed(1)}" marker-end="url(#bend-arrow)" />
      ${
        fit.straight
          ? `<path class="bend-arc bend-arc--straight" d="${path}" />`
          : `<path class="bend-arc-halo" d="${path}" /><path class="bend-arc" d="${path}" />`
      }
      <circle class="bend-point" cx="${startX.toFixed(1)}" cy="${startZ.toFixed(1)}" r="5" />
      <circle class="bend-point bend-point--end" cx="${endX.toFixed(1)}" cy="${endZ.toFixed(1)}" r="5" />
      <text class="bend-label bend-label--strong" x="${startLabelX.toFixed(1)}" y="${(
        startZ - 12
      ).toFixed(1)}" text-anchor="${endOnRight ? "end" : "start"}">START ${fit.startX}, ${fit.startZ}</text>
      <text class="bend-label bend-label--strong" x="${endLabelX.toFixed(1)}" y="${(
        endZ + 20
      ).toFixed(1)}" text-anchor="${endOnRight ? "start" : "end"}">END ${fit.endX}, ${fit.endZ}</text>
      ${angleLabel}
      ${chordLabel}
      <g class="bend-north" transform="translate(${WIDTH - 36} 30)">
        <path d="M0 -16 L6 6 L0 2 L-6 6 Z" />
        <text x="0" y="22" text-anchor="middle">N</text>
      </g>
      <g class="bend-scale" transform="translate(${PADDING} ${HEIGHT - 26})">
        <line x1="0" y1="0" x2="${barPx.toFixed(1)}" y2="0" />
        <line x1="0" y1="-5" x2="0" y2="5" />
        <line x1="${barPx.toFixed(1)}" y1="-5" x2="${barPx.toFixed(1)}" y2="5" />
        <text x="0" y="-9" text-anchor="start">${barBlocks} blocks · ${fmt(
          barMetres,
          0
        )} m</text>
      </g>
    </svg>
    <figcaption class="bend-legend">
      <span><i class="is-arc"></i>Proposed bend</span>
      <span><i class="is-chord"></i>Chord</span>
      <span><i class="is-tangent"></i>Tangents</span>
      <span>North up · X east, Z south</span>
    </figcaption>
  </figure>`;
}
