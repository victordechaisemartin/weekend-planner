import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FFF8F0",
        pink: "#F4A7B9",
        lavender: "#C9B8E8",
        mint: "#B8E4D8",
        yellow: "#F9E2AE",
        charcoal: "#2D2D2D",
        // For error messages: pink is too pale to read
        berry: "#A3305A",
        // Toybox stickers palette
        sky: "#BFE3FF",
        ink: "#1A1A2E",
        sun: "#FFD23F",
        tomato: "#D2381C",
        violet: "#7B5CFF",
      },
      borderWidth: {
        "3": "3px",
      },
      borderRadius: {
        sticker: "24px",
        hero: "28px",
      },
      boxShadow: {
        sticker: "5px 5px 0 #1A1A2E",
        "sticker-lg": "6px 6px 0 #1A1A2E",
        "sticker-press": "2px 2px 0 #1A1A2E",
      },
      fontFamily: {
        display: ["var(--font-bagel)", "serif"],
        body: ["var(--font-nunito)", "sans-serif"],
      },
      keyframes: {
        drift: { from: { transform: "translateX(-300px)" }, to: { transform: "translateX(calc(100vw + 300px))" } },
      },
      animation: { drift: "drift 60s linear infinite" },
    },
  },
};
export default config;
