/**
 * minecraft.js — scale conversion and verified Create 6 track constraints.
 *
 * Facts below are taken from the Create source for Minecraft 1.21.1
 * (TrackPlacement.java, CTrains.java) and from Create: Loconautics for the
 * boiler/steam figures used elsewhere. They are not guesses. See
 * js/data/references.js for links.
 *
 * A warning about models:
 *  - Create's `turnSize` is a placement distance, not a physical radius.
 *    For a circular approximation, tangent length T = R·tan(θ/2), so the
 *    radius proxy used here is R ≈ turnSize / tan(θ/2). It is explicitly a
 *    planning approximation, not a claim about Create's Bézier internals.
 *  - Speeds in Create are blocks per second. Converting to km/h requires
 *    the chosen block-to-metre scale.
 */

export const CREATE = Object.freeze({
  maxTrackPlacementBlocks: 32, // default; config range 16–128
  minTurnSize90Blocks: 7,
  minTurnSizeOtherBlocks: 3.25,
  minSlopeRunBlocks: 6,
  minBendAngleDeg: 60,
  maxBendAngleDeg: 300,
  maxAssemblyLengthBlocks: 128, // default; config range 5–512
  topSpeedBlocksPerSecond: 28,
  poweredTopSpeedBlocksPerSecond: 40,
  turningTopSpeedBlocksPerSecond: 14,
  poweredTurningTopSpeedBlocksPerSecond: 20,
  accelerationBlocksPerSecond2: 3,
  manualSpeedModifier: 0.75,
  maxGradePct: 100 / 3, // rise ≥ 4 blocks: horizontal run ≥ 3 × rise
  maxGradeSmallRisePct: 25, // rise < 4 blocks: run ≥ 4 × rise (unless the 6-block minimum dominates)
});

/** Loconautics boiler figures verified from the mod's own documentation/source. */
export const LOCONAUTICS = Object.freeze({
  maxFireboxesPerBoiler: 3,
  maxBodiesPerBoiler: 9,
  fireboxToBodyRatio: "1:3",
  steamTakeoffMinRpm: 4,
  steamTakeoffMaxRpm: 128,
  defaultSafetyValveBurstFraction: 0.75,
  safetyValveRangePct: [5, 100],
  boilerBogeyWheelPairsMax: 4,
  maneuverSpeedCapPct: 75,
  scheduleWildcard: "*",
});

/* ------------------------------------------------------------------ */
/* Scale                                                               */
/* ------------------------------------------------------------------ */

export function metresToBlocks(metres, metresPerBlock) {
  if (!Number.isFinite(metres) || !Number.isFinite(metresPerBlock) || metresPerBlock <= 0) return NaN;
  return metres / metresPerBlock;
}

export function blocksToMetres(blocks, metresPerBlock) {
  if (!Number.isFinite(blocks) || !Number.isFinite(metresPerBlock)) return NaN;
  return blocks * metresPerBlock;
}

/** Real-world speed represented by a Create speed at a given scale. */
export function blocksPerSecondToKmh(blocksPerSecond, metresPerBlock) {
  if (!Number.isFinite(blocksPerSecond) || !Number.isFinite(metresPerBlock)) return NaN;
  return blocksPerSecond * metresPerBlock * 3.6;
}

export function kmhToBlocksPerSecond(speedKmh, metresPerBlock) {
  if (!Number.isFinite(speedKmh) || !Number.isFinite(metresPerBlock) || metresPerBlock <= 0) return NaN;
  return speedKmh / 3.6 / metresPerBlock;
}

/** Area/volume scale helpers, useful when sizing stations and sheds. */
export function areaScale(metresPerBlock) {
  return metresPerBlock * metresPerBlock;
}

export function volumeScale(metresPerBlock) {
  return metresPerBlock ** 3;
}

/* ------------------------------------------------------------------ */
/* Track placement constraints                                         */
/* ------------------------------------------------------------------ */

/** Create's minimum turn size for a bend of the given angle. */
export function createMinTurnSizeBlocks(angleDeg) {
  if (!Number.isFinite(angleDeg)) return NaN;
  const angle = Math.abs(angleDeg);
  const isNinety = (angle + 0.25) % 90 < 1;
  return isNinety ? CREATE.minTurnSize90Blocks : CREATE.minTurnSizeOtherBlocks;
}

/**
 * Minimum turning radius (in blocks) implied by Create's turn-size rule.
 * Uses the circular tangent-length approximation T = R·tan(θ/2).
 */
export function createMinRadiusBlocks(angleDeg) {
  if (!Number.isFinite(angleDeg) || angleDeg <= 0) return NaN;
  const turn = createMinTurnSizeBlocks(angleDeg);
  const half = (Math.min(angleDeg, 180) * Math.PI) / 360;
  if (half <= 0) return NaN;
  return turn / Math.tan(half);
}

export function createMinRadiusM(angleDeg, metresPerBlock) {
  const blocks = createMinRadiusBlocks(angleDeg);
  return Number.isFinite(blocks) ? blocks * metresPerBlock : NaN;
}

/**
 * Check a curve against Create's placement rules. `radiusBlocks` should be
 * the physical radius expressed in blocks; `angleDeg` is the turn angle.
 */
