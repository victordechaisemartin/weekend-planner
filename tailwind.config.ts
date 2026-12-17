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
      },
      keyframes: {
        drift: { from: { transform: "translateX(-300px)" }, to: { transform: "translateX(calc(100vw + 300px))" } },
      },
      animation: { drift: "drift 60s linear infinite" },
    },
  },
};
export default config;
