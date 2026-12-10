/**
 * glossary.js — terms, formula sheet and standard values used by the
 * reference page. Definitions are deliberately short; the handbook gives
 * the full explanations.
 */

export const GLOSSARY = [
  {
    term: "Adhesion",
    definition:
      "The friction between wheel and rail that lets tractive effort be transmitted. It falls sharply when rails are wet, oily or covered in leaves.",
    tags: ["motive power"],
  },
  {
    term: "Cant (superelevation)",
    definition:
      "The height difference between the outer and inner rails on a curve, used to balance centrifugal force.",
    tags: ["track"],
  },
  {
    term: "Cant deficiency",
    definition:
      "The part of the required centripetal force not supplied by cant. It is felt as outward body roll and flange force.",
    tags: ["track"],
  },
  {
    term: "Check rail",
    definition:
      "An extra rail laid inside the running rail on sharp curves or at crossings to guide the wheel flange and reduce the risk of mounting the rail.",
    tags: ["track"],
  },
  {
    term: "Continuous brake",
    definition:
      "A brake system connected along the whole train so the driver can apply every vehicle's brakes. The Westinghouse air brake is the classic example.",
    tags: ["braking"],
  },
  {
    term: "Coupling",
    definition:
      "The connection between vehicles. Steam-era British practice used screw couplings and buffers; North America used knuckle couplers.",
    tags: ["rolling stock"],
  },
  {
    term: "Crossing (frog)",
    definition:
      "The casting where two rails cross in a turnout, with flangeways for the wheels to pass through.",
    tags: ["track"],
  },
  {
    term: "Curve resistance",
    definition:
      "The extra resistance caused by wheels rubbing against rails on a curve. A common US rule of thumb is about 0.04% equivalent grade per degree of curve.",
    tags: ["track"],
  },
  {
    term: "Degree of curve",
    definition:
      "A US measure of curvature: the central angle subtended by a 100 ft chord (or arc, depending on definition). D ≈ 5729.58 / R_ft.",
    tags: ["track"],
  },
  {
    term: "Distant signal",
    definition:
      "A signal giving advance warning of the state of a stop signal ahead. Create's two-aspect signals do not provide this distinction.",
    tags: ["signalling"],
  },
  {
    term: "Drawbar pull",
    definition:
      "The force actually available at the rear coupling of a locomotive after internal losses; it is lower than indicated tractive effort.",
    tags: ["motive power"],
  },
  {
    term: "Equilibrium cant",
    definition:
      "The cant that exactly balances centrifugal force at a given speed and radius, leaving no cant deficiency.",
    tags: ["track"],
  },
  {
    term: "Facing point",
    definition:
      "A turnout approached from the point end, where a train can be diverted either way. Trailing points are approached from the frog end and converge.",
    tags: ["track"],
  },
  {
    term: "Factor of adhesion",
    definition:
      "Adhesive weight divided by tractive effort. A value near 4:1 is the traditional steam design target.",
    tags: ["motive power"],
  },
  {
    term: "Flange",
    definition:
      "The lip on the inside of a railway wheel that keeps the wheelset on the rails.",
    tags: ["rolling stock"],
  },
  {
    term: "Formation",
    definition:
      "The prepared ground under the track, including drainage and earthworks. It carries the ballast and sleepers.",
    tags: ["track"],
  },
  {
    term: "Gauge",
    definition:
      "The distance between the inner faces of the rail heads. Standard gauge is 1,435 mm (4 ft 8½ in).",
    tags: ["track"],
  },
  {
    term: "Grade (gradient)",
    definition:
      "Rise divided by run, expressed as a percentage or as “1 in N”. A 1% grade rises 1 m in 100 m.",
    tags: ["track"],
  },
  {
    term: "Headway",
    definition:
      "The time or distance between successive trains on the same line. It is set by block length, braking distance and station dwell.",
    tags: ["operations"],
  },
  {
    term: "Home signal",
    definition:
      "The stop signal protecting the entrance to a station, junction or block section.",
    tags: ["signalling"],
  },
  {
    term: "Interlocking",
    definition:
      "A mechanical or electrical arrangement that prevents conflicting signal and point movements, so a route must be proved safe before a signal can be cleared.",
    tags: ["signalling"],
  },
  {
    term: "Loop (passing loop)",
    definition:
      "A parallel track that lets one train stand clear while another passes. It must be long enough for the whole train.",
    tags: ["operations"],
  },
  {
    term: "Overlap",
    definition:
      "The distance beyond a stop signal that must be clear, giving a margin if a train overruns. It is part of the braking safety case.",
    tags: ["signalling"],
  },
  {
    term: "Permanent way",
    definition:
      "The fixed railway infrastructure: rails, fastenings, sleepers, ballast, formation, drains and associated works.",
    tags: ["track"],
  },
  {
    term: "Points (switch)",
    definition:
      "The moving rails at a turnout that select the route. In Create, track graph branches are passive and there is no controllable point blade.",
    tags: ["track", "minecraft"],
  },
  {
    term: "Ruling grade",
    definition:
      "The steepest sustained gradient on a route that determines the maximum train load for a given locomotive.",
    tags: ["operations"],
  },
  {
    term: "Siding",
    definition:
      "A track used for shunting, stabling or loading, usually connected to the running line by a turnout.",
    tags: ["operations"],
  },
  {
    term: "Sleeper (tie)",
    definition:
      "The transverse member that holds the rails to gauge and spreads load into the ballast.",
    tags: ["track"],
  },
  {
    term: "Superheater",
    definition:
      "A set of tubes that raises steam temperature above saturation, improving efficiency and reducing condensation in the cylinders.",
    tags: ["motive power"],
  },
  {
    term: "Tractive effort",
    definition:
      "The force a locomotive can exert at the rail. For steam, the usual approximation is TE = 0.85·d²·s·p/w multiplied by the cylinder factor.",
    tags: ["motive power"],
  },
  {
    term: "Transition curve",
    definition:
      "A curve whose radius changes gradually from straight to circular, allowing cant and lateral force to change smoothly.",
    tags: ["track"],
  },
  {
    term: "Turnout",
    definition:
      "A track layout that lets trains pass from one line to another, made up of points, a crossing and check rails.",
    tags: ["track"],
  },
  {
    term: "Vacuum brake",
    definition:
      "A continuous brake that uses a partial vacuum in the train pipe; loss of vacuum applies the brakes. Common on British steam railways.",
    tags: ["braking"],
  },
  {
    term: "Vertical curve",
    definition:
      "A smooth transition between two gradients, preventing an abrupt change in vertical acceleration.",
    tags: ["track"],
  },
  {
    term: "Water stop",
    definition:
      "A location with water columns or troughs where a steam locomotive replenishes its tender. Early lines stopped every 7–10 miles.",
    tags: ["servicing"],
  },
  {
    term: "Wheelbase",
    definition:
      "The distance between the leading and trailing axles, or between the coupled axles. A long rigid wheelbase needs larger curves.",
    tags: ["rolling stock"],
  },
  {
    term: "Whyte notation",
    definition:
      "The wheel-arrangement code such as 4-6-2: leading axles, driving axles, trailing axles.",
    tags: ["rolling stock"],
  },
  {
    term: "Working timetable",
    definition:
      "The internal timetable that gives every train a path, including freight, empty stock and engineering movements.",
    tags: ["operations"],
  },
];

