import { valid, clone, type Config } from "../sim/world";
import { equipment } from "../sim/catalog";
import type { ShiftResult } from "./session";
export const districts = [
  [
    "Basil Corner",
    "Italian courtyard",
    "Steady neighborhood lunch",
    0x97c09b,
    0xffe1a6,
    0xb93820,
    4,
    9,
    7,
    14,
    55,
  ],
  [
    "Rolling Slice",
    "Food truck",
    "Short walks, impatient commuters",
    0xf5a34a,
    0xffefca,
    0x217a73,
    3,
    9,
    6,
    12,
    40,
  ],
  [
    "Olive Lane",
    "Old town",
    "More custom orders",
    0xbd825e,
    0xf0d4ad,
    0x6a472b,
    4,
    9,
    8,
    16,
    62,
  ],
  [
    "Cherry Lane",
    "American diner",
    "Families order in pairs",
    0x424357,
    0xfff4df,
    0xcf2845,
    4,
    10,
    8,
    17,
    70,
  ],
  [
    "Coral Bay",
    "Beachside",
    "Tourist waves and generous tips",
    0x53c4c8,
    0xffedb8,
    0x017c95,
    4,
    11,
    7,
    12,
    54,
  ],
  [
    "Metro Express",
    "Downtown",
    "Fast takeaway, short deadlines",
    0x658494,
    0xcddadd,
    0x184454,
    4,
    9,
    10,
    10,
    36,
  ],
  [
    "Moon Arcade",
    "Neon nights",
    "Rainy evening rush",
    0x534478,
    0xb891df,
    0xbd286f,
    5,
    10,
    9,
    11,
    46,
  ],
  [
    "La Rosa",
    "Luxury trattoria",
    "Premium prices, complex requests",
    0xeee3ce,
    0x8bafa4,
    0x77374d,
    5,
    12,
    8,
    16,
    63,
  ],
  [
    "Foundry",
    "Industrial kitchen",
    "High volume with a second oven",
    0x77828d,
    0xcdb292,
    0x34445a,
    5,
    13,
    9,
    8,
    47,
  ],
  [
    "Sky Garden",
    "Rooftop",
    "VIP dinners at sunset",
    0x6ea382,
    0xecc9a3,
    0x184849,
    5,
    12,
    10,
    12,
    55,
  ],
] as const;
export const layouts = [
  "Corner",
  "Long galley",
  "L bench",
  "U bench",
  "Island",
  "Open dining",
  "Twin rooms",
  "Production",
  "Terrace",
  "Custom",
];
export function fresh() {
  return {
    site: 0,
    xp: 0,
    rep: 0,
    stars: 0,
    name: "Dough & Co.",
    chef: "Chef",
    skin: 0,
    hair: 0,
    apron: 0,
    hat: 0,
    trim: 0,
    floor: 0,
    decor: 0,
    beard: 1,
    layout: 0,
    local: {} as Record<
      number,
      { clean: number; layout: number; ads: boolean }
    >,
    awards: [] as string[],
    collection: [] as string[],
    best: 0,
    branches: {} as Record<number, unknown>,
    summary: "",
    day: "",
    week: "",
    endless: false,
    clean: 0,
    ads: false,
  };
}
export type Brand = ReturnType<typeof fresh>;
export const level = (b: Brand) => 1 + Math.floor(b.xp / 100);
export const events = [
  "Market day",
  "Match night",
  "Supplier delay",
  "Street festival",
  "Food critic",
  "Power dip",
  "Rival discount",
  "Catering party",
  "Rain delivery",
];
export const priceOf = (i: number) => 100 + i * 90;
export const repOf = (i: number) => i * 8;

