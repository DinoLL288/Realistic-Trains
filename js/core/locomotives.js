/**
 * locomotives.js — steam locomotive performance relationships and a small
 * set of published locomotive data.
 *
 * The tractive-effort formula used here is the standard steam approximation:
 *
 *     TE_lbf = 0.85 · d² · s · p / w × (number of cylinders / 2)
 *
 * where d = cylinder bore (in), s = stroke (in), p = boiler pressure (psi)
 * and w = driving-wheel diameter (in). The 0.85 factor accounts for mean
 * effective pressure and mechanical losses. Published figures are rounded,
 * so computed values may differ by a few tenths of a percent.
 *
 * Locomotive data is transcribed from the Wikipedia articles listed in
 * js/data/references.js. Adhesive weights marked `estimated` are not stated
 * in the cited source and are engineering estimates: treat them as such.
 */

import { lbfToKN, hpFromTeAndSpeed, hpToKW, longTonToKg, feetToM } from "./units.js";

/** Published + derived data. */
export const LOCOMOTIVES = [
  {
    id: "a3",
    name: "LNER Class A3",
    example: "No. 4472 Flying Scotsman",
    whyte: "4-6-2",
    railway: "LNER",
    era: "1923–1966",
    pressurePsi: 220,
    boreIn: 19,
    strokeIn: 26,
    driverIn: 80,
    cylinders: 3,
    publishedTeLbf: 32910,
    locoWeightLT: 96.25,
    adhesiveWeightLT: 60,
    adhesiveEstimated: true,
    coalLT: 8,
    waterImpGal: 5000,
    lengthFt: 70.42,
    refs: ["ref-a3"],
    note: "Three cylinders: two outside, one inside. Data for the 19 × 26 in version.",
  },
  {
    id: "a4",
    name: "LNER Class A4",
    example: "No. 4468 Mallard",
    whyte: "4-6-2",
    railway: "LNER",
    era: "1935–1966",
    pressurePsi: 250,
    boreIn: 18.5,
    strokeIn: 26,
    driverIn: 80,
    cylinders: 3,
    publishedTeLbf: 35455,
    locoWeightLT: 102.95,
    adhesiveWeightLT: 67,
    adhesiveEstimated: true,
    coalLT: null,
    waterImpGal: null,
    lengthFt: 70,
    refs: ["ref-a4"],
    note: "Streamlined express Pacific. Adhesive weight estimated from the three driving axles.",
  },
  {
    id: "black-five",
    name: "LMS Stanier Class 5",
    example: "Black Five 4-6-0",
    whyte: "4-6-0",
    railway: "LMS / British Railways",
    era: "1934–1968",
    pressurePsi: 225,
    boreIn: 18.5,
    strokeIn: 28,
    driverIn: 72,
    cylinders: 2,
    publishedTeLbf: 25455,
    locoWeightLT: 73.5,
    adhesiveWeightLT: 54,
    adhesiveEstimated: true,
    coalLT: 9,
    waterImpGal: 4000,
    lengthFt: 63.65,
    refs: ["ref-black-five"],
    note: "Mixed-traffic workhorse. Weight varied between 72.1 and 75 LT.",
  },
  {
    id: "9f",
    name: "BR Standard Class 9F",
    example: "2-10-0 heavy freight",
    whyte: "2-10-0",
    railway: "British Railways",
    era: "1954–1968",
    pressurePsi: 250,
    boreIn: 20,
    strokeIn: 28,
    driverIn: 60,
    cylinders: 2,
    publishedTeLbf: 39667,
    locoWeightLT: 88.5,
    adhesiveWeightLT: 77.5,
    adhesiveEstimated: true,
    coalLT: 7,
    waterImpGal: 4725,
    lengthFt: 66.17,
    refs: ["ref-9f"],
    note: "Adhesive weight estimated from the published 15.5 LT axle load and five driving axles.",
  },
  {
    id: "castle",
    name: "GWR 4073 Class",
    example: "Castle 4-6-0",
    whyte: "4-6-0",
    railway: "Great Western Railway",
    era: "1923–1965",
    pressurePsi: 225,
    boreIn: 16,
    strokeIn: 26,
    driverIn: 80.5,
    cylinders: 4,
    publishedTeLbf: 31625,
    locoWeightLT: 79.85,
    adhesiveWeightLT: 58.85,
    adhesiveEstimated: false,
    coalLT: 6,
    waterImpGal: 3500,
    lengthFt: 65.17,
    refs: ["ref-castle"],
    note: "Four cylinders. Published weight on drivers: 58 LT 17 cwt (58.85 LT).",
  },
  {
    id: "q1",
    name: "SR Class Q1",
    example: "0-6-0 austerity",
    whyte: "0-6-0",
    railway: "Southern Railway",
    era: "1942–1966",
    pressurePsi: 230,
    boreIn: 19,
    strokeIn: 26,
    driverIn: 61,
    cylinders: 2,
    publishedTeLbf: 30080,
    locoWeightLT: 51.25,
    adhesiveWeightLT: 51.25,
    adhesiveEstimated: false,
    coalLT: 5,
    waterImpGal: 3700,
    lengthFt: 54.88,
    refs: ["ref-q1"],
    note: "All weight is on the six coupled wheels, so adhesive weight equals locomotive weight.",
  },
];

