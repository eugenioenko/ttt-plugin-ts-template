import { h } from "../sdk/jsx";
const valid = <button label="OK" on_click={() => {}} />;
// @ts-expect-error misspelled callback
const badCallback = <button label="OK" onClick={() => {}} />;
// @ts-expect-error wrong checked type
const badValue = <checkbox label="OK" checked="yes" />;
// @ts-expect-error leaf widgets do not accept children
const badChildren = <button label="OK"><label text="nested" /></button>;
// @ts-expect-error text is required
const missingText = <label />;
