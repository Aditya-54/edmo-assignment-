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
        skybrand: {
          DEFAULT: "#2B78C5",
          dark: "#1F5FA0",
          tint: "#EAF3FC",
        },
        canvas: "#F6F8FA",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#16222E",
          muted: "#5B6B7C",
        },
        borderline: "#E3E7EC",
        pass: {
          DEFAULT: "#1F7A52",
          bg: "#EAF6F0",
        },
        warn: {
          DEFAULT: "#B8621B",
          bg: "#FDF3EA",
        },
        block: {
          DEFAULT: "#B42318",
          bg: "#FEF0EE",
        },
      },
      fontFamily: {
        serif: ["var(--font-newsreader)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "0 8px 30px rgba(22, 34, 46, 0.08)",
        card: "0 1px 2px rgba(22, 34, 46, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
