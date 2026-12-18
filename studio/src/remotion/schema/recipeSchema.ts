import { z } from "zod";

const hexColor = z
  .string()
  .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, "Color hex inválido");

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

/** Schema used by Remotion render + Studio editor */
export const recipeSchema = z.object({
  title: z.string().min(1),
  durationInSeconds: z.number().positive(),
  accentColor: hexColor,
  backgroundColor: hexColor,
  audioSrc: z.string(),
  voiceoverScript: z.string().optional(),
  ingredients: z.array(ingredientSchema),
  steps: z.array(stepSchema),
  captions: z.array(captionSchema).optional(),
});

/** Schema for AI structured output (no audio required yet) */
export const aiRecipeSchema = recipeSchema
  .omit({ audioSrc: true })
  .extend({
    audioSrc: z.string().optional(),
    voiceoverScript: z.string().min(1),
  });

export type Ingredient = z.infer<typeof ingredientSchema>;
export type RecipeStep = z.infer<typeof stepSchema>;
export type Caption = z.infer<typeof captionSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type AiRecipe = z.infer<typeof aiRecipeSchema>;
