import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";

loadFont({ family: "Instrument Serif", url: staticFile("fonts/InstrumentSerif-400-normal-latin.woff2"), weight: "400" });
loadFont({ family: "Instrument Serif", url: staticFile("fonts/InstrumentSerif-400-italic-latin.woff2"), weight: "400", style: "italic" });
loadFont({ family: "Instrument Sans", url: staticFile("fonts/InstrumentSans-400_700-normal-latin.woff2"), weight: "400 700" });
loadFont({ family: "Instrument Sans", url: staticFile("fonts/InstrumentSans-400_700-italic-latin.woff2"), weight: "400 700", style: "italic" });
loadFont({ family: "JetBrains Mono", url: staticFile("fonts/JetBrainsMono-400_700-normal-latin.woff2"), weight: "400 700" });

const C = {
  canvas: "#eef0e8",
  paper: "#f7f8f1",
  panel: "#fbfcf6",
  ink: "#15180f",
  muted: "#5c6458",
  line: "#d3d8cb",
  lime: "#4a7000",
  acid: "#c8ff3e",
};

const serif = '"Instrument Serif", Georgia, serif';
const sans = '"Instrument Sans", Helvetica, Arial, sans-serif';
const mono = '"JetBrains Mono", ui-monospace, monospace';

const FPS = 30;
const at = (s: number) => Math.round(s * FPS);

