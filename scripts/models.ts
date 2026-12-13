import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";
import { chef } from "../src/art";
import { writeFile } from "node:fs/promises";
// The exporter only needs the binary reader for untextured GLB files.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const root = new T.Group();
const rig = chef(root);
rig.body.name = "Body";
rig.feet.forEach((f, i) => (f.name = "Foot" + i));
rig.arms.forEach((f, i) => (f.name = "Arm" + i));
rig.hand.name = "Tray";
root.traverse((m) => {
  if (m.isMesh) {
    m.geometry = mergeVertices(m.geometry);
    delete m.userData.baked;
  }
});
const buffer = await new GLTFExporter().parseAsync(root, { binary: true });
await writeFile("src/chef.glb", Buffer.from(buffer));
