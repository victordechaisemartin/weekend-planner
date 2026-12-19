import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        blush: "#F5C3BC",
        cream: "#FDEBD3",
        ink: "#3D1C10",
        sun: "#F6C445",
        tomato: "#EE5427",
        brick: "#B8300E",
      },
      fontFamily: {
        body: ["var(--font-archivo)", "Arial", "sans-serif"],
        display: ["var(--font-archivo)", "Arial", "sans-serif"],
      },
      borderRadius: {
        sticker: "24px",
        hero: "28px",
      },
      borderWidth: {
        3: "3px",
      },
      boxShadow: {
        sticker: "5px 5px 0 0 #EE5427",
        "sticker-lg": "8px 8px 0 0 #EE5427",
        "sticker-press": "1px 1px 0 0 #EE5427",
        btn: "4px 4px 0 0 #EE5427",
        "btn-hover": "6px 6px 0 0 #EE5427",
      },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        "extrude-in": {
          from: { textShadow: "none" },
          to: {
            textShadow:
              "1px 1px 0 #EE5427,2px 2px 0 #EE5427,3px 3px 0 #EE5427,4px 4px 0 #EE5427,5px 5px 0 #EE5427,6px 6px 0 #EE5427,7px 7px 0 #EE5427,8px 8px 0 #EE5427",
          },
        },
        "digit-up": {
          from: { opacity: "0", transform: "translateY(100%)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        marquee: "marquee 30s linear infinite",
        "spin-slow": "spin-slow 40s linear infinite",
        "extrude-in": "extrude-in 0.5s ease-out forwards",
        "digit-up": "digit-up 0.2s ease-out forwards",
      },
    },
  },
};
export default config;
