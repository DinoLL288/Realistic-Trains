/**
 * geometry.js — railway alignment mathematics.
 *
 * Sources for the rules of thumb are listed in js/data/references.js.
 * Every function is pure and unit-transparent: names state the unit.
 *
 * Key approximations:
 *  - Equilibrium cant uses a track-centres value of 1.5 m and gives the
 *    familiar h(mm) ≈ 11.82·V²/R form. Real designs also consider vehicle
 *    roll, gauge widening and the actual cant deficiency permitted.
 *  - Curve resistance uses the North American rule of thumb of about
 *    0.04 % equivalent grade per degree of curve. It is an estimate.
 */

import { G } from "./units.js";

export const STANDARD_GAUGE_M = 1.435;
export const DEFAULT_TRACK_CENTRES_M = 1.5;
export const CANT_CONSTANT = 11.82; // h_mm = 11.82 · V_kmh² / R_m

/** Maximum cant commonly permitted in Europe (mm) when freight runs. */
export const CANT_LIMIT_EUROPE_MM = 180;
/** US limits: 7 in (178 mm) general, 8 in (203 mm) slowest class. */
export const CANT_LIMIT_US_MM = 178;
export const CANT_LIMIT_US_SLOW_MM = 203;

/* ------------------------------------------------------------------ */
/* Gradient                                                            */
/* ------------------------------------------------------------------ */

/** Grade in percent from rise and run (same units). */
export function gradePct(rise, run) {
  if (!Number.isFinite(rise) || !Number.isFinite(run) || run === 0) return NaN;
  return (rise / run) * 100;
}

/** Convert a percentage grade to the "1 in N" form. */
export function gradeRatio(pct) {
  if (!Number.isFinite(pct) || pct === 0) return Infinity;
  return 100 / Math.abs(pct);
}

/** Grade resistance in newtons per tonne of train. 1 % ≈ 98.07 N/t. */
export function gradeResistanceNPerTonne(pct) {
  if (!Number.isFinite(pct)) return NaN;
  return G * 1000 * (pct / 100);
}

/** Grade resistance in lbf per short ton. 1 % ≈ 20 lbf/ton. */
export function gradeResistanceLbfPerShortTon(pct) {
  if (!Number.isFinite(pct)) return NaN;
  return 20 * pct;
}

/**
 * Vertical curve length for a grade change, based on a comfort limit for
 * vertical acceleration. `comfort` is the permitted vertical acceleration
 * in m/s²; 0.3–0.6 is a common design range.
 */
export function verticalCurve(speedKmh, grade1Pct, grade2Pct, comfort = 0.4) {
  if (!Number.isFinite(speedKmh) || !Number.isFinite(grade1Pct) || !Number.isFinite(grade2Pct)) {
    return { lengthM: NaN, radiusM: NaN, changePct: NaN };
  }
  const v = speedKmh / 3.6;
  const change = Math.abs(grade2Pct - grade1Pct);
  if (change === 0 || comfort <= 0) return { lengthM: 0, radiusM: Infinity, changePct: 0 };
  const radius = (v * v) / comfort;
  const length = radius * (change / 100);
  return { lengthM: length, radiusM: radius, changePct: change };
}

/* ------------------------------------------------------------------ */
/* Curves and cant                                                     */
/* ------------------------------------------------------------------ */

/** Equilibrium (balancing) cant in mm. */
export function equilibriumCantMm(speedKmh, radiusM, trackCentresM = DEFAULT_TRACK_CENTRES_M) {
  if (!Number.isFinite(speedKmh) || !Number.isFinite(radiusM) || radiusM <= 0) return NaN;
  const v = speedKmh / 3.6;
  return (trackCentresM * v * v * 1000) / (G * radiusM);
}

/** Cant deficiency actually experienced at a speed (mm). */
export function cantDeficiencyMm(speedKmh, radiusM, providedCantMm) {
  const eq = equilibriumCantMm(speedKmh, radiusM);
  if (!Number.isFinite(eq)) return NaN;
  return eq - providedCantMm;
}

/** Highest speed permitted by a radius, cant and cant-deficiency limit. */
export function permissibleSpeedKmh(radiusM, cantMm, deficiencyMm) {
  if (!Number.isFinite(radiusM) || radiusM <= 0) return NaN;
  const total = Math.max(0, cantMm + deficiencyMm);
  return Math.sqrt((total * radiusM) / CANT_CONSTANT);
}

/** Minimum radius for a speed, cant and cant-deficiency limit. */
export function minRadiusForSpeedM(speedKmh, cantMm, deficiencyMm) {
  if (!Number.isFinite(speedKmh)) return NaN;
  const total = Math.max(0, cantMm + deficiencyMm);
  if (total === 0) return Infinity;
  return (CANT_CONSTANT * speedKmh * speedKmh) / total;
}

/**
 * Length of a transition (spiral) needed to ramp cant and cant deficiency
 * without exceeding the chosen rates. Rates are in mm per second.
 */
export function transitionLengthM(
  speedKmh,
  cantMm,
  deficiencyMm = 0,
  cantRateMmPerS = 30,
  deficiencyRateMmPerS = 40
) {
  if (!Number.isFinite(speedKmh) || speedKmh <= 0) return 0;
  const v = speedKmh / 3.6;
  const cantLength = cantRateMmPerS > 0 ? (Math.max(0, cantMm) * v) / cantRateMmPerS : 0;
  const defLength =
    deficiencyRateMmPerS > 0 ? (Math.max(0, deficiencyMm) * v) / deficiencyRateMmPerS : 0;
  return Math.max(cantLength, defLength);
}

