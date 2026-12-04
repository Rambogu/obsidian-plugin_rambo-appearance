import AppKit

struct ActiveVault: Equatable {
    let root: URL
    let configuration: URL

    private struct Reply: Decodable {
        let path: String
        let configDir: String
    }

    static func read() throws -> Self {
        let app = NSRunningApplication.runningApplications(withBundleIdentifier: "md.obsidian").first
        guard let bundle = app?.bundleURL else {
            throw VaultInstaller.Failure("请先打开 Obsidian，并进入要安装插件的 Vault。")
        }
        let executable = bundle.appendingPathComponent("Contents/MacOS/obsidian-cli")
        guard FileManager.default.isExecutableFile(atPath: executable.path) else {
            throw VaultInstaller.Failure("当前 Obsidian 应用缺少命令行工具。请使用 1.12.7 或更新版本的 Obsidian 安装包。")
        }

        let cli = Process()
        cli.executableURL = executable
        // Obsidian gives the working directory priority over the active Vault.
        cli.currentDirectoryURL = URL(fileURLWithPath: "/", isDirectory: true)
        cli.arguments = ["eval", "code=JSON.stringify({path:app.vault.adapter.getBasePath(),configDir:app.vault.configDir})"]
        let output = Pipe()
        cli.standardOutput = output
        cli.standardError = FileHandle.nullDevice
        let ended = DispatchSemaphore(value: 0)
        cli.terminationHandler = { _ in ended.signal() }
        try cli.run()
        guard ended.wait(timeout: .now() + 5) == .success else {
            if cli.isRunning { cli.terminate() }
            throw connectionFailure
        }
        let data = output.fileHandleForReading.readDataToEndOfFile()
        guard cli.terminationStatus == 0 else { throw connectionFailure }
        return try parse(data)
    }

    private static let connectionFailure = VaultInstaller.Failure("无法连接正在运行的 Obsidian。请按 ⌘Q 完全退出 Obsidian，重新打开目标 Vault，再运行安装器。")

    static func parse(_ data: Data) throws -> Self {
        let output = String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
        let json = output.hasPrefix("=> ") ? String(output.dropFirst(3)) : output
        let reply: Reply
        do {
            reply = try JSONDecoder().decode(Reply.self, from: Data(json.utf8))
        } catch is DecodingError {
            if output.contains("Command line interface is not enabled") {
                throw VaultInstaller.Failure("请在 Obsidian「设置 → 关于 → 高级」开启命令行界面，再运行安装器。")
            }
            if output.contains("Vault not found") {
                throw VaultInstaller.Failure("Obsidian 没有返回活动 Vault。请点一下要安装插件的 Vault 主窗口，再运行安装器。")
            }
            if output.isEmpty || output.contains("unable to find Obsidian") { throw connectionFailure }
            throw VaultInstaller.Failure("Obsidian 没有返回可识别的活动 Vault 信息。请打开目标 Vault 后再试。")
        }
        let components = reply.configDir.split(separator: "/", omittingEmptySubsequences: false)
        guard reply.path.hasPrefix("/"), reply.path != "/", !reply.path.contains("\0"),
              !reply.configDir.contains("\0"), components.allSatisfy({ !$0.isEmpty && $0 != "." && $0 != ".." }) else {
            throw VaultInstaller.Failure("Obsidian 返回的 Vault 路径无效。")
        }
        let root = URL(fileURLWithPath: reply.path, isDirectory: true).standardizedFileURL.resolvingSymlinksInPath()
        let configuration = root.appendingPathComponent(reply.configDir, isDirectory: true).standardizedFileURL
        let resolved = configuration.resolvingSymlinksInPath()
        guard configuration == resolved, resolved.path.hasPrefix(root.path + "/") else {
            throw VaultInstaller.Failure("Vault 的配置目录不在所选笔记库内，或使用了符号链接。")
        }
        return Self(root: root, configuration: configuration)
    }
}
