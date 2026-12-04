# Rambo Appearance 设计规范

## 外观与预设

首次启用时应用 Rambo Soft Paper。插件把所选预设保存在当前 Vault 的 `data.json` 中。切到「跟随当前主题」或停用时，插件移除它应用的样式，让 Obsidian 恢复使用原有外观。

预设定义放在 `src/presets/`。在 `src/presets/index.ts` 登记预设 ID 和显示名称后，设置页会自动列出。Obsidian 加载安装目录的 `styles.css`。每套预设的选择器用 `body` 上的 `data-rambo-appearance` 限定生效范围，切换或停用时由插件更新或移除该标记。

## 社区发布

1. 同步 `manifest.json`、`package.json` 和锁文件的版本号。
2. 运行 `npm ci` 和 `npm test`。从 `dist/community/<版本>/` 取出 `manifest.json`、`main.js`、`styles.css`。
3. 在 GitHub Release 使用与 `manifest.json` 的版本完全相同的标签，例如 `0.2.0`。将三个文件分别添加为附件。默认分支根目录保留 `manifest.json`、`README.md`、`LICENSE` 和可重建发布文件的源码。

构建从 `fonts/` 的四个 WOFF2 文件生成字体规则，并把两份完整的 OFL 许可写入 `styles.css`。WOFF2 由旧版的全量 Nunito Sans 与 Fraunces 正体、斜体转换，保留字形覆盖与可变字体轴。源码发布中保留 WOFF2 和对应的许可文件，构建依赖 Node 和锁文件中的三个开发依赖。生成 ZIP 或 macOS 安装器时所需的命令另见下节。

## 本地 ZIP 与 macOS 安装器

- `npm run package` 从社区文件生成手动安装 ZIP（需 `zip`），在 macOS 上还会调用 Xcode 命令行工具生成本地双击安装器。ZIP 位于 `dist/`，macOS 安装器位于 `update/v版本号/`，现有用户可以继续手动安装。
- 安装目标始终取自 Obsidian 当前活动的 Vault。安装器通过正在运行的 Obsidian 自带 CLI 读取该库路径及实际配置目录。多库同时打开时，用户先切到目标窗口。确认前显示库名和完整路径，确认后再次核对活动 Vault。查询失败、无活动库或目标发生变化时结束安装并提示。
- 目标是该 Vault 配置目录下的 `plugins/rambo-appearance/`，支持 Obsidian 自定义配置目录。安装器更新三个发布文件，保留 `data.json` 和同目录中的其他文件。从旧版升级后，字体从 `styles.css` 加载。首次启用由用户在第三方插件设置中完成。
- 更新前校验插件 ID 和版本。相同文件可重复运行，同一版本也可以修复缺失或损坏的文件。旧安装器遇到已安装的新版时会提示。写入前在目标磁盘准备好文件，安装失败时撤回本次已完成的替换。
- 安装器需要在 Obsidian「设置 → 关于 → 高级」开启 CLI（命令行界面）。打开目标库后运行安装器，在确认框中核对路径。它使用本机临时签名，面向本地测试与安装。 [Obsidian CLI 官方文档](https://help.obsidian.md/cli)
