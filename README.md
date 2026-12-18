# VS Code, with the interface font and size you want

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![The VS Code window while settings.json changes: the explorer, tabs and title switch to Georgia, Futura and Comic Sans MS, then grow to 20 pixels and shrink to 10, while the code keeps its own font and size](images/ui-font.gif)

Two settings for the interface of [VS Code](https://github.com/microsoft/vscode) **1.151.0**: `workbench.fontFamily` and `workbench.fontSize`. Explorer, tabs, panels, menus and status bar change at once, without a restart. Your code and the terminal keep their own font and size.

This is the open request with the most votes in VS Code's repository: [3,817 votes, open since November 2015](https://github.com/microsoft/vscode/issues/519) (counted on 2026-12-16).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-ui-font/releases/download/v2/code-oss-ui-font-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

Then set `workbench.fontFamily` and `workbench.fontSize` in its settings. [All downloads](https://github.com/modjolt/vscode-ui-font/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #519](https://github.com/microsoft/vscode/issues/519) ([our answer](https://github.com/microsoft/vscode/issues/519#issuecomment-7783945051)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-ui-font/tree/9dd38742f45d10d408e815fa4c4bcd957301cd83/ui-font and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `9dd38742f45d10d408e815fa4c4bcd957301cd83`.

## What it does and does not do

Add these to your settings, one or both:

```json
"workbench.fontFamily": "Georgia",
"workbench.fontSize": 16
```

**The size** is in pixels, from 9 to 26. The normal size is 13. Icons and rows grow with the text, so nothing is cut off. Code editors stay at `editor.fontSize` and the terminal at `terminal.integrated.fontSize`. Zoom In and Zoom Out still work, on top of it.

**The font** changes the interface in every window. Icons stay icons, and a value that is not a font is ignored. The text boxes for chat, comments, commit messages, extension search and settings search follow it too, unless they have a font setting of their own.

Remove a setting and the normal look is back.

**Already available in VSCodium.** [VSCodium](https://github.com/VSCodium/vscodium), a ready-made build of VS Code's source, has its own settings for this, `workbench.experimental.fontFamily` and `workbench.experimental.fontSize`, with more control for each part of the window. If you want this without building anything, use that. This mod is for people who build VS Code 1.151.0 themselves and want a smaller patch. The two were written separately.

**How the size works.** VS Code's interface has fixed sizes in hundreds of places. Instead of changing them all, the mod scales the window and gives code and the terminal their size back. That keeps the patch small enough to carry to the next VS Code version. Two results of that: extension pages, such as the Markdown preview, grow with the interface, and the space between lines of code can differ by up to one pixel.

**Limits.** The size works in the desktop app, not in VS Code in a browser. The issue reporter window is not changed, and notebooks were not tried. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-ui-font-app
cd vscode-ui-font-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-ui-font/main/ui-font/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

The patch, install and build were run on a clean copy, on one Apple silicon Mac: about 5 minutes and 5 GB.

**Tests.** The checks open the built workbench in Chrome and measure the font and the size of the text on the screen. Chrome stands in for the desktop window there. The same measurements were also made in the desktop app on a Mac: with `workbench.fontSize` at 18, the explorer was 18 pixels, the code stayed at 14 and the terminal at 15. VS Code's own unit tests for the areas it touches: 33,757 passed, none failed, with the time zone set to UTC.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-16, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-16. Code: VS Code 1.151.0, mod tree `9dd38742f45d10d408e815fa4c4bcd957301cd83`. Evidence: `ui-font/images/ui-font.gif` in that tree. Checks: `font-changes`, `size-changes` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](ui-font/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
