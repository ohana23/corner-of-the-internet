import { useRef } from "react";
import { motion, useAnimation, useReducedMotion } from "framer-motion";
import styles from "../design-index.module.css";

/*
 * Icons adapted from lucide-animated's LayoutGrid and AlignLeft:
 * https://github.com/pqoqubbw/icons
 *
 * MIT License
 *
 * Copyright (c) 2024-2026 pqoqubbw
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const transition = { duration: 0.8, ease: "easeInOut", times: [0, 0.4, 0.6, 1] };

const gridTiles = [
  { x: 3, y: 3, dx: 11, dy: 0 },
  { x: 14, y: 3, dx: 0, dy: 11 },
  { x: 14, y: 14, dx: -11, dy: 0 },
  { x: 3, y: 14, dx: 0, dy: -11 },
].map(({ x, y, dx, dy }) => ({
  x,
  y,
  variants: {
    normal: { translateX: 0, translateY: 0 },
    animate: {
      translateX: [0, dx, dx, 0],
      translateY: [0, dy, dy, 0],
      transition,
    },
  },
}));

// Retain a bulleted-list silhouette while adapting AlignLeft's changing line lengths.
const listRows = [
  { y: 6, end: 21, animatedEnd: 21 },
  { y: 12, end: 15, animatedEnd: 19 },
  { y: 18, end: 17, animatedEnd: 12 },
].map(({ y, end, animatedEnd }) => ({
  y,
  end,
  variants: {
    normal: { x2: end },
    animate: { x2: [end, animatedEnd, animatedEnd, end], transition },
  },
}));

function ViewIcon({ view, controls }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {view === "gallery" ? (
        gridTiles.map(({ x, y, variants }) => (
          <motion.rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="7"
            height="7"
            rx="1"
            initial="normal"
            animate={controls}
            variants={variants}
          />
        ))
      ) : (
        listRows.map(({ y, end, variants }) => (
          <g key={y}>
            <circle cx="3" cy={y} r="1" fill="currentColor" stroke="none" />
            <motion.line
              x1="7"
              x2={end}
              y1={y}
              y2={y}
              initial="normal"
              animate={controls}
              variants={variants}
            />
          </g>
        ))
      )}
    </svg>
  );
}

function ViewButton({ view, selected, onChange }) {
  const controls = useAnimation();
  const reduceMotion = useReducedMotion();
  const isAnimating = useRef(false);
  const label = view === "gallery" ? "Gallery view" : "List view";

  // Play once and settle back to the recognizable icon, even on a quick tap.
  function playAnimation() {
    if (reduceMotion || isAnimating.current) return;
    isAnimating.current = true;
    const done = () => { isAnimating.current = false; };
    controls.start("animate").then(done, done);
  }

  return (
    <button
      type="button"
      className={styles.viewButton}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onPointerEnter={event => {
        if (event.pointerType !== "touch") playAnimation();
      }}
      onFocus={event => {
        if (event.currentTarget.matches(":focus-visible")) playAnimation();
      }}
      onClick={() => {
        playAnimation();
        onChange(view);
      }}
    >
      <ViewIcon view={view} controls={controls} />
    </button>
  );
}

export default function DesignIndexViewToggle({ view, onChange }) {
  return (
    <div className={styles.viewToggle} role="group" aria-label="Design Index view">
      <ViewButton view="list" selected={view === "list"} onChange={onChange} />
      <ViewButton view="gallery" selected={view === "gallery"} onChange={onChange} />
    </div>
  );
}
