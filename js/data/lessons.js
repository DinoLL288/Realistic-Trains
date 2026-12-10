/**
 * lessons.js — the handbook content.
 *
 * Every lesson has the same six sections so the reader always gets the full
 * picture: the principle, real-railway practice, a historical example, what
 * it means for steam, how to build it in Minecraft, and the mistakes that
 * catch people out. Quizzes are short and explain the answer.
 *
 * Numeric claims are sourced in js/data/references.js. Anything that is an
 * approximation or a modelling choice is labelled as such in the text.
 */

export const MODULES = [
  {
    id: "permanent-way",
    number: "I",
    title: "The Permanent Way",
    subtitle: "Track, curves and gradients",
    description:
      "The fixed railway: gauge, rails, curvature, cant and the grades that decide what a locomotive can haul.",
    lessonIds: ["gauge", "curves", "cant", "gradients"],
  },
  {
    id: "motive-power",
    number: "II",
    title: "Motive Power",
    subtitle: "Steam, effort and balance",
    description:
      "How a steam locomotive makes power, why it slips, and how to match an engine to a train and a route.",
    lessonIds: ["steam", "adhesion", "balance"],
  },
  {
    id: "stations-signals",
    number: "III",
    title: "Stations & Signals",
    subtitle: "Platforms, blocks and braking",
    description:
      "The interfaces between train and railway: station layouts, block signalling, and the distance it takes to stop.",
    lessonIds: ["stations", "signals", "braking"],
  },
  {
    id: "operations",
    number: "IV",
    title: "Working the Line",
    subtitle: "Servicing, junctions and yards",
    description:
      "Steam railways are judged by their water stops, their loops and their junctions. This module covers the unglamorous machinery.",
    lessonIds: ["servicing", "junctions"],
  },
  {
    id: "minecraft",
    number: "V",
    title: "Building It",
    subtitle: "Create, Loconautics and scale",
    description:
      "Turning the engineering into blocks: what Create's track can do, what Loconautics adds, and how to choose a scale and plan a route.",
    lessonIds: ["create-track", "loconautics", "scale-planning"],
  },
];

