import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type TitleIntroProps = {
  title: string;
  accentColor: string;
  fontFamily: string;
  visibleUntilSec: number;
};

export const TitleIntro: React.FC<TitleIntroProps> = ({
  title,
  accentColor,
  fontFamily,
  visibleUntilSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hideAt = Math.round(visibleUntilSec * fps);

  const opacity = interpolate(
    frame,
    [0, 12, hideAt - 10, hideAt],
    [0, 1, 1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    },
  );

  const translateY = interpolate(frame, [0, 14], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  if (frame > hideAt) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 90px",
        opacity,
        translate: `0px ${translateY}px`,
        fontFamily,
      }}
    >
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: accentColor,
          marginBottom: 22,
        }}
      >
        Receta rápida
      </div>
      <h1
        style={{
          margin: 0,
          textAlign: "center",
          fontSize: 84,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: "-0.04em",
          color: "#0F172A",
        }}
      >
        {title}
      </h1>
    </AbsoluteFill>
  );
};
