import { liquidGlassClear, liquidGlassTinted } from "./liquid-glass";
import { ramboSoftPaper } from "./rambo-soft-paper";

export const presets = [ramboSoftPaper, liquidGlassClear, liquidGlassTinted] as const;
export const followTheme = "follow-theme";
export const defaultPreset = ramboSoftPaper.id;

export type PresetId = typeof followTheme | (typeof presets)[number]["id"];

export function readPreset(data: unknown): PresetId {
  if (data && typeof data === "object" && "preset" in data) {
    if (data.preset === followTheme) return followTheme;
    return presets.find(({ id }) => id === data.preset)?.id ?? defaultPreset;
  }
  return defaultPreset;
}
