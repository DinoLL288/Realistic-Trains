/**
 * mods.js — verified mod capabilities for the stack used by this site.
 *
 * Everything here is taken from the Create source tree (mc1.21.1/dev), the
 * Loconautics source/documentation and the Modrinth project pages. Where a
 * claim is not verified, it is omitted rather than guessed. Loconautics is
 * beta; version numbers are a snapshot, not a promise.
 */

export const VERSIONS = [
  { name: "Minecraft", version: "1.21.1", role: "Game version", note: "The version all mods below target." },
  { name: "NeoForge", version: "1.21.1", role: "Loader", note: "Use the current 1.21.1 NeoForge build." },
  { name: "Create", version: "6.0.10", role: "Core mod", note: "Trains, track, signals and stations." },
  { name: "Sable", version: "2.0.6", role: "Library", note: "Moving block structures (sub-levels)." },
  { name: "Create Aeronautics", version: "1.3.3", role: "Dependency", note: "Required by Loconautics 0.1.4BETA." },
  { name: "Create: Loconautics", version: "0.1.4BETA", role: "Steam layer", note: "Beta; mechanics may change between releases." },
];

export const CREATE_FACTS = [
  {
    title: "Track placement",
    points: [
      "A 90° bend needs a turn size of at least 7 blocks.",
      "Other bends need at least 3.25 blocks; a single non-parallel connection must turn 60–300°.",
      "A single placement cannot combine a slope and a curve.",
      "Slope run: at least max(3 × rise, 6) blocks, or 4 × rise for rises under 4 blocks.",
      "S-curve length: 3 blocks for a 1-block offset, otherwise twice the offset.",
    ],
    refs: ["ref-create-track"],
  },
  {
    title: "Train limits and speed",
    points: [
      "maxTrackPlacementLength default 32 blocks (config 16–128).",
      "maxAssemblyLength default 128 blocks (config 5–512).",
      "Train top speed default 28 blocks/s; powered trains 40 blocks/s.",
      "Acceleration default 3 blocks/s²; turning top speeds 14 / 20 blocks/s.",
      "Manual driving is capped at 75% of top speed.",
    ],
    refs: ["ref-create-config"],
  },
  {
    title: "Stations and schedules",
    points: [
      "Stations require Train Controls and an assembly direction.",
      "Trains approach from the indicated direction; schedules are copied between stations.",
      "Trains can only be disassembled at a station.",
      "Schedules support repeat, conditions and station wildcards in Loconautics' turntable integration.",
    ],
    refs: ["ref-create-stations", "ref-loconautics"],
  },
  {
    title: "Signals",
    points: [
      "Two aspects only: red and green. There is no distant or approach aspect.",
      "Signals divide the track graph into segments; one train per occupied segment.",
      "A second wrench mode holds a train that could not immediately leave a section.",
      "Redstone can force red, and a comparator output is available.",
      "Scheduled trains do not cross opposing-direction signals unless a second signal faces the other way.",
    ],
    refs: ["ref-create-signals"],
  },
];

export const LOCONAUTICS_FACTS = [
  {
    title: "Boiler",
    points: [
      "Firebox to boiler body ratio is 1:3.",
      "Maximum three fireboxes and nine bodies in one boiler.",
      "Boiler level is the minimum of boiler size and firebox size.",
      "A smokestack is required to clear waste gas.",
      "Water is supplied through a Nozzle Socket or Boiler Pipe Connector with a powered pump.",
      "A dry, hot boiler eventually fails.",
    ],
  },
  {
    title: "Steam and safety",
    points: [
      "Steam Takeoff range: 4–128 RPM.",
      "Smart Safety Valve defaults to 75% of burst pressure.",
      "The valve is adjustable from 5% to 100%; high settings are described by the mod as risky.",
    ],
  },
  {
    title: "Running gear",
    points: [
      "A boiler bogey has one wheel pair; up to four pairs can be used.",
      "Only one Bearing Axle may drive a bogey.",
      "Bogey stress is described by the mod as mass + slope × wheels × RPM.",
      "Knuckle couplers pivot automatically and are uncoupled with a wrench.",
    ],
  },
  {
    title: "Operation",
    points: [
      "Turntables bind to Train Signals and support exact angles, schedules, diagonal legs and a station wildcard.",
      "Maneuver mode caps speed at 75%.",
      "The train structure must be as long as the train.",
      "Derailment, auto-rerail and buffer-stop behaviour are configurable.",
    ],
  },
];

export const WORKFLOW = [
  {
    step: "1",
    title: "Pin the versions",
    body: "Match Minecraft 1.21.1, NeoForge, Create 6.0.10, Sable 2.0.6, Create Aeronautics 1.3.3 and Loconautics 0.1.4BETA. Loconautics is beta; back up the world before changing versions.",
  },
  {
    step: "2",
    title: "Decide the config",
    body: "Record maxTrackPlacementLength, maxAssemblyLength and trainTopSpeed. These change the real-world meaning of the layout. Treat them as a server decision, not a per-train tweak.",
  },
  {
    step: "3",
    title: "Choose a scale",
    body: "Start with 2 m per block. Check that the longest train fits under maxAssemblyLength and that the intended curve radius is larger than Create's minimum bend. Adjust the scale, not the laws of physics.",
  },
  {
    step: "4",
    title: "Build a test locomotive",
    body: "Loconautics: 1:3 firebox-to-body ratio, smokestack, water supply, 4–128 RPM takeoff, one driven axle per bogey, safety valve at a sensible setting. Test on a straight and a curve.",
  },
  {
    step: "5",
    title: "Lay a test section",
    body: "Build a station, a signal section and a grade before committing the route. Check stopping distance, signal spacing, loop length and platform length against the calculators.",
  },
  {
    step: "6",
    title: "Then build the railway",
    body: "Alignment first, then stations and servicing, then signalling, then scenery. Keep the issue list from the planner as a to-do list.",
  },
];

export const LIMITATIONS = [
  {
    title: "Not a thermodynamic simulation",
    body: "Loconautics models a boiler and a steam pool with gameplay constraints. It does not simulate valve events, cutoff, Walschaerts motion or realistic coal and water consumption. Do not present it as one.",
  },
  {
    title: "Not full signalling",
    body: "Create signals are two-aspect and protect graph segments. They do not provide distant aspects, approach release or a full interlocking. Junctions are passive graph branches, not controlled point blades.",
  },
  {
    title: "No cant or transition physics",
    body: "Minecraft track has no physical cant, transition curve or flange-force model. Cant and transitions are design concepts and visual cues here, not simulated behaviour.",
  },
  {
    title: "Beta software",
    body: "Loconautics 0.1.4BETA is a beta release. Behaviours, recipes and config keys can change. Verify the current release and dependencies before building a world around them.",
  },
  {
    title: "Scale is a compromise",
    body: "Create's minimum bend is about 7 blocks. A real main-line curve is 120–200 m. No single block scale makes both a realistic train and a realistic curve; choose which one matters most and state the compromise.",
  },
];
