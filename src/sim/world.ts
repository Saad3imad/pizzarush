import {
  EquipmentDef,
  equipment,
  menu,
  portionCosts,
  Role,
  roles,
  wages,
  Recipe,
} from "./catalog";
export type Pos = { x: number; z: number };
export type Fixture = Pos & {
  tier?: number;
  id: string;
  type: string;
  overrides?: Partial<EquipmentDef>;
  rotation: number;
  broken: boolean;
  occupied: number;
  busyTime: number;
  bases: string[][];
};
export type Worker = Pos & {
  id: string;
  name: string;
  role: Role;
  speed: number;
  skill: number;
  accuracy: number;
  wage: number;
  experience: number;
  priority: number;
  task?: Job;
  held: string[];
  activity: string;
  work: number;
  walk: number;
  idle: number;
  distance: number;
  tasks: number;
  errors: number;
  manual: boolean;
};
export type Job = {
  id: string;
  pizza?: number;
  kind: "prepare" | "load" | "finish" | "refill";
  actions: Action[];
  index: number;
  path: Pos[] | null;
  remaining: number;
  locks: string[];
  state: string;
};
export type Action = {
  station: string;
  duration: number;
  effect: string;
  part?: string;
};
export type Product = {
  id: number;
  recipe: Recipe;
  parts: string[];
  state: string;
  at: number;
  start?: number;
  bakeAt?: number;
  delivered?: number;
  station?: string;
  employee?: string;
  cost: number;
  expired: boolean;
  deadline: number;
  quality: number;
  burned?: boolean;
};
export type Transaction = {
  id: number;
  day: number;
  description: string;
  category: string;
  cash: number;
  expense: number;
  revenue: number;
  balance: number;
};
export type Settings = {
  difficulty?: string;
  variableDemand?: boolean;
  customChance?: number;
  curve?: number[];
  startHour?: number;
  profile?: string;
  weather?: string;
  walkers?: number;
  traffic?: number;
  capacity?: number;
  seed: number;
  duration: number;
  interval: number;
  patience: number;
  unlimited: boolean;
  rent: number;
  utilities: number;
  events: boolean;
  pattern: string;
  spoilage: boolean;
};
export type Config = {
  brand?: import("../cooking/district").Brand;
  name: string;
  width: number;
  depth: number;
  fixtures: Fixture[];
  workers: Worker[];
  inventory: Record<string, number>;
  recipes: Recipe[];
  settings: Settings;
};
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export function worker(i: number, role: Role = "General worker"): Worker {
  return {
    id: "w" + i,
    name: ["Luca", "Maya", "Sam", "Noor", "Alex", "Jo"][i % 6] + " " + (i + 1),
    role,
    x: 4 + (i % 2),
    z: 3,
    speed: 5,
    skill: 1,
    accuracy: 1,
    wage: wages[roles.indexOf(role)],
    experience: 0,
    priority: 0,
    held: [],
    activity: "Idle",
    work: 0,
    walk: 0,
    idle: 0,
    distance: 0,
    tasks: 0,
    errors: 0,
    manual: false,
  };
}
export function initial(sandbox = false): Config {
  const entries: [string, number, number][] = [
    ["ingredient0", 1, 0],
    ["ingredient1", 2, 0],
    ["ingredient2", 3, 0],
    ["ingredient3", 4, 0],
    ["ingredient4", 5, 0],
    ["ingredient5", 6, 0],
    ["ingredient6", 7, 0],
    ["ingredient7", 8, 0],
    ["prep", 3, 2],
    ["prep", 5, 2],
    ["oven", 2, 5],
    ["box", 4, 5],
    ["serve", 6, 5],
    ["fridge", 0, 2],
  ];
  return {
    name: sandbox ? "My experiment" : "Little Basil",
    width: 9,
    depth: 7,
    fixtures: entries.map(([type, x, z], i) => ({
      id: "s" + i,
      type,
      x,
      z,
      rotation: 0,
      broken: false,
      occupied: 0,
      busyTime: 0,
      bases: [],
    })),
    workers: [worker(0)],
    inventory: Object.fromEntries(
      Object.keys(portionCosts).map((n) => [n, 20]),
    ),
    recipes: clone(menu),
    settings: {
      seed: 182,
      duration: 180,
      interval: 10,
      patience: 75,
      unlimited: sandbox,
      rent: 60,
      utilities: 10,
      events: false,
      pattern: "Normal",
      spoilage: false,
    },
  };
}
export function footprint(s: Fixture) {
  let d = equipment(s);
  return s.rotation % 180 ? { w: d.d, d: d.w } : { w: d.w, d: d.d };
}
export function blocked(c: Config, x: number, z: number) {
  return c.fixtures.some((s) => {
    const f = footprint(s);
    return x >= s.x && x < s.x + f.w && z >= s.z && z < s.z + f.d;
  });
}
export function approach(s: Fixture): Pos[] {
  const f = footprint(s);
  const r = s.rotation % 360;
  if (r === 0)
    return Array.from({ length: f.w }, (_, i) => ({
      x: s.x + i,
      z: s.z + f.d,
    }));
  if (r === 180)
    return Array.from({ length: f.w }, (_, i) => ({ x: s.x + i, z: s.z - 1 }));
  if (r === 90)
    return Array.from({ length: f.d }, (_, i) => ({ x: s.x - 1, z: s.z + i }));
  return Array.from({ length: f.d }, (_, i) => ({ x: s.x + f.w, z: s.z + i }));
}
const navigation = new WeakMap<Config, Map<string, Pos[] | null>>();
export function path(c: Config, from: Pos, goals: Pos[]): Pos[] | null {
  const key = [
    Math.round(from.x),
    Math.round(from.z),
    ...goals.flatMap((p) => [p.x, p.z]),
  ].join(",");
  let cache = navigation.get(c);
  if (!cache) {
    cache = new Map();
    navigation.set(c, cache);
  }
  if (cache.has(key)) return cache.get(key)?.map((p) => ({ ...p })) ?? null;
  const result = findPath(c, from, goals);
  cache.set(key, result);
  return result?.map((p) => ({ ...p })) ?? null;
}
function findPath(c: Config, from: Pos, goals: Pos[]): Pos[] | null {
  const key = (p: Pos) => p.x + "," + p.z,
    start = { x: Math.round(from.x), z: Math.round(from.z) },
    queue = [start],
    seen = new Set([key(start)]),
    parents = new Map<string, Pos>();
  for (let i = 0; i < queue.length; i++) {
    let p = queue[i];
    if (goals.some((g) => g.x === p.x && g.z === p.z)) {
      const out: Pos[] = [];
      while (key(p) !== key(start)) {
        out.unshift(p);
        p = parents.get(key(p))!;
      }
      return out;
    }
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      let q = { x: p.x + dx, z: p.z + dz };
      if (
        q.x < 0 ||
        q.z < 0 ||
        q.x >= c.width ||
        q.z >= c.depth ||
        blocked(c, q.x, q.z) ||
        seen.has(key(q))
      )
        continue;
      seen.add(key(q));
      parents.set(key(q), p);
      queue.push(q);
    }
  }
  return null;
}
export function valid(c: Config) {
  if (c.width < 6 || c.depth < 6 || c.width > 18 || c.depth > 14)
    return "Floor size must be 6–18 by 6–14";
  const seen = new Set<string>();
  for (const s of c.fixtures) {
    const f = footprint(s);
    for (let x = s.x; x < s.x + f.w; x++)
      for (let z = s.z; z < s.z + f.d; z++) {
        let k = x + "," + z;
        if (x < 0 || z < 0 || x >= c.width || z >= c.depth)
          return "Outside the floor";
        if (seen.has(k)) return "Equipment overlaps";
        if (x === 0 && z === c.depth - 1) return "Keep the entrance clear";
        seen.add(k);
      }
  }
  const entry = { x: 0, z: c.depth - 1 };
  for (const s of c.fixtures)
    if (!path(c, entry, approach(s)))
      return equipment(s).name + " is unreachable from the entrance";
  return "";
}
