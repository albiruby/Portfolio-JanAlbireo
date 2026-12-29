import type { Project } from "./projects";

/** Gallery pictures per project. `kind` decides how the project page lays them out. */
export type Shot = { src: string; w: number; h: number; kind: "wide" | "phone" | "watch" | "square" | "tall"; alt: string };

const SHOTS: Record<string, Shot[]> = {
  "samsaragroup": [
    { src: "/work/shots/samsaragroup-1.webp", w: 1400, h: 933, kind: "wide", alt: "Brands page with the five venues" },
    { src: "/work/shots/samsaragroup-2.webp", w: 1400, h: 933, kind: "wide", alt: "Svarga brand page" },
    { src: "/work/shots/samsaragroup-3.webp", w: 1400, h: 933, kind: "wide", alt: "About page" },
    { src: "/work/shots/samsaragroup-4.webp", w: 640, h: 1385, kind: "phone", alt: "Home page on a phone" },
    { src: "/work/shots/samsaragroup-5.webp", w: 640, h: 1385, kind: "phone", alt: "Brands page on a phone" },
    { src: "/work/shots/samsaragroup-6.webp", w: 640, h: 1385, kind: "phone", alt: "Svarga on a phone" },
  ],
  "melodialam": [
    { src: "/work/shots/melodialam-1.webp", w: 1400, h: 933, kind: "wide", alt: "Baca, the stories page" },
    { src: "/work/shots/melodialam-2.webp", w: 1400, h: 933, kind: "wide", alt: "Melodi Samsara, the live sessions" },
    { src: "/work/shots/melodialam-3.webp", w: 1400, h: 933, kind: "wide", alt: "Bicara Melodi, the interviews" },
    { src: "/work/shots/melodialam-4.webp", w: 640, h: 1385, kind: "phone", alt: "Home page on a phone" },
    { src: "/work/shots/melodialam-5.webp", w: 640, h: 1385, kind: "phone", alt: "A story on a phone" },
    { src: "/work/shots/melodialam-6.webp", w: 640, h: 1385, kind: "phone", alt: "Live sessions on a phone" },
  ],
  "evolve-tcg": [
    { src: "/work/shots/evolve-tcg-1.webp", w: 1400, h: 933, kind: "wide", alt: "Walking up to the gate of Vol. 5 in 3D" },
    { src: "/work/shots/evolve-tcg-2.webp", w: 1400, h: 933, kind: "wide", alt: "The Vol. 4 floor plan with its tenants" },
    { src: "/work/shots/evolve-tcg-3.webp", w: 1400, h: 933, kind: "wide", alt: "Event page for Vol. 4" },
    { src: "/work/shots/evolve-tcg-4.webp", w: 1400, h: 933, kind: "wide", alt: "Events page with all five editions" },
    { src: "/work/shots/evolve-tcg-5.webp", w: 640, h: 1385, kind: "phone", alt: "Home page on a phone" },
    { src: "/work/shots/evolve-tcg-6.webp", w: 640, h: 1385, kind: "phone", alt: "Walking the floor with a thumb stick" },
    { src: "/work/shots/evolve-tcg-7.webp", w: 640, h: 1385, kind: "phone", alt: "Events on a phone" },
  ],
  "warna-kasih-abadi": [
    { src: "/work/shots/warna-kasih-abadi-1.webp", w: 1400, h: 933, kind: "wide", alt: "Colour catalogue with filters" },
    { src: "/work/shots/warna-kasih-abadi-2.webp", w: 640, h: 1385, kind: "phone", alt: "Home page on a phone" },
    { src: "/work/shots/warna-kasih-abadi-3.webp", w: 640, h: 1385, kind: "phone", alt: "Catalogue on a phone" },
  ],
  "samsara-member": [
    { src: "/work/shots/samsara-member-1.webp", w: 640, h: 1385, kind: "phone", alt: "Member sign-in on a phone" },
  ],
  "track-studio": [
    { src: "/work/shots/track-studio-1.webp", w: 1400, h: 609, kind: "wide", alt: "Wellness and recovery view" },
    { src: "/work/shots/track-studio-2.webp", w: 1400, h: 609, kind: "wide", alt: "A single run in detail" },
    { src: "/work/shots/track-studio-3.webp", w: 1400, h: 609, kind: "wide", alt: "Workout engine" },
  ],
  "runcard-studio": [
    { src: "/work/shots/runcard-studio-1.webp", w: 1400, h: 609, kind: "wide", alt: "Start page" },
    { src: "/work/shots/runcard-studio-2.webp", w: 1400, h: 609, kind: "wide", alt: "Card templates" },
    { src: "/work/shots/runcard-studio-3.webp", w: 1400, h: 609, kind: "wide", alt: "Pace band preview" },
  ],
  "luma": [
    { src: "/work/shots/luma-1.webp", w: 1400, h: 933, kind: "wide", alt: "Title screen" },
    { src: "/work/shots/luma-2.webp", w: 1400, h: 933, kind: "wide", alt: "The Convergence, the hub between worlds" },
    { src: "/work/shots/luma-3.webp", w: 1400, h: 539, kind: "wide", alt: "The Broken Bridge stage" },
    { src: "/work/shots/luma-4.webp", w: 1400, h: 539, kind: "wide", alt: "World map" },
    { src: "/work/shots/luma-5.webp", w: 1400, h: 539, kind: "wide", alt: "The five heroes" },
  ],
  "layerunstack": [
    { src: "/work/shots/layerunstack-studio-1.webp", w: 1400, h: 539, kind: "wide", alt: "Layers merged back into one picture" },
    { src: "/work/shots/layerunstack-studio-2.webp", w: 1400, h: 539, kind: "wide", alt: "Manual extract tools" },
    { src: "/work/shots/layerunstack-studio-3.webp", w: 1400, h: 539, kind: "wide", alt: "Export settings" },
  ],
  "singularity": [
    { src: "/work/shots/singularity-1.webp", w: 1400, h: 539, kind: "wide", alt: "The black hole from the side" },
    { src: "/work/shots/singularity-2.webp", w: 1400, h: 539, kind: "wide", alt: "Accretion disk controls" },
    { src: "/work/shots/singularity-3.webp", w: 1400, h: 539, kind: "wide", alt: "Render controls" },
  ],
  "mudline": [
    { src: "/work/shots/mudline-1.webp", w: 1400, h: 539, kind: "wide", alt: "Title screen" },
    { src: "/work/shots/mudline-2.webp", w: 1400, h: 539, kind: "wide", alt: "The garage" },
    { src: "/work/shots/mudline-3.webp", w: 1400, h: 539, kind: "wide", alt: "Expedition list" },
    { src: "/work/shots/mudline-4.webp", w: 1400, h: 539, kind: "wide", alt: "Driving toward a creek crossing" },
  ],
  "abyss-lost-signal": [
    { src: "/work/shots/abyss-lost-signal-1.webp", w: 1400, h: 539, kind: "wide", alt: "Title screen" },
    { src: "/work/shots/abyss-lost-signal-2.webp", w: 1400, h: 539, kind: "wide", alt: "The coral zone" },
    { src: "/work/shots/abyss-lost-signal-3.webp", w: 1400, h: 539, kind: "wide", alt: "Scanning a moon jelly" },
  ],
  "panic-delivery": [
    { src: "/work/shots/panic-delivery-1.webp", w: 1280, h: 720, kind: "wide", alt: "Title screen" },
    { src: "/work/shots/panic-delivery-2.webp", w: 1280, h: 720, kind: "wide", alt: "Level select" },
    { src: "/work/shots/panic-delivery-3.webp", w: 1280, h: 720, kind: "wide", alt: "The factory level" },
    { src: "/work/shots/panic-delivery-4.webp", w: 1280, h: 720, kind: "wide", alt: "Results after the last delivery" },
  ],
  "cell-serpent-arena": [
    { src: "/work/shots/cell-serpent-arena-1.webp", w: 1400, h: 539, kind: "wide", alt: "Start screen with serpent colours" },
    { src: "/work/shots/cell-serpent-arena-2.webp", w: 1400, h: 539, kind: "wide", alt: "Near the edge of the arena" },
    { src: "/work/shots/cell-serpent-arena-3.webp", w: 1400, h: 539, kind: "wide", alt: "Arena settings" },
  ],
  "space-survivor": [
    { src: "/work/shots/space-survivor-1.webp", w: 1400, h: 875, kind: "wide", alt: "Title screen" },
    { src: "/work/shots/space-survivor-2.webp", w: 1400, h: 539, kind: "wide", alt: "The six weapons" },
    { src: "/work/shots/space-survivor-3.webp", w: 1400, h: 539, kind: "wide", alt: "Choosing an upgrade" },
    { src: "/work/shots/space-survivor-4.webp", w: 1400, h: 539, kind: "wide", alt: "A fight in the first wave" },
  ],
  "seamolec-tour": [
    { src: "/work/shots/seamolec-tour-1.webp", w: 942, h: 462, kind: "wide", alt: "The SEAMOLEC building in Roblox" },
    { src: "/work/shots/seamolec-tour-2.webp", w: 1400, h: 768, kind: "wide", alt: "Opening menu of the tour" },
    { src: "/work/shots/seamolec-tour-3.webp", w: 1400, h: 768, kind: "wide", alt: "One of the rooms from above" },
  ],
  "edufun-obby": [
    { src: "/work/shots/edufun-obby-1.webp", w: 1400, h: 768, kind: "wide", alt: "Lava course from the start" },
    { src: "/work/shots/edufun-obby-2.webp", w: 1400, h: 768, kind: "wide", alt: "Towers along the course" },
    { src: "/work/shots/edufun-obby-3.webp", w: 1400, h: 768, kind: "wide", alt: "The course from above" },
  ],
  "nusantara-batik": [
    { src: "/work/shots/nusantara-batik-1.webp", w: 535, h: 769, kind: "watch", alt: "Kawung at the start of the day" },
    { src: "/work/shots/nusantara-batik-2.webp", w: 535, h: 769, kind: "watch", alt: "Kawung at a quarter of the goal" },
    { src: "/work/shots/nusantara-batik-3.webp", w: 535, h: 769, kind: "watch", alt: "Kawung at half of the goal" },
    { src: "/work/shots/nusantara-batik-4.webp", w: 535, h: 769, kind: "watch", alt: "Kawung when the goal is reached" },
  ],
  "tiny-reef": [
    { src: "/work/shots/tiny-reef-1.webp", w: 520, h: 520, kind: "watch", alt: "A quiet reef in the morning" },
    { src: "/work/shots/tiny-reef-2.webp", w: 520, h: 520, kind: "watch", alt: "The reef wakes up" },
    { src: "/work/shots/tiny-reef-3.webp", w: 520, h: 520, kind: "watch", alt: "A thriving reef" },
    { src: "/work/shots/tiny-reef-4.webp", w: 520, h: 520, kind: "watch", alt: "Step goal reached" },
  ],
  "pulseform": [
    { src: "/work/shots/pulseform-1.webp", w: 535, h: 769, kind: "watch", alt: "Horizon face" },
    { src: "/work/shots/pulseform-2.webp", w: 535, h: 769, kind: "watch", alt: "Stack face with big steps" },
    { src: "/work/shots/pulseform-3.webp", w: 535, h: 769, kind: "watch", alt: "Dial face, reflective look" },
    { src: "/work/shots/pulseform-4.webp", w: 535, h: 769, kind: "watch", alt: "Balanced face" },
  ],
  "racepilot": [
    { src: "/work/shots/racepilot-1.webp", w: 539, h: 769, kind: "watch", alt: "Gap to the target pace" },
    { src: "/work/shots/racepilot-2.webp", w: 539, h: 769, kind: "watch", alt: "Projected finish" },
    { src: "/work/shots/racepilot-3.webp", w: 539, h: 769, kind: "watch", alt: "Four-field grid" },
  ],
  "restora": [
    { src: "/work/shots/restora-1.webp", w: 900, h: 900, kind: "square", alt: "Nine recovery modules" },
    { src: "/work/shots/restora-2.webp", w: 900, h: 900, kind: "square", alt: "Guided breathing sessions" },
    { src: "/work/shots/restora-3.webp", w: 900, h: 900, kind: "square", alt: "What to know before a session" },
    { src: "/work/shots/restora-4.webp", w: 900, h: 900, kind: "square", alt: "Animated movement guide" },
  ],
  "watchcraft": [
    { src: "/work/shots/watchcraft-1.webp", w: 1400, h: 933, kind: "wide", alt: "Dashboard with a live simulator" },
  ],
  "fish-tank": [
    { src: "/work/shots/fish-tank-1.webp", w: 535, h: 769, kind: "watch", alt: "Coins earned from a run" },
    { src: "/work/shots/fish-tank-2.webp", w: 535, h: 769, kind: "watch", alt: "Fishdex" },
    { src: "/work/shots/fish-tank-3.webp", w: 535, h: 769, kind: "watch", alt: "Fish shop" },
    { src: "/work/shots/fish-tank-4.webp", w: 535, h: 769, kind: "watch", alt: "Dive mini game" },
  ],
  "pawtrail": [
    { src: "/work/shots/pawtrail-1.webp", w: 535, h: 769, kind: "watch", alt: "Coins earned from a run" },
    { src: "/work/shots/pawtrail-2.webp", w: 535, h: 769, kind: "watch", alt: "CatDex" },
    { src: "/work/shots/pawtrail-3.webp", w: 535, h: 769, kind: "watch", alt: "A cat's profile" },
    { src: "/work/shots/pawtrail-4.webp", w: 535, h: 769, kind: "watch", alt: "Building the room" },
  ],
  "abyssal-living-city": [
    { src: "/work/shots/abyssal-living-city-1.webp", w: 1000, h: 1000, kind: "square", alt: "Main street under the dome" },
    { src: "/work/shots/abyssal-living-city-2.webp", w: 1000, h: 1000, kind: "square", alt: "Inside the dome" },
    { src: "/work/shots/abyssal-living-city-3.webp", w: 1000, h: 1000, kind: "square", alt: "A diver outside the eco dome" },
    { src: "/work/shots/abyssal-living-city-4.webp", w: 1000, h: 1000, kind: "square", alt: "Clay pass of the whole city" },
  ],
  "giant-energy-reactor": [
    { src: "/work/shots/giant-energy-reactor-1.webp", w: 1000, h: 1000, kind: "square", alt: "Gears and core up close" },
    { src: "/work/shots/giant-energy-reactor-2.webp", w: 1000, h: 1000, kind: "square", alt: "The full reactor" },
  ],
  "golden-hour-canal-town": [
    { src: "/work/canal/quay.webp", w: 1920, h: 1080, kind: "wide", alt: "Cafes along the quay and a cyclist" },
    { src: "/work/canal/steps.webp", w: 1920, h: 1080, kind: "wide", alt: "Light rippling over the canal steps" },
    { src: "/work/canal/cafe.webp", w: 1920, h: 1080, kind: "wide", alt: "The cafe terrace under string lights" },
    { src: "/work/canal/canal.webp", w: 1920, h: 1080, kind: "wide", alt: "The canal at the waterline, with a boat under the bridge" },
    { src: "/work/canal/roofs.webp", w: 1920, h: 1080, kind: "wide", alt: "Clay roofs and chimneys above the square" },
    { src: "/work/canal/sun.webp", w: 1920, h: 1080, kind: "wide", alt: "The town against the low sun" },
  ],
  "four-seasons-village": [
    { src: "/work/shots/four-seasons-village-1.webp", w: 2560, h: 1440, kind: "wide", alt: "All four seasons from the air" },
    { src: "/work/shots/four-seasons-village-4.webp", w: 1344, h: 756, kind: "wide", alt: "Winter meets autumn along the south edge" },
    { src: "/work/shots/four-seasons-village-5.webp", w: 1344, h: 756, kind: "wide", alt: "Summer and spring from the north" },
    { src: "/work/shots/four-seasons-village-3.webp", w: 2000, h: 1125, kind: "wide", alt: "The parts the script puts together" },
  ],
  "tropico": [
    { src: "/work/shots/tropico-1.webp", w: 960, h: 960, kind: "square", alt: "Blockout of the island" },
    { src: "/work/shots/tropico-2.webp", w: 1000, h: 1000, kind: "square", alt: "The full diorama" },
  ],
  "tropical-island-civilization": [
    { src: "/work/shots/tropical-island-civilization-1.webp", w: 1000, h: 1000, kind: "square", alt: "The harbour" },
    { src: "/work/shots/tropical-island-civilization-2.webp", w: 1000, h: 1000, kind: "square", alt: "Rooftops in town" },
  ],
  "kamar-kerjaku": [
    { src: "/work/shots/kamar-kerjaku-1.webp", w: 1300, h: 731, kind: "wide", alt: "The desk" },
    { src: "/work/shots/kamar-kerjaku-2.webp", w: 1300, h: 731, kind: "wide", alt: "The shelf" },
    { src: "/work/shots/kamar-kerjaku-3.webp", w: 1300, h: 731, kind: "wide", alt: "The room from above" },
    { src: "/work/shots/kamar-kerjaku-4.webp", w: 1300, h: 731, kind: "wide", alt: "The window side" },
  ],
  "workspace-room": [
    { src: "/work/shots/workspace-room-1.webp", w: 1300, h: 975, kind: "wide", alt: "The desk up close" },
    { src: "/work/shots/workspace-room-2.webp", w: 1300, h: 975, kind: "wide", alt: "Clay pass" },
  ],
  "paradise-after-dark": [
    { src: "/work/shots/paradise-after-dark-1.webp", w: 1300, h: 731, kind: "wide", alt: "EEVEE test render" },
  ],
  "neon-ritual": [
    { src: "/work/shots/neon-ritual-1.webp", w: 720, h: 1280, kind: "tall", alt: "The corridor" },
    { src: "/work/shots/neon-ritual-2.webp", w: 720, h: 1280, kind: "tall", alt: "The stage in full" },
    { src: "/work/shots/neon-ritual-3.webp", w: 720, h: 1280, kind: "tall", alt: "The chrome ribbon" },
    { src: "/work/shots/neon-ritual-4.webp", w: 720, h: 1280, kind: "tall", alt: "End frame" },
  ],
};

export const shotsOf = (p: Project) => SHOTS[p.slug] ?? [];

/** Pages of a live site at 4:3, shown in turn on the carousel of the home page. The first one is the front page. */
export type Slide = { src: string; name: string };

const slides = (slug: string, names: string[]): Slide[] => names.map((name, i) => ({ src: `/work/slides/${slug}-${i + 1}.webp`, name }));

const SLIDES: Record<string, Slide[]> = {
  samsaragroup: slides("samsaragroup", ["Home", "Brands", "Svarga", "Acasa", "Outpace"]),
  melodialam: slides("melodialam", ["Home", "Live sessions", "Stories", "Interviews", "Discover"]),
  "evolve-tcg": slides("evolve-tcg", ["Home", "Walk the floor", "Floor plan", "Events", "Event page"]),
  "warna-kasih-abadi": [
    { src: "/work/warna-kasih-abadi.webp", name: "Home" },
    { src: "/work/shots/warna-kasih-abadi-1.webp", name: "Colour catalogue" },
  ],
};

export const slidesOf = (p: Project): Slide[] => SLIDES[p.slug] ?? [{ src: p.cover, name: "" }];
