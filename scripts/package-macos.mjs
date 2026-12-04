import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { manifest, pluginDirectory, releaseFiles } from "./paths.mjs";

const run = promisify(execFile);

export async function packageMacInstaller() {
  const { id, version } = manifest;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Expected a numeric plugin version (major.minor.patch).");
  const name = `安装或更新 Rambo Appearance v${version}.app`;
  const update = resolve("update");
  const release = join(update, `v${version}`);
  await mkdir(release, { recursive: true });
  const staging = await mkdtemp(join(update, ".package-"));
  const bundle = join(staging, name);
  const contents = join(bundle, "Contents");
  const executable = "RamboAppearanceInstaller";
  const binary = join(contents, "MacOS", executable);
  const payload = join(contents, "Resources", id);
  const current = join(release, name);
  const previous = join(staging, "previous.app");
  let preserveStaging = false;

  try {
    await mkdir(join(contents, "MacOS"), { recursive: true });
    await mkdir(payload, { recursive: true });
    await Promise.all(releaseFiles.map((file) =>
      copyFile(join(pluginDirectory, file), join(payload, file)),
    ));
    await writeFile(join(contents, "Info.plist"), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleExecutable</key><string>${executable}</string>
  <key>CFBundleIdentifier</key><string>io.rambogu.rambo-appearance.installer</string>
  <key>CFBundleName</key><string>Rambo Appearance 安装器</string>
  <key>CFBundleShortVersionString</key><string>${version}</string>
  <key>CFBundleVersion</key><string>${version}</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict></plist>
`);

    const sources = ["ActiveVault.swift", "VaultInstaller.swift", "main.swift"]
      .map((file) => resolve("scripts", "macos-installer", file));
    const architectures = ["arm64", "x86_64"];
    for (const arch of architectures) {
      await run("xcrun", ["swiftc", "-O", "-target", `${arch}-apple-macosx12.0`,
        "-module-cache-path", join(staging, `swift-cache-${arch}`), ...sources, "-o", join(staging, arch)]);
    }
    await run("xcrun", ["lipo", "-create", ...architectures.map((arch) => join(staging, arch)), "-output", binary]);
    await run("/usr/bin/codesign", ["--force", "--sign", "-", bundle]);
    await run("/usr/bin/codesign", ["--verify", "--strict", bundle]);

    let hadPrevious = true;
    try {
      await rename(current, previous);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      hadPrevious = false;
    }
    try {
      await rename(bundle, current);
    } catch (error) {
      if (hadPrevious) {
        try {
          await rename(previous, current);
        } catch {
          preserveStaging = true;
          throw new Error(`Previous installer kept at ${previous}`, { cause: error });
        }
      }
      throw error;
    }
    console.log(`macOS installer ${current}`);
  } finally {
    if (!preserveStaging) await rm(staging, { recursive: true, force: true });
  }
}
