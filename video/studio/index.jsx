import React from "react";
import {
  AbsoluteFill,
  Composition,
  Img,
  OffthreadVideo,
  Sequence,
  registerRoot,
  staticFile,
  useCurrentFrame,
  interpolate,
} from "remotion";

const lime = "#dafa20",
  paper = "#f6efdf",
  ink = "#151515";
const fps = 30;
const at = (seconds) => Math.round(seconds * fps);
const chapters = [
  [0, "Checkout"],
  [8.76, "Plan"],
  [28.32, "Edit"],
  [39.24, "Test"],
  [45.16, "Resume"],
];

// Output start, source in/out in seconds, then a window in the 1920 × 1080 VHS take.
// Keep the terminal pixels intact. Cut away the blank rows between input and history.
const cuts = [
  [8.76, 0, 3.94, 45, 28, 720, 151, "~/checkout   /   panda"],
  [11.34, 3.94, 4.19, 42, 790, 808, 148, "Esc    :plan    Enter"],
  [13.86, 4.32, 6.12, 48, 37, 820, 178, "Plan mode"],
  [
    15.22,
    6.12,
    9.39,
    44,
    770,
    1564,
    168,
    "i    /    Ask about the empty basket",
  ],
  [19.9, 9.51, 11.53, 40, 216, 1564, 193, "Panda reads pricing.rb"],
  [21.92, 11.53, 15.09, 44, 256, 1010, 153, "Free delivery from £50"],
  [25.48, 15.09, 17.93, 68, 256, 765, 153, "The comparison is backwards"],
  [28.32, 28.84, 29.22, 42, 790, 920, 148, "Esc    :code    Enter"],
  [30.3, 29.25, 30.12, 42, 480, 780, 100, "Code mode"],
  [
    31.36,
    30.13,
    32.38,
    43,
    770,
    1120,
    168,
    "Ask for the fix and a regression test",
  ],
  [35.04, 32.52, 33.74, 36, 293, 1100, 265, "Panda edits pricing.rb"],
  [36.26, 33.74, 36.72, 48, 408, 791, 150, "The diff    /    < becomes >="],
  [
    39.24,
    36.72,
    38.75,
    38,
    558,
    1160,
    243,
    "Ruby    /    Four checks in pence",
  ],
  [42.48, 38.75, 40.1, 76, 596, 940, 192, "£50 qualifies for free delivery"],
  [45.16, 43.82, 46.52, 45, 28, 720, 151, "~/checkout   /   Reopen Panda"],
  [47.96, 46.56, 46.93, 42, 790, 910, 148, "Esc    :resume    Enter"],
  [49.62, 46.97, 49.85, 163, 222, 1595, 235, "Search saved conversations"],
  [50.8, 49.85, 50.55, 166, 220, 1030, 122, "Search    /    empty basket"],
  [52.6, 50.56, 54.24, 168, 232, 1590, 556, "Enter    /    Open the match"],
  [
    54.68,
    54.42,
    56.0,
    42,
    38,
    1660,
    219,
    "Session 1    /    Original question",
  ],
  [56.24, 56.0, 56.73, 40, 328, 1120, 230, "Session 1    /    Saved edit"],
  [
    56.92,
    56.73,
    59.81,
    40,
    558,
    1156,
    243,
    "Session 1    /    All four checks passed",
  ],
];

function Shot({ cut, frames }) {
  const [, from, to, x, y, w, h, label] = cut;
  const frame = useCurrentFrame();
  const scale = Math.min(1176 / w, 350 / h);
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 128,
          left: 52,
          fontSize: 31,
          color: lime,
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          top: 186,
          left: 50,
          width: 1180,
          height: 360,
          background: "#141413",
          borderBlock: "2px solid #77776b",
          overflow: "hidden",
        }}
      >
        <OffthreadVideo
          muted
          src={staticFile("session.mp4")}
          trimBefore={at(from)}
          playbackRate={((to - from) * fps) / frames}
          style={{
            position: "absolute",
            left: 2 - x * scale,
            top: (356 - h * scale) / 2 - y * scale,
            width: 1920 * scale,
            height: 1080 * scale,
            clipPath: `inset(${y * scale}px ${(1920 - x - w) * scale}px ${(1080 - y - h) * scale}px ${x * scale}px)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            height: 3,
            width: interpolate(frame, [0, frames], [0, 1180]),
            background: lime,
          }}
        />
      </div>
    </>
  );
}
function Film() {
  const frame = useCurrentFrame();
  const stage = chapters.findLast(([time]) => frame >= at(time))[1];
  return (
    <AbsoluteFill
      style={{
        background: ink,
        color: paper,
        fontFamily: "Courier,monospace",
        fontWeight: 700,
        padding: "41px 52px",
      }}
    >
      <style>{`@font-face{font-family:Anton;src:url(${staticFile("anton-latin-400-normal.woff2")})}`}</style>
      <div
        style={{ display: "flex", alignItems: "center", gap: 26, fontSize: 27 }}
      >
        <span
          style={{
            fontSize: 37,
            background: lime,
            color: ink,
            padding: "3px 18px",
            transform: "rotate(-3deg)",
          }}
        >
          Panda
        </span>
        {chapters.map(([, name]) => (
          <span
            key={name}
            style={{
              color: name === stage ? lime : paper,
              opacity: name === stage ? 1 : 0.68,
            }}
          >
            {name}
          </span>
        ))}
      </div>
      {frame < at(cuts[0][0]) && (
        <>
          <Img
            src={staticFile("panda.webp")}
            style={{
              position: "absolute",
              width: 685,
              right: -66,
              top: 14,
              mixBlendMode: "screen",
            }}
          />
          <div
            style={{
              font: "400 99px/1.04 Anton",
              textTransform: "uppercase",
              margin: "46px 0 32px",
            }}
          >
            The empty
            <br />
            basket bug
          </div>
          {["£0.00     Free delivery", "£60.00    £3.99 postage"].map(
            (line, i) =>
              frame >= at(i ? 2.54 : 0) && (
                <div
                  key={line}
                  style={{
                    fontSize: 44,
                    whiteSpace: "pre",
                    width: "fit-content",
                    padding: "5px 9px",
                    background: i === Number(frame >= at(2.54)) ? lime : ink,
                    color: i === Number(frame >= at(2.54)) ? ink : paper,
                  }}
                >
                  {line}
                </div>
              ),
          )}
        </>
      )}
      <AbsoluteFill
        style={{ background: `url(${staticFile("paper.png")})`, opacity: 0.07 }}
      />
      {cuts.map((cut, i) => {
        const start = at(cut[0]),
          frames = at(cuts[i + 1]?.[0] ?? 60) - start;
        return (
          <Sequence key={start} from={start} durationInFrames={frames}>
            <Shot cut={cut} frames={frames} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="Basket"
    component={Film}
    durationInFrames={1800}
    fps={fps}
    width={1280}
    height={720}
  />
));
