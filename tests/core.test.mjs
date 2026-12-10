import test from "node:test";
import assert from "node:assert/strict";

import {
  fmt,
  num,
  kmhToMs,
  mphToKmh,
  lbfToKN,
  longTonToKg,
  mToFeet,
  hpFromTeAndSpeed,
} from "../js/core/units.js";

import {
  equilibriumCantMm,
  cantDeficiencyMm,
  permissibleSpeedKmh,
  minRadiusForSpeedM,
  gradeResistanceNPerTonne,
  degreeOfCurve,
  radiusFromDegreeOfCurve,
  curveResistancePctFromRadius,
  verticalCurve,
  transitionLengthM,
  radiusFromChordOffsetM,
  stoppingDistanceM,
  requiredBrakeRatioPct,
  headwayTrainsPerHour,
  gradeRatio,
} from "../js/core/geometry.js";

import {
  LOCOMOTIVES,
  tractiveEffortLbf,
  factorOfAdhesion,
  adhesionLimitedTeLbf,
  requiredAdhesiveWeightLT,
  teComparison,
} from "../js/core/locomotives.js";

import {
  CREATE,
  metresToBlocks,
  blocksToMetres,
  kmhToBlocksPerSecond,
  blocksPerSecondToKmh,
  createMinRadiusBlocks,
  createCurveCheck,
  createSlopeCheck,
  createSCurveCheck,
  createTopSpeedKmh,
  scaleReport,
} from "../js/core/minecraft.js";

import { evaluateDesign, DEFAULT_DESIGN, countFindings } from "../js/core/evaluate.js";

import {
  createDemoPlan,
  computePlan,
  newElement,
  elementLengthM,
  planToMarkdown,
  moveElement,
} from "../js/core/planner-model.js";

test("units: conversions round-trip", () => {
  assert.equal(Math.round(kmhToMs(36) * 10) / 10, 10);
  assert.ok(Math.abs(mphToKmh(100) - 160.9344) < 1e-9);
  assert.ok(Math.abs(lbfToKN(1000) - 4.4482216153) < 1e-9);
  assert.ok(Math.abs(longTonToKg - 1016.0469088) < 1e-9);
  assert.ok(Math.abs(mToFeet(1) - 3.280839895) < 1e-9);
  assert.equal(num("1,250"), 1250);
  assert.equal(num("abc", 7), 7);
  assert.equal(fmt(1234.5, 1), "1,234.5");
  assert.equal(hpFromTeAndSpeed(30000, 60), 4800);
});

test("geometry: equilibrium cant matches the 11.82 rule", () => {
  const h = equilibriumCantMm(100, 1000);
  assert.ok(Math.abs(h - 118.2) < 0.25, `got ${h}`);
  const v = permissibleSpeedKmh(1000, 118, 0);
  assert.ok(Math.abs(v - 100) < 0.2, `got ${v}`);
  const r = minRadiusForSpeedM(100, 118, 0);
  assert.ok(Math.abs(r - 1000) < 5, `got ${r}`);
  assert.ok(Math.abs(cantDeficiencyMm(100, 1000, 100) - 18.2) < 0.3);
});

test("geometry: degree of curve and curve resistance", () => {
  const d = degreeOfCurve(1000);
  assert.ok(Math.abs(d - 1.746) < 0.01, `got ${d}`);
  assert.ok(Math.abs(radiusFromDegreeOfCurve(d) - 1000) < 0.5);
  const pct = curveResistancePctFromRadius(1000);
  assert.ok(Math.abs(pct - 0.0698) < 0.002, `got ${pct}`);
});

test("geometry: grade resistance and ratios", () => {
  assert.ok(Math.abs(gradeResistanceNPerTonne(1) - 98.0665) < 1e-6);
  assert.ok(Math.abs(gradeRatio(2.5) - 40) < 1e-9);
  assert.ok(Number.isFinite(gradeResistanceNPerTonne(0)));
});

test("geometry: vertical curves and transitions", () => {
  const vc = verticalCurve(100, 0, 1, 0.4);
  assert.ok(vc.lengthM > 0);
  assert.ok(vc.radiusM > 0);
  const t = transitionLengthM(100, 120, 60);
  assert.ok(t > 0);
  const r = radiusFromChordOffsetM(20, 0.5);
  assert.ok(r > 100, `got ${r}`);
});

test("geometry: braking and headway are monotonic", () => {
  const stop70 = stoppingDistanceM(70, 75, 0, 0.15, 3);
  const stop100 = stoppingDistanceM(100, 75, 0, 0.15, 3);
  assert.ok(stop100 > stop70);
  const downhill = stoppingDistanceM(70, 75, -2, 0.15, 3);
  assert.ok(downhill > stop70);
  const ratio = requiredBrakeRatioPct(70, stop70, 0, 0.15, 3);
  assert.ok(Math.abs(ratio - 75) < 1, `got ${ratio}`);
  assert.ok(headwayTrainsPerHour(70, 1000) > 50);
});