export const LESSONS = [
  /* ------------------------------------------------------------------ */
  /* 1. Gauge                                                            */
  /* ------------------------------------------------------------------ */
  {
    id: "gauge",
    number: 1,
    moduleId: "permanent-way",
    title: "Gauge and the permanent way",
    subtitle: "Why the rails are where they are",
    summary:
      "Gauge, rail, sleeper, ballast and formation: the five decisions that fix everything else about a railway.",
    minutes: 7,
    level: "Foundation",
    tags: ["track", "history"],
    objectives: [
      "Describe the components of the permanent way and what each one does.",
      "Explain why standard gauge is 1,435 mm and why gauge matters for rolling stock.",
      "Translate real track dimensions into a Minecraft build scale.",
    ],
    diagram: "locomotive",
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A railway is a guided system. The rails carry the load, the sleepers hold the rails to gauge and spread the load, the ballast drains water and distributes pressure, and the formation is the prepared ground beneath it all. Change one and the others must follow.",
          {
            list: [
              "**Gauge** is the distance between the inner faces of the rail heads: 1,435 mm on standard gauge.",
              "**Rail** is a steel beam. Its weight per metre sets how much load it can carry between sleepers.",
              "**Sleepers** (ties) keep the rails parallel and transfer load into the ballast.",
              "**Ballast** is angular stone that drains, grips and spreads load. It is not decoration.",
              "**Formation** is the earthwork: the graded, drained surface that carries the whole assembly.",
            ],
          },
          "The key idea is that the permanent way is a system in compression and bending. The rail bends between supports, the sleeper presses into ballast, and the formation settles if drainage fails. A model railway usually only needs the visual language, but the load path explains why real track looks the way it does: deep ballast shoulders, wide sleepers, and drains at the foot of embankments.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Gauge is a network decision, not a local one. Once a railway chooses a gauge, every locomotive, wagon, platform and workshop must match it. Standard gauge, 1,435 mm or 4 ft 8½ in, became the dominant gauge in Britain, North America and much of Europe, but broad and narrow gauges survive where terrain, cost or legacy made them sensible.",
          "Track standards are written around load and speed. A main line may use heavier rail, more sleepers per length and deeper ballast than a siding. The geometry also controls the ride: tight curves need gauge widening, check rails and speed restrictions, while poor drainage shows up first as a dipped joint or a wet spot.",
          {
            note: "Modelling note",
            text: "For a Minecraft railway the visible cues that read as “railway” are a consistent gauge, regular sleeper spacing, a ballast shoulder and a clear, drained formation. Those matter more than exact prototype dimensions.",
          },
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Early wagonways used wooden rails and flanged wheels; iron and then steel rails allowed heavier locomotives. Trevithick's Pen-y-darren locomotive of 1804 is the usual starting point for steam traction on rails, and the following decades turned a collection of colliery lines into a public network.",
          "The gauge debate was bitter because it was expensive. A break of gauge meant transhipment, duplicate stock and wasted time. The eventual dominance of standard gauge was a commercial and political outcome as much as an engineering one.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam locomotives are heavy and have long rigid wheelbases. The permanent way must carry their axle loads and allow their coupled wheels to negotiate curves. That is why main-line rail is heavy and why locomotive axle load is a route restriction, not just a locomotive statistic.",
          "The tender matters too. Coal and water are part of the train, and their weight changes as the journey proceeds. A route planned for a full tender may behave differently on the return leg.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Minecraft has no native gauge, so you choose one. The usual approach is to build two rails one block apart and accept that the visual gauge is a convention. What matters is consistency: the same two-block spacing through stations, bridges and curves.",
          "Choose a block scale before you build. At 1 block = 2 m, a 10 m-wide station building is 5 blocks; a 20 m coach is 10 blocks. At 1 block = 1 m the same coach is 20 blocks, which quickly collides with Create's assembly length. The scale decision is covered properly in Lesson 15.",
          {
            list: [
              "Lay a short test piece: 20 blocks of straight track with sleepers and ballast.",
              "Check the sleeper spacing against your chosen scale: roughly 0.6–0.7 m in reality, so 1 block every 2–4 blocks at 2 m/block is a reasonable visual rhythm.",
              "Build the formation first — a flat, drained shoulder — then the ballast, then the track.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Changing gauge for visual effect.** It reads as a modelling error, not a narrow-gauge railway, unless the rolling stock and platforms change too.",
              "**Ballast painted flat.** Real ballast has a shoulder and a crown; flat grey blocks look like a road.",
              "**Ignoring the formation.** Track laid straight onto grass or cliff edges looks temporary. Add a shoulder and drainage.",
              "**Mixing scales.** A 1:1 station next to a 2 m/block curve makes the curve look absurdly tight.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Standard gauge", value: "1,435 mm", note: "4 ft 8½ in between rail-head inner faces." },
      { label: "Sleeper spacing", value: "about 0.6–0.7 m", note: "Varies with rail weight and traffic." },
      { label: "Typical main-line rail", value: "50–60 kg/m", note: "Heavier rail carries heavier axle loads." },
    ],
    refs: ["ref-standard-gauge", "ref-steam-locomotive", "ref-curve-radius"],
    quiz: [
      {
        q: "What does the ballast actually do?",
        options: [
          "It holds the rails at the correct gauge.",
          "It drains water and spreads load from the sleepers.",
          "It provides the running surface for the wheel flange.",
          "It keeps the locomotive from slipping.",
        ],
        answer: 1,
        explain: "Sleepers hold gauge; ballast drains and distributes load. Rail provides the running surface; sanding helps adhesion.",
      },
      {
        q: "Why is gauge a network decision rather than a local one?",
        options: [
          "Because rails are expensive.",
          "Because every vehicle and platform in the network must match it.",
          "Because it determines the boiler pressure.",
          "Because it sets the maximum gradient.",
        ],
        answer: 1,
        explain: "A break of gauge forces transhipment or duplicate stock, so it affects the whole network.",
      },
      {
        q: "At 1 block = 2 m, how long is a 20 m coach in blocks?",
        options: ["5 blocks", "10 blocks", "20 blocks", "40 blocks"],
        answer: 1,
        explain: "20 ÷ 2 = 10 blocks. At 1 m/block it would be 20 blocks, which is why scale matters for train length.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 2. Curves                                                           */
  /* ------------------------------------------------------------------ */
  {
    id: "curves",
    number: 2,
    moduleId: "permanent-way",
    title: "Curves, radius and transitions",
    subtitle: "Why railways bend in long, gentle arcs",
    summary:
      "Radius, degree of curve, transition curves and the real limits on how tightly a steam train can turn.",
    minutes: 9,
    level: "Core",
    tags: ["track", "geometry"],
    objectives: [
      "Convert between radius, degree of curve and versine.",
      "Explain why transitions and reverse-curve spacing matter.",
      "Judge whether a curve is typical, possible or inadvisable for a route class.",
    ],
    diagram: "curve",
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A curve is described by its radius. A large radius is a gentle curve; a small radius is sharp. Railway engineers also use the degree of curve, which is the central angle subtended by a 100 ft chord. The two are related by D ≈ 5729.58 / R_ft, so a 1° curve has a radius of about 5,730 ft (1,746 m).",
          "When a train enters a curve, the outer wheel must travel farther than the inner wheel. The wheelset is usually allowed to steer a little, but a rigid wheelbase still forces the flanges against the rail. The sharper the curve, the greater the angle of attack and the higher the flange force and wear.",
          "Real alignments rarely jump from straight to circular curve. A transition curve eases the radius and the cant from zero to the curve value. Reverse curves — one curve turning left, then immediately right — are especially harsh because the train is thrown from one side to the other. A straight or transition between them is normal practice.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Curve standards depend on the traffic. North American practice uses 88 m as a rough interchange minimum, 125 m as a normal minimum, and 175 m as the preferred minimum for long freight trains. Those are references, not universal law: industrial and mountain lines went tighter, and high-speed lines go far larger.",
          "The locomotive's rigid wheelbase sets a hard floor. A long 4-6-2 may need a much larger curve than a short 0-6-0. Articulated locomotives spread the wheelbase and can negotiate tighter curves, which is why Garratt and Mallet designs were used on winding routes.",
          {
            note: "Why “minimum radius” is not one number",
            text: "There are at least three different limits: what the locomotive can physically pass, what is comfortable at line speed, and what is economical to maintain. A heritage line may pass a curve at 20 km/h that a main line would never accept at 100 km/h.",
          },
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Early railways were built for low speeds and short wagons, so curves could be sharp by later standards. As locomotives grew longer and trains heavier, curves became a constraint on route capacity. Engineers responded with transitions, gauge widening, check rails and, eventually, larger-radius deviations.",
          "The tension is visible in preserved lines today: a curve that was acceptable for a small tank engine can be a severe restriction for a main-line Pacific. That is a real engineering story you can model convincingly.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam locomotives have no bogie steering on the driving axles in the way a modern bogie does. The leading truck or pony truck helps, but the coupled wheelbase remains rigid. A long coupled wheelbase on a sharp curve produces high flange forces and can derail at speed.",
          "Curve resistance also rises. A useful US rule of thumb is about 0.04% equivalent grade per degree of curve. On a 10° curve — a radius of about 175 m — that is roughly 0.4% of extra grade, which is enough to matter on a long climb.",
          "The practical result: a steam route wants gentle curves, and a sharp curve imposes a speed limit that no amount of boiler power can remove.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create does not expose a radius control. You place track between two endpoints and the mod builds a Bézier connection. The relevant rule is the turn size: a 90° bend needs at least 7 blocks, other bends at least 3.25 blocks, and a single non-parallel connection must turn between 60° and 300°.",
          "That means Create's minimum 90° curve is roughly 7 blocks in radius. At 1 block = 1 m, that is a 7 m curve, which is far tighter than any real main line. At 2 m/block it is 14 m; at 4 m/block it is 28 m. Even then it is much tighter than the 120–200 m a real steam main line would use. This is the central compromise of Minecraft railway building.",
          {
            list: [
              "Use the curve tool with long drags rather than short, tight bends.",
              "Chain several shallow pieces to make a long sweeping curve; do not expect one placement to produce a 200 m radius.",
              "Keep the sharpest curve away from stations, junctions and steep grades.",
              "If you must choose, prioritise a believable train length and station layout over a mathematically exact radius.",
            ],
          },
          "Lesson 13 covers Create's placement rules in detail, including the tangent-length approximation used by this site's calculators.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Treating 7 blocks as a realistic main-line radius.** It is Create's minimum, not a railway standard.",
              "**Putting a station on a curve.** Platforms, canopies and sightlines all become harder.",
              "**Joining reverse curves directly.** Insert at least a longest-vehicle length of straight, or a transition.",
              "**Confusing degree of curve with degrees of turn.** A 10° curve is not a 10° bend; the turn is how far the heading changes.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Interchange reference", value: "88 m", note: "North American rough minimum; not a main-line comfort limit." },
      { label: "Normal minimum", value: "125 m", note: "A common reference for ordinary routes." },
      { label: "Long-freight preference", value: "175 m", note: "Preferred minimum for long freight traffic." },
      { label: "Create 90° bend", value: "7 blocks turn size", note: "Approximately a 7-block radius by the tangent approximation." },
    ],
    refs: ["ref-curve-radius", "ref-cant", "ref-create-track"],
    quiz: [
      {
        q: "Why is a transition curve used?",
        options: [
          "To make the railway longer and more expensive.",
          "To change radius and cant gradually instead of abruptly.",
          "To increase the gauge on sharp curves.",
          "To let the locomotive take water.",
        ],
        answer: 1,
        explain: "A transition eases the change from straight to circular curve, reducing abrupt lateral force and cant change.",
      },
      {
        q: "What is a reverse curve?",
        options: [
          "A curve that climbs while turning.",
          "Two opposite curves with little or no straight between them.",
          "A curve that turns more than 180°.",
          "A curve built with reverse-thread rail.",
        ],
        answer: 1,
        explain: "Reverse curves throw the train from one side to the other and are harsh without a straight or transition.",
      },
      {
        q: "At 2 m per block, Create's 7-block 90° bend is roughly what radius?",
        options: ["7 m", "14 m", "28 m", "60 m"],
        answer: 1,
        explain: "7 blocks × 2 m/block ≈ 14 m. It is still far tighter than a real main-line curve.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 3. Cant                                                             */
  /* ------------------------------------------------------------------ */
  {
    id: "cant",
    number: 3,
    moduleId: "permanent-way",
    title: "Cant and cant deficiency",
    subtitle: "Leaning the track into the curve",
    summary:
      "Equilibrium cant, the 11.82 rule, deficiency limits, and why slow trains limit how much cant you can use.",
    minutes: 9,
    level: "Core",
    tags: ["track", "geometry"],
    objectives: [
      "Calculate equilibrium cant and permissible speed.",
      "Explain cant deficiency and its effect on comfort and flange force.",
      "Choose a cant that works for a mixed-traffic steam layout.",
    ],
    diagram: "cant",
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "On a curve, a train wants to continue in a straight line. The track must supply a centripetal force. One way to supply part of it is to raise the outer rail, so the train leans inward and the component of its weight helps it turn. That height difference is cant, or superelevation.",
          "The cant that exactly balances the centrifugal force at a given speed is called equilibrium cant. A widely used planning approximation is h_mm ≈ 11.82 · V_kmh² / R_m. At 100 km/h on a 1,000 m radius, equilibrium cant is about 118 mm.",
          "No real curve is canted for every train. A fast passenger train may need more cant than a slow freight, and a slow train on a heavily canted curve feels the opposite lean. The difference between the cant needed at a given speed and the cant provided is cant deficiency. It is felt as outward body roll and appears as extra flange force.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "European practice generally caps cant at 180 mm. North American practice allows 7 in (178 mm) in general and 8 in (203 mm) only on the slowest track class. These are not arbitrary: too much cant is uncomfortable and can unload the inner rail at low speed.",
          "Cant deficiency is chosen for the traffic. Freight may run with 25–50 mm; passenger comfort often limits it to about 75 mm, and fast lines with suitable rolling stock may use 75–100 mm. The permissible speed follows from the cant plus the allowed deficiency.",
          {
            note: "The trade-off",
            text: "A curve canted for 100 km/h will throw a 40 km/h freight train inward. That is why mixed-traffic lines often use less cant and accept lower passenger speeds, or reserve the high cant for fast running lines.",
          },
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Cant was originally set by experience and by the observed behaviour of trains. Transition curves and systematic cant design came later, as speeds rose and passenger comfort became a commercial issue. The physics did not change; the ability to calculate and maintain it did.",
          "On a preserved line, cant is often a compromise because the railway may run both short freight trains and occasional fast specials. Modelling that compromise is more convincing than canting every curve for an express.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam locomotives have a high centre of gravity and a lot of unsprung and semi-sprung mass. They are less tolerant of poor cant than a modern bogie coach. A curve that is comfortable in a multiple unit may feel rough on a Pacific.",
          "Cant also affects the fire and the crew. Excessive body roll makes firing and footplate work harder, and a badly canted curve can cause the locomotive to lean into the six-foot or away from the platform. The engineering effect is felt directly by the people on the footplate.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Minecraft has no cant. You can suggest it visually by raising the outer rail a slab or stair, but the train does not physically lean and the mod's track geometry does not use it. The honest approach is to treat cant as a design calculation and a visual cue, not a physical system.",
          "Use the cant calculator to check whether your chosen speed and curve radius are compatible in real-world terms. Then decide what to show: a subtle outer-rail lift at a curve mouth, a superelevated embankment, or nothing at all. Do not claim the train is balancing on cant if it is not.",
          {
            list: [
              "Keep visual cant subtle: one slab at the outer rail is already a strong cue.",
              "Do not cant station tracks; passengers and platform edges get awkward.",
              "If you build a high-speed curve, use a larger radius before adding visual cant.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Canting for the fastest train only.** Slow trains then lean the wrong way and unload the inner rail.",
              "**Exceeding 180 mm without reason.** It is a recognised limit, not a target.",
              "**Forgetting the transition.** Cant applied abruptly is worse than no cant at all.",
              "**Treating the 11.82 formula as exact.** It uses an assumed track-centres value and ignores vehicle roll.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Equilibrium cant", value: "11.82 · V² / R", note: "V in km/h, R in metres, h in millimetres." },
      { label: "European maximum", value: "180 mm", note: "Common ceiling for mixed traffic." },
      { label: "US maximum", value: "7 in general, 8 in slowest class", note: "178 mm / 203 mm." },
      { label: "Typical deficiency", value: "25–75 mm", note: "Freight lower; fast passenger up to about 100 mm with suitable stock." },
    ],
    refs: ["ref-cant", "ref-curve-radius"],
    quiz: [
      {
        q: "What is equilibrium cant?",
        options: [
          "The maximum cant allowed by law.",
          "The cant that exactly balances centrifugal force at a given speed.",
          "The cant used on station curves.",
          "The difference between inner and outer rail wear.",
        ],
        answer: 1,
        explain: "At equilibrium cant the weight component supplies exactly the required centripetal force, leaving no deficiency.",
      },
      {
        q: "Why can too much cant be a problem?",
        options: [
          "It increases the gauge.",
          "Slow trains lean inward and may unload the inner rail.",
          "It reduces the boiler pressure.",
          "It makes the rails rust.",
        ],
        answer: 1,
        explain: "A slow train on a curve canted for high speed leans toward the inside, which is uncomfortable and can unload the inner rail.",
      },
      {
        q: "At 100 km/h on a 1,000 m radius, what is the approximate equilibrium cant?",
        options: ["11.8 mm", "59 mm", "118 mm", "236 mm"],
        answer: 2,
        explain: "11.82 × 100² / 1000 = 118.2 mm.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 4. Gradients                                                        */
  /* ------------------------------------------------------------------ */
  {
    id: "gradients",
    number: 4,
    moduleId: "permanent-way",
    title: "Gradients and the ruling grade",
    subtitle: "The hill that sets the train load",
    summary:
      "How grade is measured, why 1% is already a force to reckon with, and how the ruling grade fixes what a locomotive can haul.",
    minutes: 8,
    level: "Core",
    tags: ["track", "operations"],
    objectives: [
      "Convert between percentage, ratio and force per tonne.",
      "Explain the ruling grade and why it governs loading.",
      "Recognise grades that need banking or a different locomotive.",
    ],
    diagram: "grade",
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A gradient is rise divided by run. A 1% grade rises 1 m in 100 m, or 1 ft in 100 ft. Railway engineers often write it as a ratio: 1 in 100 is 1%, 1 in 40 is 2.5%, and 1 in 37.7 is about 2.65%.",
          "On a grade, gravity adds a force along the track. For small angles the component is approximately grade × weight, so 1% of the train's weight is pushing back. A useful conversion is about 98.07 N per tonne per 1% grade, or roughly 20 lbf per short ton per 1%.",
          "That sounds small until you multiply it. A 1,000 tonne train on a 1% grade needs about 98 kN just to hold station, before rolling resistance, curve resistance or acceleration. A steam locomotive's tractive effort is finite, so the grade sets a hard limit on trailing load.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "The ruling grade is the steepest sustained grade on a route, or the one that most restricts the load. It is not always the steepest single stretch: a long 1.2% climb may be more restrictive than a short 2% burst, because the locomotive cannot recover while the train is still on the hill.",
          "Grades are expensive to operate. A route with a lower ruling grade can haul heavier trains with the same locomotive, which is why railways built deviations, tunnels and viaducts to ease climbs. The alternative is banking engines, double-heading or lighter loads.",
          "Curve resistance and grade resistance add together. A sharp curve on a climb is worse than either alone, which is why the worst section of a route is often a curved incline rather than a straight one.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "The Lickey Incline, on the former Birmingham and Gloucester Railway, is a classic example: about two miles at 1 in 37.7 (2.65%), worked for decades with banking engines. It was not a main-line grade in the ordinary sense; it was a special section that demanded special operation.",
          "The lesson is not that 2.65% is normal. It is that exceptional grades exist, and they come with exceptional costs: bankers, slow schedules, and a permanent operating constraint.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam locomotives produce their highest tractive effort at low speed, which is exactly what a climb demands. But sustained climbing is limited by boiler evaporation, coal and water. A locomotive that can start a train on a grade may not be able to keep it moving for miles.",
          "The fireman's job becomes critical on a climb: more steam demand means more coal and more water, and the boiler must stay within its limits. A grade that looks fine on a tractive-effort calculation can still produce a stalled train if the boiler cannot sustain the output.",
          "This is why real timetables allowed for “banking” at known hills and why engine crews knew the ruling grade of their route intimately.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create can place grades up to roughly 1:3 (33.3%) for rises of four blocks or more, but “can place” is not “looks like a railway”. A steam main line is usually 1% or less; a branch may reach 2%; the Lickey's 2.65% is already exceptional. Anything above about 3% reads as a rollercoaster.",
          "Create also forbids combining a slope and a curve in a single placement. The route must alternate tangent graded pieces and curved pieces, or accept a stepped approximation. That is a mod constraint, not a railway one, and it should shape the plan.",
          {
            list: [
              "Keep sustained grades at or below 2% for a believable main line.",
              "Use a banker or a second locomotive for anything above 2.5%, and say so in the plan.",
              "Put the steepest section on a straight, away from stations and junctions.",
              "Check the vertical profile as a whole, not just each piece: a series of short climbs can add up to a long climb.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Confusing degrees with percent.** A 45° slope is 100%, not 45%.",
              "**Judging a grade by its steepest metre.** Sustained grade and total climb matter more.",
              "**Putting a station on a grade.** Platforms, stopping and starting all become harder.",
              "**Ignoring the return direction.** A grade that is downhill loaded may be uphill empty, and vice versa.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Grade force", value: "98.07 N/t per 1%", note: "About 20 lbf per short ton per 1%." },
      { label: "Typical main line", value: "≤ 1%", note: "Many main lines are well under 1%." },
      { label: "Exceptional steam grade", value: "2.65% (1 in 37.7)", note: "Lickey Incline, worked with bankers." },
      { label: "Create limit", value: "about 33.3%", note: "Geometric placement limit, not a realism target." },
    ],
    refs: ["ref-lickey", "ref-tractive-effort", "ref-create-track"],
    quiz: [
      {
        q: "What is a 1 in 40 grade as a percentage?",
        options: ["0.4%", "1%", "2.5%", "4%"],
        answer: 2,
        explain: "1 / 40 = 0.025 = 2.5%.",
      },
      {
        q: "Why is the ruling grade important?",
        options: [
          "It sets the maximum train load for the route.",
          "It determines the gauge.",
          "It is always the steepest single metre.",
          "It controls the signal aspects.",
        ],
        answer: 0,
        explain: "The ruling grade is the sustained grade that most restricts loading, so it fixes the practical train load.",
      },
      {
        q: "How much force does a 1% grade add per tonne of train?",
        options: ["About 9.8 N", "About 98 N", "About 980 N", "About 9.8 kN"],
        answer: 1,
        explain: "1% of weight is about 0.01 × 9.81 kN ≈ 98 N per tonne.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 5. Steam locomotive                                                 */
  /* ------------------------------------------------------------------ */
  {
    id: "steam",
    number: 5,
    moduleId: "motive-power",
    title: "How a steam locomotive works",
    subtitle: "Fire, water, steam and the blastpipe",
    summary:
      "The boiler, firebox, cylinders and tender as a single energy system, and why the exhaust is part of the air supply.",
    minutes: 9,
    level: "Foundation",
    tags: ["motive power", "history"],
    objectives: [
      "Trace the energy path from coal to drawbar pull.",
      "Explain the role of the blastpipe and superheater.",
      "Understand why water capacity, not coal, usually limits range.",
    ],
    diagram: "locomotive",
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A steam locomotive is a mobile power station. Coal burns in the firebox, heating water in the boiler to make steam. The steam is admitted to cylinders, where it pushes pistons; the pistons drive the wheels through rods. The exhaust steam escapes up the chimney through the blastpipe, and that jet of exhaust creates the draught that pulls air through the fire.",
          "That last detail is the elegant part. The harder the engine works, the stronger the exhaust, the stronger the draught, and the more heat the fire releases. It is a self-regulating feedback loop, but it also means the engine's power depends on the fire, the boiler and the exhaust working together.",
          "A superheater raises the steam temperature above saturation by passing it through tubes in the hot gas path. Superheated steam contains more energy per kilogram and condenses less in the cylinders, which improves efficiency and reduces water consumption. Most twentieth-century main-line locomotives were superheated.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "The locomotive is only part of the machine. A tender carries coal and water; a tank engine carries them on the frames. Water is heavy — one imperial gallon weighs about 4.55 kg — so a full tender can weigh tens of tonnes. That weight is part of the train and changes as the journey proceeds.",
          "Crews work to limits: boiler pressure, water level, fire thickness, axle loads and the route's permissible speed. The driver controls the regulator and reverser; the fireman controls coal and water. On a long climb the fireman's work rate, not the driver's lever, often sets the pace.",
          "Servicing is continuous. Water is consumed faster than coal, ash must be dumped, and the fire cleaned. A locomotive that runs out of water is not merely delayed; a dry, hot boiler can be ruined.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "The basic layout — firebox, boiler, cylinders, chimney — was established early and refined for over a century. Superheating, feedwater heating, poppet valves, roller bearings and streamlined casings all arrived later, but the underlying thermodynamic machine stayed recognisable.",
          "The last generation of steam locomotives, such as the BR Standard 9F, combined conservative layout with modern materials and maintenance. They were not primitive machines; they were the end of a long, sophisticated engineering tradition.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Tractive effort is a starting figure. As speed rises, the cylinders cannot fill as completely, and the available effort falls. That is why a locomotive may start a heavy train but struggle to accelerate it, and why sustained climbing is a boiler-capacity problem as much as a force problem.",
          "The exhaust note is diagnostic. A sharp, rhythmic bark suggests hard work and a good draught; a soft, uneven exhaust suggests a lazy fire or a leak. Experienced crews could hear a problem before a gauge showed it.",
          {
            note: "What this site does not model",
            text: "The calculators use published tractive effort and simple resistance equations. They do not simulate boiler thermodynamics, steam consumption, valve events or wheel slip. Treat them as planning tools, not a locomotive simulator.",
          },
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create's trains are electric-style vehicles: they need a train assembly, a station and a schedule, but they do not burn coal or water. Loconautics adds a boiler and steam system, but it is a game mechanic, not a thermodynamic simulation. Do not expect Walschaerts valve gear or realistic coal consumption.",
          "Build the visual story instead: a coaling stage, a water column, a shed, an ash pit and a turntable. Those are the places where a steam railway's servicing logic becomes visible, and they are far more convincing than a locomotive-shaped model with no infrastructure around it.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Treating tractive effort as constant.** It falls with speed and depends on adhesion.",
              "**Forgetting water.** Coal gets the attention; water usually sets the range.",
              "**Building a locomotive with no servicing.** A shed, water column and coaling point tell the story.",
              "**Assuming more boiler pressure always means more power.** Cylinder dimensions, wheel diameter and adhesion all matter.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Water weight", value: "about 4.55 kg per imperial gallon", note: "A 5,000 gal tender carries over 22 tonnes of water." },
      { label: "A3 boiler pressure", value: "220 psi", note: "19 × 26 in cylinders, 80 in drivers." },
      { label: "9F boiler pressure", value: "250 psi", note: "20 × 28 in cylinders, 60 in drivers, 39,667 lbf TE." },
    ],
    refs: ["ref-steam-locomotive", "ref-a3", "ref-9f", "ref-tractive-effort"],
    quiz: [
      {
        q: "What does the blastpipe do?",
        options: [
          "It injects water into the boiler.",
          "It uses exhaust steam to draw air through the fire.",
          "It reverses the locomotive.",
          "It brakes the train.",
        ],
        answer: 1,
        explain: "The exhaust jet creates a partial vacuum that pulls air through the firebed, strengthening the fire as the engine works harder.",
      },
      {
        q: "Why is water usually the limiting consumable?",
        options: [
          "Water is heavier and consumed faster than coal.",
          "Coal cannot be carried in a tender.",
          "Water does not boil.",
          "Coal is not used on steam locomotives.",
        ],
        answer: 0,
        explain: "A locomotive consumes a large volume of water, and its weight makes capacity expensive; tenders therefore run out of water before coal in many duties.",
      },
      {
        q: "What does a superheater do?",
        options: [
          "Raises steam temperature above saturation.",
          "Cools the firebox.",
          "Increases the gauge.",
          "Lubricates the rails.",
        ],
        answer: 0,
        explain: "Superheated steam carries more energy and condenses less in the cylinders, improving efficiency.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 6. Tractive effort and adhesion                                     */
  /* ------------------------------------------------------------------ */
  {
    id: "adhesion",
    number: 6,
    moduleId: "motive-power",
    title: "Tractive effort and adhesion",
    subtitle: "The force at the rail, and the friction that limits it",
    summary:
      "The steam tractive-effort formula, the factor of adhesion, and why a powerful locomotive can still slip.",
    minutes: 10,
    level: "Core",
    tags: ["motive power", "calculations"],
    objectives: [
      "Calculate steam tractive effort from cylinder and boiler dimensions.",
      "Explain the factor of adhesion and the 4:1 design target.",
      "Diagnose a design that asks for more grip than the rail can provide.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "Tractive effort is the force a locomotive can exert at the rail. For steam locomotives, a standard approximation is TE_lbf = 0.85 · d² · s · p / w × (cylinders / 2), where d is cylinder bore, s is stroke, p is boiler pressure and w is driving-wheel diameter, all in inches and psi.",
          "The formula is a starting-effort estimate. It assumes full boiler pressure and a mean effective pressure factor of 0.85. Real locomotives vary with cutoff, speed, steam quality and mechanical condition. Published figures often use a slightly different constant, so a computed value within a fraction of a percent of the published figure is a good sign, not a proof.",
          "Tractive effort is useless if the wheels cannot grip. Adhesion is the friction between wheel and rail. The factor of adhesion is adhesive weight divided by tractive effort. A design factor near 4:1 corresponds to a friction coefficient of about 0.25, which is the traditional steam target.",
          "Put simply: the boiler and cylinders decide what the locomotive would like to pull; adhesion decides what it can actually transmit.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Adhesive weight is the weight on the driving wheels, not the whole locomotive. A 4-6-0 with a leading bogie carries only part of its weight on the six coupled wheels. A 0-6-0 carries all of it, which is why small all-coupled tank engines could be surprisingly sure-footed.",
          "Rail condition changes everything. Clean, dry rail can reach friction coefficients of 0.35–0.5; wet, greasy or leaf-contaminated rail can fall below 0.1. Sanding, careful driving and weight transfer help, but they cannot repeal physics. A locomotive designed to 4:1 has a margin for bad conditions; one designed to 3:1 is relying on a good day.",
          "This is why locomotive classes were rated for particular duties and routes, and why a “powerful” engine could still fail on a wet autumn morning. The factor of adhesion is a reliability specification, not just a performance number.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Steam designers balanced boiler power, cylinder size, driving-wheel diameter and adhesive weight. A large boiler with small cylinders wastes capability; large cylinders with insufficient weight on drivers produce a slippery engine. The classic 4:1 factor was a rule of thumb that captured decades of experience.",
          "Different railways made different choices. The GWR Castle had a published weight on drivers of 58.85 long tons and a tractive effort of 31,625 lbf, giving a factor near 4.2:1. The SR Q1 put all 51.25 long tons on six coupled wheels, giving a factor near 3.8:1 — a wartime austerity design that traded margin for power and simplicity.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "The driver controls adhesion with the regulator, sanders and, on some engines, weight-transfer or booster arrangements. Opening the regulator too quickly can break adhesion before the train starts moving. Starting a heavy train is a skill, not just a lever movement.",
          "Tractive effort also falls with speed. At 60 mph a locomotive may produce only a fraction of its starting effort, because the cylinders cannot fill and the exhaust cannot keep up. The site's power calculation treats TE × speed as an upper bound, not a measured drawbar curve.",
          {
            note: "Design factor versus actual friction",
            text: "Use 0.25 (4:1) for everyday reliability. Use 0.35–0.4 only to describe what is possible on clean, dry, sanded rail. Use 0.05–0.1 to understand why autumn leaf fall causes cancellations.",
          },
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create does not model wheel slip in the way a steam simulator does. Its trains accelerate, brake and climb according to the mod's own physics. The tractive-effort calculator is therefore a design aid: it tells you whether the train you have planned is plausible, not whether Create will refuse to move it.",
          "Loconautics adds bogey stress and boiler mechanics, but its model is still a game system. Use the calculator to choose a locomotive and train mass that feel right, then tune the in-game result by testing. If a train struggles on a 2% grade, that is useful feedback about your scale and train length, even if the underlying numbers are not a real steam simulation.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Using locomotive weight instead of adhesive weight.** Only the driving wheels contribute to grip.",
              "**Designing to 0.35 friction.** That is a best-case dry-rail number, not an everyday margin.",
              "**Comparing TE across gauges without units.** lbf, kgf and kN are not interchangeable.",
              "**Assuming published TE is measured at speed.** It is usually a theoretical starting figure.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "TE formula", value: "0.85 · d² · s · p / w × (n/2)", note: "Inches and psi; result in lbf." },
      { label: "Design factor of adhesion", value: "about 4:1", note: "μ ≈ 0.25." },
      { label: "Dry-rail friction", value: "0.35–0.5", note: "Best case, with sand if needed." },
      { label: "Worst-case friction", value: "as low as 0.05", note: "Wet leaves and grease." },
    ],
    refs: ["ref-tractive-effort", "ref-adhesion", "ref-castle", "ref-q1"],
    quiz: [
      {
        q: "Which weight is used for the factor of adhesion?",
        options: [
          "Total locomotive weight",
          "Weight on the driving wheels",
          "Tender weight",
          "Train weight",
        ],
        answer: 1,
        explain: "Only the driving wheels transmit tractive effort, so adhesive weight is the weight on the drivers.",
      },
      {
        q: "A factor of adhesion of 4:1 corresponds to what friction coefficient?",
        options: ["0.05", "0.15", "0.25", "0.5"],
        answer: 2,
        explain: "Factor = adhesive weight / TE = 1 / μ, so 4:1 is μ = 0.25.",
      },
      {
        q: "Why can a locomotive with high tractive effort still fail on a wet day?",
        options: [
          "The boiler pressure falls automatically.",
          "Adhesion may be too low to transmit the effort.",
          "The gauge changes in the rain.",
          "The signals turn red.",
        ],
        answer: 1,
        explain: "Tractive effort is only useful if friction can transmit it; wet or contaminated rail reduces adhesion sharply.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 7. Balance                                                          */
  /* ------------------------------------------------------------------ */
  {
    id: "balance",
    number: 7,
    moduleId: "motive-power",
    title: "Balancing power, speed and train load",
    subtitle: "Why the biggest engine is not always the right one",
    summary:
      "A practical method for matching a locomotive to a route: resistance, margin, boiler capacity and the cost of overloading.",
    minutes: 9,
    level: "Applied",
    tags: ["motive power", "operations", "calculations"],
    objectives: [
      "Build a resistance budget for a train on a grade.",
      "Choose a sensible power margin rather than a bare pass.",
      "Recognise when a bigger locomotive is the wrong answer.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A train on a grade must overcome three resistances: rolling resistance (bearings, track, air), grade resistance (gravity) and curve resistance (flange and tread friction). Add them, multiply by train mass, and you have the force needed at the rail.",
          "Compare that with the locomotive's usable tractive effort. The difference is the margin. A bare pass is not enough: you need margin for wet rails, a poor fire, a restart, and the fact that your train may grow. A useful target is 20–30% surplus at starting effort.",
          "Then check the boiler. Starting effort is a short-term capability. Sustained climbing depends on evaporation, coal and water. A locomotive that passes the force calculation but has a small boiler will be slow and may stall on a long climb.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Railway loading tables were built around the ruling grade, the locomotive class and the permitted axle load. They were conservative because reliability mattered more than squeezing the last tonne out of an engine. A train that failed on the main line blocked the railway.",
          "Operators also considered the cost of the whole system. Double-heading a train uses two crews and two locomotives; a larger class may be cheaper per tonne but too heavy for a bridge or too long for a loop. The “best” locomotive is a system answer, not a horsepower answer.",
          {
            note: "The margin in practice",
            text: "Banking at a known hill is often cheaper than buying a larger class for the whole route. A short, steep section can be worked with assistance while the rest of the line uses a mixed-traffic engine.",
          },
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "British railways used a “power classification” system for locomotives, and each route had a load limit. The details varied by region and era, but the principle was universal: a locomotive was rated for a duty, not for an abstract maximum.",
          "The Lickey Incline is the clearest example of a route where the grade, not the locomotive, dictated operation. The incline was worked with bankers for generations because the alternative — a much larger locomotive for the whole route — was uneconomic.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "The fireman's workload scales with steam demand. On a sustained climb, more coal and more water are needed, and the boiler must recover between beats. A locomotive with a small firebox may be “powerful” for a short burst but unable to hold the rate.",
          "Cylinder dimensions interact with driving-wheel diameter. A small-wheeled freight engine produces high TE but low speed; a large-wheeled express engine produces lower TE but higher speed. The same boiler can be geared for different duties by changing the wheels, within limits.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Use the evaluator with the steepest grade, the sharpest curve and the heaviest train you actually intend to run. If the margin is thin, shorten the train or ease the grade before adding another locomotive. A second locomotive is a legitimate fix, but it doubles the servicing and the visual weight of the train.",
          {
            list: [
              "Set the train mass to the loaded train, not the empty stock.",
              "Use the ruling grade, not the average grade.",
              "Keep 20–30% margin at starting effort.",
              "If the margin is still thin, treat the section as a banking job and model a banker.",
            ],
          },
          "Remember that Create's speed and acceleration are not derived from your real-world calculation. The calculator is a sense-check; tune the mod's behaviour by testing on the actual layout.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Using average grade.** The ruling grade governs the load.",
              "**Forgetting curve resistance.** A sharp curve on the climb may be the worst combined case.",
              "**Designing with zero margin.** The train works only in perfect conditions.",
              "**Adding power before reducing weight.** A heavier train with a bigger engine can still be uneconomic and harder to service.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Target margin", value: "20–30%", note: "Surplus at starting tractive effort." },
      { label: "Resistance budget", value: "rolling + grade + curve", note: "Multiply by train mass for force." },
      { label: "Typical rolling resistance", value: "about 20–30 N/t", note: "Depends on stock, bearings and speed." },
    ],
    refs: ["ref-tractive-effort", "ref-lickey", "ref-adhesion"],
    quiz: [
      {
        q: "What three resistances make up the basic train resistance budget?",
        options: [
          "Rolling, grade and curve",
          "Boiler, tender and cab",
          "Signal, station and siding",
          "Coal, water and ash",
        ],
        answer: 0,
        explain: "Rolling resistance, grade resistance and curve resistance add together to set the force needed at the rail.",
      },
      {
        q: "Why is a 20–30% margin recommended?",
        options: [
          "To make the numbers look better.",
          "To cover wet rails, poor firing, restarts and future train growth.",
          "Because locomotives cannot exceed 30% power.",
          "To reduce the boiler pressure.",
        ],
        answer: 1,
        explain: "A margin keeps the train reliable in imperfect conditions and leaves room for a heavier train later.",
      },
      {
        q: "When is a banker a sensible choice?",
        options: [
          "On every train, everywhere.",
          "On a short, steep section where a larger class would be uneconomic for the whole route.",
          "Only at stations.",
          "When the locomotive has no tender.",
        ],
        answer: 1,
        explain: "Banking concentrates extra power where it is needed instead of buying a larger locomotive for the entire route.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 8. Stations                                                         */
  /* ------------------------------------------------------------------ */
  {
    id: "stations",
    number: 8,
    moduleId: "stations-signals",
    title: "Stations and platforms",
    subtitle: "Where the railway meets its passengers",
    summary:
      "Platform length and height, station layout, run-round and terminal operation, and why curvature complicates everything.",
    minutes: 8,
    level: "Core",
    tags: ["stations", "operations"],
    objectives: [
      "Size a platform for a passenger rake.",
      "Explain why terminal stations need run-round or turning facilities.",
      "Recognise platform-on-curve problems.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A station is an interface. Passengers must reach the platform, wait, board and alight safely; trains must stop in the right place; and the railway must be able to turn, stable or service the stock. Every one of those functions takes space.",
          "Platform length is set by the longest train expected to use the station. A platform shorter than the train means some doors cannot be used, or the train must make a second stop. Platform height affects stepping distance and accessibility; older low platforms and modern high platforms are different design languages.",
          "At a terminus, the locomotive must run round its train to lead it back, or the train must be turned. A run-round loop, a turntable, a triangle or a traverser all solve the same problem. Without one, the locomotive is trapped at the buffer stops.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Principal stations were built around the longest expected rake, with room for parcels, mail and extra coaches. Wayside halts were much shorter and often served only the front portion of a train. That difference in scale is a useful modelling cue: not every station needs a cathedral.",
          "Station layout also controls conflict. A terminal with a single approach road can only do one thing at a time; a through station with independent platforms can handle two trains. Junctions near stations are especially delicate because stopping, starting and conflicting moves all overlap.",
          "Platforms on curves are awkward. The gap between train and platform varies along the train, sightlines are worse, and the canopy and furniture are harder to fit. Real railways avoid curved platforms where they can, and impose clearance and speed restrictions where they cannot.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Early stations were often simple and low, with trains stopping wherever the timetable said. As traffic grew, platforms lengthened, canopies appeared, and separate goods facilities were added. The great terminal stations of the nineteenth century were exercises in handling crowds and stock at the same time.",
          "The railway station is also a social building: booking hall, waiting rooms, refreshment rooms and offices. That is why station modelling rewards attention to buildings and circulation, not just track.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "A steam locomotive must be serviced even on a short turnround. Water, coal, ash, lubrication and inspection all take time. At a terminus, the run-round move and the servicing move compete for the same tracks. A realistic terminal plan shows both.",
          "The locomotive also blocks the view. A long boiler at the head of the train means the driver may need a second person or a platform starting signal. That is one reason signal positions and platform ends are carefully arranged.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create stations need Train Controls and an assembly direction. Trains approach from the indicated direction, and schedules are copied between stations. Build the platform around the stopping position, not the other way round: place the station block, run a test train, and see where it actually stops.",
          {
            list: [
              "Size the platform to the passenger rake, not the locomotive.",
              "Leave room at the terminus for a run-round loop or turntable.",
              "Keep platforms on straight track.",
              "Add a footbridge or subway if the platform is island-style; otherwise passengers have no safe route.",
            ],
          },
          "A station is also a composition. Booking hall, canopy, lamps, benches, parcels office and a goods yard tell the story of a working railway. Avoid the empty-platform look: a few crates, a barrow and a signal box do a lot of work.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Platform shorter than the train.** Passengers cannot board, and the stop becomes operationally awkward.",
              "**No run-round at a terminus.** The locomotive is trapped and the service cannot reverse.",
              "**Platform on a sharp curve.** Clearance and sightlines suffer.",
              "**No goods facility.** Even a small station usually handled parcels, coal or livestock.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Typical coach length", value: "about 20 m", note: "British Mk1 and similar stock." },
      { label: "Long train platform", value: "150–250 m", note: "Sized to the booked rake at principal stations." },
      { label: "Wayside halt", value: "30–80 m", note: "Often only one or two coaches." },
    ],
    refs: ["ref-platform", "ref-turntable", "ref-create-stations"],
    quiz: [
      {
        q: "What sets the minimum platform length at a station?",
        options: [
          "The locomotive length",
          "The longest train expected to use the station",
          "The signal spacing",
          "The boiler pressure",
        ],
        answer: 1,
        explain: "The platform must cover the passenger rake so every door can be used safely.",
      },
      {
        q: "Why does a terminus need a run-round loop or turntable?",
        options: [
          "To water the passengers.",
          "To let the locomotive get to the other end of the train or turn it.",
          "To increase the gauge.",
          "To signal the next train.",
        ],
        answer: 1,
        explain: "Without a run-round or turning facility, the locomotive is trapped at the buffer stops and cannot lead the train out.",
      },
      {
        q: "Why are platforms on curves avoided?",
        options: [
          "They increase boiler pressure.",
          "The train-platform gap varies and sightlines are worse.",
          "They make the rails rust.",
          "They reduce the gauge.",
        ],
        answer: 1,
        explain: "Curvature makes the gap between train and platform uneven and complicates signalling, clearance and canopies.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 9. Signals                                                          */
  /* ------------------------------------------------------------------ */
  {
    id: "signals",
    number: 9,
    moduleId: "stations-signals",
    title: "Signals and block working",
    subtitle: "One train per block, and a margin for error",
    summary:
      "Semaphore history, absolute block, overlaps and headway, plus what Create's two-aspect signals can and cannot represent.",
    minutes: 9,
    level: "Core",
    tags: ["signalling", "operations"],
    objectives: [
      "Explain the purpose of a block section and an overlap.",
      "Distinguish stop signals, distant signals and interlocking.",
      "Map real block working onto Create's signalling model.",
    ],
    diagram: "blocks",
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A signal is a permission to proceed, not a guarantee that the line is clear for ever. Under absolute block working, the line is divided into sections. A signal can only be cleared when the section ahead is proved clear and the previous train has passed through.",
          "The safety case has two parts: the block section itself and the overlap beyond the signal. If a train overruns a stop signal, the overlap gives it room to stop before the next obstruction. The overlap is why signal spacing is not simply the braking distance.",
          "Interlocking prevents conflicting moves. A signal cannot be cleared unless the points are set and locked for that route, and the points cannot be moved under a train. Mechanical interlocking used levers, locks and rods; modern systems use relays or software, but the principle is the same.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "British semaphore signalling developed a vocabulary of stop signals, distant signals and subsidiary signals. A distant signal gives advance warning of the stop signal ahead, allowing the driver to brake in time. Without it, a driver would see the stop signal only at braking distance, which is too late at speed.",
          "Headway is the practical capacity measure. It depends on block length, braking distance, train length and station dwell. A short block gives more trains per hour but costs more signals and risks more stops. A long block is cheaper but restricts capacity.",
          "Signals also fail. Absolute block has procedures for signal failure, and modern systems have fallback modes. The design assumption is that equipment will misbehave, so the layout must degrade safely.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Semaphore signals were patented in the 1840s, with Charles Hutton Gregory's installation at New Cross in 1842 usually cited as an early railway example. The technology spread quickly because it allowed a small number of signalmen to control a large area.",
          "Interlocking followed, turning a collection of independent levers into a system that could not set a dangerous route. The change from mechanical to electrical and then software interlocking is a story of increasing reliability and decreasing local knowledge, but the underlying rules are unchanged.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam trains brake less predictably than modern trains, especially in wet or leafy conditions. Signal spacing therefore included a generous margin, and drivers were expected to know the road. A distant signal at caution meant starting to brake, not waiting for the home signal.",
          "The fireman and driver also had to manage the boiler during signal checks. A sudden stop and restart could leave the fire in poor shape, which is why signal layouts tried to avoid unnecessary checks on steep grades.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create's signals are two-aspect: red and green. There is no distant aspect, no yellow, and no approach release. A signal divides the track graph into segments; a train occupies a segment, and the signal protects it. A second wrench mode can hold a train that could not immediately leave a section.",
          "Scheduled trains will not cross an opposing-direction signal unless a second signal faces the other way. That means a single signal on a bidirectional line can trap a scheduled train. Plan signal pairs for both directions if you want reliable two-way working.",
          {
            list: [
              "Place signals at block boundaries, not every few blocks.",
              "Check spacing against the stopping distance calculator.",
              "Use signal pairs for bidirectional running.",
              "Do not claim distant or approach aspects; Create does not have them.",
            ],
          },
          "Create's signals are a good abstraction of absolute block, but they are not a full interlocking. Points are passive graph branches, not signalled turnouts. If your layout depends on conflicting moves at a junction, design the track and schedule so the conflict cannot arise.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Spacing signals closer than the stopping distance.** The block looks busy but is not safe.",
              "**Forgetting the overlap.** The train must stop before the next obstruction, not exactly at the signal.",
              "**One signal on a two-way line.** Scheduled trains may not be able to cross it in the opposite direction.",
              "**Treating Create signals as full interlocking.** They protect graph segments, not arbitrary routes.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Create aspects", value: "red / green", note: "No distant or approach aspect." },
      { label: "Block rule", value: "one train per occupied segment", note: "Signals divide the track graph." },
      { label: "Typical overlap", value: "200 m", note: "A planning allowance, not a universal standard." },
    ],
    refs: ["ref-signal", "ref-semaphore", "ref-block-system", "ref-interlocking", "ref-create-signals"],
    quiz: [
      {
        q: "What is the purpose of an overlap?",
        options: [
          "To let two trains share a block.",
          "To give an overrunning train room to stop beyond a signal.",
          "To increase the signal voltage.",
          "To shorten the platform.",
        ],
        answer: 1,
        explain: "The overlap is clear distance beyond a stop signal, protecting against a misjudged or failed brake application.",
      },
      {
        q: "What does a distant signal do?",
        options: [
          "It stops the train immediately.",
          "It gives advance warning of a stop signal ahead.",
          "It controls the points.",
          "It measures the train speed.",
        ],
        answer: 1,
        explain: "A distant signal warns the driver of the state of the stop signal ahead, allowing braking to begin in time.",
      },
      {
        q: "Which statement about Create signals is correct?",
        options: [
          "They have red, yellow and green aspects.",
          "They are two-aspect and divide the graph into segments.",
          "They automatically interlock all junctions.",
          "They only work on scheduled trains.",
        ],
        answer: 1,
        explain: "Create signals are red/green only and protect graph segments; they are not a full interlocking.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 10. Braking                                                         */
  /* ------------------------------------------------------------------ */
  {
    id: "braking",
    number: 10,
    moduleId: "stations-signals",
    title: "Braking and stopping distance",
    subtitle: "The square of the speed is the enemy",
    summary:
      "Brake ratio, adhesion, reaction time and gradient: how to estimate a steam train's stopping distance and lay out signals around it.",
    minutes: 8,
    level: "Applied",
    tags: ["braking", "operations", "calculations"],
    objectives: [
      "Estimate stopping distance from speed and brake ratio.",
      "Explain why gradient and rail condition change the answer.",
      "Choose signal spacing with a sensible overlap.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A train's stopping distance has two parts: the distance travelled while the driver reacts and the brakes apply, and the distance travelled while the brakes are actually slowing the train. The first grows linearly with speed; the second grows with the square of speed.",
          "A simple planning model is s = V·t_r + V² / (2a), where V is speed in m/s, t_r is reaction and brake-application time, and a is the retardation. The retardation depends on brake force, train mass and adhesion.",
          "Brake ratio is the braking force as a percentage of train weight. A 75% brake ratio with a friction coefficient of 0.15 is a rough planning input; real brake systems have complex response, propagation delay and adhesion limits. The model is for layout planning, not certification.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Continuous brakes were a revolution. Before them, a locomotive could brake itself and perhaps a few vehicles, but a long unbraked goods train relied on the engine and the guard's handbrake. Westinghouse's air brake, patented in 1869, used compressed air to apply brakes along the train and failed safe: loss of air applied the brakes.",
          "Braking is limited by adhesion. If the brake force exceeds what the wheels can transmit, the wheels slide and the stopping distance increases. That is why brake performance is quoted with rail conditions, and why sanding and wheel-slide protection matter.",
          "The gradient matters too. A falling grade adds a force that the brakes must overcome; a rising grade helps. A train that stops comfortably uphill may overrun downhill.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "British steam railways used vacuum brakes widely, while North America favoured air brakes. Both are continuous brakes; the difference is the working medium and the fail-safe behaviour. The change from unbraked goods trains to fully braked trains was slow and uneven, and it changed the safe speed and headway of freight.",
          "Signalling and braking evolved together. A block system is only as good as the brake that can stop a train within the block. Faster trains demanded longer blocks, better brakes or both.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam locomotives have a brake on the engine and, in later practice, a continuous brake on the train. The driver's brake valve applies the train brake, while the locomotive brake can be used independently for control. The fireman may assist with the handbrake on the tender in some operations.",
          "Braking hard heats the wheels and shoes and can damage the track. Crews braked early and gently where possible, using the gradient and the reverser to control speed. A steam train's smooth stop is a mark of skill, not just good brakes.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create trains decelerate according to the mod's physics, not your brake ratio. Use the calculator to choose signal spacing that would be plausible for the real train you are representing. If a signal section is shorter than the calculated stopping distance, the layout is not credible even if Create stops the train anyway.",
          {
            list: [
              "Measure the signal spacing along the track, not as the crow flies.",
              "Include a 200 m overlap in the planning check.",
              "Use the falling-grade case for the worst direction.",
              "Reduce speed rather than pretending a short block is safe.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Using the level-gradient stopping distance for a falling grade.** The downhill case is longer.",
              "**Ignoring reaction time.** Even a perfect brake takes time to apply.",
              "**Assuming brake ratio equals deceleration.** Adhesion and brake rigging intervene.",
              "**Placing signals by eye.** Measure the block and check it.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Planning model", value: "s = V·t + V²/(2a)", note: "Reaction plus braking distance." },
      { label: "Typical brake ratio", value: "60–90%", note: "Depends on stock and brake system." },
      { label: "Overlap allowance", value: "200 m", note: "A planning margin for layout checks." },
    ],
    refs: ["ref-air-brake", "ref-signal", "ref-block-system"],
    quiz: [
      {
        q: "Why does stopping distance grow with the square of speed?",
        options: [
          "Because reaction time doubles.",
          "Because kinetic energy grows with V², so the braking work grows with V².",
          "Because the gauge changes at speed.",
          "Because brakes are less effective when cold.",
        ],
        answer: 1,
        explain: "Kinetic energy is ½mV²; for a constant brake force the distance is proportional to V².",
      },
      {
        q: "What does a continuous brake do?",
        options: [
          "It brakes only the locomotive.",
          "It connects the brake system along the train so the driver can apply every vehicle's brakes.",
          "It increases the boiler pressure.",
          "It replaces the signals.",
        ],
        answer: 1,
        explain: "A continuous brake is connected throughout the train, so the driver controls all vehicles at once.",
      },
      {
        q: "Why is a falling grade worse for braking?",
        options: [
          "Gravity adds a force the brakes must overcome.",
          "The rails become shorter.",
          "The train mass increases.",
          "The signal aspects change.",
        ],
        answer: 0,
        explain: "On a downgrade, gravity pulls the train forward, so more brake force and distance are needed to stop.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 11. Servicing                                                       */
  /* ------------------------------------------------------------------ */
  {
    id: "servicing",
    number: 11,
    moduleId: "operations",
    title: "Water, coal and servicing",
    subtitle: "The infrastructure that keeps steam running",
    summary:
      "Water stops, coaling stages, ash pits, turntables and sheds: the places that make a steam timetable possible.",
    minutes: 8,
    level: "Applied",
    tags: ["servicing", "operations", "history"],
    objectives: [
      "Explain why water stops were frequent and where they went.",
      "Lay out a small engine shed and coaling point.",
      "Use servicing intervals to check a route plan.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A steam locomotive is a hungry machine. It consumes coal and water, produces ash, and needs lubrication, inspection and cleaning. The railway must provide those services at intervals short enough to keep the engine working.",
          "Water is the critical one. A tender may hold 3,500–5,000 imperial gallons, which sounds a lot until you remember that a hard-working locomotive can evaporate thousands of gallons in a few hours. Early railways stopped every 7–10 miles for water; larger tenders and water troughs later extended the range to about 100–150 miles between major stops.",
          "Coaling, ash disposal and turning are also part of the cycle. A terminus needs a run-round or turntable, a shed needs a coaling stage and an ash pit, and a busy station needs a water column that does not block the running line.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Water columns were placed at stations and junctions where trains already stopped. A column beside the platform lets the fireman fill the tender while passengers board. A trough between the rails lets a locomotive pick up water at speed using a scoop, which saves a stop but requires a long, level stretch and careful maintenance.",
          "Coaling stages came in many forms: simple platens, mechanical elevators, and massive concrete towers. The common principle is gravity: coal is raised once and then dropped into tenders. Ash pits and drop pits let crews clean the fire and inspect the underside.",
          "Engine sheds were the maintenance hubs. A shed with a turntable, inspection pits, a coaling stage and a water supply could turn a locomotive between duties. The layout had to allow engines to move without blocking each other.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "The non-stop Flying Scotsman service of 1928 relied on a corridor tender so a relief crew could change over without stopping, and on water troughs to replenish the boiler. That was a publicity triumph built on mundane infrastructure: troughs, tenders and carefully timed crew changes.",
          "As diesel and electric traction arrived, the water columns, coaling towers and turntables became redundant. Preserved railways keep them alive, which is why a heritage line is often the best place to study steam servicing.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Servicing time is part of the timetable. A locomotive that arrives at a terminus may need 30–60 minutes before it can work back, depending on the facilities. A run-round, water, coal and a quick inspection all compete for the same minutes.",
          "The fireman's routine includes checking the water level, the fire and the injectors. Running out of water is dangerous; a dry boiler can fail catastrophically. Water gauges, fusible plugs and injectors are safety equipment, not accessories.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Loconautics has a boiler and water system, but it is not a full steam economy. Use its nozzles, pipes and pumps to build a believable servicing scene, and use Create's mechanical power for the visible machinery. Do not claim a one-to-one simulation of coal and water consumption.",
          {
            list: [
              "Put a water column at every principal station and at the foot of a long climb.",
              "Add a coaling stage and ash pit at the shed, not in the middle of the platform.",
              "Use a turntable at the terminus and a run-round loop at through stations.",
              "Keep servicing tracks clear of the running line.",
            ],
          },
          "The visual payoff is large: a shed with a coaling tower, a water tank on stilts and a turntable reads instantly as a steam railway, even if the underlying mechanics are simplified.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**No water stop on a long route.** The timetable is impossible in reality.",
              "**Coaling stage blocking the main line.** Servicing must not stop the railway.",
              "**Turntable too small.** Check the locomotive's length and wheelbase.",
              "**Forgetting ash and inspection.** A shed with no pits or ash road is only a facade.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Early water stops", value: "every 7–10 miles", note: "Before large tenders and troughs." },
      { label: "Large-tender range", value: "about 100–150 miles", note: "Between major water stops." },
      { label: "A3 tender", value: "8 LT coal, 5,000 imp gal water", note: "Roughly 22.7 t of water." },
    ],
    refs: ["ref-water-stop", "ref-coaling", "ref-engine-shed", "ref-turntable", "ref-a3"],
    quiz: [
      {
        q: "Why were early water stops so frequent?",
        options: [
          "Tenders were small and locomotives consumed water quickly.",
          "Water was not allowed on Sundays.",
          "Signals required a stop every 10 miles.",
          "Coal could not be carried in tenders.",
        ],
        answer: 0,
        explain: "Small tender capacity and high water consumption made frequent stops necessary.",
      },
      {
        q: "What is a water trough?",
        options: [
          "A tank beside the platform.",
          "A shallow trough between the rails that lets a locomotive pick up water at speed.",
          "A pit for ash.",
          "A type of signal.",
        ],
        answer: 1,
        explain: "A scoop lowers into the trough and the locomotive's motion forces water into the tender.",
      },
      {
        q: "What must a terminus provide to turn a locomotive?",
        options: [
          "A second platform only.",
          "A turntable, triangle or similar turning facility.",
          "A longer signal.",
          "A water trough.",
        ],
        answer: 1,
        explain: "A turntable, triangle, or other turning arrangement is needed to reverse the locomotive for the return journey.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 12. Junctions and loops                                             */
  /* ------------------------------------------------------------------ */
  {
    id: "junctions",
    number: 12,
    moduleId: "operations",
    title: "Junctions, loops and yards",
    subtitle: "The places where railways make decisions",
    summary:
      "Turnout geometry, facing and trailing points, passing loops, sidings and the golden rule of keeping junctions on the straight.",
    minutes: 8,
    level: "Applied",
    tags: ["track", "operations"],
    objectives: [
      "Explain facing and trailing points and why they matter.",
      "Size a passing loop and a siding for the traffic.",
      "Avoid turnout-on-curve and short-loop problems.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A turnout lets a train move from one track to another. It has switch rails (points) at the toe, a crossing (frog) where the rails intersect, and check rails to guide the flanges. A facing point is approached from the point end and can send a train either way; a trailing point is approached from the crossing end and merges two tracks.",
          "Turnouts are precision components. The switch rails must fit tightly, the crossing must have the correct flangeways, and the check rails must stop the wheel from taking the wrong route. A turnout on a curve is harder to design, harder to maintain and harder to signal.",
          "A passing loop is a pair of turnouts and a parallel track long enough for a whole train. A siding is a dead-end or through track for shunting, stabling or loading. Both consume space and both need safe clearance from the running line.",
        ],
      },
      {
        id: "realWorld",
        title: "On a real railway",
        blocks: [
          "Junctions were laid out to keep conflicting moves to a minimum. A simple double junction may need two crossovers, each of which can be set for a different route. Signalling then proves that the routes do not conflict before a signal is cleared.",
          "Loop length is set by the longest train expected to use it, with a margin for stopping clear of the points. A loop that is 5% longer than the train is operationally tight. A loop that is shorter than the train is useless for crossing.",
          "Yards are designed around flows: reception, sorting, departure, servicing. A yard with no run-round or headshunt traps shunters. A goods shed needs a cart road and a crane; a coal yard needs a weighbridge and a tip.",
        ],
      },
      {
        id: "history",
        title: "Historical note",
        blocks: [
          "Early turnouts were crude and dangerous. As speeds rose, switch and crossing design improved, and interlocking made it possible to set routes safely. The classic British double-track junction with two crossovers and a signal box is a product of that evolution.",
          "Many rural stations had a passing loop, a goods siding and a small yard. That combination is a compact, convincing model of a working railway, and it offers more operating interest than a plain double track.",
        ],
      },
      {
        id: "steam",
        title: "Steam in practice",
        blocks: [
          "Steam locomotives negotiate turnouts slowly, especially facing points. The leading wheels take the route set by the switch rails, and a long rigid wheelbase can force the flanges against the check rails. A rough turnout is felt throughout the train.",
          "Junctions are also where trains wait. A steam train held at a junction loses boiler temperature and fire quality, and a restart on a grade is harder than a restart on the level. Junction layouts should avoid holding heavy trains on climbs.",
        ],
      },
      {
        id: "minecraft",
        title: "In Minecraft",
        blocks: [
          "Create's track graph branches are passive: there are no controllable point blades or facing-point locks. Trains choose a path through the graph according to their schedule and navigation. That means a junction is a track-layout decision, not a signalling decision.",
          {
            list: [
              "Build turnouts on straight track, with the curve starting after the points.",
              "Leave at least a train length between a junction and a station stop.",
              "Use a loop long enough for the whole train, plus about 10%.",
              "Do not rely on Create to resolve conflicting moves at a complex junction; simplify the layout or separate the routes.",
            ],
          },
          "If you want a visual signal box, build it at the junction and give it a lever frame. It will not control the graph, but it tells the right story.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Turnout on a curve.** Hard to build, hard to signal, hard to justify.",
              "**Loop shorter than the train.** The train blocks the running line while “in the loop”.",
              "**No headshunt in a yard.** Shunting blocks the running line.",
              "**Too many junctions.** Each one adds conflict and visual clutter; simplify unless the traffic justifies it.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Loop clearance", value: "about 10% over train length", note: "Allows a clean stop clear of the points." },
      { label: "Typical turnout angle", value: "1 in 8 to 1 in 12", note: "Shallower turnouts suit higher speeds." },
      { label: "Create branch behaviour", value: "passive graph", note: "No controllable point blades." },
    ],
    refs: ["ref-interlocking", "ref-signal", "ref-platform", "ref-create-repo"],
    quiz: [
      {
        q: "What is a facing point?",
        options: [
          "A turnout approached from the point end, where a train can be diverted either way.",
          "A turnout approached from the crossing end.",
          "A point that faces the platform.",
          "A signal facing the train.",
        ],
        answer: 0,
        explain: "Facing points are approached from the switch end; trailing points are approached from the crossing end and converge.",
      },
      {
        q: "How long should a passing loop be?",
        options: [
          "Half the train length.",
          "At least the full train length, with a margin.",
          "Exactly the platform length.",
          "Any length; the signal will protect it.",
        ],
        answer: 1,
        explain: "The whole train must stand clear of the running line, so the loop must be at least train length, preferably about 10% longer.",
      },
      {
        q: "Why avoid a turnout on a curve?",
        options: [
          "It increases the gauge automatically.",
          "It complicates geometry, clearance, maintenance and signalling.",
          "It makes the rails rust.",
          "It reduces boiler pressure.",
        ],
        answer: 1,
        explain: "Curved turnouts need special geometry and are harder to maintain and signal, so real railways avoid them where possible.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 13. Create track                                                     */
  /* ------------------------------------------------------------------ */
  {
    id: "create-track",
    number: 13,
    moduleId: "minecraft",
    title: "Create track geometry and scale",
    subtitle: "What the mod will actually let you build",
    summary:
      "The verified placement rules: turn size, bend angles, slopes, S-curves and the block scale that makes it all coherent.",
    minutes: 10,
    level: "Applied",
    tags: ["minecraft", "create", "geometry"],
    objectives: [
      "State Create's minimum turn sizes and bend-angle rule.",
      "Check a curve and a slope against the mod's placement limits.",
      "Choose a block scale that balances train size and route geometry.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "Create builds track between endpoints with Bézier connections. Two numbers matter: the distance between the endpoints (the turn size) and the angle between the track axes. The mod enforces minimums so the resulting curve is placeable.",
          "The verified rules for Minecraft 1.21.1 / Create 6 are: a 90° bend needs a turn size of at least 7 blocks; other bends need at least 3.25 blocks; a single non-parallel connection must turn between 60° and 300°. A single placement cannot combine a slope and a curve.",
          "Slopes have their own rule. For a rise of four blocks or more, the horizontal run must be at least three times the rise (about 33.3% maximum). For a smaller rise, the run must be at least four times the rise, with a six-block minimum. An S-curve needs three blocks of length for a one-block offset, otherwise twice the offset.",
        ],
      },
      {
        id: "realWorld",
        title: "Why the rules exist",
        blocks: [
          "The limits are geometric, not arbitrary. A Bézier curve between two endpoints cannot be made arbitrarily tight without self-intersecting or producing a curve the track renderer cannot handle. The slope rule keeps the generated track from becoming a vertical wall.",
          "The consequence is a scale problem. A realistic steam main line has curves of 120–200 m radius. Create's minimum 90° bend is about 7 blocks. If 1 block = 1 m, that is 7 m. If 1 block = 4 m, it is 28 m. Even at 4 m/block, the minimum is far tighter than a real main line, while a 150 m train is only 37.5 blocks long.",
          "You cannot have both a realistic train length and a realistic curve radius at the same scale. The practical answer is to choose a scale that makes the train and station believable, use the largest curves the layout allows, and be honest that the geometry is a compromise.",
        ],
      },
      {
        id: "history",
        title: "A note on the radius proxy",
        blocks: [
          "Create's turn size is a placement distance, not a declared radius. This site uses a circular tangent approximation, R ≈ turnSize / tan(θ/2), to turn a turn size into an equivalent radius for planning. It is explicitly an approximation.",
          "For a 90° bend, tan(45°) = 1, so the 7-block minimum corresponds to a 7-block radius proxy. For a 45° bend, the 3.25-block minimum gives about 7.85 blocks. For a 10° bend, it gives about 37 blocks. That is why gentle, many-piece curves can approximate a larger radius better than one sharp bend.",
          "Do not treat the proxy as a measurement of the actual Bézier curve. Use it to compare designs and to explain the scale problem, not to claim a precise radius.",
        ],
      },
      {
        id: "steam",
        title: "What it means for the train",
        blocks: [
          "Create's default top speed is 28 blocks/s (40 for powered trains), acceleration 3 blocks/s², and manual driving is capped at 75% of top speed. At 1 block = 1 m, 28 blocks/s is about 100.8 km/h; at 2 m/block it is about 201.6 km/h. The same block speed represents very different real speeds.",
          "The default assembly length is 128 blocks, with a config range of 5–512. A 150 m train is 150 blocks at 1 m/block — over the default — but only 75 blocks at 2 m/block. The placement length is 32 blocks by default, configurable from 16 to 128, so long straights are laid in sections.",
          "These are config values, not physics. If you change them, say so in your plan, because the layout's real-world interpretation depends on them.",
        ],
      },
      {
        id: "minecraft",
        title: "Building it",
        blocks: [
          {
            list: [
              "Choose a scale first: 2 m/block is a good default for a main line; 3–4 m/block suits long routes; 1 m/block suits detailed station areas.",
              "Lay a test curve at the intended radius and see how it looks before committing the route.",
              "Keep slopes and curves in separate pieces. Put the gradient on the straight and the curve on the level.",
              "Break long straights at natural features: bridges, stations, junctions.",
              "Use many shallow pieces for a sweeping curve; check each piece against the turn-size rule.",
              "Plan signal sections and station stops around the actual stopping distance, not the visual length.",
            ],
          },
          {
            note: "Config caution",
            text: "Changing maxAssemblyLength or trainTopSpeed affects every train in the world. Treat it as a deliberate server or save decision, and record the values in the plan.",
          },
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Using 1 block = 1 m and expecting realistic curves.** The minimum bend becomes 7 m, which is tighter than any main line.",
              "**Building a 200 m radius curve as one bend.** Create cannot place it; use a chain of gentler pieces.",
              "**Combining slope and curve.** The mod will not place it as one piece.",
              "**Ignoring the assembly limit.** A long train at a small scale may exceed 128 blocks.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "90° bend", value: "turn size ≥ 7 blocks", note: "Approximately 7 blocks radius by the tangent proxy." },
      { label: "Other bends", value: "turn size ≥ 3.25 blocks", note: "The implied radius depends on angle." },
      { label: "Bend angle", value: "60–300°", note: "For a single non-parallel connection." },
      { label: "Slope run", value: "max(3 × rise, 6) blocks", note: "4 × rise for rises under 4 blocks." },
      { label: "Defaults", value: "32 placement · 128 assembly · 28 b/s", note: "Config ranges 16–128 and 5–512." },
    ],
    refs: ["ref-create-track", "ref-create-config", "ref-create-repo"],
    quiz: [
      {
        q: "What is Create's minimum turn size for a 90° bend?",
        options: ["3.25 blocks", "5 blocks", "7 blocks", "32 blocks"],
        answer: 2,
        explain: "The verified minimum is 7 blocks for a 90° bend; other bends use 3.25 blocks.",
      },
      {
        q: "Can a single Create placement contain both a slope and a curve?",
        options: [
          "Yes, always.",
          "No; the track must alternate tangent graded pieces and curved pieces.",
          "Only at stations.",
          "Only if the curve is 90°.",
        ],
        answer: 1,
        explain: "Create cannot place a single piece that both turns and slopes; the route must separate them.",
      },
      {
        q: "At 2 m per block, what real speed does 28 blocks/s represent?",
        options: ["50.4 km/h", "100.8 km/h", "201.6 km/h", "403.2 km/h"],
        answer: 2,
        explain: "28 blocks/s × 2 m/block = 56 m/s; × 3.6 = 201.6 km/h.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 14. Loconautics                                                     */
  /* ------------------------------------------------------------------ */
  {
    id: "loconautics",
    number: 14,
    moduleId: "minecraft",
    title: "Loconautics boilers and bogeys",
    subtitle: "The steam layer, and what it does not do",
    summary:
      "Verified Loconautics mechanics: boiler ratio, steam takeoff, safety valve, bogeys, couplers, turntables and derailment settings.",
    minutes: 10,
    level: "Applied",
    tags: ["minecraft", "loconautics"],
    objectives: [
      "Build a legal Loconautics boiler and bogey arrangement.",
      "Set up steam takeoff, water supply and a safety valve.",
      "Separate verified mechanics from role-play assumptions.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "Create: Loconautics adds a steam layer to Create's trains. The boiler is built from fireboxes and boiler bodies: the verified ratio is one firebox to three bodies, with up to three fireboxes and nine bodies in a single boiler. The boiler's working level is the minimum of its size and its firebox capacity, so a large boiler with too little fire does not produce more steam.",
          "A smokestack is required to clear waste gas. Water is supplied through a Nozzle Socket or Boiler Pipe Connector with a powered pump. The Steam Takeoff runs from 4 to 128 RPM. The Smart Safety Valve defaults to 75% of burst pressure and can be set from 5% to 100%; the mod's own guidance treats very high settings as risky.",
          "A dry, hot boiler eventually fails. That is the key operational constraint: water supply is not optional, and the safety valve is a safety device, not a tuning knob.",
        ],
      },
      {
        id: "realWorld",
        title: "How it maps to real steam",
        blocks: [
          "The boiler/firebox ratio is a game abstraction of a real relationship: firebox grate area and boiler heating surface must be matched. A huge boiler with a tiny fire cannot make steam, and a huge fire with a small boiler cannot absorb the heat.",
          "The Steam Takeoff is a mechanical power takeoff, not a cylinder model. It converts steam into rotational power for Create's shafts. That is why the mod can drive machinery but does not simulate valve events, cutoff or exhaust beats.",
          "Bogeys are the mod's running gear. A boiler bogey has one wheel pair and supports up to four pairs; only one Bearing Axle may drive a bogey. The stress model is described by the mod as mass plus slope × wheels × RPM. That is a gameplay formula, not a railway vehicle-dynamics model.",
        ],
      },
      {
        id: "history",
        title: "A note on the project",
        blocks: [
          "Loconautics is beta software. The current release at the time of writing is 0.1.4BETA for Minecraft 1.21.1 NeoForge, and it requires Create Aeronautics 1.3.3, Create 6.0.10 and Sable 2.0.6. Beta means mechanics may change, and worlds built around specific behaviour should be backed up.",
          "The mod's scope is a steam-themed extension to Create, not a full railway simulator. Treat its mechanics as the rules of a game system, and use real engineering to inform the design rather than assuming the mod enforces it.",
        ],
      },
      {
        id: "steam",
        title: "Operating the system",
        blocks: [
          {
            list: [
              "Build the boiler with a 1:3 firebox-to-body ratio and keep within 3 fireboxes / 9 bodies.",
              "Add a smokestack; without it, waste gas is not cleared.",
              "Supply water through a Nozzle Socket or Boiler Pipe Connector and a powered pump.",
              "Set the Steam Takeoff between 4 and 128 RPM and connect it to the machinery you want to drive.",
              "Leave the Smart Safety Valve at a sensible setting; the default is 75% of burst pressure.",
              "Watch the water level. A dry hot boiler will fail.",
            ],
          },
          "For driving, Loconautics supports knuckle couplers that pivot automatically and uncouple with a wrench. Turntables bind to Train Signals and support exact angles, schedules, diagonal legs and a station wildcard. Maneuver mode caps speed at 75%. The train structure must be as long as the train, and derailment, auto-rerail and buffer-stop behaviour are configurable.",
        ],
      },
      {
        id: "minecraft",
        title: "Building it well",
        blocks: [
          "Design the locomotive as a system: boiler, bogeys, couplers, water supply, takeoff and controls. A beautiful boiler with no water supply is a static model. A bogey arrangement with the wrong number of driving axles will not perform.",
          {
            list: [
              "Sketch the locomotive's block footprint before building; allow for the boiler, cab, tender and couplers.",
              "Keep the centre of the boiler low and the smokestack clear.",
              "Use one driven axle per bogey; do not try to drive every wheel pair.",
              "Label the controls and the water supply so the locomotive can be operated by someone else.",
              "Test on a short straight and a curve before committing to a long route.",
            ],
          },
          {
            warning: "Version check",
            text: "Loconautics is beta and its dependencies are specific. Verify the current release and dependency versions before starting a world; do not assume the numbers here will remain current.",
          },
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Too many boiler bodies for the fireboxes.** The boiler level is limited by the firebox capacity.",
              "**No smokestack.** Waste gas is not cleared.",
              "**No water supply.** A dry hot boiler fails.",
              "**Driving more than one axle per bogey.** The mod allows only one Bearing Axle to drive a bogey.",
              "**Assuming full steam thermodynamics.** The mod is a boiler/steam pool, not a cylinder-by-cylinder simulation.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Boiler ratio", value: "1 firebox : 3 bodies", note: "Maximum 3 fireboxes / 9 bodies." },
      { label: "Steam takeoff", value: "4–128 RPM", note: "Mechanical power takeoff." },
      { label: "Safety valve", value: "default 75% of burst", note: "Adjustable 5–100%." },
      { label: "Bogey wheels", value: "1–4 pairs", note: "One driven axle per bogey." },
    ],
    refs: ["ref-loconautics", "ref-loconautics-modrinth", "ref-create-aeronautics", "ref-sable"],
    quiz: [
      {
        q: "What is the verified firebox-to-body ratio for a Loconautics boiler?",
        options: ["1:1", "1:2", "1:3", "1:4"],
        answer: 2,
        explain: "One firebox to three boiler bodies, with a maximum of three fireboxes and nine bodies.",
      },
      {
        q: "How many Bearing Axles may drive a single bogey?",
        options: ["One", "Two", "Three", "Four"],
        answer: 0,
        explain: "Only one Bearing Axle may drive a bogey; the others are unpowered wheels.",
      },
      {
        q: "What happens to a dry, hot boiler?",
        options: [
          "It runs more efficiently.",
          "It eventually fails.",
          "It automatically refills.",
          "It turns into a diesel.",
        ],
        answer: 1,
        explain: "Loconautics' own guidance states that a dry hot boiler eventually fails, so water supply is essential.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* 15. Scale and planning                                              */
  /* ------------------------------------------------------------------ */
  {
    id: "scale-planning",
    number: 15,
    moduleId: "minecraft",
    title: "Choosing a scale and planning the route",
    subtitle: "Making the numbers and the blocks agree",
    summary:
      "A practical workflow from route concept to tested layout: scale, alignment, stations, signals, servicing and a problem list.",
    minutes: 10,
    level: "Applied",
    tags: ["minecraft", "planning", "geometry"],
    objectives: [
      "Choose a block scale from the train and route you want.",
      "Plan alignment, stations and signalling in the right order.",
      "Use the planner's issue list to find problems before building.",
    ],
    diagram: null,
    sections: [
      {
        id: "concept",
        title: "The principle",
        blocks: [
          "A Minecraft railway is a compromise between three scales: the train, the station and the landscape. A train built at 1 block = 1 m looks detailed but needs enormous curves and long platforms. A route built at 1 block = 4 m fits the landscape but makes individual coaches small.",
          "The practical method is to choose the scale from the train you most want to see. If a 20 m coach should be about 10 blocks, use 2 m/block. If it should be 5 blocks, use 4 m/block. Then check the route: at 2 m/block, a 150 m train is 75 blocks (within Create's default 128-block assembly), and a 120 m curve is 60 blocks (far larger than Create's 7-block minimum bend, so you must build it from gentle pieces).",
          "Plan in this order: route concept, alignment and ruling grade, stations and loops, servicing, signals, then decoration. Changing the alignment after the stations are built is expensive; changing the decoration is cheap.",
        ],
      },
      {
        id: "realWorld",
        title: "What a real plan contains",
        blocks: [
          "A real route plan includes a plan drawing, a longitudinal section, a land plan, a signalling plan and an operating timetable. The model can be simpler, but the same questions apply: where does the line go, what is the steepest grade, where do trains pass, where do they stop, and how are they serviced?",
          "The ruling grade and the sharpest curve are the two numbers that most affect operation. Put them on the plan. Then put the station stops and signal sections on the same drawing, so you can see whether the stopping distance fits.",
        ],
      },
      {
        id: "history",
        title: "Learning from the real thing",
        blocks: [
          "Branch lines are a good model because they combine a manageable route with real operating interest: a terminus, a passing loop, a goods siding, a few stations and a servicing point. The Ashfield & Moorland demo in the planner is built on that pattern.",
          "Main lines are harder: they need longer trains, larger curves and more signalling. If you want a main-line feel, consider modelling a short section — a junction, a station and a bank — rather than an entire route.",
        ],
      },
      {
        id: "steam",
        title: "The operating plan",
        blocks: [
          "Decide how many trains you want to run. One train needs no signals, but two need block sections, a passing loop and a schedule that avoids conflicts. Write the schedule before you build the signalling, so the signal positions serve the traffic.",
          "Decide how the locomotive is turned and serviced at each end. A terminus with a turntable and a water column is a complete story; a fiddle yard is a compromise.",
        ],
      },
      {
        id: "minecraft",
        title: "The workflow",
        blocks: [
          {
            list: [
              "Pick a scale and write it down. 2 m/block is a good default.",
              "Sketch the route as a chain of straights and curves in the planner.",
              "Set the ruling grade and check the locomotive against the heaviest train.",
              "Place stations, loops, junctions and servicing points.",
              "Add signals and check each section against the stopping distance.",
              "Read the issue list, fix the critical items, then test-build a short section.",
              "Only then build the scenery.",
            ],
          },
          "The planner is deliberately honest about its limits. It uses a sketch geometry, a circular radius proxy for Create and a simple braking model. It will not tell you that a layout is buildable; it will tell you where the engineering questions are.",
        ],
      },
      {
        id: "mistakes",
        title: "Common mistakes",
        blocks: [
          {
            list: [
              "**Building scenery before testing the track.** Changes become expensive.",
              "**Choosing a scale after the stations are built.** The train and platform lengths will not agree.",
              "**Planning signals without a timetable.** Signal positions should serve the traffic.",
              "**Ignoring the issue list because “it will probably work”.** The critical items are the ones that bite.",
            ],
          },
        ],
      },
    ],
    keyNumbers: [
      { label: "Recommended default", value: "2 m per block", note: "Balances train size, station detail and route length." },
      { label: "Alternative", value: "3–4 m per block", note: "For long routes and large landscapes." },
      { label: "Create assembly", value: "128 blocks default", note: "Config range 5–512." },
      { label: "90° bend", value: "7 blocks minimum", note: "Plan curves from gentle pieces." },
    ],
    refs: ["ref-create-track", "ref-create-config", "ref-platform", "ref-water-stop"],
    quiz: [
      {
        q: "What is a sensible default block scale for a steam main line?",
        options: ["0.5 m/block", "1 m/block", "2 m/block", "10 m/block"],
        answer: 2,
        explain: "2 m/block keeps a 20 m coach at 10 blocks and a 150 m train at 75 blocks, while leaving room for detailed stations.",
      },
      {
        q: "In what order should a layout be planned?",
        options: [
          "Scenery, then track, then trains.",
          "Route and alignment, then stations and servicing, then signals, then scenery.",
          "Signals, then scenery, then track.",
          "Train, then timetable, then route.",
        ],
        answer: 1,
        explain: "Alignment is the hardest thing to change, so it comes first; decoration comes last.",
      },
      {
        q: "What does the planner's issue list do?",
        options: [
          "It builds the track automatically.",
          "It points out engineering questions and problems in the sketch.",
          "It replaces the need to test in game.",
          "It sets the mod config.",
        ],
        answer: 1,
        explain: "The planner flags geometric, operational and Minecraft-specific issues; it does not build or validate the world.",
      },
    ],
  },
];

export const LESSONS_BY_ID = Object.fromEntries(LESSONS.map((lesson) => [lesson.id, lesson]));

export function getLesson(id) {
  return LESSONS_BY_ID[id] || null;
}

export function lessonsForModule(moduleId) {
  return LESSONS.filter((lesson) => lesson.moduleId === moduleId);
}

export function moduleForLesson(lesson) {
  return MODULES.find((module) => module.id === lesson.moduleId) || null;
}

export function lessonNeighbours(id) {
  const index = LESSONS.findIndex((lesson) => lesson.id === id);
  return {
    previous: index > 0 ? LESSONS[index - 1] : null,
    next: index >= 0 && index < LESSONS.length - 1 ? LESSONS[index + 1] : null,
  };
}

export const TOTAL_LESSONS = LESSONS.length;
