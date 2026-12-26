import { COUNTS, CRAFT, projectPath } from "./projects";

/*
  Everything on /cv comes from this file, and the PDF is printed from that page.
  After a change here, run `pnpm cv:pdf` while the site is running to refresh the download.
*/

type Entry = {
  title: string;
  /** Employer, school or kind of project. */
  place?: string;
  role?: string;
  when?: string;
  points?: string[];
  links?: { label: string; href: string }[];
};

export const CV = {
  headline: "Digital Multimedia Technology student, web and interactive media developer",
  location: "Bogor, Indonesia",
  profile:
    "Seventh-semester Digital Multimedia Technology student at Politeknik Negeri Jakarta with project-based experience in interactive media, Roblox development, UI/UX, web platforms and wearable apps. I use AI tools for research, debugging and documentation, and check the results by hand.",
};

export const EXPERIENCE: Entry[] = [
  {
    title: "Web developer",
    place: "Samsara Group and INFIA Pariwara",
    role: "Three-month industry placement",
    when: "2026",
    points: [
      "Built a company profile website that presents five hospitality brands from one codebase.",
      "Built an editorial music media platform with stories, live sessions, interviews and demo submissions.",
      "Set up Sanity so editors can update content, and deployed to production.",
    ],
    links: [
      { label: "Samsara Group", href: projectPath("samsaragroup") },
      { label: "Melodi Alam", href: projectPath("melodialam") },
    ],
  },
  {
    title: "Semester multimedia projects",
    place: "Politeknik Negeri Jakarta",
    role: "Contributor and team coordinator",
    when: "2023 - Present",
    points: [
      "Worked in teams on websites, 2D and 3D games, Unity educational games, and IoT simulations with Arduino and ESP32.",
      "Moved between concept, design, development, testing, documentation and presentation.",
    ],
  },
];

export const SELECTED: Entry[] = [
  {
    title: "SEAMOLEC Virtual Tour",
    place: "Lecturer-supervised academic project",
    role: "Interactive media developer, Roblox scripter",
    when: "2026 - Present",
    points: [
      "Built a 3D tour of the SEAMOLEC building in Roblox, with a guide character, dialogue, a minimap and teleports.",
      "Documented and tested each feature and interaction flow.",
    ],
    links: [{ label: "SEAMOLEC Virtual Tour", href: projectPath("seamolec-tour") }],
  },
  {
    title: "Portfolio website",
    place: "Personal project",
    when: "2026",
    points: ["Built with Next.js and Three.js, with two 3D towns live in the browser."],
  },
  {
    title: "3D worlds in Blender",
    place: "Personal project",
    when: "2026",
    points: [`Made ${COUNTS["3d"]} scenes, including Four Seasons Village and Golden Hour Canal Town, both built with Python scripts.`],
    links: [
      { label: "Four Seasons Village", href: "/village" },
      { label: "Golden Hour Canal Town", href: "/canal-town" },
    ],
  },
  {
    title: "Garmin Connect IQ apps",
    place: "Personal project",
    when: "2026",
    points: [`Designed and built ${COUNTS.watch} watch faces, apps and tools for Garmin watches.`],
    links: [{ label: "Watch faces", href: CRAFT.watch.path }],
  },
  {
    title: "Track.Studio",
    place: "Personal project",
    when: "2026",
    points: ["Built a running dashboard prototype for pace, training load and recovery."],
    links: [{ label: "Track.Studio", href: projectPath("track-studio") }],
  },
  {
    title: "Edufun Obby",
    place: "Academic project",
    role: "Game developer, level designer",
    when: "2025",
    points: ["Designed and scripted a Roblox obstacle course for learning."],
    links: [{ label: "Edufun Obby", href: projectPath("edufun-obby") }],
  },
  {
    title: "University website as an Android app",
    place: "Academic project",
    role: "Android developer",
    when: "2025",
    points: ["Turned a university website into an Android app with its own navigation."],
  },
];

export const EDUCATION: Entry[] = [
  {
    title: "Politeknik Negeri Jakarta",
    place: "Depok, Indonesia",
    role: "Applied Bachelor (D4), Teknik Multimedia Digital",
    when: "Sep 2023 - Present",
    points: [
      "Coursework: interactive multimedia, UI/UX design, 3D modeling and animation, game development, web and mobile programming, databases, embedded systems and IoT.",
    ],
  },
  {
    title: "SMA Regina Pacis Bogor",
    place: "Bogor, Indonesia",
    role: "Senior high school",
    when: "2020 - 2023",
  },
];

export const TRAINING: Entry[] = [
  { title: "Getting Started with Generative AI", place: "IBM", when: "Jul 2026" },
  { title: "AI Learning Modules for Youth, 12 hours", place: "ASEAN Foundation", when: "Jul 2026" },
  { title: "Intermediate Multimedia Designer, 24 hours", place: "Digital Talent Scholarship, BPSDMP Jakarta", when: "Jul 2025" },
];

export const SKILLS: { name: string; items: string[] }[] = [
  { name: "Web and apps", items: ["TypeScript", "React", "Next.js", "Three.js", "Tailwind CSS", "Sanity", "Java", "Kotlin", "Android Studio"] },
  { name: "Games and interactive", items: ["Roblox Studio", "Lua", "Unity", "Level design"] },
  { name: "Wearables", items: ["Garmin Connect IQ", "Monkey C", "Pixel art"] },
  { name: "Design and 3D", items: ["Figma", "Blender", "Autodesk Maya", "Photoshop", "Illustrator", "Canva", "CapCut"] },
  { name: "Workflow", items: ["Git and GitHub", "Functional testing", "Documentation", "Arduino", "ESP32", "Wokwi"] },
];

export const LANGUAGES = ["Indonesian, native", "English, intermediate"];
export const INTERESTS = ["Running and endurance sports", "Drums, cajon and keyboard", "Sports technology"];
