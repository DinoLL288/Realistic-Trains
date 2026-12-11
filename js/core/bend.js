/**
 * bend.js — fit a circular bend to Minecraft coordinates and check it.
 *
 * Conventions
 *  - Minecraft plan coordinates: +X is east, +Z is south.
 *  - Heading and bearing: 0° north, 90° east, 180° south, 270° west.
 *  - The bend is one circular arc that starts on the given heading and ends
 *    at the given point. The hand (left/right) follows from the geometry.
 *
 * This is planning geometry, not a claim about Create's internal curve. Create
 * track has no transition spiral and no cant. Its `turnSize` is a placement
 * distance; the radius here is the same explicit tangent-length proxy used by
 * js/core/minecraft.js (R ≈ turnSize / tan(θ/2)).
 */

import { CREATE, createMinTurnSizeBlocks } from "./minecraft.js";
import { ROUTE_CLASSES } from "./evaluate.js";

const EPS = 1e-9;

export const COMPASS_DIRECTIONS = Object.freeze([
  { value: "0", short: "N", label: "North · 0°" },
  { value: "45", short: "NE", label: "North-east · 45°" },
  { value: "90", short: "E", label: "East · 90°" },
  { value: "135", short: "SE", label: "South-east · 135°" },
  { value: "180", short: "S", label: "South · 180°" },
  { value: "225", short: "SW", label: "South-west · 225°" },
  { value: "270", short: "W", label: "West · 270°" },
  { value: "315", short: "NW", label: "North-west · 315°" },
]);

/** Normalise an angle to [0, 360). */
export function normalizeDeg(value) {
  if (!Number.isFinite(value)) return NaN;
  return ((value % 360) + 360) % 360;
}

/** Normalise an angle to (-180, 180]. */
export function normalizeSignedDeg(value) {
  const n = normalizeDeg(value);
  if (!Number.isFinite(n)) return NaN;
  return n > 180 ? n - 360 : n;
}

/** Unit vector for a compass heading in Minecraft plan coordinates. */
export function headingVector(headingDeg) {
  const rad = (headingDeg * Math.PI) / 180;
  return { x: Math.sin(rad), z: -Math.cos(rad) };
}

/** Compass bearing of a plan vector, 0° north and increasing clockwise. */
export function bearingDeg(dx, dz) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return NaN;
  return normalizeDeg((Math.atan2(dx, -dz) * 180) / Math.PI);
}

/**
 * Fit the unique circular arc that leaves `start` on `headingDeg` and passes
 * through `end`. Returns `{ ok:false, reason }` for degenerate layouts.
 */
export function fitBend({ startX, startZ, endX, endZ, headingDeg }) {
  const values = [startX, startZ, endX, endZ, headingDeg];
  if (!values.every((value) => Number.isFinite(value))) {
    return { ok: false, reason: "Enter numeric start and end coordinates plus a start heading." };
  }

  const dx = endX - startX;
  const dz = endZ - startZ;
  const chordBlocks = Math.hypot(dx, dz);
  if (chordBlocks < 1e-6) {
    return { ok: false, reason: "The start and end coordinates are the same point. Move the end point away from the start." };
  }

  const heading = normalizeDeg(headingDeg);
  const bearing = bearingDeg(dx, dz);
  const deltaDeg = normalizeSignedDeg(bearing - heading);
  const absDelta = Math.abs(deltaDeg);

  if (absDelta < 0.05) {
    return {
      ok: true,
      straight: true,
      startX,
      startZ,
      endX,
      endZ,
      headingDeg: heading,
      bearingDeg: bearing,
      deltaDeg,
      angleDeg: 0,
      hand: null,
      radiusBlocks: Infinity,
      chordBlocks,
      arcBlocks: chordBlocks,
      tangentBlocks: NaN,
      exitHeadingDeg: heading,
    };
  }

  if (absDelta > 179.95) {
    return {
      ok: false,
      reason:
        "The end point lies almost directly behind the start heading. A single circular arc would need a near-full loop. Move the end point sideways or change the start heading.",
    };
  }

  const angleDeg = 2 * absDelta;
  const hand = deltaDeg > 0 ? "right" : "left";
  const radiusBlocks = chordBlocks / (2 * Math.sin((absDelta * Math.PI) / 180));
  const arcBlocks = radiusBlocks * ((angleDeg * Math.PI) / 180);
  const tangentBlocks = angleDeg < 180 ? radiusBlocks * Math.tan((angleDeg * Math.PI) / 360) : NaN;
  const exitHeadingDeg = normalizeDeg(heading + (hand === "right" ? angleDeg : -angleDeg));

  return {
    ok: true,
    straight: false,
    startX,
    startZ,
    endX,
    endZ,
    headingDeg: heading,
    bearingDeg: bearing,
    deltaDeg,
    angleDeg,
    hand,
    radiusBlocks,
    chordBlocks,
    arcBlocks,
    tangentBlocks,
    exitHeadingDeg,
  };
}

