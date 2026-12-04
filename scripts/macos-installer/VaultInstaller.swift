import Darwin
import Foundation

struct VaultInstaller {
    static let pluginID = "rambo-appearance"
    private static let managedItems = ["main.js", "styles.css", "manifest.json"]
    private static let files = FileManager.default

    enum Result { case installed, updated, unchanged }

    struct Failure: LocalizedError {
        let errorDescription: String?
        init(_ message: String) { errorDescription = message }
    }

    struct Manifest: Decodable {
        let id: String
        let version: String
    }

    static func manifest(at directory: URL) throws -> Manifest {
        let path = directory.appendingPathComponent("manifest.json")
        guard try kind(of: path) == S_IFREG else { throw Failure("找不到有效的插件清单。") }
        let manifest = try JSONDecoder().decode(Manifest.self, from: Data(contentsOf: path))
        guard manifest.id == pluginID else { throw Failure("插件目录与 Rambo Appearance 不匹配。") }
        _ = try versionParts(manifest.version)
        return manifest
    }

    static func install(from source: URL, configuration: URL) throws -> Result {
        let incoming = try manifest(at: source)
        guard try kind(of: configuration) == S_IFDIR else {
            throw Failure("找不到所选笔记库的 Obsidian 配置文件夹。")
        }

        let lock = open(configuration.path, O_RDONLY | O_NOFOLLOW | O_DIRECTORY)
        guard lock >= 0 else { throw posixError() }
        defer { close(lock) }
        guard flock(lock, LOCK_EX | LOCK_NB) == 0 else {
            throw Failure("无法锁定插件目录。请关闭该笔记库的其他安装器后重试。")
        }

        let plugins = configuration.appendingPathComponent("plugins", isDirectory: true)
        let target = plugins.appendingPathComponent(pluginID, isDirectory: true)
        let pluginsKind = try kind(of: plugins)
        let targetKind = try kind(of: target)
        guard (pluginsKind == nil || pluginsKind == S_IFDIR), (targetKind == nil || targetKind == S_IFDIR) else {
            throw Failure("插件安装目录不是普通文件夹，请检查路径。")
        }

        for name in managedItems {
            guard try kind(of: source.appendingPathComponent(name)) == S_IFREG else {
                throw Failure("安装包中的 \(name) 缺失或无效。")
            }
            let existing = try kind(of: target.appendingPathComponent(name))
            guard existing == nil || existing == S_IFREG else {
                throw Failure("已安装的 \(name) 类型不匹配，请检查插件目录。")
            }
        }

        if try kind(of: target.appendingPathComponent("manifest.json")) != nil {
            let current = try manifest(at: target)
            if try versionParts(incoming.version).lexicographicallyPrecedes(versionParts(current.version)) {
                throw Failure("已安装 v\(current.version)。请选择同版本或更新的安装器。")
            }
            if managedItems.allSatisfy({ name in
                files.contentsEqual(atPath: source.appendingPathComponent(name).path,
                                    andPath: target.appendingPathComponent(name).path)
            }) { return .unchanged }
        }

        if pluginsKind == nil { try files.createDirectory(at: plugins, withIntermediateDirectories: false) }
        let staging = plugins.appendingPathComponent(".rambo-appearance-install-\(UUID().uuidString)", isDirectory: true)
        try files.createDirectory(at: staging, withIntermediateDirectories: false)
        var preserveStaging = false
        defer { if !preserveStaging { try? files.removeItem(at: staging) } }
        for name in managedItems {
            try files.copyItem(at: source.appendingPathComponent(name), to: staging.appendingPathComponent(name))
        }

        if targetKind == nil {
            try move(staging, to: target, flags: RENAME_EXCL)
            return .installed
        }

        // Replace managed files only. Obsidian can keep saving data.json in the same directory.
        var changes: [(name: String, replaced: Bool)] = []
        do {
            for name in managedItems {
                let live = target.appendingPathComponent(name)
                let replaced = try kind(of: live) != nil
                try move(staging.appendingPathComponent(name), to: live, flags: replaced ? RENAME_SWAP : RENAME_EXCL)
                changes.append((name, replaced))
            }
        } catch {
            do {
                for (name, replaced) in changes.reversed() {
                    try move(target.appendingPathComponent(name), to: staging.appendingPathComponent(name),
                             flags: replaced ? RENAME_SWAP : RENAME_EXCL)
                }
            } catch {
                preserveStaging = true
                throw Failure("恢复原文件时出错，保留的文件位于 \(staging.path)。")
            }
            throw error
        }
        return .updated
    }

    private static func versionParts(_ version: String) throws -> [Int] {
        let parts = version.split(separator: ".", omittingEmptySubsequences: false)
        let numbers = parts.compactMap { part in part.utf8.allSatisfy { (48...57).contains($0) } ? Int(part) : nil }
        guard parts.count == 3, numbers.count == 3 else { throw Failure("无法识别插件版本。") }
        return numbers
    }

    private static func kind(of url: URL) throws -> mode_t? {
        var info = stat()
        if lstat(url.path, &info) == 0 { return info.st_mode & S_IFMT }
        if errno == ENOENT { return nil }
        throw posixError()
    }

    private static func move(_ source: URL, to destination: URL, flags: Int32) throws {
        guard renameatx_np(AT_FDCWD, source.path, AT_FDCWD, destination.path, UInt32(flags)) == 0 else { throw posixError() }
    }

    private static func posixError() -> POSIXError {
        POSIXError(POSIXErrorCode(rawValue: errno) ?? .EIO)
    }
}
