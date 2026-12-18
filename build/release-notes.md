Code - OSS 1.151.0, the open-source build of VS Code, with one patch: [`ui-font/patch.diff`](https://github.com/modjolt/vscode-ui-font/blob/main/ui-font/patch.diff). It adds `workbench.fontFamily` and `workbench.fontSize` for the whole interface. The editor and the terminal keep their own fonts.

Built from VS Code's source at commit `b0a88f1ae0e77a6c2f8c67a67ff4f514ab307a97` (1.151.0) by [the workflow in this repository](https://github.com/modjolt/vscode-ui-font/blob/main/.github/workflows/release.yml). Before the release, the mod's own checks ran in Chrome against the same source, and each download was started on its own system. Check a file with `gh attestation verify <file> -R modjolt/vscode-ui-font`, or with `SHA256SUMS.txt`.

| File | For |
|---|---|
| `code-oss-ui-font-linux-x64.tar.gz` | Linux, x64. Run `VSCode-linux-x64/code-oss` |
| `code-oss-ui-font-macos-x64.zip` | macOS, Intel. On Apple silicon it runs through Rosetta 2 |
| `code-oss-ui-font-windows-x64.zip` | Windows, x64. Run `Code - OSS.exe` |

This is Code - OSS, not Microsoft's Visual Studio Code: it has no Microsoft branding, telemetry or extension marketplace. Extensions come from [Open VSX](https://open-vsx.org) if you set it up, or from `.vsix` files. Your VS Code settings and extensions are not touched; it keeps its own.

On macOS the app is not signed by a developer. After unzipping, run `xattr -dr com.apple.quarantine "Code - OSS.app"` once, or macOS will say it is damaged.

Not made or endorsed by Microsoft.
