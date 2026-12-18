import { z } from "zod";
import { zColor } from "@remotion/zod-types";

export const ingredientSchema = z.object({
  name: z.string(),
  amount: z.string(),
  startAtSec: z.number().nonnegative(),
  icon: z.string().optional(),
  imageSrc: z.string().optional(),
});

export const stepSchema = z.object({
  number: z.number().int().positive(),
  text: z.string(),
  startAtSec: z.number().nonnegative(),
  durationSec: z.number().positive(),
});

export const captionSchema = z.object({
  text: z.string(),
  startAtSec: z.number().nonnegative(),
  endAtSec: z.number().positive(),
});

export const recipeSchema = z.object({
  title: z.string(),
  durationInSeconds: z.number().positive(),
  accentColor: zColor(),
  backgroundColor: zColor(),
  audioSrc: z.string(),
  ingredients: z.array(ingredientSchema),
  steps: z.array(stepSchema),
  captions: z.array(captionSchema).optional(),
});

export type Ingredient = z.infer<typeof ingredientSchema>;
export type RecipeStep = z.infer<typeof stepSchema>;
export type Caption = z.infer<typeof captionSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
