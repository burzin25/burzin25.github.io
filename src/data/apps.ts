// Case studies for the apps I built for my own daily use.
// Numbers come from counting things in each app's own code (see the repo), not from guesses.
export type FKind = "in" | "step" | "ask" | "out";
export type FNode = { id: string; t: string; k: FKind };
export type Flow = { stages: FNode[][]; edges: [string, string, string?][]; label: string };
export type AppCase = {
  id: string;
  name: string;
  line: string;
  stack: string[];
  href: string;
  /** the app's own icon, under public/ */
  logo: string;
  /** tile colours taken from the app's icon */
  brand: { bg: string; edge: string };
  gaps: string[];
  fixes: string[];
  flow: Flow;
  nums: { n: string; t: string }[];
};

export const apps: AppCase[] = [
  {
    id: "fuelwell",
    name: "FuelWell",
    line: "Meal plans built around my body, not just calories",
    stack: ["JavaScript", "PWA", "Works offline"],
    href: "https://github.com/burzin25/fuelwell",
    logo: "apps/fuelwell.png",
    brand: { bg: "linear-gradient(150deg, #34895a 0%, #2a7749 55%, #1d5735 100%)", edge: "#143d27" },
    gaps: ["Count calories only", "No gas or skin filter", "Ignore my day"],
    fixes: ["Skin, hair and lab-aware", "Plans around my schedule", "Data stays on my phone"],
    flow: {
      label: "FuelWell flow: body and goal, skin and hair concerns, and my schedule go in. If an AI key is added, an AI planner runs; if not, the built-in planner runs. Both produce a day plan, shopping list and eat-out picks.",
      stages: [
        [{ id: "a1", t: "Body\n+ goal", k: "in" }, { id: "a2", t: "Skin, hair,\nlabs", k: "in" }, { id: "a3", t: "My day's\nschedule", k: "in" }],
        [{ id: "b", t: "AI key\nadded?", k: "ask" }],
        [{ id: "c1", t: "Built-in\nplanner", k: "step" }, { id: "c2", t: "AI planner\n(optional)", k: "step" }],
        [{ id: "d", t: "Day plan\nShopping list\nEat-out picks", k: "out" }],
      ],
      edges: [["a1", "b"], ["a2", "b"], ["a3", "b"], ["b", "c1", "no"], ["b", "c2", "yes"], ["c1", "d"], ["c2", "d"]],
    },
    nums: [
      { n: "542", t: "Indian foods in its database" },
      { n: "59", t: "recipes it plans from" },
      { n: "29", t: "cuisines scored for gas and acne" },
      { n: "$0", t: "to host, no server" },
    ],
  },
  {
    id: "burzineats",
    name: "BurzinEats",
    line: "Log a meal by saying it, built for Indian food",
    stack: ["JavaScript", "Firebase", "Gemini"],
    href: "https://github.com/burzin25/burzineats",
    logo: "apps/burzineats.png",
    brand: { bg: "linear-gradient(150deg, #128a94 0%, #0e7c86 55%, #09606a 100%)", edge: "#07454d" },
    gaps: ["Typing every item", "Western food data", "One-size targets"],
    fixes: ["Say it, it is logged", "Checks an Indian food table", "Targets from my conditions"],
    flow: {
      label: "BurzinEats flow: I say, type or scan a meal. An AI, helped by an Indian food table, reads it. I confirm the items. The app then shows nutrients against my targets and lets me ask questions about my data.",
      stages: [
        [{ id: "a1", t: "Say it", k: "in" }, { id: "a2", t: "Type it", k: "in" }, { id: "a3", t: "Scan\nbarcode", k: "in" }],
        [{ id: "b", t: "AI reads it\n+ Indian\nfood table", k: "step" }],
        [{ id: "c", t: "I confirm\nthe items", k: "step" }],
        [{ id: "d1", t: "Totals vs\nmy targets", k: "out" }, { id: "d2", t: "Ask the app\nanything", k: "out" }],
      ],
      edges: [["a1", "b"], ["a2", "b"], ["a3", "b"], ["b", "c"], ["c", "d1"], ["c", "d2"]],
    },
    nums: [
      { n: "16", t: "health conditions it plans around" },
      { n: "13", t: "goals to choose from" },
      { n: "6", t: "AI models it rotates through when one is busy" },
      { n: "$0", t: "to run, on free tiers" },
    ],
  },
  {
    id: "spend",
    name: "BurzinSpend",
    line: "Log an expense in seconds, keep the data private",
    stack: ["JavaScript", "PWA", "Web Crypto"],
    href: "https://github.com/burzin25/spend_app",
    logo: "apps/spend.png",
    brand: { bg: "linear-gradient(150deg, #6b8262 0%, #5a6e52 55%, #45563f 100%)", edge: "#313d2d" },
    gaps: ["Too many taps", "Bank logins", "Trips mixed in"],
    fixes: ["One-tap presets and voice", "Reads a PDF statement here", "Separate travel mode"],
    flow: {
      label: "BurzinSpend flow: four ways to add spending, a number pad, a one-tap preset, voice, or a bank PDF I review first. The category is set or guessed. Spending then shows in a month view with insights, or in a trip view with cost and split.",
      stages: [
        [{ id: "a1", t: "Number pad", k: "in" }, { id: "a2", t: "One-tap\npreset", k: "in" }, { id: "a3", t: "Say it", k: "in" }, { id: "a4", t: "Bank PDF\n(I review)", k: "in" }],
        [{ id: "b", t: "Category\nset or\nguessed", k: "step" }],
        [{ id: "c1", t: "Month view\n+ insights", k: "out" }, { id: "c2", t: "Trip cost\n+ split", k: "out" }],
      ],
      edges: [["a1", "b"], ["a2", "b"], ["a3", "b"], ["a4", "b"], ["b", "c1"], ["b", "c2"]],
    },
    nums: [
      { n: "4", t: "ways to log an expense" },
      { n: "2", t: "modes: daily and travel" },
      { n: "AES-256", t: "optional encryption before cloud sync" },
      { n: "0", t: "bank logins needed" },
    ],
  },
  {
    id: "blink",
    name: "Blink",
    line: "A desk widget that nags me back to work",
    stack: ["Electron", "JavaScript", "Windows, Mac, Linux"],
    href: "https://github.com/burzin25/blink-desk-buddy",
    logo: "apps/blink.png",
    brand: { bg: "linear-gradient(150deg, #3a3868 0%, #25234a 55%, #17162f 100%)", edge: "#0d0c1d" },
    gaps: ["To-dos I forget", "Timers that cannot see me", "Streaks buried in menus"],
    fixes: ["Floats on top of my screen", "Notices when I go idle", "Score and streak at a glance"],
    flow: {
      label: "Blink flow: starting the timer makes the eye focused. Ninety seconds idle makes it sleepy. Three minutes idle in strict mode makes it angry and it nags. Checking off a task makes it happy, and updates the daily score and streak.",
      stages: [
        [{ id: "a1", t: "Timer\nstarts", k: "in" }, { id: "a2", t: "Idle\n90 s", k: "in" }, { id: "a3", t: "Idle 3 min\n(strict)", k: "in" }, { id: "a4", t: "Task\nchecked off", k: "in" }],
        [{ id: "b1", t: "Focused", k: "step" }, { id: "b2", t: "Sleepy", k: "step" }, { id: "b3", t: "Angry\n+ nags", k: "step" }, { id: "b4", t: "Happy", k: "step" }],
        [{ id: "c", t: "Daily score\n+ streak", k: "out" }],
      ],
      edges: [["a1", "b1"], ["a2", "b2"], ["a3", "b3"], ["a4", "b4"], ["b4", "c"]],
    },
    nums: [
      { n: "6", t: "moods the eye can show" },
      { n: "4", t: "timer modes" },
      { n: "3", t: "operating systems" },
      { n: "0", t: "network requests its policy allows" },
    ],
  },
];
