import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import { RecipeVideo } from "./RecipeVideo";
import { recipeSchema, type Recipe } from "./schema/recipeSchema";
import ejemploReceta from "./data/ejemplo-receta.json";

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;

const calculateMetadata: CalculateMetadataFunction<Recipe> = ({ props }) => {
  const durationInFrames = Math.max(
    1,
    Math.ceil(props.durationInSeconds * FPS),
  );

  return {
    durationInFrames,
    props,
  };
};

export const MyComposition: React.FC = () => {
  return (
    <Composition
      id="RecipeVideo"
      component={RecipeVideo}
      schema={recipeSchema}
      durationInFrames={Math.ceil(ejemploReceta.durationInSeconds * FPS)}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={ejemploReceta}
      calculateMetadata={calculateMetadata}
    />
  );
};
