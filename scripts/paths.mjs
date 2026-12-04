import { readFile } from "node:fs/promises";

export const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
export const pluginDirectory = `dist/community/${manifest.version}`;
export const releaseFiles = ["main.js", "styles.css", "manifest.json"];
