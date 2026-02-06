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
        background: "#FBFBFB",
        foreground: "#25155F",
        primary: {
          DEFAULT: "#25155F",
          dark: "#1a0f42",
          light: "#3d2a8a",
        },
        secondary: {
          DEFAULT: "#98979E",
          dark: "#6e6d73",
          light: "#b8b7bc",
        },
        accent: {
          DEFAULT: "#91527C",
          dark: "#6d3d5d",
          light: "#b5749e",
        },
        success: {
          DEFAULT: "#39B599",
          dark: "#2a8a73",
          light: "#5fc7ad",
        },
        warning: {
          DEFAULT: "#D69935",
          dark: "#a87728",
          light: "#e0ad5a",
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
