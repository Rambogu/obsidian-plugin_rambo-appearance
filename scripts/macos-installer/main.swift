import AppKit

final class InstallerApp: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        DispatchQueue.main.async { self.runInstaller() }
    }

    private func runInstaller() {
        defer { NSApp.terminate(nil) }

        do {
            guard let resources = Bundle.main.resourceURL else { throw VaultInstaller.Failure("找不到安装包内容。") }
            let source = resources.appendingPathComponent(VaultInstaller.pluginID)
            let version = try VaultInstaller.manifest(at: source).version
            let vault = try ActiveVault.read()

            let prompt = NSAlert()
            prompt.messageText = "安装或更新 Rambo Appearance v\(version)"
            prompt.informativeText = "当前笔记库为「\(vault.root.lastPathComponent)」。\n\(vault.root.path)\n\n更新会保留已有的预设选择。"
            prompt.addButton(withTitle: "安装或更新")
            prompt.addButton(withTitle: "取消")
            NSApp.activate(ignoringOtherApps: true)
            guard prompt.runModal() == .alertFirstButtonReturn else { return }
            guard try ActiveVault.read() == vault else {
                throw VaultInstaller.Failure("活动 Vault 已切换。请先切到目标 Vault，再重新打开安装器。")
            }

            let result = try VaultInstaller.install(from: source, configuration: vault.configuration)
            let message = NSAlert()
            switch result {
            case .installed:
                message.messageText = "已安装 Rambo Appearance v\(version)"
                message.informativeText = "在 Obsidian 的「设置 → 第三方插件」刷新列表，然后启用 Rambo Appearance。"
            case .updated:
                message.messageText = "已更新到 v\(version)"
                message.informativeText = "重新打开目标 Vault，即可加载本次更新。"
            case .unchanged:
                message.messageText = "已安装 v\(version)"
                message.informativeText = "可在 Obsidian 的「设置 → 第三方插件」中查看或启用 Rambo Appearance。"
            }
            message.addButton(withTitle: "完成")
            message.runModal()
        } catch {
            NSApp.activate(ignoringOtherApps: true)
            let message = NSAlert()
            message.alertStyle = .warning
            message.messageText = "安装未完成"
            message.informativeText = error.localizedDescription
            message.addButton(withTitle: "好")
            message.runModal()
        }
    }
}

let application = NSApplication.shared
let delegate = InstallerApp()
application.delegate = delegate
application.setActivationPolicy(.regular)
application.run()
