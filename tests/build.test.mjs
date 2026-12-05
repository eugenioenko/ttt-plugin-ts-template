import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "ttt-tsx-build-"));
  for (const path of ["sdk", "src", "tsconfig.json", "plugin.ttt.json", "package.json"]) cpSync(path, join(dir, path), { recursive: true });
  symlinkSync(resolve("node_modules"), join(dir, "node_modules"), "junction");
  return dir;
}
test("errors and warnings preserve the last valid bundle", () => {
  const dir = fixture();
  try {
    const build = () => spawnSync(process.execPath, ["sdk/build.mjs"], { cwd: dir, encoding: "utf8" });
    assert.equal(build().status, 0);
    const bundle = readFileSync(join(dir, "dist/init.lua"), "utf8");
    const source = join(dir, "src/main.tsx"), original = readFileSync(source, "utf8");
    writeFileSync(source, original + '\nconst invalid: number = "not a number";\n');
    assert.notEqual(build().status, 0);
    assert.equal(readFileSync(join(dir, "dist/init.lua"), "utf8"), bundle);
    writeFileSync(source, original + '\nconst warningCount: number = 0; if (warningCount) ttt.notify("warning");\n');
    const warning = build();
    assert.notEqual(warning.status, 0, warning.stdout + warning.stderr);
    assert.match(warning.stderr, /false and nil/);
    assert.equal(readFileSync(join(dir, "dist/init.lua"), "utf8"), bundle);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("watch rebuilds source and packages manifest changes", { timeout: 20000 }, async () => {
  const dir = fixture();
  const child = spawn(process.execPath, ["sdk/build.mjs", "--watch"], { cwd: dir });
  let output = "", pending;
  child.stdout.on("data", data => {
    output += data;
    if (pending && output.includes(pending.text)) { const done = pending; pending = undefined; done.resolve(); }
  });
  child.stderr.on("data", data => { output += data; });
  const waitFor = text => new Promise((resolve, reject) => {
    if (output.includes(text)) return resolve();
    const timer = setTimeout(() => reject(new Error(`Missing ${text}: ${output}`)), 8000);
    pending = { text, resolve: () => { clearTimeout(timer); resolve(); } };
  });
  try {
    await waitFor("Watching TypeScript");
    output = "";
    const source = join(dir, "src/main.tsx");
    writeFileSync(source, readFileSync(source, "utf8").replaceAll("World", "Watch verified"));
    await waitFor("Built dist/init.lua");
    assert.match(readFileSync(join(dir, "dist/init.lua"), "utf8"), /Watch verified/);
    output = "";
    const manifest = JSON.parse(readFileSync(join(dir, "plugin.ttt.json"), "utf8"));
    manifest.description = "Watch manifest verified";
    writeFileSync(join(dir, "plugin.ttt.json"), JSON.stringify(manifest));
    await waitFor("Built dist/init.lua");
    assert.equal(JSON.parse(readFileSync(join(dir, "dist/plugin.ttt.json"), "utf8")).description, manifest.description);
  } finally {
    const exited = new Promise(resolve => child.once("exit", resolve));
    child.kill("SIGTERM"); await exited;
    rmSync(dir, { recursive: true, force: true });
  }
});
