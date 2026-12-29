export type Discipline = "web" | "watch" | "3d" | "game";

export type Project = {
  slug: string;
  title: string;
  discipline: Discipline;
  summary: string;
  /** Empty when only screenshots are public. */
  stack: string[];
  /** Missing when the code is not public. */
  repo?: string;
  live?: string;
  /** A page of its own on this site, where the project itself runs. */
  page?: string;
  /** What the link to that page says. */
  enter?: string;
  /** 3:2 cover in /public/work */
  cover: string;
  /** 4:3 crop for lists and prints */
  card: string;
  /** The same crop at 640 x 480, used as a WebGL texture */
  thumb: string;
  featured?: boolean;
};

/** GitHub is off while the code there still holds private data. Set this to the profile address to bring every link back. */
const GH: string = "";
/** Until then the buttons stay, and open the 404 page. There must be no page at this address. */
const CLOSED = "/github";
export const GITHUB_OPEN = GH !== "";

export const PROFILE = {
  name: "Jan Albireo",
  github: GH || CLOSED,
  /** Set this to a public address to switch the contact CTA to email. */
  email: "",
  linkedin: "https://linkedin.com/in/janalbireogd",
  site: "https://portfolio-jan-albireo.vercel.app",
  cv: "/cv",
  /** Printed from /cv by `pnpm cv:pdf`. */
  cvFile: "/jan-albireo-cv.pdf",
};

export const DISCIPLINES: {
  id: Discipline;
  label: string;
  blurb: string;
  repo: string;
}[] = [
  {
    id: "web",
    label: "Websites",
    blurb: "Brand sites, editorial platforms and member apps on Next.js, Sanity and Supabase.",
    repo: GH || CLOSED,
  },
  {
    id: "watch",
    label: "Watch faces",
    blurb: "Garmin Connect IQ watch faces, data fields and device apps written in Monkey C.",
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
  },
  {
    id: "3d",
    label: "3D worlds",
    blurb: "Procedural Blender productions built with Python, from island dioramas to interiors.",
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
  },
  {
    id: "game",
    label: "Games",
    blurb: "Puzzle, driving, diving and arena games, plus two playable worlds on Roblox.",
    repo: GH ? `${GH}/luma-floating-worlds` : CLOSED,
  },
];

const w = (slug: string) => ({ cover: `/work/${slug}.webp`, card: `/work/${slug}-card.webp`, thumb: `/work/thumb/${slug}.webp` });

