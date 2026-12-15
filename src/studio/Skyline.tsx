// Fixed coordinates keep the cabling aligned with each machine as the scene scales.
function rack(x: number, y: number, rows: number) {
  return (
    <g transform={`translate(${x} ${y})`} key={x}>
      <path d="M-59 0 0 -29 59 0 0 30Z" fill="#17181e" stroke="#fcad67" />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i} transform={`translate(0 ${-i * 22})`}>
          <path
            d="M-45 -25 0 -3 0 16 -45 -6Z"
            fill="#362627"
            stroke="#cb7750"
          />
          <path d="M0 -3 45 -25 45 -6 0 16Z" fill="#171821" stroke="#855042" />
          <path
            d="M-45 -25 0 -47 45 -25 0 -3Z"
            fill="url(#metal)"
            stroke="#ffbf83"
          />
          <path
            d="M-38 -12 -15 -1 M-38 -17 -15 -6 M7 3 38 -12"
            stroke="#f59b59"
            strokeWidth="2"
          />
          <circle cx="-7" cy="0" r="2" fill="#ffdfaa" />
        </g>
      ))}
    </g>
  );
}
export function Skyline() {
  return (
    <svg className="cr-sky" viewBox="0 0 670 360" aria-hidden="true">
      <defs>
        <linearGradient id="metal" x2="1" y2="1">
          <stop stopColor="#985b43" />
          <stop offset="1" stopColor="#39292a" />
        </linearGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffe2a1" />
          <stop offset="1" stopColor="#ec6236" />
        </linearGradient>
        <radialGradient id="haze">
          <stop stopColor="#fc7841" stopOpacity=".5" />
          <stop offset="1" stopColor="#fc7841" stopOpacity="0" />
        </radialGradient>
        <pattern id="grid" width="72" height="36" patternUnits="userSpaceOnUse">
          <path
            d="M0 18 36 0 72 18 36 36Z"
            fill="none"
            stroke="#e78651"
            opacity=".21"
            strokeWidth=".7"
          />
        </pattern>
        <pattern
          id="windows"
          width="8"
          height="11"
          patternUnits="userSpaceOnUse"
        >
          <path d="M2 3h3" stroke="#ffa762" opacity=".38" />
        </pattern>
        <filter id="light" x="-60%" width="220%" y="-70%" height="240%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <ellipse cx="414" cy="136" rx="310" ry="210" fill="url(#haze)" />
      {Array.from({ length: 55 }, (_, i) => (
        <circle
          key={i}
          cx={100 + ((i * 173) % 570)}
          cy={(i * 79) % 140}
          r={i % 4 === 0 ? 1 : 0.55}
          fill="#ffdb9e"
        />
      ))}
      <circle cx="414" cy="132" r="86" fill="url(#sun)" />
      {[107, 125, 140, 151, 160].map((y, i) => (
        <path
          key={y}
          d={`M324 ${y}h180`}
          stroke="#9e4f37"
          strokeWidth={i + 1}
        />
      ))}
      <path
        d="M0 172 114 123 143 131 214 89 255 110 272 104 369 156 440 142 563 70 601 91 670 49V210H0"
        fill="#593432"
      />
      {Array.from({ length: 45 }, (_, i) => {
        const h = 12 + ((i * 37) % 78),
          x = i * 15,
          y = 201 - h;
        return (
          <g key={i} fill={i % 3 ? "#291f26" : "#38272b"}>
            <rect x={x} y={y} width="19" height={h} />
            <rect x={x} y={y} width="16" height={h} fill="url(#windows)" />
            {i % 4 === 0 && <path d={`M${x + 6} ${y}v-18`} stroke="#352128" />}
          </g>
        );
      })}
      <path d="M0 172Q300 204 670 158V360H0" fill="#19191f" />
      <path d="M0 172Q300 204 670 158V360H0" fill="url(#grid)" />
      <g fill="none" strokeLinejoin="round">
        {[
          "M196 268 295 318 538 196",
          "M291 200 383 246 485 195",
          "M373 279 442 314 646 212",
        ].map((d, i) => (
          <g key={d}>
            <path d={d} stroke="#fc7324" strokeWidth="8" filter="url(#light)" />
            <path d={d} stroke="#ffae5d" strokeWidth="2" />
            <path
              d={d}
              stroke="#fff9cd"
              strokeWidth="4"
              strokeDasharray="12 400"
              className="cr-flow"
              style={{ animationDelay: -i + "s" }}
            />
          </g>
        ))}
      </g>
      {rack(290, 194, 2)}
      {rack(535, 197, 5)}
      {rack(597, 235, 3)}
      <g strokeLinejoin="round" stroke="#ffbf86">
        <path d="M111 264 206 217 299 263 204 312 111 269Z" fill="#43302c" />
        <path d="M111 264 206 217 299 263 204 307Z" fill="url(#metal)" />
        <path
          d="M111 264 96 171 192 123 206 217Z"
          fill="#151820"
          strokeWidth="3"
        />
        <path d="M102 175 187 133 199 214 115 256Z" fill="#322427" />
        <g transform="matrix(1 -.5 .15 1 114 188)" strokeWidth="3" fill="none">
          <path d="m0 0 6 6 -6 6m12 0h12M0 24h52M0 33h34M0 42h46M0 51h23" />
        </g>
        <path d="M132 263 206 226 252 249 178 286Z" fill="#241f25" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M${144 + i * 9} ${264 + i * 4.5}l62 -31`}
            strokeDasharray="5 3"
            strokeWidth="2"
          />
        ))}
        <path d="M198 288 229 272 246 280 215 296Z" fill="#39282b" />
      </g>
    </svg>
  );
}
