import { useEffect, useState } from "react";
import styles from "./Hardware.module.css";

export function AirPods() {
  return <span className={styles.airpods} />;
}

function Gradient({ id, colors, x = 1, y = 0 }) {
  return (
    <linearGradient id={id} x2={x} y2={y}>
      {colors.split(" ").map((color, i, all) => (
        <stop key={i} offset={i / (all.length - 1)} stopColor={"#" + color} />
      ))}
    </linearGradient>
  );
}

// Space the marks around the rounded rectangle of the face.
const ticks = Array.from({ length: 60 }, (_, i) => {
  const a = (i * Math.PI) / 30,
    x = Math.sin(a),
    y = -Math.cos(a);
  const radius = (Math.abs(x / 52) ** 4 + Math.abs(y / 64) ** 4) ** -0.25;
  const size = i % 5 ? 2 : 5;
  return (
    <path
      key={i}
      d={`M${84 + x * radius} ${107 + y * radius}l${-x * size} ${-y * size}`}
      opacity={i % 5 ? 0.51 : 1}
      strokeWidth={i % 5 ? 1 : 1.6}
    />
  );
});

export function Watch() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const rotate = (deg) => `rotate(${deg} 84 107)`;
  return (
    <svg
      className={styles.watch}
      width="174"
      height="214"
      viewBox="0 0 174 214"
    >
      <defs>
        <Gradient
          id="rim"
          colors="3e3e3e c0c0c0 f7f7f7 5c5c5a 202020 757474 e7e7e4 434345 222225 f7f6f4 949395 484846"
          x={0.35}
          y={1}
        />
        <Gradient id="edge" colors="cacacb 333 020203 666 000 555 999" y={1} />
        <Gradient
          id="strap"
          colors="171719 44444a 333339 303034 2b2b31 222326 0d0d0f"
        />
        <Gradient
          id="crown"
          colors="444 fff 999 343434 555 fff 444"
          x={0}
          y={1}
        />
        <Gradient
          id="dialbg"
          colors="316bd0 164cac 153577 092356 041730"
          x={0.34}
          y={1}
        />
        <linearGradient id="glass" x2=".75" y2="1">
          <stop stopColor="#fff" stopOpacity=".5" />
          <stop offset=".26" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#888" stopOpacity=".08" />
        </linearGradient>
      </defs>
      <rect
        x="35"
        y="2"
        width="104"
        height="210"
        rx="27"
        fill="url(#strap)"
        stroke="#27282c"
      />
      <rect
        x="41"
        y="4"
        width="92"
        height="206"
        rx="25"
        fill="none"
        stroke="#333438"
        opacity=".7"
      />
      <rect
        x="148"
        y="60"
        width="10"
        height="29"
        rx="4"
        fill="url(#crown)"
        stroke="#353433"
        strokeWidth=".8"
      />
      {Array.from({ length: 13 }, (_, i) => (
        <path
          key={i}
          d={`M154 ${62 + i * 2}h4`}
          stroke="#101010"
          opacity=".7"
          strokeWidth=".8"
        />
      ))}
      <rect x="149" y="115" width="5" height="38" rx="2" fill="url(#crown)" />
      <rect
        x="19"
        y="29"
        width="134"
        height="156"
        rx="39"
        fill="url(#rim)"
        stroke="#292a2a"
        strokeWidth="1.2"
      />
      <rect x="21" y="30" width="128" height="153" rx="38" fill="url(#edge)" />
      <rect
        x="23"
        y="32"
        width="123"
        height="149"
        rx="36"
        fill="#090909"
        stroke="#2c2b2a"
      />
      <g className={styles.dial}>
        <rect
          x="28"
          y="37"
          width="113"
          height="139"
          rx="32"
          fill="url(#dialbg)"
        />
        <g stroke="white">{ticks}</g>
        <g fill="#edf5ff" textAnchor="middle" fontSize="16" letterSpacing="-1">
          <text x="84" y="60">
            12
          </text>
          <text x="127" y="112">
            3
          </text>
          <text x="84" y="165">
            6
          </text>
          <text x="42" y="112">
            9
          </text>
        </g>
        <g stroke="white" strokeLinecap="round">
          <path
            d="M84 107v-29"
            transform={rotate(time.getHours() * 30 + time.getMinutes() / 2)}
            strokeWidth="6"
          />
          <path
            d="M84 107v-41"
            transform={rotate(time.getMinutes() * 6)}
            strokeWidth="4.6"
          />
        </g>
        <path
          transform={rotate(time.getSeconds() * 6)}
          d="M84 117V55"
          stroke="#ff703a"
          strokeWidth="1.6"
        />
        <circle cx="84" cy="107" r="3.4" fill="#ff7530" />
        <circle cx="84" cy="107" r="1.5" fill="#171613" />
      </g>
      <rect x="23" y="32" width="123" height="149" rx="36" fill="url(#glass)" />
      <path
        d="M26 97V68Q26 36 59 35H96"
        stroke="#fff"
        fill="none"
        strokeWidth="1.2"
        opacity=".55"
      />
    </svg>
  );
}

