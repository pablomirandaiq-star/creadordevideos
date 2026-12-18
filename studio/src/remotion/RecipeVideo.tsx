import React from "react";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/Outfit";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import { Captions } from "./components/Captions";
import { IngredientCard } from "./components/IngredientCard";
import { ProgressBar } from "./components/ProgressBar";
import { StepOverlay } from "./components/StepOverlay";
import { TitleIntro } from "./components/TitleIntro";
import type { Recipe } from "./schema/recipeSchema";

const { fontFamily } = loadFont("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

function resolveAudioSrc(audioSrc: string): string | null {
  if (!audioSrc) return null;
  if (audioSrc.startsWith("media:")) {
    return `/api/media/${audioSrc.slice("media:".length)}`;
  }
  if (audioSrc.startsWith("/") || audioSrc.startsWith("http")) {
    return audioSrc;
  }
  return staticFile(audioSrc);
}

export const RecipeVideo: React.FC<Recipe> = ({
  title,
  accentColor,
  backgroundColor,
  audioSrc,
  ingredients,
  steps,
  captions = [],
}) => {
  const { fps } = useVideoConfig();
  const firstIngredientAt =
    ingredients.length > 0
      ? Math.min(...ingredients.map((item) => item.startAtSec))
      : 3.5;
  const resolvedAudio = resolveAudioSrc(audioSrc);

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        fontFamily,
      }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 20% 10%, ${accentColor}18 0%, transparent 42%), radial-gradient(circle at 90% 80%, ${accentColor}12 0%, transparent 36%), ${backgroundColor}`,
        }}
      />

      {resolvedAudio ? <Audio src={resolvedAudio} /> : null}

      <TitleIntro
        title={title}
        accentColor={accentColor}
        fontFamily={fontFamily}
        visibleUntilSec={Math.max(3.2, firstIngredientAt - 0.2)}
      />

      {ingredients.map((ingredient, index) => (
        <Sequence
          key={`${ingredient.name}-${ingredient.startAtSec}`}
          from={Math.round(ingredient.startAtSec * fps)}
          layout="none"
        >
          <IngredientCard
            ingredient={ingredient}
            index={index}
            accentColor={accentColor}
            fontFamily={fontFamily}
          />
        </Sequence>
      ))}

      {steps.map((step) => (
        <Sequence
          key={`step-${step.number}`}
          from={Math.round(step.startAtSec * fps)}
          durationInFrames={Math.max(1, Math.round(step.durationSec * fps))}
          layout="none"
        >
          <StepOverlay
            step={step}
            accentColor={accentColor}
            fontFamily={fontFamily}
          />
        </Sequence>
      ))}

      <Captions captions={captions} fontFamily={fontFamily} />
      <ProgressBar accentColor={accentColor} />
    </AbsoluteFill>
  );
};