function placementCheck(chordBlocks) {
  const limit = CREATE.maxTrackPlacementBlocks;
  const placementOk = Number.isFinite(chordBlocks) && chordBlocks <= limit + EPS;
  const placementsNeeded = Number.isFinite(chordBlocks)
    ? Math.max(1, Math.ceil(chordBlocks / limit - EPS))
    : NaN;
  return { placementOk, placementBlocks: limit, placementsNeeded };
}

function placementReason(chordBlocks, placement, subject = "bend") {
  return `The two points are ${chordBlocks.toFixed(
    1
  )} blocks apart. Create's default single placement length is ${
    placement.placementBlocks
  } blocks, so build this ${subject} from at least ${
    placement.placementsNeeded
  } connections, or raise maxTrackPlacementLength in the config. Splitting along the same arc keeps the radius.`;
}

/**
 * Check a fitted bend against Create 6's single-connection rules.
 *
 * Three independent limits are reported:
 *  - the bend angle must be 60–300°;
 *  - the turn size implied by the radius proxy must meet Create's minimum;
 *  - the straight-line span between the two track points must fit inside one
 *    placement (default 32 blocks).
 *
 * The radius/turn-size relationship is only evaluated below 180°, where the
 * circular tangent-length proxy is meaningful. A 180°+ bend is reported as a
 * caution: Create permits up to 300°, but this site does not pretend the proxy
 * can size it.
 */
