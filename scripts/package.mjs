import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { packageMacInstaller } from "./package-macos.mjs";
import { manifest, pluginDirectory, releaseFiles } from "./paths.mjs";

const archive = resolve(`dist/${manifest.id}-${manifest.version}.zip`);
const staging = await mkdtemp(resolve("dist/.package-"));
const payload = join(staging, manifest.id);
const temporaryArchive = join(staging, "release.zip");
try {
  await mkdir(payload);
  await Promise.all(releaseFiles.map((file) =>
    copyFile(join(pluginDirectory, file), join(payload, file)),
  ));
  execFileSync("zip", ["-X", "-qr", temporaryArchive, manifest.id], { cwd: staging });
  await rename(temporaryArchive, archive);
} finally {
  await rm(staging, { recursive: true, force: true });
}
console.log(`Packaged ${archive}`);
if (process.platform === "darwin") await packageMacInstaller();
