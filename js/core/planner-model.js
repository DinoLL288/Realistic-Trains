/**
 * planner-model.js — a small route-sketch model.
 *
 * A route is a list of elements. Only `straight` and `curve` advance the
 * alignment; `station`, `loop`, `junction`, `siding`, `signal` and
 * `turntable` are point features placed at the current chainage. Gradients
 * are properties of straight and curve elements, so the elevation profile
 * is a chain of linear grades.
 *
 * This is a sketch tool, not a CAD package. It deliberately does not model
 * transition curves, cant, earthworks or signalling logic. It does compute
 * the things that matter for a Minecraft railway: curvature, gradient,
 * chainage, spacing and Create's placement constraints.
 */

import { arcLengthM, stoppingDistanceM } from "./geometry.js";
import { ROUTE_CLASSES } from "./evaluate.js";
import { CREATE, metresToBlocks, createCurveCheck, createSlopeCheck } from "./minecraft.js";
import { fmt } from "./units.js";

export const SEGMENT_TYPES = ["straight", "curve"];
export const FEATURE_TYPES = ["station", "loop", "junction", "siding", "signal", "turntable"];

export const ELEMENT_TYPES = {
  straight: {
    label: "Straight",
    group: "Route",
    summary: "A straight track between two coordinates.",
    defaults: { name: "Straight", lengthM: 400, gradePct: 0, startX: null, startY: null, startZ: null, endX: null, endY: null, endZ: null },
  },
  curve: {
    label: "Curve",
    group: "Route",
    summary: "A curve between two coordinates. Radius and turn are worked out from the coordinates.",
    defaults: { name: "Curve", radiusM: 300, angleDeg: 30, direction: "right", gradePct: 0, startX: null, startY: null, startZ: null, endX: null, endY: null, endZ: null },
  },
  station: {
    label: "Station",
    group: "Feature",
    summary: "A platform and station stop at the current chainage.",
    defaults: { name: "Station", platformM: 160, coachCount: 6, gradePct: 0, stop: true },
  },
  loop: {
    label: "Passing loop",
    group: "Feature",
    summary: "A parallel loop for crossing or overtaking.",
    defaults: { name: "Passing loop", lengthM: 260 },
  },
  junction: {
    label: "Junction",
    group: "Feature",
    summary: "A turnout or branch connection at the current chainage.",
    defaults: { name: "Junction", branchAngleDeg: 30 },
  },
  siding: {
    label: "Siding",
    group: "Feature",
    summary: "A dead-end or through siding for shunting.",
    defaults: { name: "Siding", lengthM: 140, branchAngleDeg: 25 },
  },
  signal: {
    label: "Signal",
    group: "Feature",
    summary: "A block signal. Spacing is checked against stopping distance.",
    defaults: { name: "Signal" },
  },
  turntable: {
    label: "Turntable",
    group: "Feature",
    summary: "A turning table, usually at a terminus or engine shed.",
    defaults: { name: "Turntable", diameterM: 20 },
  },
};

let idCounter = 0;
export function makeElementId(type = "el") {
  idCounter += 1;
  return `${type}-${Date.now().toString(36)}-${idCounter}`;
}

export function newElement(type, overrides = {}) {
  const meta = ELEMENT_TYPES[type];
  if (!meta) throw new Error(`Unknown planner element: ${type}`);
  return {
    id: makeElementId(type),
    type,
    ...structuredCloneSafe(meta.defaults),
    ...overrides,
  };
}

