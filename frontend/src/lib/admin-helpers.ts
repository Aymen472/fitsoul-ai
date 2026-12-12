export function formatRevenueSummary(pkr: number, usd: number): string {
  const parts: string[] = [];
  if (pkr > 0) {
    parts.push(`Rs. ${Math.round(pkr).toLocaleString("en-US")}`);
  }
  if (usd > 0) {
    parts.push(`$${usd.toFixed(2)}`);
  }
  if (parts.length === 0) {
    return "Rs. 0";
  }
  return parts.join(" + ");
}

export function formatUsdCost(usd: number): string {
  if (usd <= 0) {
    return "$0.00";
  }
  if (usd < 0.01) {
    return `$${usd.toFixed(4)}`;
  }
  return `$${usd.toFixed(2)}`;
}

export function summarizeDeletionCount(recordsRemoved: Record<string, number>): number {
  return Object.values(recordsRemoved).reduce(
    (sum, count) => sum + (Number.isFinite(count) ? count : 0),
    0,
  );
}

/** Categories used by data/foods/pakistani_foods.csv; the meal planner pools foods by these. */
export const FOOD_CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: "bread", label: "Bread / Roti" },
  { value: "rice", label: "Rice / Pulao" },
  { value: "daal", label: "Daal & Lentils" },
  { value: "sabzi", label: "Sabzi / Vegetables" },
  { value: "meat", label: "Meat, Chicken & Fish" },
  { value: "eggs_dairy", label: "Eggs & Dairy" },
  { value: "breakfast", label: "Breakfast" },
  { value: "snacks", label: "Snacks & Nuts" },
  { value: "street_food", label: "Street Food" },
  { value: "fruit", label: "Fruit" },
  { value: "beverage", label: "Beverage / Chai" },
  { value: "sweets", label: "Sweets" },
  { value: "salad_condiment", label: "Salad, Raita & Chutney" },
];

/** Category choices for the editor, keeping an existing unknown category selectable. */
export function buildFoodCategoryOptions(current: string): { value: string; label: string }[] {
  const key = current.trim();
  if (!key || FOOD_CATEGORY_OPTIONS.some((opt) => opt.value === key)) {
    return FOOD_CATEGORY_OPTIONS;
  }
  return [...FOOD_CATEGORY_OPTIONS, { value: key, label: `${key} (custom)` }];
}
