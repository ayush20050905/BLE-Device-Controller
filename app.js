"use strict";
const $ = id => document.getElementById(id);
let busy = false;
const controlIds = ["on","off","level","apply","read","notify"];
function log(message) {
  const li = document.createElement("li"); li.textContent = new Date().toLocaleTimeString() + "  " + message;
  $("logs").prepend(li); while ($("logs").children.length > 100) $("logs").lastElementChild.remove();
}
function resetDisplay() {
  $("device").textContent = "No device selected";
  for (const id of ["powerValue","levelValue","statusValue"]) $(id).textContent = "—";
  $("notify").textContent = "Enable notifications"; $("notifyState").textContent = "Notifications inactive";
}
const ble = new BLEController(navigator.bluetooth, log, () => {resetDisplay(); update();}, value => {
  $("statusValue").textContent = hex(value) || "(empty)"; log("NOTIFY status: " + hex(value));
});
const supported = window.isSecureContext && !!navigator.bluetooth;
function update() {
  const connected = ble.connected;
  $("badge").textContent = connected ? "Connected" : busy ? "Connecting…" : "Disconnected";
  $("badge").className = "badge" + (connected ? " connected" : busy ? " working" : "");
  $("connect").disabled = busy || connected || !supported;
  $("disconnect").disabled = busy || !connected;
  for (const id of controlIds) $(id).disabled = busy || !connected;
}
function showError(e) { $("error").textContent = e.name + ": " + e.message; $("error").hidden = false; log("ERROR " + e.message); }
async function run(task) {
  if (busy) return; busy = true; $("error").hidden = true; update();
  try { await task(); } catch(e) { showError(e); }
  finally { busy = false; update(); }
}
function display(key,value) {
  if (key==="status") { $("statusValue").textContent = hex(value) || "(empty)"; return; }
  if (value.byteLength !== 1) { $(key==="power"?"powerValue":"levelValue").textContent = "Unexpected: " + hex(value); return; }
  const n = value.getUint8(0);
  if (key==="power") $("powerValue").textContent = n===1?"ON":n===0?"OFF":"Unknown ("+n+")";
  else { $("levelValue").textContent = n<=100?n+"%":"Invalid ("+n+")"; if(n<=100){$("level").value=n;$("levelOut").textContent=n+"%";} }
}
async function readAll() {
  for (const key of ["power","configuration","status"]) display(key,await ble.read(key));
}
$("connect").addEventListener("click", () => run(async () => {
  $("device").textContent = await ble.connect(); log("Ready for GATT operations");
}));
$("disconnect").addEventListener("click", () => {ble.disconnect(); resetDisplay(); log("Disconnected by user"); update();});
$("on").addEventListener("click", () => run(async () => {await ble.write("power",1);display("power",await ble.read("power"));}));
$("off").addEventListener("click", () => run(async () => {await ble.write("power",0);display("power",await ble.read("power"));}));
$("level").addEventListener("input", () => {$("levelOut").textContent=$("level").value+"%";});
$("apply").addEventListener("click", () => run(async () => {await ble.write("configuration",Number($("level").value));display("configuration",await ble.read("configuration"));}));
$("read").addEventListener("click", () => run(readAll));
$("notify").addEventListener("click", () => run(async () => {
  const active = await ble.notifications(); $("notify").textContent = active ? "Disable notifications" : "Enable notifications";
  $("notifyState").textContent = active ? "Subscribed — awaiting peripheral updates" : "Notifications inactive";
}));
$("clear").addEventListener("click", () => {$("logs").replaceChildren();});
$("availability").textContent = !window.isSecureContext ? "Open this page using HTTPS or localhost." : !navigator.bluetooth ? "Web Bluetooth unavailable. Use Android Chrome or compatible desktop Chrome/Edge." : "Web Bluetooth supported. Keep the OnePlus advertising nearby.";
if (supported && navigator.bluetooth.getAvailability) navigator.bluetooth.getAvailability().then(available => {
  if (!available) $("availability").textContent = "Bluetooth adapter unavailable. Enable Bluetooth and check permissions.";
}).catch(()=>{});
update();
