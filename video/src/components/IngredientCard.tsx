import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Ingredient } from "../schema/recipeSchema";

type IngredientCardProps = {
  ingredient: Ingredient;
  index: number;
  accentColor: string;
  fontFamily: string;
};

export const IngredientCard: React.FC<IngredientCardProps> = ({
  ingredient,
  index,
  accentColor,
  fontFamily,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.7 },
  });

  const opacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const translateY = interpolate(entrance, [0, 1], [36, 0]);
  const scale = interpolate(entrance, [0, 1], [0.94, 1]);
  const top = 280 + index * 118;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top,
          opacity,
          scale,
          translate: `0px ${translateY}px`,
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "22px 26px",
          borderRadius: 28,
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          border: `1px solid ${accentColor}22`,
          boxShadow: "0 18px 40px rgba(15, 23, 42, 0.08)",
          fontFamily,
        }}
      >
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            backgroundColor: `${accentColor}14`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {ingredient.imageSrc ? (
            <Img
              src={staticFile(ingredient.imageSrc)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <span style={{ fontSize: 34, lineHeight: 1 }}>
              {ingredient.icon ?? "•"}
            </span>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <div
            style={{
              fontSize: 36,
              fontWeight: 700,
              color: "#0F172A",
              letterSpacing: "-0.02em",
              lineHeight: 1.1,
            }}
          >
            {ingredient.name}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 500,
              color: accentColor,
              lineHeight: 1.2,
            }}
          >
            {ingredient.amount}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
