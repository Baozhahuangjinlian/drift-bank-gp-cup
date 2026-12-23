// DRIFT BANK GP — eight drivers and six items.
// Every driver has a top-speed / grip / drift-bank trade-off, so the choice
// matters: bankers earn boost faster, grippers barely need to drift at all.

export const DRIVERS = [
  { name: "YOU",        kart: "#ffcf3f", suit: "#20304a", top: 1.00, grip: 1.00, bankRate: 1.00, skill: 0.96,    blurb: "Balanced. Banks +1 km/h per metre of drift." },
  { name: "MIRA",       kart: "#ff5da2", suit: "#4a1030", top: 0.99, grip: 1.08, bankRate: 0.92, skill: 0.97, blurb: "Grip queen of the harbour loop." },
  { name: "BOULDER",    kart: "#8c9bab", suit: "#2c343c", top: 1.03, grip: 0.92, bankRate: 0.95, skill: 0.94, blurb: "Heavy, fast, slides like a wardrobe." },
  { name: "PIP",        kart: "#37f4e4", suit: "#0d3b3a", top: 0.97, grip: 1.05, bankRate: 1.18, skill: 0.95, blurb: "Tiny kart, enormous drift bank." },
  { name: "CAPTAIN OKA",kart: "#3f7fbf", suit: "#12283f", top: 1.01, grip: 0.98, bankRate: 1.00, skill: 0.96, blurb: "Never lifts. Ever." },
  { name: "JUNIPER",    kart: "#57b368", suit: "#17351f", top: 0.98, grip: 1.10, bankRate: 0.90, skill: 0.93, blurb: "Reads corners like weather." },
  { name: "VEX",        kart: "#9b5de5", suit: "#2a1445", top: 1.02, grip: 0.95, bankRate: 1.10, skill: 0.96, blurb: "Drifts first, asks questions later." },
  { name: "OLD TOM",    kart: "#e07a3f", suit: "#3f2410", top: 0.96, grip: 1.02, bankRate: 1.06, skill: 0.92, blurb: "Forty seasons. Still banking." },
];

export const ITEMS = [
  { id: "pepper",  name: "TURBO PEPPER",  icon: "🌶", colour: "#ff4d4d",
    blurb: "Instant +22 km/h burn for 2.2 s." },
  { id: "bubble",  name: "BUBBLE SHIELD", icon: "🫧", colour: "#7fd4ff",
    blurb: "One hit bounces off. Lasts 12 s." },
  { id: "peel",    name: "BANANA PEEL",   icon: "🍌", colour: "#ffe066",
    blurb: "Drop it behind you. Someone will find it." },
  { id: "acorn",   name: "HOMING ACORN",  icon: "🌰", colour: "#c98d54",
    blurb: "Chases the kart ahead and spins it." },
  { id: "sprinkle",name: "STAR SPRINKLES",icon: "⭐", colour: "#ffcf3f",
    blurb: "4 s of sparkle: faster and untouchable." },
  { id: "magnet",  name: "COIN MAGNET",   icon: "🧲", colour: "#ff5da2",
    blurb: "Pulls your bank up by +8 km/h, ready to spend." },
];

// Item odds by race position: leaders get defence, trailers get comebacks.
export function rollItem(position, rng = Math.random) {
  const table = position <= 2
    ? ["peel", "peel", "bubble", "pepper", "magnet"]
    : position <= 5
      ? ["pepper", "acorn", "bubble", "peel", "magnet", "sprinkle"]
      : ["pepper", "sprinkle", "acorn", "acorn", "magnet", "pepper"];
  return table[Math.floor(rng() * table.length)];
}

export function itemById(id) {
  return ITEMS.find(i => i.id === id) || ITEMS[0];
}

// Cup points for places 1..8 across the 12-round cup.
export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