function structuredCloneSafe(value) {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      /* ignore */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function hasCoord(v) {
  return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
}

export function sectionCoords(element) {
  if (!element) return null;
  const keys = ["startX","startY","startZ","endX","endY","endZ"];
  if (!keys.every((k) => hasCoord(element[k]))) return null;
  return {
    startX: Number(element.startX),
    startY: Number(element.startY),
    startZ: Number(element.startZ),
    endX: Number(element.endX),
    endY: Number(element.endY),
    endZ: Number(element.endZ),
  };
}

export function elementLengthM(element) {
  if (!element) return 0;
  const c = sectionCoords(element);
  if (c && SEGMENT_TYPES.includes(element.type)) {
    const dx = c.endX - c.startX;
    const dz = c.endZ - c.startZ;
    const horizontal = Math.sqrt(dx * dx + dz * dz);
    if (element.type === "straight") return horizontal;
    // curve: use solved/stored arc length if available, else chord as minimum
    const arc = arcLengthM(Math.max(0, Number(element.radiusM) || 0), Math.max(0, Number(element.angleDeg) || 0));
    return arc > 0 ? arc : horizontal;
  }
  switch (element.type) {
    case "straight":
      return Math.max(0, Number(element.lengthM) || 0);
    case "curve":
      return arcLengthM(Math.max(0, Number(element.radiusM) || 0), Math.max(0, Number(element.angleDeg) || 0)) || 0;
    default:
      return 0;
  }
}

/**
 * Solve a circular curve from start/end block coords and an incoming heading.
 * Plan space: x=east(metres), y=south(metres), heading 0=east, left turn increases heading.
 * Returns {ok, radiusM, angleDeg, direction, gradePct, lengthM, endHeading, points, end} or {ok:false, reason}.
 */
export function solveCurveFromCoords(section, metresPerBlock, start, incomingHeading) {
  const c = sectionCoords(section);
  if (!c) return { ok: false, reason: "Enter all 6 coordinates (start and end X, Y, Z)." };
  const scale = Number(metresPerBlock) || 1;
  const ex = (c.endX - c.startX) * scale;
  const ez = (c.endZ - c.startZ) * scale;
  const dy = (c.endY - c.startY) * scale;
  const dist = Math.sqrt(ex * ex + ez * ez);
  if (dist < 1e-6) return { ok: false, reason: "Start and end are in the same place (X/Z)." };

  const h = incomingHeading;
  const fx = Math.cos(h);
  const fz = Math.sin(h);
  // left normal and right normal in (x,z) plan space
  const normals = [
    { direction: "left", dirSign: 1, nx: -fz, nz: fx },
    { direction: "right", dirSign: -1, nx: fz, nz: -fx },
  ];

  const candidates = [];
  for (const n of normals) {
    const denom = 2 * (n.nx * ex + n.nz * ez);
    if (Math.abs(denom) < 1e-9) continue;
    const R = (dist * dist) / denom;
    if (!(R > 0.01)) continue;
    const sinHalf = Math.min(1, dist / (2 * R));
    const angleRad = 2 * Math.asin(sinHalf);
    const angleDeg = (angleRad * 180) / Math.PI;
    // simulate to measure fit and get actual end
    const steps = Math.max(24, Math.ceil(angleDeg / 2));
    let sx = start.x, sz = start.y, sh = h;
    const ds = (R * angleRad) / steps;
    const pts = [{ x: sx, y: sz }];
    for (let i = 0; i < steps; i++) {
      sh += (n.dirSign * angleRad) / steps;
      sx += Math.cos(sh) * ds;
      sz += Math.sin(sh) * ds;
      pts.push({ x: sx, y: sz });
    }
    const targetX = start.x + ex;
    const targetZ = start.y + ez;
    const err = Math.sqrt((sx - targetX) ** 2 + (sz - targetZ) ** 2);
    candidates.push({ ...n, R, angleDeg, angleRad, err, endHeading: sh, points: pts, end: { x: sx, y: sz }, lengthM: R * angleRad });
  }

  if (!candidates.length) return { ok: false, reason: "No curve fits those coordinates from the current direction." };
  candidates.sort((a, b) => a.err - b.err);
  const best = candidates[0];
  if (best.err > Math.max(2, dist * 0.1)) {
    return { ok: false, reason: "Those coordinates do not make a smooth curve from the previous direction. Check the start/end numbers." };
  }
  const gradePct = dist > 1e-9 ? (dy / dist) * 100 : 0;
  // snap end to exact target
  const targetX = start.x + ex;
  const targetZ = start.y + ez;
  best.points[best.points.length - 1] = { x: targetX, y: targetZ };
  best.end = { x: targetX, y: targetZ };
  return { ok: true, radiusM: best.R, angleDeg: best.angleDeg, direction: best.direction, gradePct, lengthM: best.lengthM, endHeading: best.endHeading, points: best.points, end: best.end, horizontalM: dist };
}

export const DEFAULT_PLAN_OPTIONS = Object.freeze({
  scaleMPerBlock: 2,
  trainLengthM: 150,
  coachLengthM: 20,
  locoLengthM: 20,
  speedKmh: 70,
  brakeRatioPct: 75,
  brakeFriction: 0.15,
  reactionS: 3,
  routeClass: "branch",
  safetyOverlapM: 200,
});

export function createDemoPlan() {
  return {
    name: "Ashfield & Moorland",
    notes: "A worked example: a branch-line terminus, a passing loop, a junction and a short climb.",
    elements: [
      newElement("station", { name: "Ashfield (terminus)", platformM: 170, coachCount: 5 }),
      newElement("turntable", { name: "Ashfield turntable", diameterM: 20 }),
      newElement("straight", { name: "Depot road", lengthM: 260, gradePct: 0 }),
      newElement("signal", { name: "Starting signal" }),
      newElement("curve", { name: "Meadow bend", radiusM: 220, angleDeg: 45, direction: "right", gradePct: 0 }),
      newElement("straight", { name: "Meadow straight", lengthM: 700, gradePct: 0.4 }),
      newElement("loop", { name: "Meadow loop", lengthM: 240 }),
      newElement("signal", { name: "Loop home" }),
      newElement("straight", { name: "Riverside straight", lengthM: 600, gradePct: 0.8 }),
      newElement("junction", { name: "Riverside junction", branchAngleDeg: 30 }),
      newElement("curve", { name: "Riverside curve", radiusM: 300, angleDeg: 60, direction: "left", gradePct: 0 }),
      newElement("straight", { name: "Bank foot", lengthM: 500, gradePct: 1.4 }),
      newElement("signal", { name: "Bank signal" }),
      newElement("straight", { name: "Summit straight", lengthM: 450, gradePct: 0.2 }),
      newElement("station", { name: "Moorland halt", platformM: 80, coachCount: 2 }),
    ],
  };
}

/** Sample a curve using small heading steps; accurate enough for a sketch. */
function sampleCurve(start, heading, radiusM, angleDeg, direction) {
  const steps = Math.max(6, Math.ceil(Math.abs(angleDeg) / 5));
  const turn = (angleDeg * Math.PI) / 180;
  const dir = direction === "left" ? 1 : -1;
  const ds = (radiusM * turn) / steps;
  const points = [{ x: start.x, y: start.y }];
  let x = start.x;
  let y = start.y;
  let h = heading;
  for (let i = 0; i < steps; i += 1) {
    h += (dir * turn) / steps;
    x += Math.cos(h) * ds;
    y += Math.sin(h) * ds;
    points.push({ x, y });
  }
  return { points, end: { x, y }, heading: h };
}

function headingDeg(headingRad) {
  return ((headingRad * 180) / Math.PI + 360) % 360;
}

/**
 * Compute the plan.
 * @param {object[]} elements
 * @param {object} options
 */
export function computePlan(elements = [], rawOptions = {}) {
  const options = { ...DEFAULT_PLAN_OPTIONS, ...rawOptions };
  const scale = Number(options.scaleMPerBlock) || 1;
  const segments = [];
  const features = [];
  const allPoints = [{ x: 0, y: 0 }];
  const vertices = [{ distance: 0, elevation: 0, grade: 0, label: "Start" }];
  const coordIssues = [];

  let x = 0;
  let y = 0;
  let heading = 0;
  let distance = 0;
  let elevation = 0;
  let lastSegment = null;
  let worldOrigin = null; // {x,y,z} block coords

  elements.forEach((element, index) => {
    if (!element || !ELEMENT_TYPES[element.type]) return;

    if (SEGMENT_TYPES.includes(element.type)) {
      const c = sectionCoords(element);
      let length = 0;
      let grade = 0;
      let start = { x, y };
      const startDistance = distance;
      const startElevation = elevation;
      let points;
      let end;
      let endHeading = heading;
      let radius = null;
      let angle = null;
      let direction = null;

      if (c) {
        // First coordinate-defined track section anchors the world origin.
        if (!worldOrigin) {
          worldOrigin = { x: c.startX, y: c.startY, z: c.startZ };
          x = 0; y = 0; elevation = 0;
          distance = 0;
        }
        // Place by absolute coordinates (relative to world origin).
        start = { x: (c.startX - worldOrigin.x) * scale, y: (c.startZ - worldOrigin.z) * scale };
        const startElevationAbs = (c.startY - worldOrigin.y) * scale;
        // Keep chainage continuous, but trust the entered coordinates for position.
        // (If start doesn't match previous end, the map will show the actual coords.)
        const startDistanceHere = distance;
        const startElevationHere = elevation;

        // Auto-detect straight vs curve from coordinates.
        const dx = (c.endX - c.startX) * scale;
        const dz = (c.endZ - c.startZ) * scale;
        const dy = (c.endY - c.startY) * scale;
        const chord = Math.sqrt(dx * dx + dz * dz);
        const chordHeading = chord > 1e-6 ? Math.atan2(dz, dx) : heading;
        // Angle difference between incoming heading and chord direction
        let headingDiff = Math.atan2(Math.sin(chordHeading - heading), Math.cos(chordHeading - heading));
        const absDiff = Math.abs(headingDiff);

        // Heuristic: if it's the first segment, or the end point is basically straight ahead, treat as straight.
        // Otherwise try curve. User can force type via the stored type, but coord mode prefers auto.
        const isFirstTrack = segments.length === 0;
        const looksStraight = isFirstTrack || absDiff < (3 * Math.PI / 180); // within 3 degrees
        const wantsCurve = element.type === "curve";
        const wantsStraight = element.type === "straight";

        const buildStraight = () => {
          length = chord;
          grade = length > 1e-9 ? (dy / length) * 100 : 0;
          if (length > 1e-6) endHeading = Math.atan2(dz, dx);
          end = { x: (c.endX - worldOrigin.x) * scale, y: (c.endZ - worldOrigin.z) * scale };
          points = [start, end];
          element.lengthM = length;
          element.gradePct = grade;
          element.type = "straight";
          x = start.x; y = start.y; elevation = startElevationAbs;
        };

        const tryCurve = () => {
          if (isFirstTrack) return { ok: false, reason: "first" };
          return solveCurveFromCoords(element, scale, start, heading);
        };

        if (wantsStraight && looksStraight) {
          buildStraight();
        } else if (wantsStraight && !looksStraight) {
          // User left as straight but coords bend -> auto-switch to curve
          const sol = tryCurve();
          if (sol.ok) {
            radius = sol.radiusM; angle = sol.angleDeg; direction = sol.direction; grade = sol.gradePct;
            length = sol.lengthM; points = sol.points; end = sol.end; endHeading = sol.endHeading;
            x = start.x; y = start.y; elevation = startElevationAbs;
            element.radiusM = radius; element.angleDeg = angle; element.direction = direction; element.gradePct = grade;
            element.type = "curve";
          } else {
            // fall back to straight line between points
            buildStraight();
          }
        } else if (wantsCurve) {
          if (isFirstTrack) {
            // Can't solve curve without incoming heading; treat as straight but warn
            buildStraight();
            coordIssues.push({
              id: `coord-${element.id || index}`,
              severity: "caution",
              title: `${element.name || "Section"}: first piece treated as straight`,
              detail: "The first track piece needs a direction. It was drawn as a straight line between your two points. Add the next piece after it to make curves work.",
              where: `${fmt(distance, 0)} m`,
              elementId: element.id,
            });
          } else {
            const sol = tryCurve();
            if (!sol.ok) {
              // try straight as fallback
              buildStraight();
              coordIssues.push({
                id: `coord-${element.id || index}`,
                severity: "caution",
                title: `${element.name || "Section"}: drawn as straight`,
                detail: "The coordinates didn't fit a smooth curve from the previous direction, so it was drawn as a straight line. Check the numbers.",
                where: `${fmt(distance, 0)} m`,
                elementId: element.id,
              });
            } else {
              radius = sol.radiusM; angle = sol.angleDeg; direction = sol.direction; grade = sol.gradePct;
              length = sol.lengthM; points = sol.points; end = sol.end; endHeading = sol.endHeading;
              x = start.x; y = start.y; elevation = startElevationAbs;
              element.radiusM = radius; element.angleDeg = angle; element.direction = direction; element.gradePct = grade;
              element.type = "curve";
            }
          }
        } else {
          buildStraight();
        }
      } else {
        length = elementLengthM(element);
        if (!(length > 0)) return;
        grade = Number(element.gradePct) || 0;
        if (element.type === "straight") {
          end = {
            x: x + Math.cos(heading) * length,
            y: y + Math.sin(heading) * length,
          };
          points = [start, end];
        } else {
          radius = Math.max(0.1, Number(element.radiusM) || 0);
          angle = Math.max(0, Number(element.angleDeg) || 0);
          direction = element.direction === "left" ? "left" : "right";
          const curve = sampleCurve(start, heading, radius, angle, direction);
          points = curve.points;
          end = curve.end;
          endHeading = curve.heading;
        }
      }

      if (!(length > 0) || !points || !end) return;
      distance += length;
      elevation += (length * grade) / 100;

      const segment = {
        elementIndex: index,
        elementId: element.id,
        type: element.type,
        name: element.name || ELEMENT_TYPES[element.type].label,
        lengthM: length,
        gradePct: grade,
        startDistance,
        endDistance: distance,
        startElevation,
        endElevation: elevation,
        startHeadingDeg: headingDeg(heading),
        endHeadingDeg: headingDeg(endHeading),
        start,
        end,
        points,
        radiusM: radius,
        angleDeg: angle,
        direction,
      };
      segments.push(segment);
      lastSegment = segment;
      allPoints.push(...points.slice(1));
      x = end.x;
      y = end.y;
      heading = endHeading;
      vertices.push({
        distance,
        elevation,
        grade,
        label: segment.name,
        segmentIndex: segments.length - 1,
      });
      return;
    }

    /* Point feature */
    const feature = {
      elementIndex: index,
      elementId: element.id,
      type: element.type,
      name: element.name || ELEMENT_TYPES[element.type].label,
      x,
      y,
      distance,
      elevation,
      headingDeg: headingDeg(heading),
      segmentIndex: lastSegment ? segments.length - 1 : -1,
      onCurve: false,
      ...element,
    };

    // A feature between two curve pieces sits in a continuously curving
    // alignment. This is the sketch-model proxy for "turnout/station on a curve".
    const prevIsCurve = lastSegment && lastSegment.type === "curve";
    const next = elements[index + 1];
    const nextIsCurve = next && next.type === "curve";
    feature.onCurve = Boolean(prevIsCurve && nextIsCurve);

    features.push(feature);
    vertices.push({
      distance,
      elevation,
      grade: lastSegment ? lastSegment.gradePct : 0,
      label: feature.name,
      featureType: element.type,
    });
  });

  const maxGrade = segments.reduce((max, segment) => Math.max(max, Math.abs(segment.gradePct)), 0);
  const minRadius = segments
    .filter((segment) => segment.type === "curve")
    .reduce((min, segment) => Math.min(min, segment.radiusM), Infinity);
  const curveDegrees = segments
    .filter((segment) => segment.type === "curve")
    .reduce((sum, segment) => sum + segment.angleDeg, 0);
  const climb = vertices.reduce((sum, vertex, i) => {
    if (i === 0) return sum;
    const delta = vertex.elevation - vertices[i - 1].elevation;
    return sum + Math.max(0, delta);
  }, 0);
  const descent = vertices.reduce((sum, vertex, i) => {
    if (i === 0) return sum;
    const delta = vertex.elevation - vertices[i - 1].elevation;
    return sum + Math.max(0, -delta);
  }, 0);

  const issues = analysePlan({ segments, features, options, maxGrade, minRadius, climb, descent, distance, vertices });
  issues.unshift(...coordIssues);
  const counts = countFeatures(features);

  return {
    options,
    segments,
    features,
    points: allPoints,
    vertices,
    worldOrigin,
    stats: {
      totalLengthM: distance,
      totalLengthBlocks: metresToBlocks(distance, scale),
      climbM: climb,
      descentM: descent,
      netElevationM: elevation,
      maxGradePct: maxGrade,
      minRadiusM: Number.isFinite(minRadius) ? minRadius : null,
      curveDegrees,
      segmentCount: segments.length,
      ...counts,
    },
    issues,
    bounds: boundsOf(allPoints, features),
  };
}

function countFeatures(features) {
  const counts = {
    stations: 0,
    loops: 0,
    junctions: 0,
    sidings: 0,
    signals: 0,
    turntables: 0,
  };
  features.forEach((feature) => {
    if (feature.type === "station") counts.stations += 1;
    if (feature.type === "loop") counts.loops += 1;
    if (feature.type === "junction") counts.junctions += 1;
    if (feature.type === "siding") counts.sidings += 1;
    if (feature.type === "signal") counts.signals += 1;
    if (feature.type === "turntable") counts.turntables += 1;
  });
  return counts;
}

function boundsOf(points, features) {
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  points.forEach((point) => {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  });
  // Give sidings, loops and platforms room in the frame.
  features.forEach((feature) => {
    const pad = Math.max(20, Number(feature.lengthM) || Number(feature.platformM) || 20);
    minX -= pad * 0.25;
    maxX += pad * 0.25;
    minY -= pad * 0.25;
    maxY += pad * 0.25;
  });
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}

function issue({ id, severity, title, detail, where = null, elementId = null, refs = [] }) {
  return { id, severity, title, detail, where, elementId, refs };
}

function analysePlan({ segments, features, options, maxGrade, minRadius, climb, descent, distance, vertices }) {
  const issues = [];
  const scale = Number(options.scaleMPerBlock) || 1;
  const standards = ROUTE_CLASSES[options.routeClass] || ROUTE_CLASSES.branch;
  const stopping = stoppingDistanceM(
    options.speedKmh,
    options.brakeRatioPct,
    -maxGrade,
    options.brakeFriction,
    options.reactionS
  );

  /* Overall curve radius */
  if (minRadius && minRadius < standards.curve.possible) {
    issues.push(
      issue({
        id: "plan-radius",
        severity: "critical",
        title: `Minimum radius ${fmt(minRadius, 0)} m is below the ${standards.label.toLowerCase()} limit`,
        detail: `The sharpest curve is tighter than the ${fmt(
          standards.curve.possible,
          0
        )} m "possible" reference. Typical for this class is ${fmt(standards.curve.typical, 0)} m or more.`,
        refs: ["ref-curve-radius"],
      })
    );
  } else if (minRadius && minRadius < standards.curve.typical) {
    issues.push(
      issue({
        id: "plan-radius",
        severity: "caution",
        title: `Minimum radius ${fmt(minRadius, 0)} m is tighter than typical`,
        detail: `Typical for a ${standards.label.toLowerCase()} is ${fmt(
          standards.curve.typical,
          0
        )} m or more; this layout has a ${fmt(minRadius, 0)} m curve.`,
        refs: ["ref-curve-radius"],
      })
    );
  }

  /* Create: each curve */
  segments.forEach((segment) => {
    if (segment.type !== "curve") return;
    const radiusBlocks = metresToBlocks(segment.radiusM, scale);
    const check = createCurveCheck(radiusBlocks, segment.angleDeg);
    if (!check.radiusOk) {
      issues.push(
        issue({
          id: "plan-create-curve",
          severity: "critical",
          title: `${segment.name}: Create cannot place this curve as drawn`,
          detail: `${fmt(segment.radiusM, 0)} m at ${fmt(scale, 1)} m/block is ${fmt(
            radiusBlocks,
            1
          )} blocks. ${check.reasons.join(" ")}`,
          where: `${segment.startDistance.toFixed(0)} m`,
          elementId: segment.elementId,
          refs: ["ref-create-track"],
        })
      );
    } else if (!check.angleOk) {
      issues.push(
        issue({
          id: "plan-create-angle",
          severity: "caution",
          title: `${segment.name}: ${fmt(segment.angleDeg, 0)}° is a gentle bend for one Create connection`,
          detail: check.reasons.join(" "),
          where: `${segment.startDistance.toFixed(0)} m`,
          elementId: segment.elementId,
          refs: ["ref-create-track"],
        })
      );
    }
    if (Math.abs(segment.gradePct) > 0.001) {
      issues.push(
        issue({
          id: "plan-create-combined",
          severity: "caution",
          title: `${segment.name}: curve and gradient in one piece`,
          detail: `Create cannot place a single piece that both turns and slopes. Split this ${fmt(
            segment.angleDeg,
            0
          )}° curve into tangent and graded pieces, or accept a stepped approximation.`,
          where: `${segment.startDistance.toFixed(0)} m`,
          elementId: segment.elementId,
          refs: ["ref-create-track"],
        })
      );
    }
  });

  /* Create: each slope segment */
  segments.forEach((segment) => {
    if (Math.abs(segment.gradePct) < 0.001) return;
    const riseBlocks = metresToBlocks((segment.lengthM * segment.gradePct) / 100, scale);
    const runBlocks = metresToBlocks(segment.lengthM, scale);
    const check = createSlopeCheck(riseBlocks, runBlocks);
    if (!check.ok) {
      issues.push(
        issue({
          id: "plan-create-slope",
          severity: "critical",
          title: `${segment.name}: gradient is too steep for Create`,
          detail: check.reasons.join(" "),
          where: `${segment.startDistance.toFixed(0)} m`,
          elementId: segment.elementId,
          refs: ["ref-create-track"],
        })
      );
    }
  });

  /* Gradient standards */
  if (maxGrade > CREATE.maxGradePct) {
    issues.push(
      issue({
        id: "plan-grade-create",
        severity: "critical",
        title: `Maximum grade ${fmt(maxGrade, 1)}% exceeds Create's limit`,
        detail: `Create can place at most about 1:3 (33.3%) for larger rises.`,
        refs: ["ref-create-track"],
      })
    );
  } else if (maxGrade > standards.grade.possible) {
    issues.push(
      issue({
        id: "plan-grade",
        severity: "caution",
        title: `Maximum grade ${fmt(maxGrade, 2)}% is above the ${standards.label.toLowerCase()} reference`,
        detail: `Technically possible examples reach about ${fmt(
          standards.grade.possible,
          2
        )}%, but only with special measures such as banking. Typical is ${fmt(
          standards.grade.typical,
          2
        )}% or less.`,
        refs: ["ref-lickey"],
      })
    );
  } else if (maxGrade > standards.grade.typical) {
    issues.push(
      issue({
        id: "plan-grade",
        severity: "info",
        title: `Maximum grade ${fmt(maxGrade, 2)}% is above typical but within the possible range`,
        detail: `A banker or a lighter train may be needed on this section.`,
        refs: ["ref-lickey"],
      })
    );
  }

  /* Vertical curve / abrupt grade changes */
  let gradeBreaks = 0;
  for (let i = 1; i < segments.length; i += 1) {
    const change = Math.abs(segments[i].gradePct - segments[i - 1].gradePct);
    if (change > 1.5) {
      gradeBreaks += 1;
      if (gradeBreaks <= 4) {
        issues.push(
          issue({
            id: "plan-grade-break",
            severity: "caution",
            title: `Abrupt grade change at ${fmt(segments[i].startDistance, 0)} m`,
            detail: `Grade changes by ${fmt(change, 1)} percentage points at ${segments[i].name}. Real alignments use a vertical curve; consider a short transition or split the change.`,
            where: `${fmt(segments[i].startDistance, 0)} m`,
            elementId: segments[i].elementId,
            refs: ["ref-curve-radius"],
          })
        );
      }
    }
  }
  if (gradeBreaks > 4) {
    issues.push(
      issue({
        id: "plan-grade-break-more",
        severity: "info",
        title: `${gradeBreaks} abrupt grade changes`,
        detail: "Only the first four are listed. Vertical curves would smooth these in a real alignment.",
      })
    );
  }

  /* Reverse curves */
  for (let i = 1; i < segments.length; i += 1) {
    const prev = segments[i - 1];
    const current = segments[i];
    if (
      prev.type === "curve" &&
      current.type === "curve" &&
      prev.direction !== current.direction
    ) {
      issues.push(
        issue({
          id: "plan-reverse-curve",
          severity: "caution",
          title: `Reverse curve at ${fmt(current.startDistance, 0)} m`,
          detail: `${prev.name} turns ${prev.direction}, then ${current.name} turns ${current.direction} with no straight between. Insert a straight or transition.`,
          where: `${fmt(current.startDistance, 0)} m`,
          elementId: current.elementId,
          refs: ["ref-curve-radius"],
        })
      );
      break; // one warning is enough; the fix is structural
    }
  }

  /* Loops */
  features
    .filter((feature) => feature.type === "loop")
    .forEach((loop) => {
      const length = Number(loop.lengthM) || 0;
      if (length < options.trainLengthM) {
        issues.push(
          issue({
            id: "plan-loop",
            severity: "critical",
            title: `${loop.name} is shorter than the train`,
            detail: `Loop ${fmt(length, 0)} m; train ${fmt(options.trainLengthM, 0)} m. The train would block the running line.`,
            where: `${fmt(loop.distance, 0)} m`,
            elementId: loop.elementId,
            refs: ["ref-platform"],
          })
        );
      } else if (length < options.trainLengthM * 1.1) {
        issues.push(
          issue({
            id: "plan-loop-tight",
            severity: "caution",
            title: `${loop.name} has little clearance`,
            detail: `Loop ${fmt(length, 0)} m vs train ${fmt(options.trainLengthM, 0)} m. Allow about 10%.`,
            where: `${fmt(loop.distance, 0)} m`,
            elementId: loop.elementId,
            refs: ["ref-platform"],
          })
        );
      }
    });

  /* Platforms */
  features
    .filter((feature) => feature.type === "station")
    .forEach((station) => {
      const platform = Number(station.platformM) || 0;
      const coaches = Number(station.coachCount) || 1;
      const passengerLength = coaches * options.coachLengthM;
      if (platform < options.coachLengthM) {
        issues.push(
          issue({
            id: "plan-platform",
            severity: "critical",
            title: `${station.name}: platform shorter than one coach`,
            detail: `Platform ${fmt(platform, 0)} m; coach ${fmt(options.coachLengthM, 0)} m.`,
            where: `${fmt(station.distance, 0)} m`,
            elementId: station.elementId,
            refs: ["ref-platform"],
          })
        );
      } else if (platform < passengerLength) {
        issues.push(
          issue({
            id: "plan-platform-short",
            severity: "caution",
            title: `${station.name}: platform does not cover ${coaches} coaches`,
            detail: `Platform ${fmt(platform, 0)} m; ${coaches} coaches need about ${fmt(
              passengerLength,
              0
            )} m.`,
            where: `${fmt(station.distance, 0)} m`,
            elementId: station.elementId,
            refs: ["ref-platform"],
          })
        );
      }
      if (station.onCurve) {
        issues.push(
          issue({
            id: "plan-station-curve",
            severity: "caution",
            title: `${station.name}: platform sits within a continuous curve`,
            detail: "Platforms on curves need extra clearance and are harder to signal. A straight platform is much easier.",
            where: `${fmt(station.distance, 0)} m`,
            elementId: station.elementId,
            refs: ["ref-platform"],
          })
        );
      }
    });

  /* Sidings */
  features
    .filter((feature) => feature.type === "siding")
    .forEach((siding) => {
      if ((Number(siding.lengthM) || 0) < options.trainLengthM * 0.5) {
        issues.push(
          issue({
            id: "plan-siding",
            severity: "info",
            title: `${siding.name} is short`,
            detail: `Siding ${fmt(Number(siding.lengthM) || 0, 0)} m. Check that it holds the wagons you intend to shunt.`,
            where: `${fmt(siding.distance, 0)} m`,
            elementId: siding.elementId,
          })
        );
      }
    });

  /* Junctions */
  const junctions = features.filter((feature) => feature.type === "junction");
  junctions.forEach((junction) => {
    if (junction.onCurve) {
      issues.push(
        issue({
          id: "plan-junction-curve",
          severity: "critical",
          title: `${junction.name} is on a curve`,
          detail: "Turnouts on curves need special geometry. Put the junction on a straight, or let the curve start after the points.",
          where: `${fmt(junction.distance, 0)} m`,
          elementId: junction.elementId,
          refs: ["ref-interlocking"],
        })
      );
    }
  });
  for (let i = 1; i < junctions.length; i += 1) {
    const gap = junctions[i].distance - junctions[i - 1].distance;
    if (gap < stopping) {
      issues.push(
        issue({
          id: "plan-junction-spacing",
          severity: "caution",
          title: `Junctions are only ${fmt(gap, 0)} m apart`,
          detail: `The stopping distance at ${fmt(options.speedKmh, 0)} km/h is about ${fmt(
            stopping,
            0
          )} m. Close junctions make conflicting moves harder to signal.`,
          where: `${fmt(junctions[i].distance, 0)} m`,
          elementId: junctions[i].elementId,
          refs: ["ref-interlocking"],
        })
      );
    }
  }

  /* Signals */
  const signals = features.filter((feature) => feature.type === "signal").sort((a, b) => a.distance - b.distance);
  if (signals.length === 0) {
    issues.push(
      issue({
        id: "plan-no-signals",
        severity: "caution",
        title: "No signals on the plan",
        detail: "Without block signals the whole route is one section. Add signals before running more than one train.",
        refs: ["ref-signal"],
      })
    );
  } else {
    const points = [0, ...signals.map((signal) => signal.distance), distance];
    for (let i = 1; i < points.length; i += 1) {
      const gap = points[i] - points[i - 1];
      if (gap < stopping) {
        issues.push(
          issue({
            id: "plan-signal-spacing",
            severity: "critical",
            title: `Signal section of ${fmt(gap, 0)} m is shorter than the stopping distance`,
            detail: `At ${fmt(options.speedKmh, 0)} km/h with a ${fmt(
              options.brakeRatioPct,
              0
            )}% brake ratio, the estimated stop is ${fmt(stopping, 0)} m. Add spacing or reduce speed.`,
            where: `${fmt(points[i - 1], 0)}–${fmt(points[i], 0)} m`,
            refs: ["ref-air-brake", "ref-signal"],
          })
        );
        break;
      }
    }
    if (signals.length < 2) {
      issues.push(
        issue({
          id: "plan-few-signals",
          severity: "info",
          title: "Only one signal",
          detail: "A single signal does not create a series of block sections. Add more for two-train operation.",
          refs: ["ref-signal"],
        })
      );
    }
  }

  /* Stations and water */
  const stations = features.filter((feature) => feature.type === "station").sort((a, b) => a.distance - b.distance);
  for (let i = 1; i < stations.length; i += 1) {
    const gap = stations[i].distance - stations[i - 1].distance;
    if (gap > 160000) {
      issues.push(
        issue({
          id: "plan-water",
          severity: "critical",
          title: `No water stop for ${fmt(gap / 1000, 0)} km`,
          detail: "This is beyond the practical range of most steam tenders. Add a water column or station.",
          where: `${fmt(stations[i - 1].distance / 1000, 0)}–${fmt(stations[i].distance / 1000, 0)} km`,
          refs: ["ref-water-stop"],
        })
      );
      break;
    }
    if (gap > 40000) {
      issues.push(
        issue({
          id: "plan-water",
          severity: "caution",
          title: `Long gap of ${fmt(gap / 1000, 0)} km between stations`,
          detail: "Plan a water stop; early railways stopped every 7–10 miles, and large tenders reached about 100–150 miles.",
          where: `${fmt(stations[i - 1].distance / 1000, 0)}–${fmt(stations[i].distance / 1000, 0)} km`,
          refs: ["ref-water-stop"],
        })
      );
      break;
    }
  }

  /* Turntables */
  features
    .filter((feature) => feature.type === "turntable")
    .forEach((table) => {
      const diameter = Number(table.diameterM) || 0;
      if (diameter > 0 && diameter < options.locoLengthM) {
        issues.push(
          issue({
            id: "plan-turntable",
            severity: "caution",
            title: `${table.name}: turntable may be too small`,
            detail: `Diameter ${fmt(diameter, 0)} m; the locomotive is about ${fmt(
              options.locoLengthM,
              0
            )} m long. A turntable must span the wheelbase over the table, so check the actual locomotive.`,
            where: `${fmt(table.distance, 0)} m`,
            elementId: table.elementId,
            refs: ["ref-turntable"],
          })
        );
      }
    });

  /* Train assembly and scale */
  const trainBlocks = metresToBlocks(options.trainLengthM, scale);
  if (trainBlocks > 512) {
    issues.push(
      issue({
        id: "plan-assembly",
        severity: "critical",
        title: `Train is ${fmt(trainBlocks, 0)} blocks long`,
        detail: "This exceeds Create's absolute maximum assembly length of 512 blocks. Increase the scale or shorten the train.",
        refs: ["ref-create-config"],
      })
    );
  } else if (trainBlocks > 128) {
    issues.push(
      issue({
        id: "plan-assembly",
        severity: "caution",
        title: `Train exceeds Create's default 128-block assembly length`,
        detail: `${fmt(options.trainLengthM, 0)} m at ${fmt(scale, 1)} m/block is ${fmt(
          trainBlocks,
          0
        )} blocks. Raise maxAssemblyLength or increase the scale.`,
        refs: ["ref-create-config"],
      })
    );
  }

  if (scale < 1.5) {
    issues.push(
      issue({
        id: "plan-scale",
        severity: "info",
        title: "Small block scale makes real curves enormous",
        detail: `At ${fmt(scale, 1)} m/block, a 120 m curve is ${fmt(
          metresToBlocks(120, scale),
          0
        )} blocks in radius. Consider 2–4 m per block for the running line.`,
        refs: ["ref-create-track"],
      })
    );
  }

  const severityOrder = { critical: 0, caution: 1, info: 2 };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  return issues;
}

/* ------------------------------------------------------------------ */
/* Editing helpers                                                     */
/* ------------------------------------------------------------------ */

export function moveElement(elements, id, delta) {
  const index = elements.findIndex((element) => element.id === id);
  if (index < 0) return elements;
  const target = index + delta;
  if (target < 0 || target >= elements.length) return elements;
  const copy = [...elements];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  return copy;
}

export function duplicateElement(elements, id) {
  const index = elements.findIndex((element) => element.id === id);
  if (index < 0) return elements;
  const original = elements[index];
  const copy = {
    ...structuredCloneSafe(original),
    id: makeElementId(original.type),
    name: `${original.name || ELEMENT_TYPES[original.type].label} copy`,
  };
  const next = [...elements];
  next.splice(index + 1, 0, copy);
  return { elements: next, id: copy.id };
}

/* ------------------------------------------------------------------ */
/* Exports                                                             */
/* ------------------------------------------------------------------ */

export function planToMarkdown(plan) {
  const result = computePlan(plan.elements, plan.options || {});
  const s = result.stats;
  const lines = [];
  lines.push(`# ${plan.name || "Route plan"}`);
  lines.push("");
  if (plan.notes) {
    lines.push(plan.notes);
    lines.push("");
  }
  lines.push(
    `Scale: ${fmt(result.options.scaleMPerBlock, 1)} m per block · Route class: ${
      (ROUTE_CLASSES[result.options.routeClass] || {}).label || result.options.routeClass
    }`
  );
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push("| Measure | Value |");
  lines.push("| --- | --- |");
  lines.push(`| Route length | ${fmt(s.totalLengthM, 0)} m (${fmt(s.totalLengthBlocks, 0)} blocks) |`);
  lines.push(`| Climb / descent | ${fmt(s.climbM, 1)} m / ${fmt(s.descentM, 1)} m |`);
  lines.push(`| Maximum grade | ${fmt(s.maxGradePct, 2)} % |`);
  lines.push(`| Minimum radius | ${s.minRadiusM ? `${fmt(s.minRadiusM, 0)} m` : "—"} |`);
  lines.push(`| Stations / loops / junctions | ${s.stations} / ${s.loops} / ${s.junctions} |`);
  lines.push(`| Signals | ${s.signals} |`);
  lines.push("");
  lines.push("## Elements");
  lines.push("");
  lines.push("| # | Chainage | Element | Type | Length | Grade | Notes |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- |");
  plan.elements.forEach((element, index) => {
    const meta = ELEMENT_TYPES[element.type];
    if (!meta) return;
    let chainage = "";
    let length = "";
    let grade = "";
    let notes = "";
    if (SEGMENT_TYPES.includes(element.type)) {
      const segment = result.segments.find((item) => item.elementId === element.id);
      if (segment) {
        chainage = `${fmt(segment.startDistance, 0)} m`;
        length = `${fmt(segment.lengthM, 0)} m`;
        grade = `${fmt(segment.gradePct, 2)} %`;
        if (element.type === "curve") notes = `R ${fmt(segment.radiusM, 0)} m, ${fmt(segment.angleDeg, 0)}° ${segment.direction}`;
      }
    } else {
      const feature = result.features.find((item) => item.elementId === element.id);
      if (feature) {
        chainage = `${fmt(feature.distance, 0)} m`;
        notes = feature.name;
      }
    }
    lines.push(
      `| ${index + 1} | ${chainage} | ${element.name || meta.label} | ${meta.label} | ${length} | ${grade} | ${notes} |`
    );
  });
  lines.push("");
  lines.push("## Checks");
  lines.push("");
  if (result.issues.length === 0) {
    lines.push("No problems found by the sketch checks.");
  } else {
    result.issues.forEach((item) => {
      lines.push(`- **${item.severity.toUpperCase()}** — ${item.title}${item.where ? ` (${item.where})` : ""}. ${item.detail}`);
    });
  }
  lines.push("");
  lines.push("---");
  lines.push("Generated by The Permanent Way. Sketch geometry is approximate; verify against the current Create/Loconautics versions before building.");
  return lines.join("\n");
}
