/**
 * units.js — numeric helpers and unit conversions.
 *
 * All core modules use SI internally (metres, kilograms, newtons, km/h)
 * unless a quantity's name explicitly says otherwise. Imperial helpers are
 * provided because locomotive data and some rules of thumb are published in
 * imperial units.
 */

export const G = 9.80665; // m/s², standard gravity

/* ------------------------------------------------------------------ */
/* Numeric helpers                                                     */
/* ------------------------------------------------------------------ */

export function isNum(value) {
  return typeof value === "number" && Number.isFinite(value);
}

/** Parse a form value into a finite number, or return `fallback`. */
export function num(value, fallback = 0) {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().replace(/,/g, "");
  if (cleaned === "") return fallback;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function round(value, decimals = 0) {
  if (!Number.isFinite(value)) return value;
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/** Format a number with thousands separators and fixed decimals. */
export function fmt(value, decimals = 0, fallback = "—") {
  if (!Number.isFinite(value)) return fallback;
  return value.toLocaleString("en-GB", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Compact formatting: fewer decimals as the number grows. */
export function fmtSmart(value, fallback = "—") {
  if (!Number.isFinite(value)) return fallback;
  const abs = Math.abs(value);
  if (abs >= 1000) return fmt(value, 0);
  if (abs >= 100) return fmt(value, 1);
  if (abs >= 1) return fmt(value, 2);
  if (abs === 0) return "0";
  return fmt(value, 3);
}

/** Signed value, e.g. +1.4 % / −0.8 %. */
export function fmtSigned(value, decimals = 1, unit = "") {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${fmt(value, decimals)}${unit ? ` ${unit}` : ""}`;
}

/* ------------------------------------------------------------------ */
/* Speed                                                               */
/* ------------------------------------------------------------------ */

export const kmhToMs = (kmh) => kmh / 3.6;
export const msToKmh = (ms) => ms * 3.6;
export const mphToKmh = (mph) => mph * 1.609344;
export const kmhToMph = (kmh) => kmh / 1.609344;

/* ------------------------------------------------------------------ */
/* Force and mass                                                      */
/* ------------------------------------------------------------------ */

export const lbfToN = (lbf) => lbf * 4.4482216153;
export const nToLbf = (n) => n / 4.4482216153;
export const lbfToKN = (lbf) => lbfToN(lbf) / 1000;
export const kNToLbf = (kn) => (kn * 1000) / 4.4482216153;

export const shortTonToKg = 907.18474;
export const longTonToKg = 1016.0469088;
export const tonneToKg = 1000;
export const kgToLongTon = (kg) => kg / longTonToKg;
export const longTonToTonne = (lt) => (lt * longTonToKg) / 1000;
export const tonneToLongTon = (t) => (t * 1000) / longTonToKg;
export const shortTonToTonne = (st) => (st * shortTonToKg) / 1000;

/* ------------------------------------------------------------------ */
/* Distance                                                            */
/* ------------------------------------------------------------------ */

export const feetToM = (ft) => ft * 0.3048;
export const mToFeet = (m) => m / 0.3048;
export const inchesToM = (inches) => inches * 0.0254;
export const mToInches = (m) => m / 0.0254;
export const milesToM = (mi) => mi * 1609.344;
export const mToMiles = (m) => m / 1609.344;
export const chainToM = (ch) => ch * 20.1168;
export const mToChain = (m) => m / 20.1168;

/** Format metres as feet and inches, e.g. 2.05 m → 6 ft 8.7 in. */
export function mToFtIn(metres, inchesDecimals = 1) {
  if (!Number.isFinite(metres)) return "—";
  const totalInches = mToInches(metres);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches - feet * 12;
  return `${feet} ft ${fmt(inches, inchesDecimals)} in`;
}

/* ------------------------------------------------------------------ */
/* Power                                                               */
/* ------------------------------------------------------------------ */

/** Mechanical horsepower from tractive effort (lbf) and speed (mph). */
export const hpFromTeAndSpeed = (teLbf, mph) => (teLbf * mph) / 375;
export const hpToKW = (hp) => hp * 0.745699872;
export const kwToHP = (kw) => kw / 0.745699872;
export const wattsToHP = (w) => w / 745.699872;