export const FORMULAS = [
  {
    name: "Steam tractive effort",
    expr: "TE_lbf = 0.85 · d² · s · p / w × (cylinders / 2)",
    variables:
      "d = cylinder bore (in), s = stroke (in), p = boiler pressure (psi), w = driving-wheel diameter (in)",
    note:
      "A starting-effort approximation. It assumes full boiler pressure and does not describe sustained effort at speed. Published figures may include a different constant (0.85 is common; some European sources use about 0.6).",
    refs: ["ref-tractive-effort"],
  },
  {
    name: "Factor of adhesion",
    expr: "F = adhesive weight (lbf) / TE (lbf)",
    variables: "Adhesive weight is the weight carried by the driving wheels.",
    note:
      "A design factor near 4:1 corresponds to μ ≈ 0.25. Actual clean-rail friction may be 0.35–0.5, but wet or contaminated rail can be far worse.",
    refs: ["ref-adhesion"],
  },
  {
    name: "Equilibrium cant",
    expr: "h_mm ≈ 11.82 · V_kmh² / R_m",
    variables: "h = cant (mm), V = speed (km/h), R = curve radius (m).",
    note:
      "Uses an effective track-centres value of about 1.5 m. It is a planning approximation; vehicle roll, gauge and actual cant deficiency also matter.",
    refs: ["ref-cant"],
  },
  {
    name: "Permissible curve speed",
    expr: "V_kmh ≈ √( (h_mm + d_mm) · R_m / 11.82 )",
    variables: "h = provided cant, d = permitted cant deficiency.",
    note:
      "Solved from the equilibrium-cant formula. Keep h within the 180 mm European limit and choose d for the traffic (freight can use less than passenger trains).",
    refs: ["ref-cant"],
  },
  {
    name: "Degree of curve",
    expr: "D ≈ 5729.58 / R_ft",
    variables: "D = degree of curve, R_ft = radius in feet (arc definition).",
    note: "Used mainly for North American rules of thumb.",
    refs: ["ref-curve-radius"],
  },
  {
    name: "Curve resistance",
    expr: "equivalent grade % ≈ 0.04 × D",
    variables: "D = degree of curve.",
    note:
      "A US rule of thumb. It is an equivalent gradient, not a precise force; flange lubrication, rigidity and speed all matter.",
    refs: ["ref-curve-radius"],
  },
  {
    name: "Grade resistance",
    expr: "F ≈ 20 lbf per short ton per 1% grade ≈ 98.07 N per tonne per 1%",
    variables: "F = resistance force.",
    note: "Small-angle approximation: sin θ ≈ tan θ for railway grades.",
    refs: ["ref-lickey"],
  },
  {
    name: "Power at the rail",
    expr: "HP ≈ TE_lbf × V_mph / 375",
    variables: "TE = tractive effort (lbf), V = speed (mph).",
    note:
      "Mechanical power if TE were constant. Real steam TE falls with speed, so this is an upper-bound arithmetic product, not a measured drawbar curve.",
    refs: ["ref-tractive-effort"],
  },
  {
    name: "Stopping distance",
    expr: "s = V·t_r + V² / (2a)",
    variables: "V = speed (m/s), t_r = reaction time (s), a = retardation (m/s²).",
    note:
      "The site estimates a from brake ratio × friction, adjusted for gradient. It is a planning model, not a substitute for a brake performance calculation.",
    refs: ["ref-air-brake"],
  },
  {
    name: "Transition length",
    expr: "L ≈ h · V / rate",
    variables: "h = cant (mm), V = speed (m/s), rate = permitted change of cant (mm/s).",
    note:
      "A first estimate. Real transition design also checks the rate of change of cant deficiency and the vertical profile.",
    refs: ["ref-cant"],
  },
  {
    name: "Vertical curve",
    expr: "R_v ≈ V² / a_v,   L ≈ R_v · Δgrade",
    variables: "V = speed (m/s), a_v = permitted vertical acceleration, Δgrade = change in gradient (decimal).",
    note:
      "A comfort-based estimate. Crests are more critical than sags for passenger comfort.",
    refs: ["ref-curve-radius"],
  },
  {
    name: "Minecraft scale",
    expr: "blocks = metres / (metres per block)",
    variables: "Choose one scale for the running line and state it.",
    note:
      "Create's geometry is in blocks. A real 120 m curve at 1 block = 1 m is 120 blocks in radius; at 4 m/block it is 30 blocks. The scale changes both the visual size and the real speed represented by a block-per-second limit.",
    refs: ["ref-create-track", "ref-create-config"],
  },
];