export function createCurveCheck(radiusBlocks, angleDeg) {
  const angle = Math.abs(angleDeg);
  const reasons = [];
  let radiusOk = true;
  let angleOk = true;

  if (!Number.isFinite(radiusBlocks) || !Number.isFinite(angle) || angle <= 0) {
    return {
      ok: false,
      radiusOk: false,
      angleOk: false,
      reasons: ["Curve dimensions are incomplete."],
      requiredTurnBlocks: NaN,
    };
  }

  if (angle < CREATE.minBendAngleDeg || angle > CREATE.maxBendAngleDeg) {
    angleOk = false;
    reasons.push(
      `A single Create connection between non-parallel tracks must turn at least ${CREATE.minBendAngleDeg}° (and at most ${CREATE.maxBendAngleDeg}°). A ${angle.toFixed(
        0
      )}° bend must be combined with a larger turn or built from several pieces.`
    );
  }

  const requiredTurn = radiusBlocks * Math.tan((Math.min(angle, 180) * Math.PI) / 360);
  const minTurn = createMinTurnSizeBlocks(angle);
  if (requiredTurn < minTurn) {
    radiusOk = false;
    reasons.push(
      `A ${angle.toFixed(0)}° bend at this radius gives a turn size of about ${requiredTurn.toFixed(
        2
      )} blocks; Create requires at least ${minTurn} blocks.`
    );
  }

  return { ok: radiusOk && angleOk, radiusOk, angleOk, reasons, requiredTurnBlocks: requiredTurn, minTurnBlocks: minTurn };
}

/**
 * Check a gradient segment against Create's horizontal-run rule.
 * `riseBlocks` and `runBlocks` are positive distances in blocks.
 */
export function createSlopeCheck(riseBlocks, runBlocks) {
  if (!Number.isFinite(riseBlocks) || !Number.isFinite(runBlocks)) {
    return { ok: false, requiredRunBlocks: NaN, reasons: ["Slope dimensions are incomplete."] };
  }
  const rise = Math.abs(riseBlocks);
  if (rise === 0) return { ok: true, requiredRunBlocks: 0, reasons: [] };
  const requiredRun = Math.max(rise < 4 ? rise * 4 : rise * 3, CREATE.minSlopeRunBlocks);
  const ok = runBlocks >= requiredRun;
  return {
    ok,
    requiredRunBlocks: requiredRun,
    reasons: ok
      ? []
      : [
          `A ${rise.toFixed(
            1
          )}-block rise needs at least ${requiredRun.toFixed(1)} blocks of horizontal run (about ${(
            (rise / requiredRun) *
            100
          ).toFixed(0)}% maximum here).`,
        ],
  };
}

/**
 * Check the S-curve rule: two opposite curves joined directly need enough
 * length along the track. `lateralOffsetBlocks` is the distance between the
 * parallel straights; `alongBlocks` is the length available along the axis.
 */
export function createSCurveCheck(lateralOffsetBlocks, alongBlocks) {
  if (!Number.isFinite(lateralOffsetBlocks) || !Number.isFinite(alongBlocks)) {
    return { ok: false, requiredAlongBlocks: NaN, reasons: ["S-curve dimensions are incomplete."] };
  }
  const required = lateralOffsetBlocks <= 1 ? 3 : lateralOffsetBlocks * 2;
  const ok = alongBlocks >= required;
  return {
    ok,
    requiredAlongBlocks: required,
    reasons: ok
      ? []
      : [
          `Opposite curves with a ${lateralOffsetBlocks.toFixed(
            1
          )}-block offset need at least ${required.toFixed(1)} blocks along the track between them.`,
        ],
  };
}

/** Default-config top speed expressed in real km/h at a given scale. */
export function createTopSpeedKmh(metresPerBlock, powered = false) {
  const bps = powered ? CREATE.poweredTopSpeedBlocksPerSecond : CREATE.topSpeedBlocksPerSecond;
  return blocksPerSecondToKmh(bps, metresPerBlock);
}

/** Real acceleration represented by the default config at a given scale. */
export function createAccelerationMps2(metresPerBlock) {
  return CREATE.accelerationBlocksPerSecond2 * metresPerBlock;
}

/**
 * Aggregate scale report used by the calculator UI.
 */
export function scaleReport({ metresPerBlock, radiusM, speedKmh, gradientPct, straightM, angleDeg = 90 }) {
  const radiusBlocks = metresToBlocks(radiusM, metresPerBlock);
  const curve = createCurveCheck(radiusBlocks, angleDeg);
  const speedBps = kmhToBlocksPerSecond(speedKmh, metresPerBlock);
  const topSpeed = createTopSpeedKmh(metresPerBlock);
  const poweredTopSpeed = createTopSpeedKmh(metresPerBlock, true);
  const rise = (straightM * gradientPct) / 100;
  const riseBlocks = metresToBlocks(rise, metresPerBlock);
  const runBlocks = metresToBlocks(straightM, metresPerBlock);
  const slope = createSlopeCheck(riseBlocks, runBlocks);

  return {
    radiusBlocks,
    radiusM,
    curve,
    speedBps,
    topSpeed,
    poweredTopSpeed,
    speedOk: Number.isFinite(speedBps) ? speedBps <= CREATE.topSpeedBlocksPerSecond : null,
    riseBlocks,
    runBlocks,
    slope,
    pieces: Number.isFinite(runBlocks) ? Math.ceil(runBlocks / CREATE.maxTrackPlacementBlocks) : NaN,
    accelerationMps2: createAccelerationMps2(metresPerBlock),
  };
}