export function Blender() {
  return (
    <svg
      className={styles.blender}
      width="112"
      height="222"
      viewBox="0 0 112 222"
    >
      <defs>
        <Gradient
          id="cream"
          colors="9b9890 dddbd5 f6f5ef fffffb ecebe5 c7c4bb a09f97"
        />
        <Gradient id="lip" colors="585754 afaca6 e5e4e0 e3e1da 9a9993 636362" />
        <Gradient id="rib" colors="777779 b2b0ac fff ffffff 848382" />
        <Gradient id="jar" colors="acacac ffffff d7d8d9 ffffff c3c3c2 9a9999" />
        <clipPath id="cup">
          <path d="M20 13 Q20 5 30 5H82Q92 5 92 13L91 110Q91 117 84 117H28Q21 117 21 110Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#cup)">
        <rect width="112" height="120" opacity=".8" fill="url(#jar)" />
        <g transform="translate(56 103) scale(1 .45)">
          <g className={styles.blades}>
            {[0, 90, 180, 270].map((a) => (
              <path
                key={a}
                transform={`rotate(${a})`}
                d="M0 5L-5 0L-3 -21L4 -30L5 -14Z"
                fill="url(#lip)"
                stroke="#535352"
                strokeWidth="1.5"
              />
            ))}
          </g>
        </g>
        <rect x="52" y="101" width="8" height="14" fill="url(#lip)" />
        <ellipse cx="56" cy="102" rx="4" ry="2" fill="#777" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = (n) => 56 + 36 * Math.sin((n * Math.PI) / 13);
          return (
            <rect
              key={i}
              x={x(i - 6.5)}
              y="6"
              rx="2.4"
              width={x(i - 5.5) - x(i - 6.5)}
              height="109"
              fill="url(#rib)"
              opacity=".48"
            />
          );
        })}
        <rect
          x="20"
          y="5"
          width="72"
          height="111"
          stroke="url(#lip)"
          rx="9"
          fill="none"
          strokeWidth="3"
        />
        <path d="M29 13H82" stroke="white" strokeWidth="2" opacity=".85" />
      </g>
      <rect x="23" y="116" width="66" height="18" rx="5" fill="url(#lip)" />
      <path
        d="M21 121H91L102 199Q104 214 94 215H18Q8 214 10 199Z"
        fill="url(#cream)"
        stroke="#aaa79e"
        strokeWidth=".6"
      />
      <rect x="20" y="118" width="72" height="5" rx="2" fill="url(#cream)" />
      <path d="M11 207H101" stroke="#8c8984" opacity=".5" />
      <circle cx="56" cy="144" r="9" fill="url(#lip)" stroke="white" />
      <circle cx="56" cy="144" r="7" fill="#d0cfc8" className={styles.power} />
      <text
        x="56"
        y="193"
        fill="#282724"
        textAnchor="middle"
        fontWeight="700"
        fontSize="9"
        letterSpacing="1.5"
      >
        BEAST
      </text>
    </svg>
  );
}

