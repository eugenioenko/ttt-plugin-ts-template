import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";

const binary = process.env.TTT_BIN;
if (!binary) throw new Error("Set TTT_BIN to a current ttt binary; these tests execute compiled Lua in its sandbox");
function session(plugin, actions, verify, size = "110x36") {
  const dir = mkdtempSync(join(tmpdir(), "ttt-tsx-"));
  try {
    const screen = join(dir, "screen.txt"), debug = join(dir, "debug.json");
    execFileSync(binary, ["--plugin", resolve(plugin), "--size", size, "--exec",
      `${actions}; screenshot ${screen}; debug ${debug}; quit`], {
      cwd: dir, env: { ...process.env, TTT_CONFIG_DIR: join(dir, "config") }, timeout: 15000,
    });
    const state = JSON.parse(readFileSync(debug, "utf8"));
    assert.ok(!(state.output ?? []).some(line => /\[error\]|stack traceback/i.test(line)), JSON.stringify(state.output));
    verify(readFileSync(screen, "utf8"), state);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
test("JSX contracts in gopher-lua", () => {
  execFileSync(process.execPath, ["node_modules/typescript-to-lua/dist/tstl.js", "-p", "tests/tsconfig.json"], { stdio: "pipe" });
  session(".test-build/runtime.lua", 'exec "Runtime result"', screen => assert.match(screen, /TSX runtime contracts passed/));
});
test("sidebar button callbacks and conditional JSX", () => {
  session("dist/init.lua", 'exec "Show"; key Enter; key Enter; key Enter', screen => {
    assert.match(screen, /Count: 3/); assert.match(screen, /Three clicks!/);
  });
});
test("dialog input, save and shared component in custom tab", () => {
  session("dist/init.lua", 'exec "Show"; exec "Personalize"; key ctrl+a; type déjà; key Tab; key Tab; key Enter; exec "Open dashboard"', (screen, state) => {
    assert.match(screen, /Hello, déjà!/); assert.match(screen, /Native ttt widgets/);
    assert.equal(state.overlay, null); assert.ok(state.tabs.some(tab => tab.path === "plugin:tsx-demo:dashboard"));
  });
});
test("cancel leaves greeting unchanged", () => {
  session("dist/init.lua", 'exec "Show"; exec "Personalize"; type Ignored; key Escape', screen => assert.match(screen, /Hello, World!/));
});
test("dashboard scrolls in an 80 by 24 terminal", () => {
  session("dist/init.lua", 'exec "Show"; exec "Open dashboard"; click 78 21', screen => {
    assert.match(screen, /Native ttt widgets/);
  }, "80x24");
});
