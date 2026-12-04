import { Notice, Platform, Plugin, PluginSettingTab, Setting } from "obsidian";
import { defaultPreset, followTheme, presets, readPreset, type PresetId } from "./presets";

export default class RamboAppearance extends Plugin {
  preset: PresetId = defaultPreset;
  private readonly windows = new Set<Document>();
  private saveQueue = Promise.resolve();
  private unloaded = false;

  async onload(): Promise<void> {
    const data: unknown = await this.loadData();
    if (this.unloaded) return;

    this.preset = readPreset(data);
    const { workspace } = this.app;
    this.addWindow(workspace.containerEl.ownerDocument);
    if (Platform.isDesktopApp) {
      this.registerEvent(workspace.on("window-open", (_view, win) => this.addWindow(win.document)));
      this.registerEvent(workspace.on("window-close", (_view, win) => this.removeWindow(win.document)));
      workspace.onLayoutReady(() => {
        if (this.unloaded) return;
        workspace.iterateAllLeaves(({ view }) => this.addWindow(view.containerEl.ownerDocument));
      });
    }
    this.addSettingTab(new AppearanceSettings(this));
  }

  onunload(): void {
    this.unloaded = true;
    for (const doc of this.windows) this.removeWindow(doc);
  }

  selectPreset(value: string): Promise<void> {
    const preset = readPreset({ preset: value });
    this.preset = preset;
    for (const doc of this.windows) this.renderWindow(doc);

    // Save in selection order, even when changes come faster than disk writes.
    this.saveQueue = this.saveQueue
      .then(() => this.saveData({ preset }))
      .catch((error: unknown) => {
        console.error("Rambo Appearance: could not save the appearance preset", error);
        new Notice("Rambo Appearance：预设未能保存。请重新选择一次。");
      });
    return this.saveQueue;
  }

  private addWindow(doc: Document): void {
    if (this.windows.has(doc)) return;
    this.windows.add(doc);
    this.renderWindow(doc);
  }

  private removeWindow(doc: Document): void {
    delete doc.body.dataset.ramboAppearance;
    this.windows.delete(doc);
  }

  private renderWindow(doc: Document): void {
    if (this.preset === followTheme) {
      delete doc.body.dataset.ramboAppearance;
    } else {
      doc.body.dataset.ramboAppearance = this.preset;
    }
  }
}

class AppearanceSettings extends PluginSettingTab {
  constructor(private readonly plugin: RamboAppearance) {
    super(plugin.app, plugin);
  }

  display(): void {
    this.containerEl.empty();
    new Setting(this.containerEl)
      .setName("外观预设")
      .setDesc("选择后即时生效。跟随当前主题可恢复原有外观。")
      .addDropdown((dropdown) => {
        for (const { id, label } of presets) dropdown.addOption(id, label);
        dropdown.addOption(followTheme, "跟随当前主题");
        dropdown.setValue(this.plugin.preset).onChange((value) => this.plugin.selectPreset(value));
      });
  }
}