export function Car() {
  return (
    <svg width="258" height="143" viewBox="0 0 300 166" className={styles.car}>
      <defs>
        <Gradient
          id="paint"
          colors="6b9fcf 1e4f88 255999 8cbbe5 285894 103066 0b2853 245690 082146"
          x={0}
          y={1}
        />
        <Gradient
          id="hood"
          colors="112e60 4679ac 225393 073676 093678 3e689b 153765"
        />
        <Gradient
          id="chrome"
          colors="777 fff 888 30353e ddd fff 555"
          x={0.2}
          y={1}
        />
        <Gradient
          id="window"
          colors="697887 374555 152235 101421"
          x={0.42}
          y={1}
        />
        <radialGradient id="aura">
          <stop stopColor="white" />
          <stop offset=".14" stopColor="#e6faff" stopOpacity=".98" />
          <stop offset=".45" stopColor="#a0d5ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#74baff" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="grille"
          width="5"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <rect width="5" height="10" fill="#090f17" />
          <path d="M1 0v10" stroke="#46505b" strokeWidth="1.3" />
        </pattern>
      </defs>
      <ellipse cx="150" cy="151" rx="122" ry="5" fill="#0a162d" opacity=".28" />
      {[false, true].map((mirror) => (
        <g
          key={String(mirror)}
          transform={mirror ? "translate(300) scale(-1 1)" : undefined}
        >
          <rect x="29" y="101" width="36" height="51" rx="7" fill="#16191f" />
          <path
            fill="url(#paint)"
            stroke="#122c4c"
            d="M58 61L42 50Q40 43 27 43L13 44Q8 53 16 56L42 59L50 66"
          />
          <path d="M13 52L42 54" stroke="#deedfb" strokeWidth="2" />
          <path
            d="M150 10Q89 10 81 19L51 59L32 68Q25 73 26 104L28 134L23 139L27 143H151"
            fill="url(#paint)"
            stroke="#17283f"
          />
          <path d="M150 54Q73 54 53 60L39 71L92 82L151 79" fill="url(#hood)" />
          <path d="M71 57L114 78L78 57" fill="#9ac6ff" opacity=".42" />
          <path
            d="M32 73Q52 74 97 84L88 97L43 93Q34 91 32 73Z"
            fill="#0c1728"
            stroke="#6393c4"
          />
          <path d="M42 79Q58 84 89 86" stroke="#647c98" strokeWidth="3" />
          <path
            d="M40 82L45 89L60 91L63 87L68 92L85 94L89 89"
            fill="none"
            stroke="#95aabf"
            strokeWidth="2.6"
          />
          <path
            d="M148 84L144 103Q143 107 137 107L111 106Q106 106 103 99L96 86Q93 80 102 80L142 80Q148 80 148 84Z"
            stroke="url(#chrome)"
            strokeWidth="3.8"
            fill="url(#grille)"
          />
          <path
            d="M34 105L75 114L68 133L34 130L41 124Z"
            fill="url(#grille)"
            stroke="#4976aa"
          />
          <path
            d="M35 108L65 115L55 120L37 117"
            fill="#0c1017"
            stroke="#84909d"
          />
          <path d="M150 117H99L84 136H151" fill="#0a1420" />
          <path d="M151 121H99M151 126H95M151 131H91" stroke="#313f50" />
          <path
            d="M24 141L72 139L81 144H151"
            fill="none"
            stroke="#111b28"
            strokeWidth="5"
          />
          <g className={styles.lights}>
            <ellipse cx="62" cy="87" rx="55" ry="31" fill="url(#aura)" />
            <path
              d="M40 82L45 89L60 91L63 87L68 92L85 94L89 89"
              stroke="#fff"
              strokeWidth="3.5"
              fill="none"
            />
            <path d="M5 87H130" stroke="white" opacity=".64" />
          </g>
        </g>
      ))}
      <path
        d="M58 58L85 21C100 13 200 13 215 21L242 58Q150 50 58 58Z"
        fill="url(#window)"
        stroke="#121d2b"
        strokeWidth="2"
      />
      <path
        d="M63 55L87 22L124 17L92 22Z M238 55L213 22L182 17L209 23Z"
        fill="#bbd0ea"
        opacity=".35"
      />
      <path
        fill="#0f1826"
        opacity=".47"
        d="M89 55V43Q89 34 97 34H108Q116 34 116 43V54ZM184 54V43Q184 34 192 34H203Q211 34 211 43V55Z"
      />
      <path
        d="M181 54Q195 37 211 55"
        stroke="#111728"
        strokeWidth="4"
        fill="none"
      />
      <path d="M150 16V23" stroke="#131a2b" strokeWidth="3" />
      <rect x="141" y="22" width="18" height="6" rx="3" fill="#161f2a" />
      <ellipse
        cx="150"
        cy="72"
        rx="6"
        ry="4"
        fill="#fff"
        stroke="#171e28"
        strokeWidth="2"
      />
      <path d="M145 72Q145 69 150 69V75Q155 75 155 72" fill="#2278ca" />
    </svg>
  );
}