export function createBendCheck(fit) {
  if (!fit || !fit.ok) {
    return {
      ok: false,
      straight: false,
      angleOk: false,
      radiusOk: false,
      proxyReliable: false,
      placementOk: false,
      requiredTurnBlocks: NaN,
      minTurnBlocks: NaN,
      minRadiusBlocks: NaN,
      placementBlocks: CREATE.maxTrackPlacementBlocks,
      placementsNeeded: NaN,
      reasons: [fit?.reason || "The bend cannot be fitted to these points."],
      severity: "critical",
      label: "Cannot fit a bend",
    };
  }

  const placement = placementCheck(fit.chordBlocks);

  if (fit.straight) {
    const reasons = placement.placementOk ? [] : [placementReason(fit.chordBlocks, placement, "run")];
    return {
      ok: placement.placementOk,
      straight: true,
      angleOk: true,
      radiusOk: true,
      proxyReliable: true,
      requiredTurnBlocks: 0,
      minTurnBlocks: 0,
      minRadiusBlocks: 0,
      ...placement,
      reasons,
      severity: placement.placementOk ? "ok" : "caution",
      label: placement.placementOk ? "Straight run" : "Straight run in sections",
    };
  }

  const angle = fit.angleDeg;
  const angleOk = angle >= CREATE.minBendAngleDeg && angle <= CREATE.maxBendAngleDeg;
  const proxyReliable = angle < 180 - EPS;
  const reasons = [];

  let requiredTurnBlocks = NaN;
  let minTurnBlocks = NaN;
  let minRadiusBlocks = NaN;
  let radiusOk = null;

  if (proxyReliable) {
    const halfRad = (angle * Math.PI) / 360;
    requiredTurnBlocks = fit.radiusBlocks * Math.tan(halfRad);
    minTurnBlocks = createMinTurnSizeBlocks(angle);
    minRadiusBlocks = minTurnBlocks / Math.tan(halfRad);
    radiusOk = requiredTurnBlocks >= minTurnBlocks - EPS;
  }

  if (!angleOk) {
    reasons.push(
      angle < CREATE.minBendAngleDeg
        ? `A single Create connection between non-parallel tracks must turn at least ${CREATE.minBendAngleDeg}°. This bend turns ${angle.toFixed(
            1
          )}°; make the bend longer, or join it to another bend so the connection totals at least ${CREATE.minBendAngleDeg}°.`
        : `Create's single non-parallel connection tops out at ${CREATE.maxBendAngleDeg}°. This bend turns ${angle.toFixed(
            1
          )}°; build it from more than one connection.`
    );
  }

  if (proxyReliable && radiusOk === false) {
    reasons.push(
      `At this radius the bend needs a turn size of about ${requiredTurnBlocks.toFixed(
        2
      )} blocks; Create requires at least ${minTurnBlocks} blocks. The smallest radius that works at ${angle.toFixed(
        0
      )}° is about ${minRadiusBlocks.toFixed(2)} blocks.`
    );
  }

  if (!proxyReliable) {
    reasons.push(
      `This bend turns ${angle.toFixed(
        1
      )}°, past the 180° point where the site's turn-size radius proxy is reliable. Create permits a single connection up to 300°, but build a bend this long from two or more pieces and check the result in game.`
    );
  }

  if (!placement.placementOk) {
    reasons.push(placementReason(fit.chordBlocks, placement));
  }

  let severity = "ok";
  let label = "Legal single bend";
  if (!angleOk) {
    severity = "caution";
    label = angle < CREATE.minBendAngleDeg ? "Needs a longer bend" : "Needs more than one piece";
  }
  if (radiusOk === false) {
    severity = "critical";
    label = "Turn size below Create minimum";
  }
  if (!placement.placementOk && severity !== "critical" && angleOk) {
    severity = "caution";
    label = "Build in sections";
  }
  if (!proxyReliable && angleOk && placement.placementOk) {
    severity = "caution";
    label = "Check in game";
  }

  return {
    ok: angleOk && radiusOk !== false && proxyReliable && placement.placementOk,
    straight: false,
    angleOk,
    radiusOk,
    proxyReliable,
    requiredTurnBlocks,
    minTurnBlocks,
    minRadiusBlocks,
    ...placement,
    reasons,
    severity,
    label,
  };
}

/**
 * Compare the fitted radius with the route class bands used by the evaluator.
 * `ok` means at or above the recommended radius; `caution` means between the
 * practical minimum and the recommended radius; `critical` means below the
 * practical minimum.
 */
export function bendRealism({ radiusM, routeClass }) {
  const meta = ROUTE_CLASSES[routeClass];
  if (!meta) {
    return {
      ok: false,
      severity: "info",
      label: "Choose a line class",
      reasons: ["The line class selects the curve-radius bands."],
    };
  }

  const bands = meta.curve;
  if (!Number.isFinite(radiusM)) {
    return {
      ok: true,
      straight: true,
      severity: "info",
      label: "Straight run",
      classLabel: meta.label,
      typicalM: bands.typical,
      possibleM: bands.possible,
      recommendedM: bands.recommended,
      note: meta.note,
      reasons: ["There is no curve to compare with the radius bands."],
    };
  }

  let severity = "ok";
  let label = "At or above the recommended radius";
  let reasons = [];

  if (radiusM < bands.possible) {
    severity = "critical";
    label = "Tighter than this class can usually take";
    reasons = [
      `At ${radiusM.toFixed(1)} m this is below the ${bands.possible} m practical minimum used for ${meta.label.toLowerCase()} on this site.`,
      meta.note,
    ];
  } else if (radiusM < bands.recommended) {
    severity = "caution";
    label = "Tighter than recommended for this class";
    reasons = [
      `At ${radiusM.toFixed(1)} m this is above the ${bands.possible} m practical minimum but below the ${bands.recommended} m recommended radius for ${meta.label.toLowerCase()}.`,
      meta.note,
    ];
  } else {
    reasons = [
      `At ${radiusM.toFixed(1)} m this meets the ${bands.recommended} m recommended radius for ${meta.label.toLowerCase()}.`,
      meta.note,
    ];
  }

  return {
    ok: severity === "ok",
    straight: false,
    severity,
    label,
    classLabel: meta.label,
    typicalM: bands.typical,
    possibleM: bands.possible,
    recommendedM: bands.recommended,
    note: meta.note,
    reasons,
  };
}