export const palette = [0xd83320, 0x15837b, 0xd6552d, 0x834688, 0xf1aa34];
export function layout(c: Config, i: number, initial = false) {
  const b = c.brand!,
    d = districts[b.site],
    copy = clone(c);
  const [w, h] = [
    [9, 7],
    [9, 6],
    [9, 8],
    [10, 8],
    [11, 7],
    [9, 10],
    [10, 9],
    [13, 9],
    [12, 10],
    [12, 8],
  ][i];
  copy.width = initial ? d[7] : w;
  copy.depth = initial ? d[8] : h;
  const W = copy.width,
    H = copy.depth;
  const patterns = [
    [
      [3, 2],
      [5, 2],
      [2, 5],
      [4, 5],
      [6, 5],
    ],
    [
      [2, 2],
      [5, 2],
      [2, 4],
      [4, 4],
      [6, 4],
    ],
    [
      [1, 2],
      [1, 4],
      [1, 6],
      [3, 6],
      [5, 6],
    ],
    [
      [1, 2],
      [7, 2],
      [1, 5],
      [4, 5],
      [7, 5],
    ],
    [
      [4, 2],
      [5, 2],
      [4, 4],
      [5, 4],
      [7, 4],
    ],
    [
      [2, 3],
      [5, 3],
      [2, 6],
      [4, 6],
      [6, 6],
    ],
    [
      [2, 2],
      [6, 2],
      [2, 6],
      [5, 6],
      [7, 6],
    ],
    [
      [3, 2],
      [7, 2],
      [3, 6],
      [6, 6],
      [9, 6],
    ],
    [
      [2, 2],
      [7, 2],
      [2, 5],
      [5, 5],
      [8, 5],
    ],
    [
      [3, 2],
      [6, 2],
      [2, 5],
      [5, 5],
      [7, 5],
    ],
  ];
  for (const f of copy.fixtures) {
    const j = ["s8", "s9", "s10", "s11", "s12"].indexOf(f.id);
    if (j >= 0) [f.x, f.z] = patterns[i][j];
    if (f.id === "bin") Object.assign(f, { x: W - 1, z: 3 });
    if (f.id === "finished") Object.assign(f, { x: W - 2, z: 3 });
  }
  if (initial && b.site === 8)
    copy.fixtures.push({
      ...copy.fixtures.find((f) => f.id === "s10")!,
      id: "foundry",
      x: 10,
      z: 3,
    });
  const err = valid(copy);
  if (err) throw Error(err + " · move extra equipment before changing layout");
  Object.assign(c, { width: W, depth: H, fixtures: copy.fixtures });
  b.layout = i;
}
export function tune(c: Config, shift: number) {
  const b = c.brand!,
    i = b.site,
    d = districts[i],
    event = (shift - 1) % events.length;
  Object.assign(c.settings, {
    interval: Math.max(
      6,
      d[9] - Math.min(3, (shift - 1) * 0.4) - (event === 1 || b.ads ? 3 : 0),
    ),
    patience: d[10],
    startHour: i === 6 ? 18 : i === 9 ? 16 : 8,
    profile: i === 4 ? "Lunch rush" : i === 6 ? "Dinner rush" : "Normal",
    customChance: i === 2 || i === 7 ? 0.8 : 0.35,
    weather: i === 6 || event === 8 ? "Light rain" : "Clear",
    seed: 1007 + shift * 31 + i * 13,
    events: true,
  });
}
export function reward(
  b: Brand,
  r: ShiftResult,
  best: number,
  types: string[],
) {
  const before = level(b),
    xp = r.completed
      ? Math.max(
          5,
          Math.round(
            r.completed * 8 +
              15 * (r.accuracy || 0) +
              Math.max(0, r.finalMoney - r.startingMoney) / 8 +
              Math.max(0, 10 - r.waste * 2) -
              r.failed,
          ),
        )
      : 0;
  b.xp += xp;
  b.rep += Math.max(
    r.completed ? 1 : 0,
    Math.ceil(r.completed / 2) - Math.floor(r.failed / 6),
  );
  b.best = Math.max(b.best, best);
  const stars = r.stars;
  b.stars += stars;
  b.clean++;
  b.ads = false;
  const bonus: string[] = [];
  const give = (n: string) => {
    if (!b.awards.includes(n)) {
      b.awards.push(n);
      bonus.push(n);
      b.stars++;
    }
  };
  if (r.completed) give("First slice");
  if (best >= 5) give("On fire");
  if (r.completed >= 5 && !r.waste) give("Zero waste");
  if (level(b) > before && Math.floor(level(b) / 5) > Math.floor(before / 5))
    give("Milestone " + level(b));
  const now = new Date(),
    day = now.toISOString().slice(0, 10),
    week = String(Math.floor((+now + 259200000) / 604800000));
  if (r.completed >= 4 && b.day !== day) {
    b.day = day;
    give("Daily " + day);
  }
  if (r.completed >= 10 && b.week !== week) {
    b.week = week;
    give("Weekly " + week);
  }
  b.collection = [...new Set([...b.collection, ...types])];
  b.summary =
    "★".repeat(stars) +
    "☆".repeat(3 - stars) +
    "  ·  +" +
    xp +
    " XP  ·  Lv " +
    level(b) +
    (bonus.length ? " · " + bonus.join(" · ") : "");
}
export function upgrade(c: Config, id: string) {
  const f = c.fixtures.find((f) => f.id === id)!;
  const d = equipment(f);
  f.tier = (f.tier || 1) + 1;
  f.overrides = {
    ...f.overrides,
    time: d.time * 0.84,
    capacity: d.capacity + Number(d.kind === "oven" && f.tier % 2 === 0),
  };
}