const fadeUp = (frame: number, start: number, dist = 34, dur = 20) => {
  const p = interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` };
};

const Mark: React.FC<{ size?: number; shadow?: boolean }> = ({ size = 52, shadow = true }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.3,
      background: C.acid,
      display: "grid",
      placeItems: "center",
      boxShadow: shadow ? "0 14px 34px rgba(74,112,0,0.22)" : undefined,
      flexShrink: 0,
    }}
  >
    <span
      style={{
        fontFamily: mono,
        fontWeight: 700,
        fontSize: size * 0.46,
        color: C.ink,
        letterSpacing: "-0.08em",
      }}
    >
      {"{}"}
    </span>
  </div>
);

const BrandTag: React.FC<{ frame: number }> = ({ frame }) => (
  <div
    style={{
      position: "absolute",
      left: 54,
      top: 42,
      display: "flex",
      alignItems: "center",
      gap: 14,
      padding: "9px 22px 9px 10px",
      borderRadius: 999,
      background: "rgba(251,252,246,0.94)",
      border: `1px solid ${C.line}`,
      boxShadow: "0 12px 30px rgba(21,24,15,0.08)",
      ...fadeUp(frame, 0, 14),
    }}
  >
    <Mark size={38} shadow={false} />
    <div>
      <div style={{ fontFamily: serif, fontSize: 25, lineHeight: 1, color: C.ink }}>SyntaxLab</div>
      <div
        style={{
          fontFamily: mono,
          fontSize: 9.5,
          letterSpacing: "0.18em",
          color: C.muted,
          marginTop: 4,
        }}
      >
        LAB / PYTHON
      </div>
    </div>
  </div>
);

const Caption: React.FC<{
  frame: number;
  kicker: string;
  title: React.ReactNode;
  body: React.ReactNode;
  width?: number;
  titleSize?: number;
  delay?: number;
  style?: React.CSSProperties;
  tone?: "panel" | "plain";
}> = ({ frame, kicker, title, body, width = 820, titleSize = 58, delay = 0, style, tone = "panel" }) => (
  <div
    style={{
      position: tone === "panel" ? "absolute" : "relative",
      width,
      padding: tone === "panel" ? "30px 36px 32px" : 0,
      borderRadius: 22,
      background: tone === "panel" ? "rgba(251,252,246,0.95)" : "transparent",
      border: tone === "panel" ? `1px solid ${C.line}` : "none",
      boxShadow: tone === "panel" ? "0 34px 70px rgba(21,24,15,0.14)" : "none",
      ...style,
    }}
  >
    <div style={{ ...fadeUp(frame, delay, 16, 14), display: "flex", alignItems: "center", gap: 10 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 999,
          background: C.lime,
          boxShadow: "0 0 14px rgba(74,112,0,0.5)",
        }}
      />
      <span
        style={{
          fontFamily: mono,
          fontSize: 13,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: C.lime,
        }}
      >
        {kicker}
      </span>
    </div>
    <div
      style={{
        fontFamily: serif,
        fontSize: titleSize,
        lineHeight: 0.98,
        color: C.ink,
        marginTop: 14,
        ...fadeUp(frame, delay + 6, 22, 18),
      }}
    >
      {title}
    </div>
    <div
      style={{
        fontFamily: sans,
        fontSize: 21,
        lineHeight: 1.45,
        color: C.muted,
        marginTop: 16,
        maxWidth: width - 20,
        ...fadeUp(frame, delay + 14, 18, 18),
      }}
    >
      {body}
    </div>
  </div>
);

const Shot: React.FC<{
  src: string;
  zoomFrom?: number;
  zoomTo?: number;
  origin?: string;
  style?: React.CSSProperties;
}> = ({ src, zoomFrom = 1, zoomTo = 1.05, origin = "50% 45%", style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 150], [0, 1], { extrapolateRight: "clamp" });
  const scale = zoomFrom + (zoomTo - zoomFrom) * p;
  return (
    <Img
      src={staticFile(src)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: `scale(${scale})`,
        transformOrigin: origin,
        ...style,
      }}
    />
  );
};

const URLPill: React.FC<{ frame: number; delay?: number; style?: React.CSSProperties }> = ({
  frame,
  delay = 20,
  style,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      fontFamily: mono,
      fontSize: 20,
      letterSpacing: "0.02em",
      color: C.ink,
      background: C.panel,
      border: `1px solid ${C.line}`,
      borderRadius: 999,
      padding: "14px 24px",
      boxShadow: "0 16px 34px rgba(21,24,15,0.09)",
      ...fadeUp(frame, delay, 16),
      ...style,
    }}
  >
    <span style={{ width: 8, height: 8, borderRadius: 999, background: C.lime }} />
    syntaxlab-code.vercel.app
  </div>
);

const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const wipe = spring({ frame, fps: FPS, config: { damping: 20, stiffness: 90 }, durationInFrames: 26 });
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", inset: "0 0 320px 0", overflow: "hidden" }}>
        <Shot src="img/light-hero.png" zoomFrom={1.02} zoomTo={1.07} origin="50% 40%" />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(247,248,241,0) 72%, rgba(247,248,241,0.55) 92%, #f7f8f1 100%)",
          }}
        />
      </div>
      <BrandTag frame={frame} />
      <div
        style={{
          position: "absolute",
          left: 92,
          bottom: 76,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          width: 1736,
        }}
      >
        <div style={{ width: 1120 }}>
          <div
            style={{
              fontFamily: mono,
              fontSize: 13,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: C.lime,
              ...fadeUp(frame, 26, 14),
            }}
          >
            A small lab for college students
          </div>
          <div
            style={{
              fontFamily: serif,
              fontSize: 68,
              lineHeight: 1,
              color: C.ink,
              marginTop: 12,
              ...fadeUp(frame, 32, 26),
            }}
          >
            Read it. Pass the gate.
            <br />
            <span style={{ fontStyle: "italic", color: C.lime }}>Then make it run.</span>
          </div>
          <div
            style={{
              fontFamily: sans,
              fontSize: 22,
              color: C.muted,
              marginTop: 12,
              ...fadeUp(frame, 42, 18),
            }}
          >
            Roster-gated Python lessons, a five-question quiz, and code that executes in the browser.
          </div>
        </div>
        <div style={{ transform: `scale(${0.94 + wipe * 0.06})`, transformOrigin: "100% 100%" }}>
          <URLPill frame={frame} delay={52} />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 4,
          width: `${interpolate(frame, [0, 131], [0, 100], { extrapolateRight: "clamp" })}%`,
          background: C.acid,
        }}
      />
    </AbsoluteFill>
  );
};

const SceneDashboard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = spring({ frame: frame - 6, fps, config: { damping: 18, stiffness: 80 }, durationInFrames: 55 });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(135deg, ${C.paper} 0%, ${C.canvas} 100%)` }}>
      <div
        style={{
          position: "absolute",
          right: -180,
          top: -220,
          width: 900,
          height: 900,
          borderRadius: 999,
          background: "radial-gradient(circle, rgba(200,255,62,0.28), transparent 65%)",
          filter: "blur(20px)",
        }}
      />
      <BrandTag frame={frame} />
      <div style={{ position: "absolute", left: 104, top: 250, width: 700 }}>
        <Caption
          frame={frame}
          kicker="01 · Your roadmap"
          title={
            <>
              Lessons unlock
              <br />
              <span style={{ fontStyle: "italic", color: C.lime }}>in order.</span>
            </>
          }
          body="Read the notes, pass the quiz, then solve the coding task. The next lesson opens itself."
          titleSize={72}
          tone="plain"
          width={700}
          delay={10}
        />
        <div
          style={{
            marginTop: 46,
            width: 700,
            opacity: card,
            transform: `translateY(${(1 - card) * 30}px)`,
          }}
        >
          <Img src={staticFile("img/profile-stats.png")} style={{ width: "100%", borderRadius: 16 }} />
        </div>
        <div
          style={{
            marginTop: 22,
            display: "flex",
            gap: 12,
            ...fadeUp(frame, 46, 16),
          }}
        >
          {["2 / 18 solved", "Python track live", "Flow saved per student"].map((t, i) => (
            <div
              key={t}
              style={{
                fontFamily: mono,
                fontSize: 12.5,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: i === 0 ? C.lime : C.muted,
                border: `1px solid ${i === 0 ? "rgba(74,112,0,0.35)" : C.line}`,
                background: i === 0 ? "rgba(200,255,62,0.28)" : "rgba(251,252,246,0.7)",
                borderRadius: 999,
                padding: "10px 16px",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 40,
          top: 118,
          width: 830,
          height: 900,
          borderRadius: 20,
          overflow: "hidden",
          border: `1px solid ${C.line}`,
          boxShadow: "0 50px 90px rgba(21,24,15,0.18)",
          opacity: card,
          transform: `translateX(${(1 - card) * 60}px) translateY(${(1 - card) * 18}px)`,
          background: C.paper,
        }}
      >
        <Img
          src={staticFile("img/dash-left.png")}
          style={{
            width: "100%",
            display: "block",
            maskImage: "linear-gradient(90deg, #000 90%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(90deg, #000 90%, transparent 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(247,248,241,0) 70%, rgba(247,248,241,0.5) 100%)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const SceneNotes: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = spring({ frame: frame - 4, fps, config: { damping: 20, stiffness: 85 }, durationInFrames: 50 });
  const ring = interpolate(frame, [36, 48, 60, 72], [0, 1, 1, 0.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <BrandTag frame={frame} />
      <div style={{ position: "absolute", left: 104, top: 258, width: 690 }}>
        <Caption
          frame={frame}
          kicker="02 · Read the notes"
          title={
            <>
              One idea.
              <br />
              <span style={{ fontStyle: "italic", color: C.lime }}>Then run it.</span>
            </>
          }
          body="Short notes in plain language. Every example has a Run snippet button, so you can see the output immediately."
          titleSize={76}
          tone="plain"
          width={690}
          delay={8}
        />
        <div
          style={{
            marginTop: 40,
            fontFamily: mono,
            fontSize: 13,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: C.muted,
            ...fadeUp(frame, 34, 16),
          }}
        >
          The lesson shows what you should see
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 16, ...fadeUp(frame, 42, 16) }}>
          {["print(\"ticket\")", "print(7)", "print(True)"].map((t) => (
            <div
              key={t}
              style={{
                fontFamily: mono,
                fontSize: 14,
                color: C.ink,
                background: "rgba(21,24,15,0.05)",
                border: `1px solid ${C.line}`,
                borderRadius: 10,
                padding: "10px 14px",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 70,
          top: 132,
          width: 930,
          height: 900,
          borderRadius: 20,
          overflow: "hidden",
          border: `1px solid ${C.line}`,
          boxShadow: "0 50px 90px rgba(21,24,15,0.16)",
          opacity: card,
          transform: `translateX(${(1 - card) * 70}px) scale(${0.97 + card * 0.03})`,
          background: C.paper,
        }}
      >
        <Img
          src={staticFile("img/light-notes.png")}
          style={{
            position: "absolute",
            left: -250,
            top: -80,
            width: 1440,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 480,
            top: 496,
            width: 156,
            height: 54,
            borderRadius: 10,
            border: `2px solid rgba(74,112,0,${ring})`,
            boxShadow: `0 0 0 6px rgba(200,255,62,${0.18 * ring}), 0 0 40px rgba(200,255,62,${0.55 * ring})`,
            opacity: ring,
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          right: 118,
          bottom: 88,
          ...fadeUp(frame, 56, 16),
        }}
      >
        <div
          style={{
            fontFamily: mono,
            fontSize: 12,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: C.muted,
            background: "rgba(251,252,246,0.9)",
            border: `1px solid ${C.line}`,
            borderRadius: 999,
            padding: "10px 16px",
          }}
        >
          Expected output shown under every example
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SceneQuiz: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = spring({ frame: frame - 4, fps, config: { damping: 20, stiffness: 85 }, durationInFrames: 50 });
  const picked = interpolate(frame, [42, 52], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pulse = interpolate(frame, [40, 52, 66, 84], [0, 1, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${C.canvas} 0%, ${C.paper} 70%)` }}>
      <div
        style={{
          position: "absolute",
          left: -200,
          bottom: -260,
          width: 800,
          height: 800,
          borderRadius: 999,
          background: "radial-gradient(circle, rgba(91,72,201,0.12), transparent 65%)",
          filter: "blur(20px)",
        }}
      />
      <BrandTag frame={frame} />
      <div style={{ position: "absolute", left: 104, top: 300, width: 640 }}>
        <Caption
          frame={frame}
          kicker="03 · Pass the gate"
          title={
            <>
              Four of five
              <br />
              <span style={{ fontStyle: "italic", color: C.lime }}>unlocks the lab.</span>
            </>
          }
          body="A short knowledge check before the coding task. Every answer explains itself, right or wrong."
          titleSize={72}
          tone="plain"
          width={640}
          delay={8}
        />
        <div style={{ marginTop: 40, ...fadeUp(frame, 40, 18) }}>
          {[
            ["Gate", "5 questions"],
            ["To pass", "4 correct"],
            ["Unlocks", "Coding lab"],
          ].map(([k, v], i) => (
            <div
              key={k}
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderTop: `1px solid ${C.line}`,
                padding: "13px 0",
                fontFamily: mono,
                fontSize: 14,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                opacity: interpolate(frame, [40 + i * 6, 52 + i * 6], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              <span style={{ color: C.muted }}>{k}</span>
              <span style={{ color: C.ink }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 60,
          top: 250,
          width: 940,
          borderRadius: 18,
          overflow: "hidden",
          opacity: card,
          transform: `translateX(${(1 - card) * 70}px) translateY(${(1 - card) * 16}px)`,
          boxShadow: "0 50px 80px rgba(21,24,15,0.2)",
          border: `1px solid ${C.line}`,
        }}
      >
        <div style={{ position: "relative", width: 940 }}>
          <Img src={staticFile("img/quiz-card-open.png")} style={{ width: 940, display: "block" }} />
          <img
            src={staticFile("img/quiz-card-selected.png")}
            style={{
              position: "absolute",
              inset: 0,
              width: 940,
              display: "block",
              opacity: picked,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 40,
              top: 228,
              width: 860,
              height: 46,
              borderRadius: 12,
              border: `2px solid rgba(74,112,0,${pulse})`,
              boxShadow: `0 0 0 6px rgba(200,255,62,${0.2 * pulse})`,
              opacity: pulse,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 846,
              top: 227,
              transform: `scale(${interpolate(frame, [50, 60], [0.5, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
              opacity: picked,
              width: 46,
              height: 46,
              borderRadius: 999,
              background: C.acid,
              display: "grid",
              placeItems: "center",
              boxShadow: "0 12px 26px rgba(74,112,0,0.3)",
            }}
          >
            <span style={{ fontSize: 23, color: C.ink, fontWeight: 700 }}>✓</span>
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 4,
          width: `${interpolate(frame, [0, 147], [0, 100], { extrapolateRight: "clamp" })}%`,
          background: C.acid,
        }}
      />
    </AbsoluteFill>
  );
};

const SceneLab: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = spring({ frame: frame - 4, fps, config: { damping: 20, stiffness: 85 }, durationInFrames: 50 });
  const out = spring({ frame: frame - 184, fps, config: { damping: 16, stiffness: 110 }, durationInFrames: 22 });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(155deg, ${C.paper} 0%, ${C.canvas} 100%)` }}>
      <div
        style={{
          position: "absolute",
          left: -180,
          bottom: -240,
          width: 780,
          height: 780,
          borderRadius: 999,
          background: "radial-gradient(circle, rgba(200,255,62,0.24), transparent 65%)",
          filter: "blur(24px)",
        }}
      />
      <BrandTag frame={frame} />
      <div style={{ position: "absolute", left: 104, top: 286, width: 680 }}>
        <Caption
          frame={frame}
          kicker="04 · Solve it in the lab"
          title={
            <>
              Write Python.
              <br />
              <span style={{ fontStyle: "italic", color: C.lime }}>Run it.</span>
            </>
          }
          body="Convert the text, add the numbers, print the result. Pyodide executes each run inside a Web Worker — nothing leaves the browser."
          titleSize={78}
          tone="plain"
          width={680}
          delay={8}
        />
        <div style={{ display: "flex", gap: 10, marginTop: 34, ...fadeUp(frame, 40, 16) }}>
          {["REAL RECORDING", "LESSON 03", "5 SECOND GUARD"].map((t) => (
            <div
              key={t}
              style={{
                fontFamily: mono,
                fontSize: 12,
                letterSpacing: "0.12em",
                color: C.muted,
                border: `1px solid ${C.line}`,
                background: "rgba(251,252,246,0.7)",
                borderRadius: 999,
                padding: "9px 14px",
              }}
            >
              {t}
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 40,
            display: "flex",
            alignItems: "center",
            gap: 14,
            ...fadeUp(frame, 52, 16),
          }}
        >
          <div style={{ fontFamily: mono, fontSize: 13, letterSpacing: "0.14em", color: C.lime }}>
            STDOUT
          </div>
          <div style={{ fontFamily: serif, fontSize: 44, lineHeight: 1, color: C.ink }}>15</div>
          <div style={{ fontFamily: sans, fontSize: 17, color: C.muted }}>from int("12") + int("3")</div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 64,
          top: 106,
          width: 960,
          height: 859,
          borderRadius: 20,
          overflow: "hidden",
          border: `1px solid ${C.line}`,
          background: C.paper,
          boxShadow: "0 50px 90px rgba(21,24,15,0.18)",
          opacity: card,
          transform: `translateX(${(1 - card) * 70}px) scale(${0.97 + card * 0.03})`,
        }}
      >
        <OffthreadVideo
          src={staticFile("video/lab.mp4")}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div
          style={{
            position: "absolute",
            right: 22,
            top: 20,
            fontFamily: mono,
            fontSize: 11,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: C.muted,
            background: "rgba(251,252,246,0.92)",
            border: `1px solid ${C.line}`,
            borderRadius: 999,
            padding: "8px 13px",
          }}
        >
          Screen recording · live site
        </div>
        <div
          style={{
            position: "absolute",
            right: 22,
            bottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 16px",
            borderRadius: 999,
            background: C.acid,
            color: C.ink,
            fontFamily: mono,
            fontSize: 13,
            letterSpacing: "0.1em",
            boxShadow: "0 16px 34px rgba(74,112,0,0.3)",
            opacity: out,
            transform: `scale(${0.8 + out * 0.2})`,
          }}
        >
          <span>✓</span>
          <span>OUTPUT 15</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SceneProgress: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = (delay: number) =>
    spring({ frame: frame - delay, fps, config: { damping: 19, stiffness: 85 }, durationInFrames: 45 });
  const s1 = rise(6);
  const s2 = rise(16);
  const s3 = rise(26);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(150deg, ${C.paper} 0%, ${C.canvas} 100%)` }}>
      <BrandTag frame={frame} />
      <div
        style={{
          position: "absolute",
          right: -160,
          bottom: -260,
          width: 900,
          height: 900,
          borderRadius: 999,
          background: "radial-gradient(circle, rgba(200,255,62,0.25), transparent 66%)",
          filter: "blur(24px)",
        }}
      />
      <div style={{ position: "absolute", left: 104, top: 268, width: 690 }}>
        <Caption
          frame={frame}
          kicker="05 · Progress, recorded"
          title={
            <>
              Proof,
              <br />
              <span style={{ fontStyle: "italic", color: C.lime }}>not a mockup.</span>
            </>
          }
          body="XP, streak, solved lessons and badges are saved to the student's account and shown on the dashboard and public profile."
          titleSize={78}
          tone="plain"
          width={690}
          delay={8}
        />
        <div
          style={{
            marginTop: 42,
            padding: "20px 24px",
            borderLeft: `3px solid ${C.acid}`,
            fontFamily: serif,
            fontSize: 26,
            fontStyle: "italic",
            color: C.ink,
            maxWidth: 610,
            ...fadeUp(frame, 46, 18),
          }}
        >
          “Read, pass the quiz, solve the task — then the next lesson unlocks.”
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 70,
          top: 150,
          width: 880,
          padding: 26,
          borderRadius: 26,
          background: "rgba(251,252,246,0.82)",
          border: `1px solid ${C.line}`,
          boxShadow: "0 46px 90px rgba(21,24,15,0.16)",
          opacity: s1,
          transform: `translateY(${(1 - s1) * 40}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: mono,
            fontSize: 11.5,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: C.muted,
          }}
        >
          <span>Live student record</span>
          <span style={{ color: C.lime }}>Public profile · /u/reehaz</span>
        </div>
        <Img
          src={staticFile("img/profile-stats.png")}
          style={{
            width: "100%",
            borderRadius: 16,
            marginTop: 20,
            opacity: s2,
            transform: `translateY(${(1 - s2) * 26}px)`,
          }}
        />
        <Img
          src={staticFile("img/profile-lessons.png")}
          style={{
            width: "100%",
            borderRadius: 16,
            marginTop: 20,
            opacity: s2,
            transform: `translateY(${(1 - s2) * 26}px)`,
          }}
        />
        <div
          style={{
            display: "flex",
            gap: 28,
            alignItems: "flex-start",
            marginTop: 20,
            opacity: s3,
            transform: `translateY(${(1 - s3) * 26}px)`,
          }}
        >
          <Img
            src={staticFile("img/profile-badges.png")}
            style={{ width: 360, borderRadius: 16, flexShrink: 0 }}
          />
          <div style={{ paddingTop: 14 }}>
            <div
              style={{
                fontFamily: mono,
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: C.lime,
              }}
            >
              What it proves
            </div>
            <div style={{ fontFamily: serif, fontSize: 32, lineHeight: 1.05, color: C.ink, marginTop: 8 }}>
              Solved without
              <br />
              AI hints.
            </div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 11,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: C.muted,
                marginTop: 12,
              }}
            >
              First Solve · Zero-Hint Hero
            </div>
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 4,
          width: `${interpolate(frame, [0, 113], [0, 100], { extrapolateRight: "clamp" })}%`,
          background: C.acid,
        }}
      />
    </AbsoluteFill>
  );
};

const SceneOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 15, stiffness: 90 }, durationInFrames: 28 });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${C.paper} 0%, ${C.canvas} 100%)` }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 130,
          width: 1100,
          height: 400,
          transform: "translateX(-50%)",
          background: "radial-gradient(ellipse, rgba(200,255,62,0.28), transparent 68%)",
          filter: "blur(26px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 214,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${0.7 + logo * 0.3})`,
          opacity: logo,
        }}
      >
        <Mark size={112} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 366,
          textAlign: "center",
          fontFamily: serif,
          fontSize: 116,
          color: C.ink,
          lineHeight: 1,
          ...fadeUp(frame, 8, 30),
        }}
      >
        SyntaxLab
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 508,
          textAlign: "center",
          fontFamily: serif,
          fontSize: 50,
          color: C.ink,
          ...fadeUp(frame, 16, 26),
        }}
      >
        Learn the language. <span style={{ fontStyle: "italic", color: C.lime }}>Prove it runs.</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 618, display: "flex", justifyContent: "center" }}>
        <URLPill frame={frame} delay={26} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 62,
          textAlign: "center",
          fontFamily: mono,
          fontSize: 13,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: C.muted,
          ...fadeUp(frame, 36, 14),
        }}
      >
        Roster-gated · Python · Pyodide in your browser
      </div>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ frame: number; src: string; volume: number }> = ({ frame, src, volume }) => (
  <Sequence from={frame} durationInFrames={90}>
    <Audio src={staticFile(`audio/${src}`)} volume={volume} />
  </Sequence>
);