export const STANDARD_VALUES = [
  {
    label: "Standard gauge",
    value: "1,435 mm (4 ft 8½ in)",
    note: "Distance between the inner faces of the rail heads; about 60% of world route.",
    refs: ["ref-standard-gauge"],
  },
  {
    label: "Maximum cant, Europe",
    value: "180 mm",
    note: "Typical ceiling when slow freight is not excluded.",
    refs: ["ref-cant"],
  },
  {
    label: "Maximum cant, US",
    value: "7 in (178 mm) general; 8 in (203 mm) slowest class",
    note: "Higher cant is allowed only on the slowest track class.",
    refs: ["ref-cant"],
  },
  {
    label: "Curve radius references",
    value: "88 m interchange · 125 m normal minimum · 175 m long freight",
    note: "North American practice; not a universal rule.",
    refs: ["ref-curve-radius"],
  },
  {
    label: "Exceptional steam grade",
    value: "1 in 37.7 (2.65%) — Lickey Incline",
    note: "Two miles of sustained grade worked with banking engines; 27 mph downhill limit.",
    refs: ["ref-lickey"],
  },
  {
    label: "Adhesion design factor",
    value: "about 4:1 (μ ≈ 0.25)",
    note: "Actual friction 0.35–0.5 on clean dry rail; as low as 0.05 in the worst conditions.",
    refs: ["ref-adhesion"],
  },
  {
    label: "Create 90° bend",
    value: "minimum turn size 7 blocks",
    note: "Source: TrackPlacement.java. A single non-parallel connection must also turn at least 60°.",
    refs: ["ref-create-track"],
  },
  {
    label: "Create other bends",
    value: "minimum turn size 3.25 blocks",
    note: "Non-90° bends; the effective radius depends on the turn angle.",
    refs: ["ref-create-track"],
  },
  {
    label: "Create gradient",
    value: "about 1:3 (33.3%) for rises ≥ 4 blocks; 1:4 for smaller rises",
    note: "Horizontal run ≥ max(3 × rise, 6) blocks, or 4 × rise for rises under 4 blocks.",
    refs: ["ref-create-track"],
  },
  {
    label: "Create default limits",
    value: "32-block placement · 128-block assembly · 28 blocks/s",
    note: "Config range: placement 16–128, assembly 5–512. Powered top speed 40 blocks/s.",
    refs: ["ref-create-config"],
  },
  {
    label: "Loconautics boiler",
    value: "1 firebox : 3 bodies · max 3 fireboxes / 9 bodies",
    note: "Boiler level = min(boiler size, firebox size); a smokestack is needed to clear waste gas.",
    refs: ["ref-loconautics"],
  },
  {
    label: "Loconautics steam takeoff",
    value: "4–128 RPM",
    note: "Draws steam after the bogeys; a dry hot boiler eventually fails.",
    refs: ["ref-loconautics"],
  },
  {
    label: "Loconautics safety valve",
    value: "default 75% of burst pressure; adjustable 5–100%",
    note: "Settings above 90% are described as risky in the mod's own guidance.",
    refs: ["ref-loconautics"],
  },
  {
    label: "Early water stops",
    value: "every 7–10 miles",
    note: "Tender capacity later gave roughly 100–150 miles between major water stops.",
    refs: ["ref-water-stop"],
  },
  {
    label: "Turntable bridges",
    value: "historically 6–120 ft",
    note: "The table must suit the locomotive; larger tables served longer engines.",
    refs: ["ref-turntable"],
  },
];