function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Nearest single-bend angles at a fixed radius that pass the Create checks.
 * Angles are restricted to 60–180° because the site's radius proxy is not
 * reliable beyond 180°. Results are sorted by closeness to the target angle.
 */
export function suggestBendAngles({ radiusBlocks, targetAngleDeg, step = 5, span = 25, limit = 4 }) {
  if (!Number.isFinite(radiusBlocks) || radiusBlocks <= 0) return [];
  const target = Number.isFinite(targetAngleDeg) ? targetAngleDeg : 90;

  let low;
  let high;
  if (target < CREATE.minBendAngleDeg) {
    low = CREATE.minBendAngleDeg;
    high = Math.min(180, CREATE.minBendAngleDeg + span);
  } else if (target > 180) {
    low = Math.max(CREATE.minBendAngleDeg, 180 - span);
    high = 180;
  } else {
    low = Math.max(CREATE.minBendAngleDeg, Math.floor((target - span) / step) * step);
    high = Math.min(180, Math.ceil((target + span) / step) * step);
  }

  const angles = new Set();
  if (target >= CREATE.minBendAngleDeg && target <= 180) angles.add(roundTo(target, 1));
  for (let angle = low; angle <= high + EPS; angle += step) {
    angles.add(roundTo(angle, 1));
  }

  return [...angles]
    .map((angleDeg) => {
      const halfRad = (angleDeg * Math.PI) / 360;
      const minTurnBlocks = createMinTurnSizeBlocks(angleDeg);
      const requiredTurnBlocks = radiusBlocks * Math.tan(halfRad);
      return {
        angleDeg,
        requiredTurnBlocks,
        minTurnBlocks,
        ok:
          angleDeg >= CREATE.minBendAngleDeg &&
          angleDeg < 180 &&
          requiredTurnBlocks >= minTurnBlocks - EPS,
      };
    })
    .filter((candidate) => candidate.ok)
    .sort((a, b) => Math.abs(a.angleDeg - target) - Math.abs(b.angleDeg - target))
    .slice(0, limit);
}

/**
 * End point reached by a bend of a given radius and angle, starting at the
 * supplied point and heading. Exact inverse of `fitBend` before rounding.
 */
export function endpointForBend({ startX, startZ, headingDeg, hand, radiusBlocks, angleDeg }) {
  const sign = hand === "left" ? -1 : 1;
  const halfRad = (angleDeg * Math.PI) / 360;
  const chordBlocks = 2 * radiusBlocks * Math.sin(halfRad);
  const bearing = normalizeDeg(headingDeg + sign * (angleDeg / 2));
  const vector = headingVector(bearing);
  return {
    x: startX + chordBlocks * vector.x,
    z: startZ + chordBlocks * vector.z,
    chordBlocks,
  };
}

/**
 * Move the end point along the same bearing so the same angle gets a new
 * radius. Scaling the chord scales the radius exactly.
 */
export function endpointForRadius({ startX, startZ, endX, endZ, currentRadiusBlocks, targetRadiusBlocks }) {
  if (
    !Number.isFinite(currentRadiusBlocks) ||
    currentRadiusBlocks <= 0 ||
    !Number.isFinite(targetRadiusBlocks) ||
    targetRadiusBlocks <= 0
  ) {
    return { x: endX, z: endZ, factor: 1 };
  }
  const factor = targetRadiusBlocks / currentRadiusBlocks;
  return {
    x: startX + (endX - startX) * factor,
    z: startZ + (endZ - startZ) * factor,
    factor,
  };
}
