"use client";

import { Player } from "@remotion/player";
import { RecipeVideo } from "@/remotion/RecipeVideo";
import type { Recipe } from "@/remotion/schema/recipeSchema";

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;

type RecipePreviewProps = {
  recipe: Recipe;
};

export function RecipePreview({ recipe }: RecipePreviewProps) {
  const durationInFrames = Math.max(
    1,
    Math.ceil(recipe.durationInSeconds * FPS),
  );

  return (
    <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-2xl border border-border bg-black shadow-lg">
      <Player
        component={RecipeVideo}
        inputProps={recipe}
        durationInFrames={durationInFrames}
        compositionWidth={WIDTH}
        compositionHeight={HEIGHT}
        fps={FPS}
        controls
        style={{ width: "100%", aspectRatio: "9 / 16" }}
        acknowledgeRemotionLicense
      />
    </div>
  );
}
