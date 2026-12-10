/**
 * evaluate.js — route/train design checks.
 *
 * Each finding carries:
 *  - severity: critical | caution | ok | info
 *  - category: geometry | power | braking | operations | minecraft
 *  - detail: what was measured
 *  - why: the engineering reason
 *  - basis: three parallel readings of the limit:
 *      typical      — what comparable real railways usually did
 *      possible     — what has been done, often with special measures
 *      recommended  — a sensible target for a layout of this class
 *  - action: what to change, if anything
 *  - refs: ids resolved by js/data/references.js
 *
 * The evaluator is deliberately conservative. It combines the steepest
 * grade, sharpest curve and rolling resistance, even though they may not
 * occur at the same place, and it uses starting tractive effort for the
 * climb. Those choices are stated in the UI.
 */

import {
  equilibriumCantMm,
  cantDeficiencyMm,
  permissibleSpeedKmh,
  gradeResistanceNPerTonne,
  curveResistancePctFromRadius,
  curveResistanceNPerTonne,
  stoppingDistanceM,
  CANT_LIMIT_EUROPE_MM,
} from "./geometry.js";
import {
  getLoco,
  tractiveEffortLbf,
  factorOfAdhesion,
  adhesionLimitedTeLbf,
  locoWeightT,
  adhesiveWeightT,
} from "./locomotives.js";
import {
  CREATE,
  metresToBlocks,
  createTopSpeedKmh,
  createCurveCheck,
  createAccelerationMps2,
} from "./minecraft.js";
import { fmt, round, longTonToKg, lbfToKN } from "./units.js";

export const ROUTE_CLASSES = {
  mainline: {
    label: "Main line",
    curve: { typical: 175, possible: 88, recommended: 200 },
    grade: { typical: 1.0, possible: 2.65, recommended: 1.5 },
    note: "175 m is the preferred minimum for long freight; 88 m is the interchange limit.",
  },
  branch: {
    label: "Branch line",
    curve: { typical: 125, possible: 88, recommended: 125 },
    grade: { typical: 1.5, possible: 2.65, recommended: 2.0 },
    note: "Branch lines accept tighter curves but still need to pass the locomotive's wheelbase.",
  },
  heritage: {
    label: "Heritage / preserved",
    curve: { typical: 150, possible: 80, recommended: 120 },
    grade: { typical: 1.5, possible: 2.65, recommended: 2.0 },
    note: "Preserved lines often use short trains and lower speeds, but seldom rebuild tight curves.",
  },
  industrial: {
    label: "Industrial / colliery",
    curve: { typical: 80, possible: 40, recommended: 60 },
    grade: { typical: 2.0, possible: 5.0, recommended: 2.5 },
    note: "Industrial systems used very tight curves and steep grades; check the actual locomotive's wheelbase.",
  },
};

export const DEFAULT_DESIGN = Object.freeze({
  routeClass: "branch",
  scaleMPerBlock: 2,
  minRadiusM: 120,
  maxGradePct: 1.5,
  speedKmh: 70,
  cantMm: 60,
  cantDeficiencyMm: 75,
  trainMassT: 300,
  trainLengthM: 150,
  coachLengthM: 20,
  platformLengthM: 160,
  loopLengthM: 180,
  locoId: "black-five",
  brakeRatioPct: 75,
  signalSpacingM: 1000,
  stationSpacingM: 12000,
  junctionSpacingM: 2000,
  rollingResistanceNPerTonne: 25,
  hasJunctions: true,
  junctionOnCurve: false,
  curveAndGrade: false,
  hasReverseCurves: false,
  longestStraightM: 1200,
  customTeLbf: 30000,
  customAdhesiveWeightLT: 55,
  customLocoName: "Custom locomotive",
});

const SEVERITY_ORDER = { critical: 0, caution: 1, info: 2, ok: 3 };

function finding({ id, severity, category, title, detail, why, basis, action, refs = [] }) {
  return { id, severity, category, title, detail, why, basis, action, refs };
}

function resolveLoco(design) {
  if (design.locoId === "custom") {
    return {
      name: design.customLocoName || "Custom locomotive",
      teLbf: Number(design.customTeLbf) || 0,
      adhesiveWeightLT: Number(design.customAdhesiveWeightLT) || 0,
      locoWeightLT: null,
      custom: true,
      adhesiveEstimated: true,
    };
  }
  const loco = getLoco(design.locoId);
  return {
    name: loco.name,
    teLbf: tractiveEffortLbf(loco),
    publishedTeLbf: loco.publishedTeLbf,
    adhesiveWeightLT: loco.adhesiveWeightLT,
    locoWeightLT: loco.locoWeightLT,
    adhesiveEstimated: loco.adhesiveEstimated,
    custom: false,
  };
}

/**
 * @param {object} raw merged design values
 * @returns {{status: string, findings: object[], metrics: object, inputs: object}}
 */
