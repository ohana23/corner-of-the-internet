import { useState, useEffect } from "react";
import styles from "./Software.module.css";

function Sheet({ date }) {
  return (
    <span className={styles.sheet}>
      <span>{date.toLocaleDateString("en-US", { weekday: "long" })}</span>
      <span>{date.getDate()}</span>
    </span>
  );
}

export function Calendar() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timer = setTimeout(() => setToday(new Date()), midnight - Date.now());
    return () => clearTimeout(timer);
  }, [today]);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  return (
    <span key={today.toDateString()} className={styles.calendar}>
      <Sheet date={today} />
      <Sheet date={yesterday} />
    </span>
  );
}

export function Assistant() {
  return (
    <span className={styles.chat}>
      <span className={styles.question}>How do I type an em dash?</span>
      <span className={styles.reply}>
        <span className={styles.dots}>
          <i />
          <i />
          <i />
        </span>
        <span className={styles.answer}>
          {"On a Mac, press".split(" ").map((word, i) => (
            <span key={word} style={{ "--i": i }}>
              {word}{" "}
            </span>
          ))}
          {["⇧", "⌥", "−"].map((key, i) => (
            <kbd key={key} style={{ "--i": i + 4 }}>
              {key}
            </kbd>
          ))}
        </span>
      </span>
    </span>
  );
}

export function CleanShot() {
  return (
    <span className={styles.landscape}>
      <span className={styles.selection}>
        <span className={styles.crop} />
        <span className={styles.size}>144 × 92</span>
        <span className={styles.cross} />
      </span>
      <span className={styles.flash} />
    </span>
  );
}

export function Figma() {
  return (
    <span className={styles.figma}>
      {["#f24e1e", "#ff7262", "#a259ff", "#1abcfe", "#0acf83"].map(
        (color, i) => (
          <span key={color} style={{ backgroundColor: color, "--i": i }} />
        ),
      )}
    </span>
  );
}

export function Raycast() {
  return (
    <span className={styles.raycast}>
      <span className={styles.search}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="8" cy="8" r="6" />
          <path d="M12 12l6 6" />
        </svg>
        <span>confetti</span>
      </span>
      <span className={styles.command}>
        <span>🎉</span> Confetti <kbd>↵</kbd>
      </span>
      {Array.from({ length: 26 }, (_, i) => {
        const a = i * 2.4;
        return (
          <i
            key={i}
            style={{
              "--x": Math.round(Math.cos(a) * (86 + (i % 4) * 15)) + "px",
              "--y": Math.round(Math.sin(a) * 70 - 64) + "px",
              "--turn": 110 + i * 37 + "deg",
              background: [
                "#fe4e61",
                "#ffc531",
                "#568bff",
                "#4dddc4",
                "#c883ff",
              ][i % 5],
              animationDelay: 1.29 + (i % 4) * 0.025 + "s",
            }}
          />
        );
      })}
    </span>
  );
}

export function MyMind() {
  return (
    <span className={styles.collection}>
      <span />
      <span />
      <span />
    </span>
  );
}
