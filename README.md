# Rambo Appearance

Choose warm paper typography for your notes, or give your sidebars and navigation an Apple Liquid Glass look. All presets work offline on desktop and mobile. Each vault remembers its choice.

- **液态玻璃 · 清透** 更容易透出背景颜色，适合喜欢轻盈侧栏和工具栏的人。
- **液态玻璃 · 雾色** 底色更浓，按钮和文件名从背景中更容易辨认。
- **Rambo Soft Paper** 使用暖纸色、青蓝色和配套字体，为阅读模式和实时预览提供统一排版。

两款玻璃预设用 Obsidian 窗口内的模糊、轮廓与高光来模拟 macOS 和 iPhone 的液态玻璃。玻璃主要出现在导航和操作区域，正文保持清楚。Apple 原生材质随环境变化的折射在这里是近似效果。[Apple 材质设计指南](https://developer.apple.com/design/human-interface-guidelines/materials)

## Install and use

Requires Obsidian 1.12.7 or newer. Search for **Rambo Appearance** in **Settings → Community plugins → Browse**, then select **Install** and **Enable**. To update, choose **Check for updates** in **Community plugins**, then select **Update** next to **Rambo Appearance**.

**从旧版升级**　在 Mac 或 iPhone 打开 Obsidian 的 **设置 → 第三方插件 → 检查更新**，在已安装插件中找到 **Rambo Appearance** 并点 **更新**。随后进入 **设置 → Rambo Appearance → 外观预设**，选择 **液态玻璃 · 清透** 或 **液态玻璃 · 雾色**，关闭设置即可查看。升级会保留之前的选择。[Obsidian 社区插件更新指南](https://help.obsidian.md/community-plugins)

For manual installation, place `main.js`, `manifest.json`, and `styles.css` from a single release in `.obsidian/plugins/rambo-appearance/` inside your vault. If you use a custom configuration folder, use its `plugins` folder. Reopen the vault and enable the plugin in Community plugins. To update a manual installation, replace those three files in the same folder and keep `data.json`.

The first time you enable the plugin, it applies **Rambo Soft Paper**. Open **Settings → Rambo Appearance → 外观预设** to switch. Choose **跟随当前主题** (Follow current theme) or disable the plugin to return to your regular appearance. If you already use a separate Soft Paper CSS snippet, turn that snippet off to preview the plugin's styling by itself.

## Fonts and privacy

Nunito Sans and Fraunces are included in `styles.css` as compressed WOFF2 fonts, with regular and italic styles. Chinese characters and punctuation outside the bundled fonts use system fallbacks such as PingFang SC on Apple devices. The plugin makes no network requests and saves only the preset choice in the vault's plugin settings.

Both fonts are distributed under the SIL Open Font License 1.1. The full notices are included in the [Nunito Sans license](fonts/nunitosans-OFL.txt), [Fraunces license](fonts/fraunces-OFL.txt), and distributed stylesheet. The fonts are by the [Nunito Sans Project Authors](https://github.com/google/fonts/tree/main/ofl/nunitosans) and the [Fraunces Project Authors](https://github.com/google/fonts/tree/main/ofl/fraunces).

Rambo Appearance is written by Rambo-Gu and released under the [MIT License](LICENSE).

## Build

Run `npm ci`, followed by `npm run build` or `npm test`. The three release files are generated in `dist/community/<version>/`. See the [release notes](CHANGELOG.md) and [build and packaging details](docs/design.md).
