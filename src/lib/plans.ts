/** Subscription plans — shared by the admin panel (client) and the server. */

export type PlanId = "trial" | "hunter" | "monarch" | "custom";

export type PlanDef = {
  id: PlanId;
  label: string;
  short: string;
  /** Default length in days. null = lifetime. */
  days: number | null;
  icon: string;
};

export const PLAN_LIST: PlanDef[] = [
  { id: "trial", label: "1 Day Trial Pass", short: "Trial · 1 day", days: 1, icon: "🌱" },
  { id: "hunter", label: "Hunter Pass · 30 Days", short: "Hunter · 30 days", days: 30, icon: "🗡" },
  { id: "monarch", label: "Monarch Pass · Lifetime", short: "Monarch · Lifetime", days: null, icon: "👑" },
  { id: "custom", label: "Custom Pass", short: "Custom", days: 30, icon: "✨" },
];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && PLAN_LIST.some((p) => p.id === value);
}

export function planLabel(plan: string | null | undefined): string {
  return PLAN_LIST.find((p) => p.id === plan)?.label ?? "Premium Pass";
}

export function planShort(plan: string | null | undefined): string {
  return PLAN_LIST.find((p) => p.id === plan)?.short ?? "Premium";
}
