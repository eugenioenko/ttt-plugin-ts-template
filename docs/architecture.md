# Architecture and prototype scope

TSTL compiles `.ts` and `.tsx` directly to Lua 5.1. JSX invokes `h(type, props,
...children)`, which creates a small element record. `view(component)` gives the
host a render callback. Every redraw calls the component again and walks its
returned elements, translating intrinsic elements into native panel methods.
Container children run inside the host's `render` callback, so layout, clipping,
keyboard focus, mouse events, and widget state remain host responsibilities.

Function components are evaluated when the renderer visits them. Fragments and
nested arrays flatten in declaration order. An explicit `children` prop is used
when no nested children are supplied; nested children take precedence, including
an explicit null child. Null, undefined, and boolean JSX
children are omitted; zero is rendered as a label. The factory explicitly counts
Lua varargs so an omitted JSX child cannot truncate its later siblings.

## Lua interop

- `noImplicitSelf: true` makes ordinary functions and host callbacks receive exactly
  their declared arguments. Native `Panel` methods explicitly declare `this: Panel`
  so TSTL emits `panel:method(...)`. Removing that distinction shifts arguments.
- Modules such as `ttt` and `ttt.storage` are declared host externals. Never bundle
  replacements for them. Their available operations still depend on permissions.
- Native table callbacks and editor positions are **1-based**. TypeScript arrays
  are **0-based**, and TSTL translates their indexing. Subtract one before using a
  native row index to index a TypeScript array. Cursor columns are rune indices;
  display widths must use `ttt.text`, not JavaScript string lengths.
- Avoid JavaScript `Error` objects: TSTL's stack formatting expects the Lua debug
  library, which ttt does not expose. Use Lua `error(message)` and `pcall` when
  errors need to cross the sandbox boundary.
- This TSTL version’s JavaScript trim helpers can split UTF-8 characters. For
  ASCII whitespace trimming, use Lua `%s` patterns, as the demo does.
- Lua treats zero and empty strings as truthy. Compare explicitly (`count > 0`,
  `text !== ""`) rather than relying on JavaScript truthiness or `text || fallback`.
- Keep host calls that require application wiring inside commands, rendering, or
  event callbacks. Registration and storage reads may happen at module load.
- Use native timers and `ttt.system.exec_async` for external work. Do not assume
  Node.js, browser APIs, `fetch`, or a JavaScript event loop are available.

## State

The prototype uses ordinary module variables and closures. Update them in callbacks
and request `panel.redraw()` when asynchronous work changes the view. The host
preserves native widget state across compatible renders. There is no separate
component reconciler, keyed component identity, or hook state.

Stable tree/list node IDs preserve native item state. JSX `key` is intentionally
not exposed: it would falsely imply React's keyed reconciliation. Keep stateful
widget order stable; conditional insertion and reordering follow the host's
reconciliation rules.

## Supported surface

The initial bindings cover sidebar and bottom panel registration, commands,
custom tabs, dialogs, notifications, logging, native diffs, timers, storage,
selected editor reads, JSON, display-width helpers, and asynchronous process
execution. Widget bindings include label, title, button, input, checkbox, divider,
vstack, hstack, box, scrollview, markdown, list, tree, table, dropdown, progress,
and tabs. These are a typed subset of the host API; unsupported properties or
modules need explicit declarations and a compatibility test.

The prototype supports typed props, function components, fragments, nested
containers, conditional rendering, and dense arrays such as `.map()` results.
The renderer orders numeric array entries explicitly, so nested nil children do
not hide later siblings. Use dense arrays for other TypeScript array operations:
Lua tables do not retain JavaScript array lengths through holes. Use explicit
`text`/`label` props on leaf widgets.

## Deliberately outside this prototype

React itself, hooks, effects, contexts, refs, keyed reconciliation, browser DOM,
CSS, HMR, async components, and compatibility with arbitrary npm packages are not
provided. An npm dependency must be TSTL-compatible and usable within ttt's sandbox.
The build targets ordinary Lua source, not Lua bytecode or Luau.

A future reusable SDK can package compiled Lua plus `.d.ts` declarations using
[TSTL's library format](https://typescripttolua.github.io/docs/publishing-modules/).
A future development CLI could coordinate build completion with ttt reloads.
Vite is optional for a browser playground; it is not needed for this Lua build.
