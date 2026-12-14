import { detailing } from "./charm";
import * as T from "three";
import { equipment, EquipmentDef } from "../sim/catalog";
import {
  box,
  ball,
  station,
  green,
  cream,
  wood,
  red,
  batch,
  clear,
} from "../art";
export function equipmentModel(g: T.Object3D, d: EquipmentDef) {
  if (
    ["drinks", "dessert", "bread", "wings", "washer", "check"].includes(d.id)
  ) {
    const n = [
      "drinks",
      "dessert",
      "bread",
      "wings",
      "washer",
      "check",
    ].indexOf(d.id);
    const tone = [0x268ca7, 0xe57796, 0xc2742f, 0x903329, 0x78b9ae, 0x339065][
      n
    ];
    box(g, tone, 0, 0.5, 0, 0.94, 1, 0.94);
    box(g, cream, 0, 1, 0, 0.97, 0.08, 0.97);
    box(g, tone, 0, 1.22, -0.3, 0.8, 0.4, 0.25);
    for (let i = 0; i <= n % 3; i++)
      ball(
        g,
        [0xafeaff, 0xffafe0, 0xf9c15b, 0xd54e16, 0xe9ffff, 0xfaff81][n],
        i * 0.22 - 0.2,
        1.16,
        0.13,
        0.13,
        0.16,
        0.13,
      );
  } else if (d.kind === "storage") {
    box(g, green, 0, 1, 0, 0.93, 2, 0.93);
    box(g, cream, -0.3, 1, 0.5, 0.08, 0.55, 0.08);
    if (d.id === "rack") {
      box(g, wood, 0, 1.8, 0.51, 0.84, 0.06, 0.15);
      box(g, wood, 0, 0.8, 0.51, 0.84, 0.06, 0.15);
    }
  } else if (d.kind === "decor") {
    box(g, red, 0, 0.3, 0, 0.45, 0.6, 0.45);
    for (let i = 0; i < 5; i++)
      ball(g, green, Math.sin(i) * 0.2, 0.8, Math.cos(i) * 0.2, 0.25, 0.4, 0.2);
  } else station(g, d.model);
}
export function equipmentInfo(type: string) {
  const d = equipment(type);
  if (["drinks", "dessert", "bread", "wings", "washer", "check"].includes(type))
    return {
      summary:
        type === "washer"
          ? "Restores cleaning speed during service."
          : type === "check"
            ? "Opens a timed tip challenge."
            : "Adds side orders to the menu.",
      steps: [
        type === "washer"
          ? "Tap to clean."
          : type === "check"
            ? "Tap when the marker meets gold."
            : "Tap once per side before handing over the boxed pizza.",
      ],
    };
  if (type === "doughMachine")
    return {
      summary: "Prepares dough faster, saving collection and counter time.",
      steps: [
        "Click to collect prepared dough.",
        "Place it on Prep. Dough preparation takes 0.2s instead of 0.8s.",
        "Add sauce, cheese and requested toppings yourself.",
      ],
    };
  if (d.kind === "ingredient")
    return {
      summary: d.automatic
        ? "Dispenses " + d.ingredient?.toLowerCase() + " faster."
        : "Keeps " +
          d.ingredient?.toLowerCase() +
          " within reach of your chef.",
      steps: [
        "Click any part of the station tile to collect one portion.",
        "Click your Prep counter to apply it.",
        "When empty, click again to refill from your supplies.",
      ],
    };
  if (d.kind === "prep")
    return {
      summary: "Build pizzas ingredient by ingredient on this counter.",
      steps: [
        "Place dough or a prepared base here.",
        "Collect and apply each requested ingredient.",
        "Click with empty hands to lift the pizza, or call your oven helper.",
      ],
    };
  if (d.kind === "oven")
    return {
      summary:
        "Bakes " +
        d.capacity +
        " pizza" +
        (d.capacity > 1 ? "s at once" : "") +
        " in " +
        d.time +
        " seconds.",
      steps: [
        "Carry a raw pizza and click the oven to load it.",
        "Use the timer. Click when Ready to retrieve a pizza.",
        "Remove it within seven seconds of Ready to avoid burning.",
      ],
    };
  if (d.kind === "flow")
    return {
      summary: "Makes batches of prepared bases to save repeated prep steps.",
      steps: [
        "Choose plain, sauced or cheese bases in its options.",
        "Click an empty station to prepare a limited batch using ingredients and time.",
        "Click again to collect a base. Finish the requested toppings on Prep.",
      ],
    };
  if (d.kind === "finished")
    return {
      summary: "The handoff point for your packaging assistant.",
      steps: [
        "Place a cooked or boxed pizza here.",
        "The packaging helper collects it, boxes it if needed, then serves it.",
        "Without a helper, click to pick it up yourself.",
      ],
    };
  if (d.kind === "box")
    return {
      summary: d.automatic
        ? "Boxes a cooked pizza faster."
        : "Packages cooked pizzas before delivery.",
      steps: [
        "Hold a cooked pizza and click this station.",
        "Your chef boxes it.",
        "Click Serving or the matching customer ticket to deliver.",
      ],
    };
  if (d.kind === "storage")
    return {
      summary: "Adds " + d.capacity + " portions of ingredient storage.",
      steps: [
        "Buy additional supplies between shifts.",
        "During play, click this storage station to refill ingredient dispensers.",
        "Stock assistants can refill empty dispensers too.",
      ],
    };
  if (d.kind === "serve")
    return {
      summary: "Delivers boxed pizzas and earns money.",
      steps: [
        "Hold a boxed pizza.",
        "Click this counter to serve a matching order.",
        "Click a specific ticket if you want to choose the customer.",
      ],
    };
  return {
    summary: "Safely discard unwanted ingredients or pizzas.",
    steps: [
      "Carry the item you want to discard.",
      "Click the bin. Discarded portions count as waste.",
    ],
  };
}
export class EquipmentThumbnails {
  renderer?: T.WebGLRenderer;
  cache = new Map<string, string>();
  get(type: string, tier = 1) {
    const key = type + "-" + tier;
    if (this.cache.has(key)) return this.cache.get(key)!;
    this.renderer ??= new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    const r = this.renderer;
    r.setSize(224, 150);
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1.65, 1.65, 1.1, -1.1, 0.1, 30);
    camera.position.set(3, 3.1, 5);
    camera.lookAt(0, 0.85, 0);
    scene.add(new T.HemisphereLight(0xfff5dc, 0x78938b, 3));
    const light = new T.DirectionalLight(0xffffff, 2);
    light.position.set(-3, 7, 4);
    scene.add(light);
    const g = new T.Group();
    scene.add(g);
    const d = equipment(type);
    equipmentModel(g, d);
    detailing(
      g,
      {
        type,
        id: "demo",
        tier,
        x: 0,
        z: 0,
        rotation: 0,
        occupied: 0,
        broken: false,
        busyTime: 0,
        bases: [],
      },
      {},
    );
    g.scale.x = d.w;
    batch(g);
    r.render(scene, camera);
    const result = r.domElement.toDataURL("image/png");
    this.cache.set(key, result);
    clear(g);
    return result;
  }
}
