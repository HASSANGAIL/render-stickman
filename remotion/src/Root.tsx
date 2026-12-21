import React from "react";
import { Composition } from "remotion";
import { StickStory, calculateStickMetadata } from "./stick/StickStory.tsx";

export const Root: React.FC = () => (
  <>
    {/* Stick-man story template. Real videos come in through --props (render-stick.mjs);
        the default below is only a small preview so the Studio has something to show. */}
    <Composition
      id="StickStory"
      component={StickStory}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
      calculateMetadata={calculateStickMetadata}
      defaultProps={{
        voiceFile: null,
        video: {
          id: "stick-preview",
          kind: "stick",
          series: { part: 1, of: 2 },
          lines: [
            { text: "Every airliner carries a black box.", pose: "hold", prop: { kind: "box", color: "flip" }, label: "THE BLACK BOX" },
            { text: "It's bright orange.", pose: ["shocked", "point"], prop: { kind: "box", color: "orange", sonar: true } },
          ],
        },
        timing: {
          duration: 10,
          lines: [
            { i: 0, start: 0, end: 4, words: [{ w: "Every", start: 0.1, end: 0.4 }, { w: "airliner", start: 0.4, end: 1.0 }, { w: "carries", start: 1.0, end: 1.4 }, { w: "a", start: 1.4, end: 1.5 }, { w: "black", start: 1.5, end: 1.9 }, { w: "box.", start: 1.9, end: 2.4 }] },
            { i: 1, start: 5, end: 9, words: [{ w: "It's", start: 5.1, end: 5.4 }, { w: "bright", start: 5.4, end: 5.9 }, { w: "orange.", start: 5.9, end: 6.6 }] },
          ],
        },
      }}
    />
  </>
);
