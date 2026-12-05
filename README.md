# ttt TypeScript + JSX plugin template

Write a ttt plugin in TypeScript and JSX, then distribute ordinary Lua. This is an
experimental SDK and working starter, not React. ttt needs no JavaScript runtime.

## Start

Use **Use this template** on GitHub, or clone this repository. Install Node.js 24
and a recent [ttt](https://github.com/eugenioenko/ttt) build supporting plugin dialogs,
custom tabs, and controlled inputs.

```sh
npm ci
npm run build
ttt --plugin dist/init.lua
```

Run **TSX Demo: Show** from the command palette. The sidebar includes a counter,
a **Personalize** dialog that persists your greeting, and an **Open dashboard**
button for a custom tab. The dashboard captures the current file's name, language,
and line count. The sidebar's **Command palette** button invokes a native command.

`--plugin` grants the adjacent manifest's permissions without an approval prompt.
For an isolated development session, set `TTT_CONFIG_DIR` to a temporary directory.

```sh
npm run dev
```

This rebuilds on source or manifest changes. Compiler errors and warnings leave
the previous bundle intact. In ttt, run **Plugins: Reload All** to load a
successful build. Reload resets in-memory state and closes plugin surfaces;
storage persists. Watch mode does not provide HMR or automatic reload.

[Sidebar](docs/screenshots/sidebar.txt) · [Dialog](docs/screenshots/dialog.txt) · [Custom tab](docs/screenshots/tab.txt)

## Write a component

```tsx
import { h, view } from "../sdk/jsx";
import * as ttt from "ttt";

function Greeting({ name }: { name: string }) {
  return <label text={`Hello, ${name}!`} style="bold" />;
}

ttt.register({
  sidebar: {
    title: "Hello",
    render: view(() => (
      <vstack gap={1}>
        <Greeting name="World" />
        <button label="Say hello" on_click={() => ttt.notify("Hello!")} />
      </vstack>
    )),
  },
});
```

Keep `h` imported in every TSX file; import `Fragment` too when using `<>...</>`.
Properties use the host's Lua names (`on_click`, `padding_left`, etc.). Text goes
in `text` or `label`; only containers accept nested widgets. Use expressions for
escaped strings: `text={"First line\nSecond line"}`.

## Structure

| Path | Purpose |
| --- | --- |
| `src/main.tsx` | Starter plugin and reusable component |
| `sdk/widgets.ts` | Typed widget properties and native panel methods |
| `sdk/host.d.ts` | Supported host modules and callback signatures |
| `sdk/jsx.ts` | JSX factory, fragment, renderer, and `view` helper |
| `plugin.ttt.json` | Plugin identity and exact permissions |
| `tsconfig.json` | Strict TypeScript, JSX, and Lua 5.1 bundle configuration |
| `sdk/build.mjs` | TSTL build, manifest packaging, and watch workflow |
| `tests/` | Type checks and compiled-Lua tests in the actual ttt sandbox |
| `dist/` | Generated `init.lua` and `plugin.ttt.json` for distribution |

The SDK lives in this repository so the prototype is easy to inspect and extend.
It is not an npm-published dependency. Tool versions and dependencies are pinned
in `package.json` and `package-lock.json`.

## Customize and distribute

1. Change the manifest's `name`, `displayName`, description, and author. Rename
   command IDs from `tsx-demo.*` to your own prefix.
2. Keep only the permissions your plugin needs. The demo uses `panel.sidebar`,
   `panel.editor`, `commands`, `editor.read`, and `storage`.
3. Run `npm run build`. Copy **the contents of `dist/`** into
   `~/.config/ttt/plugins/<manifest-name>/`, or a workspace's
   `plugins/<manifest-name>/`. Approve the plugin when ttt asks.
4. Distribute that folder, including both generated files. End users need neither
   Node.js nor TypeScript. A source checkout alone is not an installable Lua plugin.

The build embeds SDK modules and the required TSTL helpers in `init.lua`. Host
modules remain external, resolved through ttt's sandboxed `require`.

## Verify

```sh
npm run check
TTT_BIN=/absolute/path/to/ttt/bin/ttt npm test
```

Tests use temporary configurations and execute compiled Lua in ttt's gopher-lua
sandbox. They cover nested components, fragments, conditional children, lists,
Lua method receivers, callback parameters, dialog save/cancel, and the dashboard.
No network calls or real user configuration are used.

See [the architecture and limitations](docs/architecture.md) and
[the host API reference](https://tttedit.dev/guides/plugin-authoring/) before
extending the bindings.
