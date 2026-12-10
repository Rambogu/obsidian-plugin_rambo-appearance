import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build, transform } from "esbuild";
import { manifest, pluginDirectory } from "./paths.mjs";

const fontFamilies = [
  { name: "RSP Nunito Sans", file: "nunito-sans", license: "nunitosans-OFL.txt", weight: "200 1000" },
  { name: "RSP Fraunces", file: "fraunces", license: "fraunces-OFL.txt", weight: "100 900" },
];
const fontStyles = await Promise.all(fontFamilies.map(async ({ name, file, license, weight }) => {
  const notice = await readFile(join("fonts", license), "utf8");
  const faces = await Promise.all(["normal", "italic"].map(async (style) => {
    const suffix = style === "italic" ? "-italic" : "";
    const font = await readFile(join("fonts", `${file}${suffix}.woff2`));
    return `@font-face {
  font-family: "${name}";
  src: url("data:font/woff2;base64,${font.toString("base64")}") format("woff2");
  font-style: ${style};
  font-weight: ${weight};
  font-display: swap;
}`;
  }));
  return [`/*!\n${notice.trimEnd()}\n*/`, ...faces].join("\n\n");
}));

const [softPaper, liquidGlass, license] = await Promise.all([
  readFile("src/presets/rambo-soft-paper/styles.css", "utf8"),
  readFile("src/presets/liquid-glass/styles.css", "utf8"),
  readFile("LICENSE", "utf8"),
]);
const licenseNotice = `/*!\n${license.trimEnd()}\n*/`;
const [script, styles] = await Promise.all([
  build({
    entryPoints: ["src/main.ts"],
    write: false,
    bundle: true,
    external: ["obsidian"],
    format: "cjs",
    platform: "browser",
    target: "safari15",
    banner: { js: licenseNotice },
  }),
  transform([softPaper, liquidGlass].join("\n"), {
    loader: "css",
    target: "safari15",
    supported: { nesting: false },
  }),
]);

await mkdir(pluginDirectory, { recursive: true });
await Promise.all([
  writeFile(join(pluginDirectory, "main.js"), script.outputFiles[0].contents),
  writeFile(join(pluginDirectory, "styles.css"), [licenseNotice, ...fontStyles, styles.code].join("\n\n")),
]);
await copyFile("manifest.json", join(pluginDirectory, "manifest.json"));
console.log(`Built ${manifest.name} ${manifest.version} in ${pluginDirectory}`);