export const DEFAULT_LOCO_ID = "black-five";

export function getLoco(id) {
  return LOCOMOTIVES.find((loco) => loco.id === id) || LOCOMOTIVES.find((loco) => loco.id === DEFAULT_LOCO_ID);
}

/** Standard steam tractive-effort formula, in lbf. */
export function tractiveEffortLbf({ pressurePsi, boreIn, strokeIn, driverIn, cylinders = 2 }) {
  const values = [pressurePsi, boreIn, strokeIn, driverIn, cylinders].map(Number);
  if (values.some((value) => !Number.isFinite(value) || value <= 0)) return NaN;
  const [p, d, s, w, n] = values;
  return (0.85 * d * d * s * p * (n / 2)) / w;
}

/** Computed TE in kN. */
export function tractiveEffortKN(spec) {
  const te = tractiveEffortLbf(spec);
  return Number.isFinite(te) ? lbfToKN(te) : NaN;
}

/** Factor of adhesion = adhesive weight / tractive effort (both in lbf). */
export function factorOfAdhesion(teLbf, adhesiveWeightLT) {
  if (!Number.isFinite(teLbf) || !Number.isFinite(adhesiveWeightLT) || teLbf <= 0) return NaN;
  return (adhesiveWeightLT * 2240) / teLbf;
}

/** Tractive effort that adhesion can actually transmit. */
export function adhesionLimitedTeLbf(adhesiveWeightLT, friction = 0.25) {
  if (!Number.isFinite(adhesiveWeightLT) || !Number.isFinite(friction)) return NaN;
  return adhesiveWeightLT * 2240 * friction;
}

/** Adhesive weight needed to sustain a TE at a chosen friction coefficient. */
export function requiredAdhesiveWeightLT(teLbf, friction = 0.25) {
  if (!Number.isFinite(teLbf) || !Number.isFinite(friction) || friction <= 0) return NaN;
  return teLbf / (2240 * friction);
}

/** Indicated/rail horsepower from TE at a given speed. */
export function powerHp(teLbf, speedKmh) {
  if (!Number.isFinite(teLbf) || !Number.isFinite(speedKmh)) return NaN;
  return hpFromTeAndSpeed(teLbf, speedKmh / 1.609344);
}

export function powerKW(teLbf, speedKmh) {
  return hpToKW(powerHp(teLbf, speedKmh));
}

/** Estimate usable TE from a locomotive at a stated adhesion coefficient. */
export function effectiveTeLbf(loco, friction = 0.25) {
  if (!loco) return NaN;
  const te = tractiveEffortLbf(loco);
  const adhesive = loco.adhesiveWeightLT;
  if (!Number.isFinite(te)) return NaN;
  if (!Number.isFinite(adhesive)) return te;
  return Math.min(te, adhesionLimitedTeLbf(adhesive, friction));
}

export function locoWeightT(loco) {
  if (!loco || !Number.isFinite(loco.locoWeightLT)) return NaN;
  return (loco.locoWeightLT * longTonToKg) / 1000;
}

export function adhesiveWeightT(loco) {
  if (!loco || !Number.isFinite(loco.adhesiveWeightLT)) return NaN;
  return (loco.adhesiveWeightLT * longTonToKg) / 1000;
}

export function locoLengthM(loco) {
  if (!loco || !Number.isFinite(loco.lengthFt)) return NaN;
  return feetToM(loco.lengthFt);
}

/** Compare published and computed TE; useful in the reference table. */
export function teComparison(loco) {
  const computed = tractiveEffortLbf(loco);
  const published = loco.publishedTeLbf;
  const delta = computed - published;
  return {
    computed,
    published,
    delta,
    deltaPct: published ? (delta / published) * 100 : NaN,
  };
}