export function evaluateDesign(raw = {}) {
  const design = { ...DEFAULT_DESIGN, ...raw };
  const standards = ROUTE_CLASSES[design.routeClass] || ROUTE_CLASSES.branch;
  const loco = resolveLoco(design);
  const findings = [];

  const speed = Number(design.speedKmh) || 0;
  const radius = Number(design.minRadiusM) || 0;
  const grade = Math.abs(Number(design.maxGradePct) || 0);
  const cant = Number(design.cantMm) || 0;
  const defLimit = Number(design.cantDeficiencyMm) || 75;
  const scale = Number(design.scaleMPerBlock) || 1;

  /* ---------------- Curve speed ---------------- */
  const eqCant = equilibriumCantMm(speed, radius);
  const defAtSpeed = cantDeficiencyMm(speed, radius, cant);
  const permitted = permissibleSpeedKmh(radius, cant, defLimit);

  if (radius > 0 && speed > 0) {
    if (speed > permitted * 1.02) {
      findings.push(
        finding({
          id: "curve-speed",
          severity: "critical",
          category: "geometry",
          title: "Curve speed exceeds the cant it can carry",
          detail: `At ${fmt(speed, 0)} km/h on a ${fmt(radius, 0)} m curve with ${fmt(
            cant,
            0
          )} mm of cant, the train needs about ${fmt(eqCant, 0)} mm of balancing cant. With the ${fmt(
            defLimit,
            0
          )} mm deficiency limit, the curve is good for about ${fmt(permitted, 0)} km/h.`,
          why: "Centrifugal force grows with the square of speed and inversely with radius. Cant leans the track into the curve; any remaining unbalanced force is cant deficiency, felt as flange force and body roll. Once the deficiency limit is passed, the outer rail and flange take the load and the risk of derailment rises.",
          basis: {
            typical: "Main-line curves are designed around a stated speed and a cant deficiency appropriate to the traffic.",
            possible: "Higher speeds are possible with more cant, more deficiency, or rolling stock designed for it.",
            recommended: `Keep the design speed at or below about ${fmt(
              permitted,
              0
            )} km/h, or enlarge the radius.`,
          },
          action: "Increase the radius, add cant within the 180 mm limit, lower the speed, or accept a higher deficiency only with suitable stock.",
          refs: ["ref-cant", "ref-curve-radius"],
        })
      );
    } else if (defAtSpeed > defLimit * 0.85) {
      findings.push(
        finding({
          id: "curve-speed-margin",
          severity: "caution",
          category: "geometry",
          title: "Curve speed has little cant-deficiency margin",
          detail: `The curve uses about ${fmt(defAtSpeed, 0)} mm of the ${fmt(
            defLimit,
            0
          )} mm deficiency allowance at ${fmt(speed, 0)} km/h.`,
          why: "A small margin leaves no room for speed recovery, poor track geometry, or a different locomotive. Cant deficiency also affects passenger comfort and rail wear.",
          basis: {
            typical: "Freight traffic may run with 25–50 mm; passenger comfort limits are often lower.",
            possible: "Up to 75–100 mm is used on some fast lines with suitable rolling stock.",
            recommended: "Keep ordinary traffic at or below about 75 mm and preserve a margin.",
          },
          action: "Ease the curve or reduce speed slightly.",
          refs: ["ref-cant"],
        })
      );
    } else {
      findings.push(
        finding({
          id: "curve-speed-ok",
          severity: "ok",
          category: "geometry",
          title: "Curve speed is within the cant allowance",
          detail: `${fmt(speed, 0)} km/h needs about ${fmt(eqCant, 0)} mm of balancing cant; ${fmt(
            cant,
            0
          )} mm is provided, leaving ${fmt(Math.max(0, defAtSpeed), 0)} mm deficiency.`,
          why: "The curve can be run at the design speed without exhausting the chosen deficiency allowance.",
          basis: {
            typical: "Cant is set for the dominant traffic, not for the fastest occasional train.",
            possible: "The same curve could carry more speed with more cant or a higher deficiency allowance.",
            recommended: "Check the margin again if faster locomotives will use the line.",
          },
          action: "No change required.",
          refs: ["ref-cant"],
        })
      );
    }
  }

  if (cant > CANT_LIMIT_EUROPE_MM) {
    findings.push(
      finding({
        id: "cant-limit",
        severity: "caution",
        category: "geometry",
        title: "Cant exceeds the normal European limit",
        detail: `${fmt(cant, 0)} mm is above the 180 mm maximum commonly used in Europe. The US allows 7 in (178 mm) generally and 8 in (203 mm) only on the slowest track class.`,
        why: "Very high cant is uncomfortable and unsafe for slow trains, which may lean inward and unload the inner rail. It also complicates transitions and drainage.",
        basis: {
          typical: "180 mm is a common European ceiling; 7 in (178 mm) is the US general limit.",
          possible: "8 in (203 mm) is permitted on the slowest US track class.",
          recommended: "Stay at or below 180 mm for a mixed-traffic model railway.",
        },
        action: "Reduce cant, enlarge the curve, or restrict the speed range.",
        refs: ["ref-cant"],
      })
    );
  }

  /* ---------------- Curve standard ---------------- */
  if (radius > 0) {
    const c = standards.curve;
    if (radius < c.possible) {
      findings.push(
        finding({
          id: "curve-standard",
          severity: "critical",
          category: "geometry",
          title: "Curve is tighter than the route class can normally accept",
          detail: `${fmt(radius, 0)} m is below the ${fmt(
            c.possible,
            0
          )} m "technically possible" reference for a ${standards.label.toLowerCase()}.`,
          why: "Long rigid wheelbases, buffer lock and coupler forces all worsen on sharp curves. The 88 m figure is the North American interchange limit, not a comfortable main-line minimum.",
          basis: {
            typical: `${fmt(c.typical, 0)} m or more.`,
            possible: `Down to about ${fmt(c.possible, 0)} m with suitable rolling stock and low speed.`,
            recommended: `${fmt(c.recommended, 0)} m or more.`,
          },
          action: "Ease the curve, shorten the locomotive's rigid wheelbase, or reclassify the line as industrial.",
          refs: ["ref-curve-radius"],
        })
      );
    } else if (radius < c.typical) {
      findings.push(
        finding({
          id: "curve-standard",
          severity: "caution",
          category: "geometry",
          title: "Curve is tighter than typical for this route class",
          detail: `${fmt(radius, 0)} m meets the absolute reference but is below the ${fmt(
            c.typical,
            0
          )} m typical value.`,
          why: standards.note,
          basis: {
            typical: `${fmt(c.typical, 0)} m or more.`,
            possible: `Down to about ${fmt(c.possible, 0)} m with suitable stock.`,
            recommended: `${fmt(c.recommended, 0)} m or more.`,
          },
          action: "Accept it for a branch or industrial atmosphere, or enlarge the curve if the layout allows.",
          refs: ["ref-curve-radius"],
        })
      );
    } else {
      findings.push(
        finding({
          id: "curve-standard",
          severity: "ok",
          category: "geometry",
          title: "Curve radius suits the route class",
          detail: `${fmt(radius, 0)} m is at or above the ${fmt(
            c.typical,
            0
          )} m typical value for a ${standards.label.toLowerCase()}.`,
          why: standards.note,
          basis: {
            typical: `${fmt(c.typical, 0)} m or more.`,
            possible: `Down to about ${fmt(c.possible, 0)} m with special measures.`,
            recommended: `${fmt(c.recommended, 0)} m or more.`,
          },
          action: "No change required.",
          refs: ["ref-curve-radius"],
        })
      );
    }
  }

  /* ---------------- Gradient vs power ---------------- */
  const gradeRes = gradeResistanceNPerTonne(grade);
  const curvePct = curveResistancePctFromRadius(radius);
  const curveRes = curveResistanceNPerTonne(radius);
  const rolling = Number(design.rollingResistanceNPerTonne) || 25;
  const totalResistance = gradeRes + curveRes + rolling;
  const requiredTeKN = (Number(design.trainMassT) * totalResistance) / 1000;
  const adhesiveLT = Number(loco.adhesiveWeightLT) || 0;
  const adhesionLimitLbf = adhesionLimitedTeLbf(adhesiveLT, 0.25);
  const usableTeLbf = Math.min(loco.teLbf, Number.isFinite(adhesionLimitLbf) ? adhesionLimitLbf : loco.teLbf);
  const usableTeKN = lbfToKN(usableTeLbf);
  const marginPct = requiredTeKN > 0 ? ((usableTeKN - requiredTeKN) / requiredTeKN) * 100 : Infinity;

  if (requiredTeKN > 0 && Number.isFinite(usableTeKN)) {
    if (marginPct < 0) {
      findings.push(
        finding({
          id: "grade-power",
          severity: "critical",
          category: "power",
          title: "The locomotive cannot hold this train on the ruling grade",
          detail: `The grade needs about ${fmt(requiredTeKN, 0)} kN at the rail. ${loco.name} can put down about ${fmt(
            usableTeKN,
            0
          )} kN at starting, a shortfall of ${fmt(Math.abs(marginPct), 0)}%.`,
          why: "The train must overcome grade resistance, curve resistance and rolling resistance. At starting, the locomotive has its maximum tractive effort; once moving, steam production and cylinder filling usually reduce what is available. A negative margin means the train cannot start, let alone accelerate.",
          basis: {
            typical: "Good steam practice leaves a margin for bad weather, poor coal and restarting on the grade.",
            possible: "A banker or a second locomotive can get a train over a short incline; the Lickey Incline used banking engines for years.",
            recommended: "Aim for at least 20–30% surplus at starting tractive effort.",
          },
          action: "Reduce train mass, ease the grade, use a more powerful locomotive, or plan a banker.",
          refs: ["ref-tractive-effort", "ref-lickey"],
        })
      );
    } else if (marginPct < 20) {
      findings.push(
        finding({
          id: "grade-power",
          severity: "caution",
          category: "power",
          title: "Thin power margin on the ruling grade",
          detail: `About ${fmt(requiredTeKN, 0)} kN is needed and ${fmt(
            usableTeKN,
            0
          )} kN is available at starting: a ${fmt(marginPct, 0)}% margin.`,
          why: "Steam locomotives are most capable at low speed, but sustained climbs are limited by boiler evaporation, coal and water. Wet rails or a poor fire can erase a small margin.",
          basis: {
            typical: "Timed freight duties often worked close to the ruling grade limit, with banker assistance available.",
            possible: "The train may get over in good conditions but will be slow and vulnerable to delay.",
            recommended: "Keep at least 20–30% in hand for a reliable layout.",
          },
          action: "Consider a slightly lighter train, a lower ruling grade, or a banker at the worst section.",
          refs: ["ref-tractive-effort", "ref-lickey"],
        })
      );
    } else {
      findings.push(
        finding({
          id: "grade-power",
          severity: "ok",
          category: "power",
          title: "Power margin is adequate for the ruling grade",
          detail: `About ${fmt(requiredTeKN, 0)} kN is needed; ${fmt(usableTeKN, 0)} kN is available at starting (${fmt(
            marginPct,
            0
          )}% margin).`,
          why: "The locomotive has enough starting tractive effort to move the train on the combined worst-case grade, curve and rolling resistance.",
          basis: {
            typical: "A visible surplus lets the train accelerate and recover from signal checks.",
            possible: "The margin can be trimmed if the line is level or the train is short.",
            recommended: "Keep a 20–30% margin for everyday running.",
          },
          action: "No change required; recheck if the train grows.",
          refs: ["ref-tractive-effort"],
        })
      );
    }
  }

  /* ---------------- Adhesion ---------------- */
  const factor = factorOfAdhesion(loco.teLbf, adhesiveLT);
  const muRequired = adhesiveLT > 0 ? loco.teLbf / (adhesiveLT * 2240) : NaN;
  if (Number.isFinite(muRequired)) {
    const estimateNote = loco.adhesiveEstimated
      ? " The adhesive weight used here is an estimate, not a published figure."
      : "";
    if (muRequired > 0.35) {
      findings.push(
        finding({
          id: "adhesion",
          severity: "critical",
          category: "power",
          title: "Tractive effort is beyond what adhesion can reliably transmit",
          detail: `The locomotive asks for a friction coefficient of about ${fmt(
            muRequired,
            2
          )} (factor of adhesion ${fmt(factor, 1)}:1).`,
          why: "Rail adhesion is finite. A design factor of about 4:1 (μ ≈ 0.25) is conventional; clean dry rail may reach 0.35–0.5, but wet, greasy or leaf-contaminated rail can fall much lower. Once the limit is exceeded the wheels slip and the train stalls.",
          basis: {
            typical: "Steam designs commonly used a factor of adhesion near 4:1.",
            possible: "Up to about 0.35–0.4 can be achieved on clean dry rail with sanding.",
            recommended: "Use a design factor of at least 4:1 (μ ≈ 0.25) for a layout that must run in all weather.",
          },
          action: "Add weight on drivers, reduce boiler pressure or cylinder dimensions, or use a locomotive with more coupled axles.",
          refs: ["ref-adhesion", "ref-tractive-effort"],
        })
      );
    } else if (muRequired > 0.25) {
      findings.push(
        finding({
          id: "adhesion",
          severity: "caution",
          category: "power",
          title: "Adhesion margin is below the conventional 4:1 design factor",
          detail: `Required friction is about ${fmt(muRequired, 2)} (factor of adhesion ${fmt(
            factor,
            1
          )}:1).${estimateNote}`,
          why: "The locomotive will probably grip on dry rail, but rain, oil or a light train can provoke slipping. Many real classes relied on sanding and careful driving at this level.",
          basis: {
            typical: "About 4:1 (μ 0.25) was the usual design target.",
            possible: "Actual clean-rail friction of 0.35–0.5 allows a lower factor in good conditions.",
            recommended: "Keep at least 4:1 for reliable model operation.",
          },
          action: "Increase adhesive weight if possible, or treat the figure as a fair-weather limit.",
          refs: ["ref-adhesion"],
        })
      );
    } else {
      findings.push(
        finding({
          id: "adhesion",
          severity: "ok",
          category: "power",
          title: "Adhesion is within the conventional design factor",
          detail: `Required friction is about ${fmt(muRequired, 2)} (factor of adhesion ${fmt(
            factor,
            1
          )}:1).${estimateNote}`,
          why: "The locomotive should be able to transmit its calculated tractive effort without habitual slipping on ordinary rail.",
          basis: {
            typical: "A factor near 4:1 was normal.",
            possible: "Clean dry rail can support more.",
            recommended: "Check again after adding weight or raising boiler pressure.",
          },
          action: "No change required.",
          refs: ["ref-adhesion"],
        })
      );
    }
  }

  /* ---------------- Braking and spacing ---------------- */
  const brakeRatio = Number(design.brakeRatioPct) || 0;
  const signalSpacing = Number(design.signalSpacingM) || 0;
  const downhill = -grade;
  const stopDistance = stoppingDistanceM(speed, brakeRatio, downhill, 0.15, 3);
  const overlap = 200;
  if (signalSpacing > 0 && stopDistance > 0) {
    if (signalSpacing < stopDistance) {
      findings.push(
        finding({
          id: "braking",
          severity: "critical",
          category: "braking",
          title: "Signal spacing is shorter than the stopping distance",
          detail: `At ${fmt(speed, 0)} km/h with a ${fmt(
            brakeRatio,
            0
          )}% brake ratio, the estimated stop on a ${fmt(grade, 1)}% falling grade is ${fmt(
            stopDistance,
            0
          )} m. The stated signal spacing is ${fmt(signalSpacing, 0)} m.`,
          why: "A driver who sees a red signal at the previous signal must be able to stop before the obstruction. Braking distance rises with the square of speed and falls with brake force. A gradient against the train shortens the stop; a falling grade lengthens it.",
          basis: {
            typical: "Block sections were laid out so that a train could stop within the overlap beyond the signal.",
            possible: "Shorter sections are possible with higher brake ratios or lower speeds.",
            recommended: `Provide at least ${fmt(
              stopDistance + overlap,
              0
            )} m from signal to signal, including a ${overlap} m overlap.`,
          },
          action: "Lengthen the block sections, reduce speed, improve the brake ratio, or move the signals.",
          refs: ["ref-air-brake", "ref-signal"],
        })
      );
    } else if (signalSpacing < stopDistance + overlap) {
      findings.push(
        finding({
          id: "braking",
          severity: "caution",
          category: "braking",
          title: "Signal spacing leaves no overlap beyond the stop",
          detail: `The estimated stop is ${fmt(stopDistance, 0)} m and the spacing is ${fmt(
            signalSpacing,
            0
          )} m, leaving ${fmt(signalSpacing - stopDistance, 0)} m before the next signal.`,
          why: "A margin beyond the stopping point protects against a misjudged brake application, wet rails, or a train that overruns the signal. Real block layouts include an overlap.",
          basis: {
            typical: "Signals were placed with a margin beyond the safe stopping point.",
            possible: "Tight layouts exist, but they demand low speed and disciplined driving.",
            recommended: `At least ${fmt(stopDistance + overlap, 0)} m, including a ${overlap} m overlap.`,
          },
          action: "Add 200 m or more of spacing, or reduce the design speed.",
          refs: ["ref-air-brake", "ref-signal"],
        })
      );
    } else {
      findings.push(
        finding({
          id: "braking",
          severity: "ok",
          category: "braking",
          title: "Signal spacing covers the stopping distance",
          detail: `Estimated stop: ${fmt(stopDistance, 0)} m on the falling grade; spacing: ${fmt(
            signalSpacing,
            0
          )} m; spare: ${fmt(signalSpacing - stopDistance, 0)} m.`,
          why: "There is room to stop and still preserve an overlap before the next signal.",
          basis: {
            typical: "Block signalling depends on a train being able to stop within its section.",
            possible: "The margin can be reduced at low speed.",
            recommended: "Keep an overlap of at least 200 m.",
          },
          action: "No change required.",
          refs: ["ref-air-brake"],
        })
      );
    }
  }

  /* ---------------- Loops and platforms ---------------- */
  const trainLength = Number(design.trainLengthM) || 0;
  const loopLength = Number(design.loopLengthM) || 0;
  if (loopLength > 0 && trainLength > 0) {
    if (loopLength < trainLength * 1.05) {
      findings.push(
        finding({
          id: "loop-length",
          severity: "critical",
          category: "operations",
          title: "Passing loop is too short to clear the train",
          detail: `The loop is ${fmt(loopLength, 0)} m; the train is ${fmt(
            trainLength,
            0
          )} m. A train standing in the loop would still block the running line.`,
          why: "A passing loop only works if the whole train, including the locomotive, stands clear of the points at both ends. Signalling and staff working assume the loop can be cleared completely.",
          basis: {
            typical: "Loops were built to the longest trains expected, with a margin for stopping position.",
            possible: "A shorter loop can handle a shorter train, or a portion of a train in an emergency.",
            recommended: `At least ${fmt(trainLength * 1.1, 0)} m.`,
          },
          action: "Lengthen the loop, shorten the train, or use it only for shunting.",
          refs: ["ref-platform", "ref-signal"],
        })
      );
    } else if (loopLength < trainLength * 1.1) {
      findings.push(
        finding({
          id: "loop-length",
          severity: "caution",
          category: "operations",
          title: "Passing loop has a very small clearance margin",
          detail: `Loop ${fmt(loopLength, 0)} m vs train ${fmt(trainLength, 0)} m.`,
          why: "Drivers need a little room to stop clear of the points. A 5% margin is tight once signal positions and brake release are considered.",
          basis: {
            typical: "Loops usually had a useful margin over the longest booked train.",
            possible: "A precise stop can fit, but it is not robust operation.",
            recommended: `About ${fmt(trainLength * 1.1, 0)} m.`,
          },
          action: "Add a few metres at the exit end.",
          refs: ["ref-platform"],
        })
      );
    }
  }

  const platformLength = Number(design.platformLengthM) || 0;
  const coachLength = Number(design.coachLengthM) || 20;
  if (platformLength > 0) {
    if (platformLength < coachLength) {
      findings.push(
        finding({
          id: "platform-length",
          severity: "critical",
          category: "operations",
          title: "Platform is shorter than a single coach",
          detail: `Platform ${fmt(platformLength, 0)} m; coach ${fmt(coachLength, 0)} m.`,
          why: "Passengers cannot board or alight safely if no door stands alongside the platform. Platform length also governs where the locomotive must stop.",
          basis: {
            typical: "Platforms were sized to the booked carriage rake, not just the locomotive.",
            possible: "Short platforms can serve a single door with selective door operation, which is a modern practice.",
            recommended: `At least one coach length (${fmt(coachLength, 0)} m); ideally the whole passenger rake.`,
          },
          action: "Lengthen the platform or use a shorter coach.",
          refs: ["ref-platform"],
        })
      );
    } else if (platformLength < trainLength) {
      findings.push(
        finding({
          id: "platform-length",
          severity: "caution",
          category: "operations",
          title: "Platform does not cover the whole train",
          detail: `Platform ${fmt(platformLength, 0)} m; train ${fmt(trainLength, 0)} m.`,
          why: "On a steam train the locomotive and some coaches may stand beyond the platform. That is normal at small stations, but passengers in the rear coaches need a second stop or a long walk.",
          basis: {
            typical: "Wayside platforms often covered only the coaches expected to be used.",
            possible: "A short platform is workable with selective door use or a second stop.",
            recommended: `Cover the passenger rake (${fmt(trainLength, 0)} m) at principal stations.`,
          },
          action: "Accept it for a halt, or extend the platform at the main station.",
          refs: ["ref-platform"],
        })
      );
    } else {
      findings.push(
        finding({
          id: "platform-length",
          severity: "ok",
          category: "operations",
          title: "Platform covers the train",
          detail: `${fmt(platformLength, 0)} m of platform for a ${fmt(trainLength, 0)} m train.`,
          why: "Every door can stand alongside the platform, keeping station work simple.",
          basis: {
            typical: "Principal stations were built around the longest expected rake.",
            possible: "Shorter platforms can work at halts.",
            recommended: "Keep the platform at least as long as the passenger rake.",
          },
          action: "No change required.",
          refs: ["ref-platform"],
        })
      );
    }
  }

  /* ---------------- Servicing ---------------- */
  const stationSpacing = Number(design.stationSpacingM) || 0;
  if (stationSpacing > 0) {
    if (stationSpacing > 160000) {
      findings.push(
        finding({
          id: "servicing",
          severity: "critical",
          category: "operations",
          title: "No realistic water stop within the tender range",
          detail: `Stations are ${fmt(stationSpacing / 1000, 0)} km apart. Historical tenders commonly supported roughly 100–150 miles (160–240 km) between major water stops, and early lines stopped far more often.`,
          why: "A steam locomotive consumes water faster than coal. If water cannot be replenished, the boiler level falls and the crew must reduce working or stop. Tendering capacity, not track length, sets the practical range.",
          basis: {
            typical: "Early water stops were every 7–10 miles; larger tenders extended the range to about 100–150 miles.",
            possible: "Long non-stop runs used water troughs and corridor tenders, as on the Flying Scotsman service.",
            recommended: "Provide a water stop at least every 40 km, and a major servicing point every 100–150 km.",
          },
          action: "Add a water stop, water troughs, or a larger tender.",
          refs: ["ref-water-stop", "ref-a3"],
        })
      );
    } else if (stationSpacing > 40000) {
      findings.push(
        finding({
          id: "servicing",
          severity: "caution",
          category: "operations",
          title: "Long gap between water stops",
          detail: `Stations are ${fmt(stationSpacing / 1000, 0)} km apart.`,
          why: "Water consumption on a climb is high. A 40 km gap is workable for a large tender, but it leaves little reserve if the train is delayed or the fire is poor.",
          basis: {
            typical: "Early railways stopped every 7–10 miles for water.",
            possible: "Large tenders and troughs allowed 100 miles or more between stops.",
            recommended: "Keep a water stop within about 40 km on a working steam layout.",
          },
          action: "Add a small water column or station stop, or use a larger tender.",
          refs: ["ref-water-stop"],
        })
      );
    }
  }

  /* ---------------- Junctions and reverse curves ---------------- */
  if (design.hasJunctions && design.junctionOnCurve) {
    findings.push(
      finding({
        id: "junction-curve",
        severity: "critical",
        category: "operations",
        title: "Turnout placed on a curve",
        detail: "At least one junction or turnout sits within the curved section of the route.",
        why: "Turnouts on curves need special geometry, gauge widening and check rails; standard turnout designs assume tangent track. They are difficult to signal and maintain, and were avoided unless space forced them.",
        basis: {
          typical: "Turnouts were normally placed on straight track, with the curve starting beyond the points.",
          possible: "Curved turnouts exist and are used in constrained city layouts.",
          recommended: "Put the turnout on a straight, or make the curve start after the junction.",
        },
        action: "Move the junction onto a straight section or redesign the curve.",
        refs: ["ref-interlocking", "ref-signal"],
      })
    );
  }

  if (design.hasReverseCurves) {
    findings.push(
      finding({
        id: "reverse-curves",
        severity: "caution",
        category: "geometry",
        title: "Reverse curves follow one another directly",
        detail: "The route contains opposite curves without a straight or transition between them.",
        why: "A reverse curve throws the train from one side to the other. Without a transition, the change in cant and lateral force is abrupt; couplers and flanges suffer and passenger comfort falls. Create also requires extra length for S-curves.",
        basis: {
          typical: "Real alignments inserted a straight or transition between reverse curves.",
          possible: "Tight reverse curves exist in yards at very low speed.",
          recommended: "Insert a straight at least as long as the longest vehicle, or a transition curve.",
        },
        action: "Add a short straight between the curves.",
        refs: ["ref-curve-radius", "ref-cant"],
      })
    );
  }

  /* ---------------- Minecraft / Create feasibility ---------------- */
  const radiusBlocks = metresToBlocks(radius, scale);
  const curveCheck = createCurveCheck(radiusBlocks, 90);
  if (radius > 0 && !curveCheck.ok) {
    findings.push(
      finding({
        id: "mc-radius",
        severity: "critical",
        category: "minecraft",
        title: "Curve is below Create's minimum 90° bend",
        detail: `${fmt(radius, 0)} m at ${fmt(scale, 1)} m per block is ${fmt(
          radiusBlocks,
          1
        )} blocks. Create needs about 7 blocks of turn size for a 90° bend.`,
        why: "Create constructs track from Bézier connections whose endpoints must be far enough apart. A tighter curve cannot be placed as a single 90° bend. The realistic radius may also be far larger than 7 blocks, which is a scale problem rather than a Create bug.",
        basis: {
          typical: "Real main-line curves are hundreds of metres in radius.",
          possible: "Create's minimum 90° bend corresponds to roughly 7 blocks of turn size.",
          recommended: `At ${fmt(scale, 1)} m/block, use at least ${fmt(
            7 * scale,
            0
          )} m radius; 120–200 m is 60–100 blocks.`,
        },
        action: "Increase the radius, increase the block scale, or use a shallower total turn split across several pieces.",
        refs: ["ref-create-track", "ref-create-config"],
      })
    );
  }

  if (grade > CREATE.maxGradePct) {
    findings.push(
      finding({
        id: "mc-grade",
        severity: "critical",
        category: "minecraft",
        title: "Gradient is steeper than Create can place",
        detail: `${fmt(grade, 1)}% exceeds Create's roughly 1:3 (33.3%) limit for rises of four blocks or more.`,
        why: "Create enforces a horizontal run of at least three times the rise for larger climbs (and four times for small rises, with a six-block minimum). The limit is geometric, not a suggestion.",
        basis: {
          typical: "Real steam gradients rarely exceed 2.65% without banking; 1:37.7 is already exceptional.",
          possible: "Create can place up to about 1:3, but it will look and operate nothing like a real railway.",
          recommended: "Use 1–2% for a believable steam main line; under 3% for a branch.",
        },
        action: "Reduce the gradient or lengthen the climb.",
        refs: ["ref-create-track"],
      })
    );
  } else if (grade > 2.65) {
    findings.push(
      finding({
        id: "mc-grade-steam",
        severity: "caution",
        category: "minecraft",
        title: "Gradient is steeper than steam practice",
        detail: `${fmt(grade, 1)}% is above the 2.65% (1 in 37.7) of the Lickey Incline, which needed banking engines.`,
        why: "Create can build it, but a steam train will need disproportionate power or a banker. The visual result may also feel like a rollercoaster rather than a railway.",
        basis: {
          typical: "Main-line grades were usually 1% or less.",
          possible: "2.65% was worked for two miles on the Lickey with assistance.",
          recommended: "Keep sustained grades under 2%, with a banker for anything above 2.5%.",
        },
        action: "Ease the grade or plan a banking engine.",
        refs: ["ref-lickey"],
      })
    );
  }

  if (design.curveAndGrade) {
    findings.push(
      finding({
        id: "mc-curve-grade",
        severity: "caution",
        category: "minecraft",
        title: "Curve and gradient occur in the same track piece",
        detail: "The layout uses a curve that also climbs or falls.",
        why: "Create cannot place a single track piece that both turns and slopes. The route must alternate short curved and graded pieces, or accept a visual compromise such as a stepped grade. The same restriction does not exist on a real railway, where curves and gradients routinely combine.",
        basis: {
          typical: "Real railways combine curvature and gradient freely.",
          possible: "Create requires separate pieces; the effect can be approximated but is not physically continuous.",
          recommended: "Design the vertical profile on straights, or keep the curve's grade near zero.",
        },
        action: "Move the grade to a straight section, or split the curve into tangent and graded parts.",
        refs: ["ref-create-track"],
      })
    );
  }

  const trainBlocks = metresToBlocks(trainLength, scale);
  if (Number.isFinite(trainBlocks)) {
    if (trainBlocks > 512) {
      findings.push(
        finding({
          id: "mc-assembly",
          severity: "critical",
          category: "minecraft",
          title: "Train exceeds Create's maximum assembly length",
          detail: `${fmt(trainLength, 0)} m at ${fmt(scale, 1)} m/block is ${fmt(
            trainBlocks,
            0
          )} blocks; the absolute maximum is 512 blocks.`,
          why: "Create assembles trains from a bounded number of blocks. Beyond the limit the train cannot be assembled without changing the config or splitting it.",
          basis: {
            typical: "A 150–200 m steam train is normal for a main line.",
            possible: "The config's absolute maximum is 512 blocks; the default is 128.",
            recommended: "Choose a scale that keeps the train under 128 blocks, or raise the config deliberately.",
          },
          action: "Increase the block scale, shorten the train, or raise maxAssemblyLength.",
          refs: ["ref-create-config"],
        })
      );
    } else if (trainBlocks > 128) {
      findings.push(
        finding({
          id: "mc-assembly",
          severity: "caution",
          category: "minecraft",
          title: "Train exceeds Create's default assembly length",
          detail: `${fmt(trainLength, 0)} m is ${fmt(
            trainBlocks,
            0
          )} blocks at this scale; the default maximum is 128.`,
          why: "Create's default maxAssemblyLength is 128 blocks. A longer train needs a config change, which affects all trains in the world and should be a deliberate server decision.",
          basis: {
            typical: "Steam rakes were often 150–250 m long.",
            possible: "The config allows up to 512 blocks.",
            recommended: "Either raise the config or use a larger block scale so the train fits.",
          },
          action: "Raise maxAssemblyLength or increase the block scale.",
          refs: ["ref-create-config"],
        })
      );
    }
  }

  const topSpeed = createTopSpeedKmh(scale);
  if (speed > topSpeed) {
    findings.push(
      finding({
        id: "mc-speed",
        severity: "caution",
        category: "minecraft",
        title: "Design speed exceeds Create's default top speed at this scale",
        detail: `${fmt(speed, 0)} km/h is above the ${fmt(
          topSpeed,
          0
        )} km/h represented by Create's default 28 blocks/s at ${fmt(scale, 1)} m/block.`,
        why: "Create's speed limit is in blocks per second. Changing the block scale changes the real speed it represents. Loconautics' powered trains use a higher default (40 blocks/s), but the limit is still a config value, not a physical model.",
        basis: {
          typical: "Steam expresses ran at 90–160 km/h; freight at 40–80 km/h.",
          possible: "The top speed can be raised in config, or the block scale can be increased.",
          recommended: "Match the design speed to the default config, or state the config change in your plan.",
        },
        action: "Lower the design speed, raise the config, or increase the scale.",
        refs: ["ref-create-config"],
      })
    );
  }

  if (design.longestStraightM > CREATE.maxTrackPlacementBlocks * scale) {
    findings.push(
      finding({
        id: "mc-piece",
        severity: "info",
        category: "minecraft",
        title: "Long straights need several track placements",
        detail: `The longest straight is ${fmt(design.longestStraightM, 0)} m (${fmt(
          metresToBlocks(design.longestStraightM, scale),
          0
        )} blocks). One placement is limited to ${CREATE.maxTrackPlacementBlocks} blocks by default.`,
        why: "A long straight is not a problem, but it must be laid as a chain of pieces. Plan a slight joint or use the placement tool's chaining so the track does not wander.",
        basis: {
          typical: "Real track is laid in rails and welded lengths, not one infinite piece.",
          possible: "The placement limit is configurable from 16 to 128 blocks.",
          recommended: "Break long straights at natural features: bridges, stations, junctions.",
        },
        action: "No change required; build it in sections.",
        refs: ["ref-create-config"],
      })
    );
  }

  if (scale < 1.5) {
    findings.push(
      finding({
        id: "mc-scale",
        severity: "info",
        category: "minecraft",
        title: "One block equals less than 1.5 m",
        detail: `At ${fmt(scale, 2)} m/block, a 120 m curve needs ${fmt(
          metresToBlocks(120, scale),
          0
        )} blocks of radius, and a 20 m coach is ${fmt(metresToBlocks(20, scale), 1)} blocks long.`,
        why: "Small scales preserve detail but make real route geometry enormous. They also make Create's 7-block minimum bend look far tighter than a real railway curve, and speeds feel slow for the distance covered.",
        basis: {
          typical: "Minecraft buildings are often built near 1 block = 1 m.",
          possible: "Route geometry often works better at 1 block = 2–4 m.",
          recommended: "Use a stated scale, and accept that one scale cannot make both buildings and main-line curves realistic.",
        },
        action: "Consider 2–4 m per block for the running line, and build station detail at a smaller scale.",
        refs: ["ref-create-track"],
      })
    );
  }

  findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const critical = findings.filter((f) => f.severity === "critical").length;
  const caution = findings.filter((f) => f.severity === "caution").length;
  const status = critical > 0 ? "blocked" : caution > 0 ? "compromises" : "sound";

  return {
    status,
    findings,
    inputs: design,
    standards,
    metrics: {
      locoName: loco.name,
      teLbf: loco.teLbf,
      teKN: lbfToKN(loco.teLbf),
      publishedTeLbf: loco.publishedTeLbf,
      adhesiveWeightLT: adhesiveLT,
      adhesiveWeightT: adhesiveLT ? (adhesiveLT * longTonToKg) / 1000 : NaN,
      adhesiveEstimated: loco.adhesiveEstimated,
      factorOfAdhesion: factor,
      muRequired,
      gradeResistanceNPerTonne: gradeRes,
      curveResistancePct: curvePct,
      curveResistanceNPerTonne: curveRes,
      rollingResistanceNPerTonne: rolling,
      totalResistanceNPerTonne: totalResistance,
      requiredTeKN,
      usableTeKN,
      powerMarginPct: marginPct,
      equilibriumCantMm: eqCant,
      cantDeficiencyMm: defAtSpeed,
      permissibleSpeedKmh: permitted,
      stoppingDistanceM: stopDistance,
      signalSpacingM: signalSpacing,
      radiusBlocks,
      createSpeedLimitKmh: topSpeed,
      createAccelerationMps2: createAccelerationMps2(scale),
      trainBlocks,
      gradePct: grade,
    },
  };
}

/** Convenience: summarise counts for badges. */
export function countFindings(findings) {
  return findings.reduce(
    (acc, f) => {
      acc[f.severity] = (acc[f.severity] || 0) + 1;
      return acc;
    },
    { critical: 0, caution: 0, ok: 0, info: 0 }
  );
}

export function severityLabel(severity) {
  return (
    {
      critical: "Critical",
      caution: "Caution",
      ok: "Checks out",
      info: "Note",
    }[severity] || severity
  );
}

export { round, fmt };
