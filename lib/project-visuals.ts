import type { BitmapIconName } from "@/components/ascii/BitmapIcon";

type Visual = {
  icon: BitmapIconName;
  /** Short medium label printed on cards, e.g. "WATCH FACE". */
  medium: string;
  /** Cover crop focal point, 0..1. */
  focusX: number;
  focusY: number;
};

const VISUALS: Record<string, Visual> = {
  "batik-watchface": { icon: "watch", medium: "Watch Face", focusX: 0.5, focusY: 0.5 },
  "fish-tank-app": { icon: "watch", medium: "Watch App", focusX: 0.5, focusY: 0.5 },
  "goals-watchface": { icon: "watch", medium: "Watch Face", focusX: 0.5, focusY: 0.5 },
  pawtrail: { icon: "watch", medium: "Watch App", focusX: 0.5, focusY: 0.5 },
  racepilot: { icon: "watch", medium: "Watch App", focusX: 0.5, focusY: 0.5 },
  restora: { icon: "watch", medium: "Watch App", focusX: 0.5, focusY: 0.5 },
  "samsara-group-website": { icon: "web", medium: "Website", focusX: 0.5, focusY: 0.5 },
  "melodi-alam": { icon: "web", medium: "Web Platform", focusX: 0.5, focusY: 0.5 },
  "seamolec-virtual-room-tour": { icon: "game", medium: "Roblox", focusX: 0.5, focusY: 0.5 },
  "edufun-obby": { icon: "game", medium: "Roblox", focusX: 0.5, focusY: 0.5 },
  "trackstudio-tracklabid": { icon: "web", medium: "Web Prototype", focusX: 0, focusY: 0.5 },
  "university-website-redesign-android-app": {
    icon: "phone",
    medium: "Android",
    focusX: 0,
    focusY: 0.5,
  },
  "runcard-studio": { icon: "run", medium: "Web Tool", focusX: 0, focusY: 0.5 },
  "iot-simulation-arduino-esp32": { icon: "chip", medium: "IoT", focusX: 0.15, focusY: 0.5 },
};

const FALLBACK: Visual = { icon: "web", medium: "Project", focusX: 0.5, focusY: 0.5 };

export function projectVisual(slug: string): Visual {
  return VISUALS[slug] ?? FALLBACK;
}
