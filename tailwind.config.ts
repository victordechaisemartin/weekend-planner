import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sky: "#BFE3FF",
        ink: "#1A1A2E",
        sun: "#FFD23F",
        tomato: "#D2381C",
        violet: "#7B5CFF",
      },
      borderRadius: {
        sticker: "24px",
        hero: "28px",
      },
      borderWidth: {
        3: "3px",
      },
      boxShadow: {
        sticker: "5px 5px 0 0 #1A1A2E",
        "sticker-lg": "8px 8px 0 0 #1A1A2E",
        "sticker-press": "1px 1px 0 0 #1A1A2E",
      },
      keyframes: {
        drift: { from: { transform: "translateX(-300px)" }, to: { transform: "translateX(calc(100vw + 300px))" } },
      },
      animation: { drift: "drift 60s linear infinite" },
    },
  },
};
export default config;
