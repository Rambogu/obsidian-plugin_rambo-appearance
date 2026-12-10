const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const manifest = require("../manifest.json");
const release = path.join(__dirname, "../dist/community", manifest.version);
const bundle = fs.readFileSync(path.join(release, "main.js"), "utf8");

function makeDocument() {
  return { body: { dataset: {} } };
}

function makePlugin(data, isDesktopApp = true) {
  const main = makeDocument();
  const reopened = makeDocument();
  const events = new Map();
  const saved = [];
  const options = new Map();
  const dropdown = {
    addOption(id, label) { options.set(id, label); return this; },
    setValue(value) { this.value = value; return this; },
    onChange(handler) { this.change = handler; return this; },
  };
  const workspace = {
    containerEl: { ownerDocument: main },
    on(event, handler) { events.set(event, handler); },
    onLayoutReady(handler) { handler(); },
    iterateAllLeaves(handler) { handler({ view: { containerEl: { ownerDocument: reopened } } }); },
  };
  const obsidian = {
    Platform: { isDesktopApp },
    Plugin: class {
      app = { workspace };
      manifest = manifest;
      loadData = async () => data;
      saveData = async (next) => saved.push(next.preset);
      registerEvent() {}
      addSettingTab(tab) { this.tab = tab; }
    },
    PluginSettingTab: class { containerEl = { empty() {} }; },
    Setting: class {
      setName() { return this; }
      setDesc() { return this; }
      addDropdown(callback) { callback(dropdown); return this; }
    },
    Notice: class {},
  };
  const module = { exports: {} };
  const requireObsidian = (id) => {
    assert.equal(id, "obsidian");
    return obsidian;
  };
  vm.runInNewContext(bundle, { module, exports: module.exports, require: requireObsidian, console });
  const plugin = new module.exports.default();
  return { plugin, main, reopened, events, saved, options, dropdown };
}

const activePreset = (doc) => doc.body.dataset.ramboAppearance;

test("defaults to Soft Paper and removes its styles when following the theme or unloading", async () => {
  const { plugin, main, reopened, events, saved, options, dropdown } = makePlugin(null);
  await plugin.onload();
  plugin.tab.display();
  assert.equal(options.get("rambo-soft-paper"), "Rambo Soft Paper");
  assert.equal(options.get("follow-theme"), "跟随当前主题");
  assert.equal(dropdown.value, "rambo-soft-paper");
  assert.equal(activePreset(main), "rambo-soft-paper");
  assert.equal(activePreset(reopened), "rambo-soft-paper");

  const popout = makeDocument();
  events.get("window-open")(null, { document: popout });
  assert.equal(activePreset(popout), "rambo-soft-paper");
  const following = dropdown.change("follow-theme");
  assert.ok([main, reopened, popout].every((doc) => activePreset(doc) === undefined));
  const softPaper = dropdown.change("rambo-soft-paper");
  assert.ok([main, reopened, popout].every((doc) => activePreset(doc) === "rambo-soft-paper"));
  await Promise.all([following, softPaper]);
  assert.deepEqual(saved, ["follow-theme", "rambo-soft-paper"]);
  events.get("window-close")(null, { document: popout });
  assert.equal(activePreset(popout), undefined);
  plugin.onunload();
  assert.ok([main, reopened].every((doc) => activePreset(doc) === undefined));
});

test("retains a saved follow-theme choice and safely falls back for an unavailable preset", async () => {
  const following = makePlugin({ preset: "follow-theme" });
  await following.plugin.onload();
  following.plugin.tab.display();
  assert.equal(following.dropdown.value, "follow-theme");
  assert.equal(activePreset(following.main), undefined);

  const unknown = makePlugin({ preset: "missing" });
  await unknown.plugin.onload();
  assert.equal(activePreset(unknown.main), "rambo-soft-paper");
});

test("switches glass through settings in every desktop window and restores the saved choice", async () => {
  const { plugin, main, reopened, events, saved, options, dropdown } = makePlugin({ preset: "rambo-soft-paper" });
  await plugin.onload();
  plugin.tab.display();
  assert.equal(options.get("liquid-glass-clear"), "液态玻璃 · 清透");
  assert.equal(options.get("liquid-glass-tinted"), "液态玻璃 · 雾色");

  const clearing = dropdown.change("liquid-glass-clear");
  const popout = makeDocument();
  events.get("window-open")(null, { document: popout });
  assert.ok([main, reopened, popout].every((doc) => activePreset(doc) === "liquid-glass-clear"));
  const tinting = dropdown.change("liquid-glass-tinted");
  assert.ok([main, reopened, popout].every((doc) => activePreset(doc) === "liquid-glass-tinted"));
  await Promise.all([clearing, tinting]);
  assert.deepEqual(saved, ["liquid-glass-clear", "liquid-glass-tinted"]);
  events.get("window-close")(null, { document: popout });
  assert.equal(activePreset(popout), undefined);
  plugin.onunload();
  assert.ok([main, reopened].every((doc) => activePreset(doc) === undefined));

  const nextLaunch = makePlugin({ preset: saved.at(-1) });
  await nextLaunch.plugin.onload();
  nextLaunch.plugin.tab.display();
  assert.equal(nextLaunch.dropdown.value, "liquid-glass-tinted");
  assert.equal(activePreset(nextLaunch.main), "liquid-glass-tinted");
  await nextLaunch.dropdown.change("follow-theme");
  assert.equal(activePreset(nextLaunch.main), undefined);
  assert.equal(activePreset(nextLaunch.reopened), undefined);
});

test("restores clear glass on mobile, switches to tinted and releases the phone document", async () => {
  const { plugin, main, reopened, events, saved, dropdown } = makePlugin({ preset: "liquid-glass-clear" }, false);
  await plugin.onload();
  plugin.tab.display();
  assert.equal(dropdown.value, "liquid-glass-clear");
  assert.equal(activePreset(main), "liquid-glass-clear");
  assert.equal(activePreset(reopened), undefined);
  assert.equal(events.size, 0);
  await dropdown.change("liquid-glass-tinted");
  assert.equal(activePreset(main), "liquid-glass-tinted");
  assert.deepEqual(saved, ["liquid-glass-tinted"]);
  plugin.onunload();
  assert.equal(activePreset(main), undefined);
});

test("ships the glass materials and offline Soft Paper fonts in the community release", () => {
  const assets = fs.readdirSync(release).sort();
  assert.deepEqual(assets, ["main.js", "manifest.json", "styles.css"]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(release, "manifest.json"), "utf8")), manifest);
  const styles = fs.readFileSync(path.join(release, "styles.css"), "utf8");
  assert.match(styles, /\[data-rambo-appearance="?liquid-glass-clear"?\]/);
  assert.match(styles, /\[data-rambo-appearance="?liquid-glass-tinted"?\]/);
  assert.match(styles, /\bbackdrop-filter\s*:/);
  assert.match(styles, /body:where\(\[data-rambo-appearance="?rambo-soft-paper"?\]\)/);
  assert.match(styles, /#1a7da4/);
  const sources = [...styles.matchAll(/url\("data:font\/woff2;base64,([A-Za-z0-9+/=]+)"\)/g)];
  assert.equal(sources.length, 4);
  assert.equal([...styles.matchAll(/\burl\(/g)].length, sources.length);
  for (const [, base64] of sources) {
    assert.equal(Buffer.from(base64, "base64").subarray(0, 4).toString(), "wOF2");
  }
});