/** Cubic-parabola transition offset at distance x along a transition. */
export function transitionOffsetM(x, radiusM, transitionLenM) {
  if (!Number.isFinite(x) || !Number.isFinite(radiusM) || radiusM <= 0 || transitionLenM <= 0) {
    return NaN;
  }
  const t = Math.min(x, transitionLenM);
  return (t ** 3) / (6 * radiusM * transitionLenM);
}

/** Arc length for a central angle in degrees. */
export function arcLengthM(radiusM, angleDeg) {
  if (!Number.isFinite(radiusM) || !Number.isFinite(angleDeg)) return NaN;
  return radiusM * (angleDeg * Math.PI) / 180;
}

/** Chord length for a central angle in degrees. */
export function chordLengthM(radiusM, angleDeg) {
  if (!Number.isFinite(radiusM) || !Number.isFinite(angleDeg)) return NaN;
  return 2 * radiusM * Math.sin((angleDeg * Math.PI) / 360);
}

/** Radius from a measured chord and mid-ordinate (sagitta). */
export function radiusFromChordOffsetM(chordM, offsetM) {
  if (!Number.isFinite(chordM) || !Number.isFinite(offsetM) || offsetM === 0) return NaN;
  return chordM * chordM / (8 * offsetM) + offsetM / 2;
}

/** Mid-ordinate (sagitta) of a chord on a curve. */
export function sagittaM(radiusM, chordM) {
  if (!Number.isFinite(radiusM) || !Number.isFinite(chordM) || radiusM <= 0) return NaN;
  const half = chordM / 2;
  return radiusM - Math.sqrt(Math.max(0, radiusM * radiusM - half * half));
}

/* ------------------------------------------------------------------ */
/* Degree of curve and curve resistance                                */
/* ------------------------------------------------------------------ */

/** US degree of curve (arc definition) from metric radius. */
export function degreeOfCurve(radiusM) {
  if (!Number.isFinite(radiusM) || radiusM <= 0) return NaN;
  const radiusFt = radiusM / 0.3048;
  return 5729.57795 / radiusFt;
}

/** Metric radius from US degree of curve. */
export function radiusFromDegreeOfCurve(degree) {
  if (!Number.isFinite(degree) || degree <= 0) return NaN;
  return 5729.57795 / degree / (1 / 0.3048);
}

/** Equivalent grade (percent) from curve resistance, US rule of thumb. */
export function curveResistancePct(degree) {
  if (!Number.isFinite(degree)) return NaN;
  return 0.04 * degree;
}

export function curveResistancePctFromRadius(radiusM) {
  return curveResistancePct(degreeOfCurve(radiusM));
}

/** Curve resistance in newtons per tonne, derived from equivalent grade. */
export function curveResistanceNPerTonne(radiusM) {
  return gradeResistanceNPerTonne(curveResistancePctFromRadius(radiusM));
}

/* ------------------------------------------------------------------ */
/* Braking and headway                                                 */
/* ------------------------------------------------------------------ */

/**
 * Planning estimate of retardation from a brake ratio.
 *
 * `brakeRatioPct` is braked weight as a percentage of train weight. The
 * friction coefficient is an effective wheel/rail value (0.10–0.18 is a
 * useful planning range; wet rails are lower). Positive `gradePct` means
 * uphill in the direction of travel and therefore assists braking.
 */
export function brakingDecelMps2(brakeRatioPct, gradePct = 0, friction = 0.15) {
  if (!Number.isFinite(brakeRatioPct)) return NaN;
  const net = (brakeRatioPct / 100) * friction + gradePct / 100;
  return Math.max(0.05, G * net);
}

/** Stopping distance including a reaction time. */
export function stoppingDistanceM(
  speedKmh,
  brakeRatioPct,
  gradePct = 0,
  friction = 0.15,
  reactionS = 3
) {
  if (!Number.isFinite(speedKmh) || speedKmh <= 0) return 0;
  const v = speedKmh / 3.6;
  const a = brakingDecelMps2(brakeRatioPct, gradePct, friction);
  if (!Number.isFinite(a) || a <= 0) return NaN;
  return v * Math.max(0, reactionS) + (v * v) / (2 * a);
}

/** Brake ratio needed to stop within a given distance. */
export function requiredBrakeRatioPct(
  speedKmh,
  distanceM,
  gradePct = 0,
  friction = 0.15,
  reactionS = 3
) {
  if (!Number.isFinite(speedKmh) || !Number.isFinite(distanceM)) return NaN;
  const v = speedKmh / 3.6;
  const brakingDistance = distanceM - v * Math.max(0, reactionS);
  if (brakingDistance <= 0) return Infinity;
  const decel = (v * v) / (2 * brakingDistance);
  const net = decel / G - gradePct / 100;
  if (friction <= 0) return NaN;
  return Math.max(0, (net / friction) * 100);
}

/** Simple headway capacity: trains per hour at a given speed and spacing. */
export function headwayTrainsPerHour(speedKmh, spacingM) {
  if (!Number.isFinite(speedKmh) || speedKmh <= 0 || !Number.isFinite(spacingM) || spacingM <= 0) {
    return 0;
  }
  const seconds = spacingM / (speedKmh / 3.6);
  return 3600 / seconds;
}