test("locomotives: computed tractive effort matches published values", () => {
  for (const loco of LOCOMOTIVES) {
    const c = teComparison(loco);
    assert.ok(
      Math.abs(c.deltaPct) < 0.1,
      `${loco.name}: computed ${c.computed}, published ${c.published} (${c.deltaPct.toFixed(2)}%)`
    );
  }
});

test("locomotives: adhesion relationships", () => {
  const loco = LOCOMOTIVES.find((item) => item.id === "a3");
  const te = tractiveEffortLbf(loco);
  const fo = factorOfAdhesion(te, 60);
  assert.ok(fo > 4 && fo < 4.2, `got ${fo}`);
  const limited = adhesionLimitedTeLbf(60, 0.25);
  assert.ok(limited > te);
  assert.ok(Math.abs(requiredAdhesiveWeightLT(te, 0.25) - 58.77) < 0.5);
});

test("minecraft: scale and Create constraints", () => {
  assert.equal(metresToBlocks(120, 2), 60);
  assert.equal(blocksToMetres(60, 2), 120);
  assert.equal(kmhToBlocksPerSecond(72, 2), 10);
  assert.equal(blocksPerSecondToKmh(10, 2), 72);
  assert.ok(Math.abs(createTopSpeedKmh(2) - 201.6) < 1e-9);

  assert.ok(Math.abs(createMinRadiusBlocks(90) - 7) < 1e-9);
  assert.ok(createMinRadiusBlocks(45) > 7);

  const ok = createCurveCheck(60, 90);
  assert.equal(ok.ok, true);
  const bad = createCurveCheck(5, 90);
  assert.equal(bad.ok, false);

  const slopeOk = createSlopeCheck(2, 10);
  assert.equal(slopeOk.ok, true);
  const slopeBad = createSlopeCheck(4, 6);
  assert.equal(slopeBad.ok, false);

  const s = createSCurveCheck(1, 3);
  assert.equal(s.ok, true);
  const sBad = createSCurveCheck(3, 4);
  assert.equal(sBad.ok, false);

  const report = scaleReport({
    metresPerBlock: 2,
    radiusM: 120,
    speedKmh: 70,
    gradientPct: 1.5,
    straightM: 400,
  });
  assert.equal(report.radiusBlocks, 60);
  assert.equal(report.curve.ok, true);
  assert.equal(report.slope.ok, true);
  assert.ok(report.pieces >= 6);
});

test("evaluate: default design returns a coherent report", () => {
  const report = evaluateDesign({});
  assert.ok(report.findings.length >= 6);
  assert.ok(["sound", "compromises", "blocked"].includes(report.status));
  assert.ok(report.metrics.requiredTeKN > 0);
  const counts = countFindings(report.findings);
  assert.equal(counts.critical + counts.caution + counts.ok + counts.info, report.findings.length);
});

test("evaluate: impossible curve is flagged critical", () => {
  const report = evaluateDesign({ ...DEFAULT_DESIGN, minRadiusM: 12, speedKmh: 120, cantMm: 150 });
  const critical = report.findings.filter((f) => f.severity === "critical");
  assert.ok(critical.some((f) => f.id === "curve-speed"));
  assert.ok(critical.some((f) => f.id === "mc-radius"));
});

test("evaluate: overloaded train is flagged", () => {
  const report = evaluateDesign({
    ...DEFAULT_DESIGN,
    trainMassT: 3000,
    maxGradePct: 2.5,
    locoId: "q1",
  });
  assert.ok(report.findings.some((f) => f.id === "grade-power" && f.severity === "critical"));
});

test("planner: demo plan computes geometry and issues", () => {
  const plan = createDemoPlan();
  const result = computePlan(plan.elements, { scaleMPerBlock: 2, trainLengthM: 150 });
  assert.ok(result.stats.totalLengthM > 1000);
  assert.ok(result.stats.minRadiusM > 0);
  assert.ok(result.stats.stations === 2);
  assert.ok(result.stats.loops === 1);
  assert.ok(result.stats.junctions === 1);
  assert.ok(result.vertices.length >= 3);
  assert.ok(result.issues.length > 0);
  assert.ok(
    result.issues.some((i) =>
      ["plan-create-angle", "plan-create-combined", "plan-signal-spacing", "plan-loop"].includes(i.id)
    )
  );
});

test("planner: element length and ordering", () => {
  const straight = newElement("straight", { lengthM: 100 });
  assert.equal(elementLengthM(straight), 100);
  const curve = newElement("curve", { radiusM: 200, angleDeg: 90 });
  assert.ok(Math.abs(elementLengthM(curve) - Math.PI * 100) < 1e-6);

  const a = newElement("straight", { name: "A" });
  const b = newElement("straight", { name: "B" });
  const moved = moveElement([a, b], a.id, 1);
  assert.equal(moved[0].name, "B");
});

test("planner: markdown export contains the summary", () => {
  const plan = createDemoPlan();
  const md = planToMarkdown({ ...plan, options: { scaleMPerBlock: 2 } });
  assert.match(md, /# Ashfield/);
  assert.match(md, /Route length/);
  assert.match(md, /## Checks/);
});
