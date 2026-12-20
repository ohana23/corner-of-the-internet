import dynamic from "next/dynamic";
import styles from "./ProfileHomeButton.module.css";

const LiquidMetal = dynamic(
  () => import("@paper-design/shaders-react").then((mod) => mod.LiquidMetal),
  {
    ssr: false,
    loading: () => <span className={styles.shaderFallback} />,
  },
);

export default function ProfileHomeButton() {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label="Go to home"
      onClick={() => {
        window.location.assign("/");
      }}
    >
      <span className={styles.shader} aria-hidden="true">
        <LiquidMetal
          style={{ width: "100%", height: "100%", borderRadius: "50%" }}
          image="/safari-pinned-tab.svg"
          colorBack="#E1E1E1"
          colorTint="#00C2FF"
          repetition={4}
          softness={2}
          shiftRed={0}
          shiftBlue={0}
          distortion={2}
          contour={0.3}
          angle={120}
          speed={0.6}
          scale={0.9}
          fit="contain"
        />
      </span>
    </button>
  );
}
