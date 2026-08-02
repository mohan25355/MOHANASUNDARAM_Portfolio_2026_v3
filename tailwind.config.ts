import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#FFFFFF",
          secondary: "#F7F7F5",
          muted: "#F0F0EE",
          dark: "#080808",
          darkSecondary: "#111111",
          darkCard: "#151515",
        },
        text: {
          primary: "#090909",
          secondary: "#606060",
          muted: "#8A8A8A",
          dark: "#FFFFFF",
          darkMuted: "#A0A0A0",
        },
        border: {
          subtle: "rgba(0, 0, 0, 0.08)",
          strong: "rgba(0, 0, 0, 0.14)",
          darkSubtle: "rgba(255, 255, 255, 0.1)",
          darkStrong: "rgba(255, 255, 255, 0.2)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      animation: {
        "spin-slow": "spin 25s linear infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};
export default config;
