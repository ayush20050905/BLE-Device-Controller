const {test}=require("node:test");
const assert=require("node:assert/strict");
const {BLEController,UUID,hex}=require("./bluetooth");
function fixture() {
  const chars={}; const calls=[]; const events=[]; let disconnects=0;
  for(const k of ["power","configuration","status"]){
    const c=new EventTarget(); c.bytes=Uint8Array.of(k==="configuration"?50:0);
    c.readValue=async()=>new DataView(c.bytes.buffer);
    c.writeValueWithResponse=async v=>{c.bytes=Uint8Array.from(v);calls.push([k,...v]);};
    c.startNotifications=async()=>{};c.stopNotifications=async()=>{}; chars[UUID[k]]=c;
  }
  const device=new EventTarget(); device.name="Test peripheral";
  device.gatt={connected:false,connect:async()=>{device.gatt.connected=true;return device.gatt;},disconnect:()=>{device.gatt.connected=false;device.dispatchEvent(new Event("gattserverdisconnected"));},getPrimaryService:async uuid=>{assert.equal(uuid,UUID.service);return {getCharacteristic:async u=>chars[u]};}};
  const ble=new BLEController({requestDevice:async options=>{assert.deepEqual(options,{filters:[{services:[UUID.service]}]});return device;}},()=>{},()=>{disconnects++;},v=>events.push(hex(v)));
  return {ble,device,chars,calls,events,get disconnects(){return disconnects;}};
}
test("discovers exact service, connects, reads and writes",async()=>{
  const f=fixture(); assert.equal(await f.ble.connect(),"Test peripheral"); assert.equal(f.ble.connected,true);
  assert.equal((await f.ble.read("configuration")).getUint8(0),50);
  await f.ble.write("power",1); await f.ble.write("configuration",75);
  assert.deepEqual(f.calls,[["power",1],["configuration",75]]);
  assert.equal((await f.ble.read("power")).getUint8(0),1);
  await assert.rejects(f.ble.write("configuration",101),/Invalid/);
  f.ble.disconnect(); assert.equal(f.ble.connected,false);
  await assert.rejects(f.ble.read("power"),/Connect/);
});
test("subscribes, receives notification and unsubscribes",async()=>{
  const f=fixture(); await f.ble.connect(); assert.equal(await f.ble.notifications(),true);
  const c=f.chars[UUID.status]; c.value=new DataView(Uint8Array.of(1).buffer); c.dispatchEvent(new Event("characteristicvaluechanged"));
  assert.deepEqual(f.events,["01"]); assert.equal(await f.ble.notifications(),false);
  c.dispatchEvent(new Event("characteristicvaluechanged")); assert.deepEqual(f.events,["01"]);
});
test("unexpected disconnection clears state",async()=>{
  const f=fixture();await f.ble.connect();f.device.gatt.disconnect();
  assert.equal(f.ble.connected,false);assert.equal(f.disconnects,1);
});
test("chooser cancellation leaves controller disconnected",async()=>{
  const ble=new BLEController({requestDevice:async()=>{throw new Error("Cancelled");}},()=>{},()=>{},()=>{});
  await assert.rejects(ble.connect(),/Cancelled/); assert.equal(ble.connected,false);
});
