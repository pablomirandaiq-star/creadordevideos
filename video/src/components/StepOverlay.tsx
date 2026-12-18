import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { RecipeStep } from "../schema/recipeSchema";

type StepOverlayProps = {
  step: RecipeStep;
  accentColor: string;
  fontFamily: string;
};

export const StepOverlay: React.FC<StepOverlayProps> = ({
  step,
  accentColor,
  fontFamily,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 0.35 * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const fadeOut = interpolate(
    frame,
    [durationInFrames - 0.35 * fps, durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    },
  );

  const opacity = Math.min(fadeIn, fadeOut);
  const translateY = interpolate(fadeIn, [0, 1], [28, 0]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          bottom: 280,
          opacity,
          translate: `0px ${translateY}px`,
          padding: "28px 30px",
          borderRadius: 30,
          backgroundColor: "rgba(15, 23, 42, 0.88)",
          fontFamily,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
            padding: "8px 16px",
            borderRadius: 999,
            backgroundColor: accentColor,
            color: "#fff",
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          Paso {step.number}
        </div>
        <div
          style={{
            color: "#F8FAFC",
            fontSize: 40,
            fontWeight: 600,
            lineHeight: 1.25,
            letterSpacing: "-0.02em",
          }}
        >
          {step.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
