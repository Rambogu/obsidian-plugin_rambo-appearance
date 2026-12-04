# Rambo Appearance

Switch between your current theme and **Rambo Soft Paper**, a warm paper preset with teal accents and custom typography for Reading view and Live Preview. Each vault remembers its choice. The preset works offline on desktop and mobile.

在当前主题和 **Rambo Soft Paper** 之间切换。暖纸色、青蓝色和配套的笔记排版适用于阅读模式和实时预览。每个笔记库独立记住所选预设。

## Install and use

Requires Obsidian 1.12.7 or newer. Once listed, search for **Rambo Appearance** in **Settings → Community plugins → Browse**, then select **Install** and **Enable**. Updates appear in the same Community plugins settings.

For manual installation, place `main.js`, `manifest.json`, and `styles.css` from a single release in `.obsidian/plugins/rambo-appearance/` inside your vault. If you use a custom configuration folder, use its `plugins` folder. Reopen the vault and enable the plugin in Community plugins. To update a manual installation, replace those three files in the same folder and keep `data.json`.

The first time you enable the plugin, it applies **Rambo Soft Paper**. Open **Settings → Rambo Appearance → 外观预设** to switch. Choose **跟随当前主题** (Follow current theme) or disable the plugin to return to your regular appearance. If you already use a separate Soft Paper CSS snippet, turn that snippet off to preview the plugin's styling by itself.

## Fonts and privacy

Nunito Sans and Fraunces are included in `styles.css` as compressed WOFF2 fonts, with regular and italic styles. Chinese characters and punctuation outside the bundled fonts use system fallbacks such as PingFang SC on Apple devices. The plugin makes no network requests and saves only the preset choice in the vault's plugin settings.

Both fonts are distributed under the SIL Open Font License 1.1. The full notices are included in the [Nunito Sans license](fonts/nunitosans-OFL.txt), [Fraunces license](fonts/fraunces-OFL.txt), and distributed stylesheet. The fonts are by the [Nunito Sans Project Authors](https://github.com/google/fonts/tree/main/ofl/nunitosans) and the [Fraunces Project Authors](https://github.com/google/fonts/tree/main/ofl/fraunces).

Rambo Appearance is written by Rambo-Gu and released under the [MIT License](LICENSE).

## Build

Run `npm ci`, followed by `npm run build` or `npm test`. The three release files are generated in `dist/community/<version>/`. See the [release notes](CHANGELOG.md) and [build and packaging details](docs/design.md).
