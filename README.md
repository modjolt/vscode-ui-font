# VS Code, with the interface font you want

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official ModJolt mod.** Not endorsed by Microsoft or the VS Code project.

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Linux is not recorded.

![The VS Code window while workbench.fontFamily changes in settings.json: the explorer, tabs and title switch to Georgia, Futura, Comic Sans MS, American Typewriter, Papyrus and Menlo, and the code keeps its own font](images/ui-font.gif)

One setting, `workbench.fontFamily`, changes the font of the whole [VS Code](https://github.com/microsoft/vscode) **1.151.0** interface: explorer, tabs, panels, status bar. It applies at once, without a restart.

Changing the interface font is the open request with the most votes in VS Code's repository: [3,817 votes, open since November 2015](https://github.com/microsoft/vscode/issues/519) (counted on 2026-12-16). That request also asks for the font size. This mod does the font, not the size.

## Install

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-ui-font/tree/0c1b06dfe958bb68250d65b4087d951eb37788d9/ui-font and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `0c1b06dfe958bb68250d65b4087d951eb37788d9`.

## What it does and does not do

Add this to your settings:

```json
"workbench.fontFamily": "Georgia"
```

- It changes the interface in every VS Code window. Remove the setting and the system font is back.
- The code editor keeps `editor.fontFamily`, and icons stay icons.
- The text boxes for chat, comments, commit messages, extension search and settings search follow it too, unless they have a font setting of their own.
- Extension pages (webviews) are given the same font.
- A value that is not a font is ignored.

**What it does not do.** It does not change the font size: `window.zoomLevel` is still the way to make everything bigger. The issue reporter window and the section headers in the minimap keep the system font. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-ui-font-app
cd vscode-ui-font-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-ui-font/main/ui-font/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

The first five steps were run on a clean copy, on one Apple silicon Mac: about 5 minutes and 5 GB.

**Tests.** The two checks open the built VS Code in Chrome and ask the browser which font it really drew. The same test was also run by hand in the desktop app. VS Code's own unit tests for the areas it touches: 19,728 passed, and 1 failed because it expects the computer to be in an earlier time zone. That one passes with the time zone set to UTC.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-16. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-16. Code: VS Code 1.151.0, mod tree `0c1b06dfe958bb68250d65b4087d951eb37788d9`. Evidence: `ui-font/images/ui-font.gif` in that tree. Checks: `font-changes` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](ui-font/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
