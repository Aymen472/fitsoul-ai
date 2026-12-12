import { afterEach, describe, expect, it, vi } from "vitest";

import type { GroceryItem, ProfileRecord, ValidatedMealPlan, WeeklyMealPlan } from "@/lib/api";
import {
  buildMealPlanSignature,
  computeGroceryProgress,
  extractGroceryMetadata,
  formatGroceryCategoryLabel,
  getDayLabel,
  groupGroceryByCategory,
  loadCachedWeeklyPlan,
  rebuildWeeklyGroceryList,
  saveCachedWeeklyPlan,
} from "@/lib/meal-plan-helpers";

describe("meal plan helpers", () => {
  it("formats day indices and grocery categories cleanly", () => {
    expect(getDayLabel(0)).toBe("Day 1");
    expect(getDayLabel(6)).toBe("Day 7");

    expect(formatGroceryCategoryLabel("daal")).toBe("Daal & Lentils");
    expect(formatGroceryCategoryLabel("eggs_dairy")).toBe("Eggs, Milk & Dahi");
    expect(formatGroceryCategoryLabel("custom_spices")).toBe("Custom Spices");
    expect(formatGroceryCategoryLabel("meat")).toBe("Meat, Chicken & Fish");
    expect(formatGroceryCategoryLabel("beverage")).toBe("Chai & Drinks");
  });

  it("groups groceries by aisle label and sorts items alphabetically", () => {
    const items: GroceryItem[] = [
      {
        food_id: "roti_whole_wheat",
        name: "Whole Wheat Roti",
        urdu_name: "روٹی",
        category: "bread",
        total_servings: 7,
        total_grams: 315,
      },
      {
        food_id: "daal_moong",
        name: "Daal Moong",
        urdu_name: "دال مونگ",
        category: "daal",
        total_servings: 3,
        total_grams: 450,
      },
      {
        food_id: "boiled_egg",
        name: "Boiled Egg",
        urdu_name: "ابلا انڈا",
        category: "eggs_dairy",
        total_servings: 6,
        total_grams: 300,
      },
    ];

    const groups = groupGroceryByCategory(items);
    expect(groups.map((g) => g.label)).toEqual([
      "Daal & Lentils",
      "Eggs, Milk & Dahi",
      "Roti, Bread & Grains",
    ]);
    expect(groups[0].items[0].food_id).toBe("daal_moong");
  });

  it("extracts metadata, rebuilds weekly grocery totals across swapped days, and tracks progress", () => {
    const initialGrocery: GroceryItem[] = [
      {
        food_id: "boiled_egg",
        name: "Boiled Egg",
        urdu_name: "ابلا انڈا",
        category: "eggs_dairy",
        total_servings: 2,
        total_grams: 100,
      },
      {
        food_id: "daal_moong",
        name: "Daal Moong",
        urdu_name: "دال مونگ",
        category: "daal",
        total_servings: 1.5,
        total_grams: 225,
      },
    ];
    const meta = extractGroceryMetadata(initialGrocery);

    const days: ValidatedMealPlan[] = [
      {
        meals: [
          {
            meal_type: "breakfast",
            items: [
              {
                food_id: "boiled_egg",
                name: "Boiled Egg",
                servings: 2,
                grams: 100,
                kcal: 156,
                protein: 12.6,
                carbs: 1.1,
                fat: 10.6,
                fiber: 0,
                sodium_mg: 124,
              },
            ],
            kcal: 156,
            protein: 12.6,
            carbs: 1.1,
            fat: 10.6,
            fiber: 0,
            sodium_mg: 124,
          },
          {
            meal_type: "lunch",
            items: [
              {
                food_id: "daal_moong",
                name: "Daal Moong",
                servings: 1.5,
                grams: 225,
                kcal: 225,
                protein: 15,
                carbs: 36,
                fat: 1.5,
                fiber: 9,
                sodium_mg: 300,
              },
            ],
            kcal: 225,
            protein: 15,
            carbs: 36,
            fat: 1.5,
            fiber: 9,
            sodium_mg: 300,
          },
        ],
        total_kcal: 381,
        total_protein_g: 27.6,
        total_carbs_g: 37.1,
        total_fat_g: 12.1,
        total_fiber_g: 9,
        total_sodium_mg: 424,
        notes: "",
        used_fallback: true,
        attempts_used: 1,
      },
    ];

    const rebuilt = rebuildWeeklyGroceryList(days, meta);
    expect(rebuilt).toHaveLength(2);
    const daal = rebuilt.find((i) => i.food_id === "daal_moong");
    expect(daal).toMatchObject({
      urdu_name: "دال مونگ",
      category: "daal",
      total_servings: 1.5,
      total_grams: 225,
    });

    expect(computeGroceryProgress(rebuilt, { daal_moong: true })).toEqual({
      checked: 1,
      total: 2,
      percent: 50,
    });
    expect(computeGroceryProgress([], {})).toEqual({
      checked: 0,
      total: 0,
      percent: 0,
    });
  });
});

function makeProfileRecord(overrides: { calories?: number; allergies?: string[] } = {}): ProfileRecord {
  return {
    user_id: "u1",
    email: null,
    full_name: null,
    phone: null,
    profile: {
      age: 28,
      gender: "female",
      height_cm: 165,
      weight_kg: 75,
      activity_level: "sedentary",
      goal: "lose",
      conditions: ["pcos"],
      high_risk_conditions: [],
      is_pregnant: false,
      on_regular_medication: false,
      diet_type: "non_veg",
      allergies: overrides.allergies ?? [],
      dislikes: [],
      timezone: "Asia/Karachi",
      bmi: 27.5,
      is_high_risk: false,
      high_risk_reasons: [],
      supplements_allowed: true,
    },
    targets: {
      calories: overrides.calories ?? 1376,
      bmr: 1480,
      tdee: 1776,
      protein_g: 103,
      carbs_g: 103,
      fat_g: 61,
      fiber_g: 30,
      water_ml: 2625,
      sodium_mg_max: 2300,
      max_carbs_per_meal_g: null,
      forbidden_tags: [],
      required_tags: [],
      applied_rules: ["pcos"],
      warnings: [],
    },
  };
}

describe("weekly meal plan cache", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("changes the plan signature when plan-shaping profile fields change", () => {
    const base = buildMealPlanSignature(makeProfileRecord());
    expect(buildMealPlanSignature(makeProfileRecord())).toBe(base);
    expect(buildMealPlanSignature(makeProfileRecord({ calories: 1500 }))).not.toBe(base);
    expect(buildMealPlanSignature(makeProfileRecord({ allergies: ["nuts"] }))).not.toBe(base);
  });

  it("reuses a cached week only while the signature matches", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
      },
    });

    const plan = { days: [{ day: 1 }], grocery_list: [] } as unknown as WeeklyMealPlan;
    expect(loadCachedWeeklyPlan("u1", "sig-a")).toBeNull();

    saveCachedWeeklyPlan("u1", "sig-a", plan);
    expect(loadCachedWeeklyPlan("u1", "sig-a")).toEqual(plan);
    expect(loadCachedWeeklyPlan("u1", "sig-b")).toBeNull();
    expect(loadCachedWeeklyPlan("u2", "sig-a")).toBeNull();
  });
});
