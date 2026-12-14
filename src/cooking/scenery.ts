import * as T from "three";

// The kitchen and city are rigid. An orthographic pan or pinch changes the crop
// of this layer exactly. People, orders, effects and traffic stay live in 3D.
export class Scenery {
  private target?: T.WebGLRenderTarget;
  private saved = new T.OrthographicCamera();
  private light = -Infinity;
  private center = new T.Vector3();
  private valid = false;
  invalidate() {
    this.valid = false;
  }
  dispose() {
    this.target?.dispose();
    this.target = undefined;
    this.invalidate();
  }
  draw(
    r: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.OrthographicCamera,
    hour: number,
    active: boolean,
    groups: T.Object3D[],
    base: T.Group,
    proxies: T.Group,
  ) {
    const w = r.domElement.width,
      h = r.domElement.height;
    const margin = 1.24;
    const factor = Math.min(
      margin,
      Math.sqrt(2750000 / (w * h)),
      3200 / Math.max(w, h),
    );
    const width = Math.max(1, Math.round(w * factor)),
      height = Math.max(1, Math.round(h * factor));
    if (!this.target) {
      this.target = new T.WebGLRenderTarget(width, height, {
        colorSpace: T.SRGBColorSpace,
      });
      this.target.texture.name = "Kitchen scenery";
    }
    const target = this.target,
      saved = this.saved;
    if (target.width !== width || target.height !== height) {
      target.setSize(width, height);
      this.valid = false;
    }
    const sameAngle =
      1 - Math.abs(camera.quaternion.dot(saved.quaternion)) < 1e-9;
    const at = this.center.copy(camera.position).project(saved);
    const rx = camera.right / saved.right,
      ry = camera.top / saved.top;
    const contained =
      Math.abs(at.x) + rx <= 1.00001 && Math.abs(at.y) + ry <= 1.00001;
    if (
      !this.valid ||
      !sameAngle ||
      !contained ||
      rx < 0.49 ||
      (!active &&
        (rx < 0.72 || rx > 0.92 || Math.abs(hour - this.light) > 0.24))
    ) {
      saved.copy(camera);
      saved.left *= margin;
      saved.right *= margin;
      saved.top *= margin;
      saved.bottom *= margin;
      saved.updateProjectionMatrix();
      saved.updateMatrixWorld();
      const visible = groups.map((o) => o.visible);
      groups.forEach((o) => (o.visible = false));
      base.visible = true;
      proxies.visible = false;
      r.setRenderTarget(target);
      r.shadowMap.enabled = true;
      r.render(scene, saved);
      r.setRenderTarget(null);
      groups.forEach((o, i) => (o.visible = visible[i]));
      this.light = hour;
      this.valid = true;
      target.texture.repeat.setScalar(1 / margin);
      target.texture.offset.setScalar((1 - 1 / margin) / 2);
    } else {
      target.texture.repeat.set(rx, ry);
      target.texture.offset.set((1 + at.x - rx) / 2, (1 + at.y - ry) / 2);
    }
    base.visible = false;
    proxies.visible = true;
    r.shadowMap.enabled = false;
    scene.background = target.texture;
    r.render(scene, camera);
    scene.background = null;
  }
}