export const PROJECTS: Project[] = [
  {
    slug: "samsaragroup",
    title: "Samsara Group",
    discipline: "web",
    summary: "One codebase for five hospitality brands, with content editors working in Sanity.",
    stack: ["Next.js 16", "Sanity", "Tailwind v4", "Vercel"],
    repo: GH ? `${GH}/samsaragroup-website` : CLOSED,
    live: "https://samsaragroup.vercel.app",
    featured: true,
    ...w("samsaragroup"),
  },
  {
    slug: "melodialam",
    title: "Melodi Alam",
    discipline: "web",
    summary: "An Indonesian music media platform: stories, live sessions, interviews and demo submissions.",
    stack: ["Next.js", "Sanity", "Playwright"],
    repo: GH ? `${GH}/melodialam-website` : CLOSED,
    live: "https://melodialam-website.vercel.app",
    featured: true,
    ...w("melodialam"),
  },
  {
    slug: "evolve-tcg",
    title: "Evolve TCG",
    discipline: "web",
    summary: "A trading card event organizer's site in two languages, with mall floor plans you can walk through in 3D.",
    stack: ["Next.js 16", "React 19", "Three.js", "TypeScript"],
    repo: GH ? `${GH}/evolvetcgwebsite` : CLOSED,
    live: "https://evolvetcgwebsite.vercel.app",
    featured: true,
    ...w("evolve-tcg"),
  },
  {
    slug: "warna-kasih-abadi",
    title: "Warna Kasih Abadi",
    discipline: "web",
    summary: "A paint maker's catalogue with 77 colour codes, line filters and downloadable data sheets.",
    stack: ["React 19", "Vite", "Tailwind v4"],
    repo: GH ? `${GH}/warna-kasih-abadi-website` : CLOSED,
    featured: true,
    ...w("warna-kasih-abadi"),
  },
  {
    slug: "samsara-member",
    title: "Samsara Membership",
    discipline: "web",
    summary: "Member app with phone and PIN sign-in, invitations, outlet packages and an admin area.",
    stack: ["Next.js 16", "Supabase", "pnpm monorepo"],
    repo: GH ? `${GH}/samsara-member-website` : CLOSED,
    live: "https://samsara-member-website.vercel.app",
    ...w("samsara-member"),
  },
  {
    slug: "track-studio",
    title: "Track.Studio",
    discipline: "web",
    summary: "A running dashboard prototype: training load, recovery and workouts on one dark screen.",
    stack: ["TypeScript", "HTML", "CSS"],
    ...w("track-studio"),
  },
  {
    slug: "runcard-studio",
    title: "RunCard Studio",
    discipline: "web",
    summary: "Turns a run into a receipt, a race bib or a pace band. Everything stays in the browser.",
    stack: ["TypeScript", "HTML", "CSS"],
    ...w("runcard-studio"),
  },
  {
    slug: "layerunstack",
    title: "LayerUnstack Studio",
    discipline: "web",
    summary: "Splits a photo into separate layers you can pull apart, adjust and export as PNG, ZIP or PSD.",
    stack: [],
    ...w("layerunstack-studio"),
  },
  {
    slug: "singularity",
    title: "Singularity",
    discipline: "web",
    summary: "An interactive black hole in the browser, with controls for the disk, the particles, the light and the camera.",
    stack: [],
    ...w("singularity"),
  },
  {
    slug: "nusantara-batik",
    title: "Nusantara Batik",
    discipline: "watch",
    summary: "Kawung, Parang and Mega Mendung patterns that fill in as you walk toward your daily goal.",
    stack: ["Monkey C", "Connect IQ"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    featured: true,
    ...w("nusantara-batik"),
  },
  {
    slug: "tiny-reef",
    title: "Tiny Reef",
    discipline: "watch",
    summary: "A pixel-art aquarium watch face whose reef reacts to your step count.",
    stack: ["Monkey C", "Pixel art"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    featured: true,
    ...w("tiny-reef"),
  },
  {
    slug: "pulseform",
    title: "Pulseform",
    discipline: "watch",
    summary: "Activity-goal watch face with six faces, four looks and a needle on a goal track.",
    stack: ["Monkey C", "Forerunner 165"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    ...w("pulseform"),
  },
  {
    slug: "racepilot",
    title: "RacePilot",
    discipline: "watch",
    summary: "Race-pacing data field: lap pace, projected finish and the pace still needed.",
    stack: ["Monkey C", "Data field"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    ...w("racepilot"),
  },
  {
    slug: "restora",
    title: "Restora",
    discipline: "watch",
    summary: "Guided recovery sessions that run on the watch.",
    stack: ["Monkey C", "Device app"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    ...w("restora"),
  },
  {
    slug: "watchcraft",
    title: "WatchCraft",
    discipline: "watch",
    summary: "A studio for designing watch faces and data fields, from canvas to build.",
    stack: ["TypeScript", "Connect IQ"],
    repo: GH ? `${GH}/WatchCraft` : CLOSED,
    ...w("watchcraft"),
  },
  {
    slug: "fish-tank",
    title: "Fish Tank",
    discipline: "watch",
    summary: "A pocket aquarium where your runs turn into coins for the tank.",
    stack: ["Monkey C", "Device app"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    ...w("fish-tank"),
  },
  {
    slug: "aquathlon-165",
    title: "Aquathlon 165",
    discipline: "watch",
    summary: "Swim, transition, run: a multisport app with button-only controls.",
    stack: ["Monkey C", "Forerunner 165"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    ...w("aquathlon-165"),
  },
  {
    slug: "pawtrail",
    title: "PawTrail",
    discipline: "watch",
    summary: "A cozy cat sanctuary: adopt, play, build and join seasonal events.",
    stack: ["Monkey C", "Device app"],
    repo: GH ? `${GH}/garminwatchiqapp` : CLOSED,
    ...w("pawtrail"),
  },
  {
    slug: "four-seasons-village",
    title: "Four Seasons Village",
    discipline: "3d",
    summary: "Spring, summer, autumn and winter around one fountain, built by a Python script. It also runs live on this site.",
    stack: ["Blender 5.3", "Python", "Cycles", "WebGL"],
    page: "/village",
    enter: "Enter the village",
    featured: true,
    ...w("four-seasons-village"),
  },
  {
    slug: "golden-hour-canal-town",
    title: "Golden Hour Canal Town",
    discipline: "3d",
    summary: "A Mediterranean canal town in late afternoon light, raised from an empty file by Python. It also runs live on this site.",
    stack: ["Blender 5.2", "Python", "Cycles", "WebGL"],
    repo: GH ? `${GH}/3D-Model---Blender/tree/main/Golden%20Hour%20Canal%20Town` : CLOSED,
    page: "/canal-town",
    enter: "Enter the town",
    featured: true,
    ...w("golden-hour-canal-town"),
  },
  {
    slug: "tropico",
    title: "Tropico",
    discipline: "3d",
    summary: "Low-poly island diorama with five zones, four animals and a lighthouse headland.",
    stack: ["Blender 5.2", "Python", "EEVEE"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    featured: true,
    ...w("tropico"),
  },
  {
    slug: "kamar-kerjaku",
    title: "Kamar Kerjaku",
    discipline: "3d",
    summary: "A bedroom-corner office rebuilt from one photo: 546 objects, no image textures.",
    stack: ["Blender 5.2", "Cycles"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    featured: true,
    ...w("kamar-kerjaku"),
  },
  {
    slug: "abyssal-living-city",
    title: "Abyssal Living City",
    discipline: "3d",
    summary: "A domed city on a procedural seabed: 789 objects, coral, kelp, submarines and signal towers.",
    stack: ["Blender", "Python"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    ...w("abyssal-living-city"),
  },
  {
    slug: "giant-energy-reactor",
    title: "Giant Energy Reactor",
    discipline: "3d",
    summary: "A hard-surface reactor with a luminous core, containment rings and a structural frame.",
    stack: ["Blender", "Python"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    ...w("giant-energy-reactor"),
  },
  {
    slug: "neon-ritual",
    title: "Neon Ritual",
    discipline: "3d",
    summary: "A 15-second vertical event ad: chrome ribbon, gothic-industrial stage, original audio.",
    stack: ["Blender", "Python"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    ...w("neon-ritual"),
  },
  {
    slug: "paradise-after-dark",
    title: "Paradise After Dark",
    discipline: "3d",
    summary: "A 15-second orbit through a lotus pavilion festival courtyard and turquoise lagoon.",
    stack: ["Blender", "Python"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    ...w("paradise-after-dark"),
  },
  {
    slug: "tropical-island-civilization",
    title: "Tropical Island Civilization",
    discipline: "3d",
    summary: "A miniature island town with ten building types, people, boats, a harbour and a farm.",
    stack: ["Blender", "Python"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    ...w("tropical-island-civilization"),
  },
  {
    slug: "workspace-room",
    title: "Workspace Room",
    discipline: "3d",
    summary: "A home office modelled from a photo and rendered in a clay pass and a colour pass.",
    stack: ["Blender", "Python"],
    repo: GH ? `${GH}/3D-Model---Blender` : CLOSED,
    ...w("workspace-room"),
  },
  {
    slug: "luma",
    title: "LUMA: Floating Worlds",
    discipline: "game",
    summary: "Isometric 3D puzzle adventure: five heroes, six worlds, 60 stages and a stage editor.",
    stack: ["React 19", "React Three Fiber", "Web Audio"],
    repo: GH ? `${GH}/luma-floating-worlds` : CLOSED,
    featured: true,
    ...w("luma"),
  },
  {
    slug: "seamolec-tour",
    title: "SEAMOLEC Virtual Tour",
    discipline: "game",
    summary: "Walk through the SEAMOLEC building in Roblox, with a guide, a minimap and teleports between rooms.",
    stack: ["Roblox Studio", "Lua"],
    live: "https://www.roblox.com/share?code=6e51d9cf65594b478be3e676dee14fc8&type=ExperienceDetails&stamp=1779795892280",
    ...w("seamolec-tour"),
  },
  {
    slug: "edufun-obby",
    title: "Edufun Obby",
    discipline: "game",
    summary: "An obstacle course over lava that mixes jumping with learning.",
    stack: ["Roblox Studio", "Lua"],
    live: "https://www.roblox.com/share?code=c2d244ad75d4d44a8570bce48d83ebe5&type=ExperienceDetails&stamp=1779795885281",
    ...w("edufun-obby"),
  },
  {
    slug: "mudline",
    title: "Mudline",
    discipline: "game",
    summary: "An off-road driving game with trucks and motorcycles, a garage for parts, and expeditions through forest trails.",
    stack: [],
    ...w("mudline"),
  },
  {
    slug: "abyss-lost-signal",
    title: "Abyss: Lost Signal",
    discipline: "game",
    summary: "A first-person dive to find a lost signal: collect samples, scan sea life and find the way with sonar.",
    stack: [],
    ...w("abyss-lost-signal"),
  },
  {
    slug: "panic-delivery",
    title: "Panic Delivery",
    discipline: "game",
    summary: "A top-down driving game about fragile parcels, with five levels from a quiet suburb to a skyway.",
    stack: [],
    ...w("panic-delivery"),
  },
  {
    slug: "cell-serpent-arena",
    title: "Cell Serpent Arena",
    discipline: "game",
    summary: "Steer a glowing serpent through an arena of bots, eat to grow and stay out of their way.",
    stack: [],
    ...w("cell-serpent-arena"),
  },
  {
    slug: "space-survivor",
    title: "Space Survivor",
    discipline: "game",
    summary: "A lone ship against growing waves, with automatic weapons and an upgrade to pick at each level.",
    stack: [],
    ...w("space-survivor"),
  },
];

export const FEATURED = PROJECTS.filter((p) => p.featured);

/** Real counts from the repositories (Connect IQ counts every project folder). */
export const COUNTS: Record<Discipline, number> = {
  web: 8,
  watch: 11,
  "3d": 10,
  game: 8,
};

/* ---------- Pages ---------- */

/** Each page wears its own theme; the home page mixes them all. */
export type Theme = "night" | "darkroom" | "terminal" | "blueprint" | "viewport" | "arcade" | "riso" | "signal" | "desk" | "mat";

export const CRAFT: Record<Discipline, { path: string; theme: Theme; short: string }> = {
  web: { path: "/websites", theme: "terminal", short: "Web" },
  watch: { path: "/watch-faces", theme: "blueprint", short: "Watch" },
  "3d": { path: "/3d-worlds", theme: "viewport", short: "3D" },
  game: { path: "/games", theme: "arcade", short: "Games" },
};

/** What the main button of a project says. */
export const liveLabel = (p: Project) => (p.discipline === "game" ? "Play on Roblox" : "Visit site");

export const projectPath = (slug: string) => `/work/${slug}`;
export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug);
export const byDiscipline = (d: Discipline) => PROJECTS.filter((p) => p.discipline === d);
export const disciplineLabel = (d: Discipline) => DISCIPLINES.find((x) => x.id === d)!.label;

/** The work index prints nine frames per page: three strips of three. */
export const PER_PAGE = 9;
export const PAGE_COUNT = Math.ceil(PROJECTS.length / PER_PAGE);
export const workPagePath = (n: number) => (n <= 1 ? "/work" : `/work/page/${n}`);

/** A craft label inside a sentence: "All watch faces", but "All 3D worlds". */
export const inSentence = (label: string) => (label.startsWith("3D") ? label : label.toLowerCase());
