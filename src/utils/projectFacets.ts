// Rooms and budget of a project, read from its own data only (residences, layout stats, price),
// for the projects page filter (owner 2026-12-10). Nothing is guessed: a project with no price
// is "on request" and is listed apart, and one with no layout data does not match a room count.

import type { Project } from "../data/projects";

/** Bedroom counts: "2+1" → 2, "2.5+1" → 2, "5+2" → 5. */
function bedrooms(layout: string): number | null {
  const m = layout.trim().match(/^(\d+)(?:\.5)?\+\d/);
  return m ? Number(m[1]) : null;
}

/** Every bedroom count the project offers (a "1+1 – 4+1" range covers 1 to 4). */
export function roomCounts(p: Project): Set<number> {
  const out = new Set<number>();
  for (const r of p.residences ?? []) {
    if (r.kind !== "apartment" && r.kind !== "villa") continue;
    const n = bedrooms(r.layout);
    if (n !== null) out.add(n);
  }
  for (const s of p.stats) {
    if (s.labelKey === "bedrooms" && /^\d+$/.test(s.value)) out.add(Number(s.value));
    if (s.labelKey !== "layout" && s.labelKey !== "villaLayout") continue;
    if (s.value.includes("–")) {
      const [a, b] = s.value.split("–").map((v) => bedrooms(v));
      if (a !== null && b !== null) for (let n = a; n <= b; n++) out.add(n);
    } else {
      for (const part of s.value.split("·")) {
        const n = bedrooms(part);
        if (n !== null) out.add(n);
      }
    }
  }
  return out;
}

const amounts = (text: string | undefined): number[] =>
  [...(text ?? "").matchAll(/\$\s?([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, "")));

/** The lowest and highest quoted prices in dollars (a "from" price has no known top), or null when on request. */
export function priceRange(p: Project): { min: number; max: number; open: boolean } | null {
  const all = [...amounts(p.price), ...(p.residences ?? []).flatMap((r) => amounts(r.price))];
  if (!all.length) return null;
  // "From $380,000": units above the quoted prices may exist, but we don't know their price.
  const open = Boolean(p.priceFrom || (p.residences ?? []).some((r) => r.priceFrom));
  return { min: Math.min(...all), max: Math.max(...all), open };
}

export const ROOM_OPTIONS = ["1", "2", "3", "4", "5"] as const;
export const BUDGET_OPTIONS = {
  "0-250": [0, 250_000],
  "250-500": [250_000, 500_000],
  "500-1000": [500_000, 1_000_000],
  "1000+": [1_000_000, Infinity]
} as const;
export type BudgetKey = keyof typeof BUDGET_OPTIONS;

export function matchesRooms(p: Project, rooms: string): boolean {
  if (!rooms) return true;
  const counts = roomCounts(p);
  const n = Number(rooms);
  return n >= 5 ? [...counts].some((c) => c >= 5) : counts.has(n);
}

/** "match"; "maybe" when the price is on request, or only a "from" price sits under the budget; or "no". */
export function matchesBudget(p: Project, budget: string): "match" | "maybe" | "no" {
  if (!budget || !(budget in BUDGET_OPTIONS)) return "match";
  const range = priceRange(p);
  if (!range) return "maybe";
  const [lo, hi] = BUDGET_OPTIONS[budget as BudgetKey];
  if (range.min < hi && range.max >= lo) return "match";
  return range.open && range.max < lo ? "maybe" : "no";
}
