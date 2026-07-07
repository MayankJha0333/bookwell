import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        sub: "rgb(var(--sub) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        gold: "rgb(var(--gold) / <alpha-value>)",
        champagne: "rgb(var(--champagne) / <alpha-value>)",
        sage: "rgb(var(--sage) / <alpha-value>)",
        terra: "rgb(var(--terra) / <alpha-value>)",
        inverse: "rgb(var(--inverse) / <alpha-value>)",
        "inverse-ink": "rgb(var(--inverse-ink) / <alpha-value>)",
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ["Jost", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        widest2: "0.28em",
      },
      boxShadow: {
        lift: "0 24px 60px -24px rgb(32 36 31 / 0.22)",
        card: "0 2px 24px -8px rgb(32 36 31 / 0.10)",
      },
      borderRadius: {
        arch: "999px 999px 24px 24px",
      },
    },
  },
  plugins: [],
};
export default config;
