import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Caption } from "../schema/recipeSchema";

type CaptionsProps = {
  captions: Caption[];
  fontFamily: string;
};

export const Captions: React.FC<CaptionsProps> = ({ captions, fontFamily }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const active = captions.find(
    (caption) => currentSec >= caption.startAtSec && currentSec < caption.endAtSec,
  );

  if (!active) {
    return null;
  }

  const localFrame = frame - Math.round(active.startAtSec * fps);
  const opacity = interpolate(localFrame, [0, 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          bottom: 140,
          opacity,
          textAlign: "center",
          fontFamily,
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "14px 22px",
            borderRadius: 18,
            backgroundColor: "rgba(15, 23, 42, 0.78)",
            color: "#FFFFFF",
            fontSize: 34,
            fontWeight: 600,
            lineHeight: 1.25,
            letterSpacing: "-0.01em",
          }}
        >
          {active.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
