export type Kind =
  | "prep"
  | "oven"
  | "ingredient"
  | "box"
  | "serve"
  | "storage"
  | "flow"
  | "decor"
  | "bin"
  | "finished";
export type EquipmentDef = {
  id: string;
  name: string;
  kind: Kind;
  model: string;
  price: number;
  resale: number;
  w: number;
  d: number;
  time: number;
  capacity: number;
  operating: number;
  maintenance: number;
  unlock: number;
  ingredient?: string;
  automatic?: boolean;
};
const def = (
  id: string,
  name: string,
  kind: Kind,
  model: string,
  price: number,
  time = 1,
  capacity = 1,
  w = 1,
  d = 1,
  operating = 0,
  unlock = 1,
  automatic = false,
): EquipmentDef => ({
  id,
  name,
  kind,
  model,
  price,
  time,
  capacity,
  w,
  d,
  operating,
  resale: 0.6,
  maintenance: price * 0.001,
  unlock,
  automatic,
});
export const catalog: EquipmentDef[] = [
  ...[
    "Drinks fountain",
    "Dessert cart",
    "Garlic bread",
    "Wings fryer",
    "Dishwasher",
    "Quality inspection",
  ].map((n, i) =>
    def(
      ["drinks", "dessert", "bread", "wings", "washer", "check"][i],
      n,
      "decor",
      "Prep A",
      110,
      0.45,
      1,
      1,
      1,
      0,
      2,
    ),
  ),
  def("roller", "Dough roller", "prep", "Prep A", 170, 1.4),
  def("slice", "Pizza slicer", "box", "Box", 140, 0.15),
  def("delivery", "Delivery pickup", "serve", "Serve", 150, 0.18),
  def("drive", "Drive-through window", "serve", "Serve", 250, 0.12),
  def("cut", "Ingredient preparation", "prep", "Prep A", 190, 1.3),

  def("bin", "Discard bin", "bin", "Bin", 0, 0.2),
  def("finished", "Finished counter", "finished", "Prep A", 100, 0.25, 3),
  def("fastOven", "High-speed oven", "oven", "Oven 1", 550, 3, 1, 1, 1, 8, 2),
  {
    ...def(
      "cheeseMachine",
      "Cheese dispenser",
      "ingredient",
      "Cheese",
      300,
      0.08,
      1,
      1,
      1,
      2,
      2,
      true,
    ),
    ingredient: "Cheese",
  },
  def("prep", "Preparation counter", "prep", "Prep A", 250, 2),
  def(
    "advanced",
    "Advanced counter",
    "prep",
    "Prep A",
    650,
    1.2,
    1,
    1,
    1,
    3,
    2,
  ),
  def("oven", "Basic oven", "oven", "Oven 1", 800, 5, 1, 1, 1, 20),
  def("double", "Double oven", "oven", "Oven 1", 1800, 5, 2, 1, 1, 45, 2),
  def(
    "commercial",
    "Commercial oven",
    "oven",
    "Oven 1",
    3200,
    4,
    4,
    2,
    1,
    70,
    3,
  ),
  def(
    "conveyor",
    "Conveyor oven",
    "oven",
    "Oven 1",
    4500,
    3,
    4,
    2,
    1,
    90,
    4,
    true,
  ),
  def("box", "Packaging station", "box", "Box", 350, 0.8),
  def(
    "autoBox",
    "Automatic packer",
    "box",
    "Box",
    1900,
    0.25,
    1,
    1,
    1,
    15,
    3,
    true,
  ),
  def("serve", "Serving counter", "serve", "Serve", 200, 0.4),
  def("fridge", "Refrigerator", "storage", "Fridge", 600, 1, 120, 1, 1, 15),
  def(
    "largeFridge",
    "Large refrigerator",
    "storage",
    "Fridge",
    1400,
    1,
    300,
    2,
    1,
    25,
    2,
  ),
  def("rack", "Product storage rack", "storage", "Rack", 400, 1, 30),
  def(
    "flow",
    "PizzaFlow station",
    "flow",
    "PizzaFlow",
    1500,
    2,
    3,
    1,
    1,
    20,
    3,
  ),
  def("decor", "Basil planter", "decor", "Plant", 75),
  ...[
    "Dough",
    "Sauce",
    "Cheese",
    "Pepperoni",
    "Mushroom",
    "Pepper",
    "Olive",
    "Onion",
  ].map((n, i) => ({
    ...def("ingredient" + i, n + " station", "ingredient", n, 100, 0.25),
    ingredient: n,
  })),
  {
    ...def(
      "doughMachine",
      "Dough machine",
      "ingredient",
      "Dough",
      1200,
      0.08,
      1,
      1,
      1,
      25,
      2,
      true,
    ),
    ingredient: "Dough",
  },
  {
    ...def(
      "sauceMachine",
      "Sauce dispenser",
      "ingredient",
      "Sauce",
      850,
      0.08,
      1,
      1,
      1,
      12,
      2,
      true,
    ),
    ingredient: "Sauce",
  },
];
export const equipment = (
  input: string | { type: string; overrides?: Partial<EquipmentDef> },
) => {
  const id = typeof input === "string" ? input : input.type;
  const d = catalog.find((d) => d.id === id);
  if (!d) throw Error("Unknown equipment");
  return typeof input === "string" ? d : { ...d, ...input.overrides };
};
export const portionCosts: Record<string, number> = {
  Dough: 0.45,
  Sauce: 0.15,
  Cheese: 0.55,
  Pepperoni: 0.4,
  Mushroom: 0.2,
  Pepper: 0.18,
  Olive: 0.12,
  Onion: 0.1,
};
export const roles = [
  "General worker",
  "Preparation cook",
  "Oven operator",
  "Packaging assistant",
  "Stock assistant",
] as const;
export type Role = (typeof roles)[number];
export const wages = [90, 80, 70, 60, 60];
export type Recipe = {
  id: string;
  name: string;
  parts: string[];
  price: number;
  weight: number;
  enabled: boolean;
};
export const menu: Recipe[] = [
  {
    id: "cheese",
    name: "Cheese",
    parts: ["Dough", "Sauce", "Cheese"],
    price: 25,
    weight: 3,
    enabled: true,
  },
  {
    id: "pepperoni",
    name: "Pepperoni",
    parts: ["Dough", "Sauce", "Cheese", "Pepperoni"],
    price: 29,
    weight: 2,
    enabled: true,
  },
  {
    id: "vegetable",
    name: "Vegetable",
    parts: ["Dough", "Sauce", "Cheese", "Mushroom", "Pepper"],
    price: 30,
    weight: 1,
    enabled: true,
  },
];
