import * as ttt from "ttt";
import * as editor from "ttt.editor";
import * as storage from "ttt.storage";
import { h, Fragment, view } from "../sdk/jsx";
import type { Panel } from "../sdk/widgets";

const saved = storage.get("name");
let name = typeof saved === "string" ? saved : "World";
let count = 0;
let sidebar: Panel | undefined;

function Greeting({ value }: { value: string }) {
  return <label text={`Hello, ${value}!`} style="bold" />;
}

function increment() {
  count++;
  sidebar?.redraw();
}

function openDialog() {
  let draft = name;
  ttt.open_dialog({
    title: "Personalize greeting", width: 52, height: 7,
    render: view(() => <vstack gap={1}>
      <input title="Your name" border autofocus value={draft} on_change={text => { draft = text; }} />
      <hstack height={1} gap={1} align="right">
        <button label="Cancel" style="muted" on_click={() => ttt.close_dialog()} />
        <button label="Save" on_click={() => {
          const [trimmed] = string.gsub(draft, "^%s*(.-)%s*$", "%1");
          name = trimmed === "" ? "World" : trimmed;
          storage.set("name", name);
          ttt.close_dialog();
          sidebar?.redraw();
          ttt.notify("Greeting saved");
        }} />
      </hstack>
    </vstack>),
  });
}

function openDashboard() {
  const path = editor.file_path();
  const file = path === "" ? "No file selected" : path;
  const language = editor.language();
  const lines = editor.line_count();
  ttt.open_tab({ id: "dashboard", title: "TSX Playground",
    render: view(() => <scrollview><vstack gap={1} padding_left={1} padding_right={1}>
      <Greeting value={name} />
      <box height={5}><markdown text={"## A TypeScript plugin running as Lua\n\nThis tab uses the same JSX components as the sidebar."} /></box>
      <label text={`Captured file: ${file}`} />
      <label text={`Language: ${language === "" ? "Plain text" : language} · Lines: ${lines}`} style="muted" />
      <hstack height={1} gap={1}>
        <button label="Increment" on_click={increment} />
        <button label="Personalize" on_click={openDialog} />
        <button label="Close tab" on_click={() => ttt.close_tab("dashboard")} />
      </hstack>
      <label text={`Count: ${count}`} />
      <progress value={Math.min(count / 10, 1)} style="success" />
      {["Typed properties", "Reusable components", "Native ttt widgets"].map(text => <label text={text} />)}
    </vstack></scrollview>),
  });
}

ttt.register({
  sidebar: { title: "TSX Demo", icon: { plain: "T" }, render: view(panel => {
    sidebar = panel;
    return <vstack gap={1} padding_left={1} padding_right={1}>
      <Greeting value={name} />
      <label text={`Count: ${count}`} />
      <button label="Increment" on_click={increment} />
      <button label="Personalize" on_click={openDialog} />
      <button label="Open dashboard" on_click={openDashboard} />
      <button label="Command palette" on_click={() => ttt.exec_command("command.palette")} />
      {count >= 3 && <label text="Three clicks!" style="success" />}
    </vstack>;
  }) },
  commands: [
    { id: "tsx-demo.show", title: "Show", handler: () => { ttt.focus_panel("sidebar"); } },
    { id: "tsx-demo.dialog", title: "Personalize", handler: openDialog },
    { id: "tsx-demo.dashboard", title: "Open dashboard", handler: openDashboard },
  ],
});
