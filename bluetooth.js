"use strict";
const UUID = Object.freeze({
  service: "12345678-1234-1234-1234-123456789000",
  power: "12345678-1234-1234-1234-123456789001",
  configuration: "12345678-1234-1234-1234-123456789002",
  status: "12345678-1234-1234-1234-123456789003"
});
const hex = value => Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength), b => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
class BLEController {
  constructor(bluetooth, onLog, onDisconnect, onStatus) {
    this.bluetooth = bluetooth; this.log = onLog; this.onDisconnect = onDisconnect; this.onStatus = onStatus;
    this.device = null; this.chars = {}; this.subscribed = false;
    this.disconnected = () => { this.reset(); this.log("GATT disconnected"); this.onDisconnect(); };
    this.notification = e => this.onStatus(e.target.value);
  }
  get connected() { return !!this.device?.gatt?.connected && !!this.chars.status; }
  async connect() {
    try {
      // Directly called from click handler: do not await other operations before requestDevice.
      this.device = await this.bluetooth.requestDevice({filters:[{services:[UUID.service]}]});
      this.device.addEventListener("gattserverdisconnected", this.disconnected);
      this.log("Selected: " + (this.device.name || "Unnamed BLE device"));
      const server = await this.device.gatt.connect();
      this.log("GATT server connected");
      const service = await server.getPrimaryService(UUID.service);
      this.log("Device Control Service found");
      for (const key of ["power","configuration","status"]) {
        this.chars[key] = await service.getCharacteristic(UUID[key]);
        this.log("Characteristic found: " + key);
      }
      if (!this.connected) throw new Error("Device disconnected during setup.");
      return this.device.name || "Unnamed BLE device";
    } catch (e) { this.disconnect(); throw e; }
  }
  reset() {
    this.chars.status?.removeEventListener("characteristicvaluechanged", this.notification);
    this.subscribed = false; this.chars = {};
    this.device?.removeEventListener("gattserverdisconnected", this.disconnected);
    this.device = null;
  }
  disconnect() {
    const device = this.device;
    this.reset();
    if (device?.gatt?.connected) device.gatt.disconnect();
  }
  require(key) {
    if (!this.connected || !this.chars[key]) throw new Error("Connect to your BLE device first.");
    return this.chars[key];
  }
  async read(key) {
    const value = await this.require(key).readValue();
    this.log("READ " + key + ": " + hex(value));
    return value;
  }
  async write(key, value) {
    if (!["power","configuration"].includes(key) || !Number.isInteger(value) || value < 0 || value > (key === "power" ? 1 : 100)) throw new Error("Invalid command value.");
    const ch = this.require(key);
    await ch.writeValueWithResponse(Uint8Array.of(value));
    this.log("WRITE " + key + ": 0x" + value.toString(16).padStart(2,"0").toUpperCase() + " acknowledged");
  }
  async notifications() {
    const ch = this.require("status");
    if (this.subscribed) {
      await ch.stopNotifications(); ch.removeEventListener("characteristicvaluechanged", this.notification);
      this.subscribed = false;
    } else {
      ch.addEventListener("characteristicvaluechanged", this.notification);
      try { await ch.startNotifications(); this.subscribed = true; }
      catch(e) { ch.removeEventListener("characteristicvaluechanged", this.notification); throw e; }
    }
    this.log("Notifications " + (this.subscribed ? "enabled" : "disabled"));
    return this.subscribed;
  }
}
if (typeof module !== "undefined") module.exports = {BLEController, UUID, hex};