export const SyntaxLab: React.FC = () => {
  const frame = useCurrentFrame();
  const musicVolume = interpolate(frame, [0, 24, 856, 899], [0, 0.26, 0.26, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ backgroundColor: C.canvas }}>
      <Audio src={staticFile("audio/music.mp3")} volume={musicVolume} />
      <Sequence durationInFrames={132}>
        <SceneHook />
      </Sequence>
      <Sequence from={132} durationInFrames={114}>
        <SceneDashboard />
      </Sequence>
      <Sequence from={246} durationInFrames={98}>
        <SceneNotes />
      </Sequence>
      <Sequence from={344} durationInFrames={148}>
        <SceneQuiz />
      </Sequence>
      <Sequence from={492} durationInFrames={212}>
        <SceneLab />
      </Sequence>
      <Sequence from={704} durationInFrames={114}>
        <SceneProgress />
      </Sequence>
      <Sequence from={818} durationInFrames={82}>
        <SceneOutro />
      </Sequence>

      <Sfx frame={0} src="whoosh.ogg" volume={0.32} />
      <Sfx frame={at(0.6)} src="click.ogg" volume={0.2} />
      <Sfx frame={132} src="click.ogg" volume={0.28} />
      <Sfx frame={at(5.5)} src="click.ogg" volume={0.18} />
      <Sfx frame={246} src="select.ogg" volume={0.28} />
      <Sfx frame={344} src="click.ogg" volume={0.26} />
      <Sfx frame={388} src="select.ogg" volume={0.3} />
      <Sfx frame={400} src="bell.ogg" volume={0.3} />
      <Sfx frame={492} src="click.ogg" volume={0.26} />
      <Sfx frame={660} src="click.ogg" volume={0.24} />
      <Sfx frame={688} src="bell.ogg" volume={0.3} />
      <Sfx frame={704} src="impact.ogg" volume={0.34} />
      <Sfx frame={818} src="impact.ogg" volume={0.42} />
      <Sfx frame={at(29.2)} src="bell.ogg" volume={0.24} />
    </AbsoluteFill>
  );
};
