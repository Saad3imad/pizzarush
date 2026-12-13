import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import model from "./chef.glb?inline";
export async function loadChef() {
  const buffer = Uint8Array.from(atob(model.split(",")[1]), (c) =>
    c.charCodeAt(0),
  ).buffer;
  const { scene } = await new GLTFLoader().parseAsync(buffer, "");
  scene.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
  });
  const part = (n: string) => scene.getObjectByName(n)!;
  return {
    scene,
    body: part("Body"),
    feet: [part("Foot0"), part("Foot1")],
    arms: [part("Arm0"), part("Arm1")],
    hand: part("Tray"),
  };
}
