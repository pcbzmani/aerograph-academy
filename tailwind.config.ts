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
        cockpit: {
          950: "#050914",
          900: "#0B1120",
          800: "#111827",
          700: "#1E293B",
          600: "#334155",
        },
        spanner: {
          DEFAULT: "#4285F4",
          light: "#93C5FD",
          bg: "rgba(66, 133, 244, 0.14)",
        },
        databricks: {
          DEFAULT: "#FF3621",
          light: "#FCA5A5",
          bg: "rgba(255, 54, 33, 0.14)",
        },
        fabric: {
          DEFAULT: "#11A89D",
          light: "#5EEAD4",
          bg: "rgba(17, 168, 157, 0.14)",
        },
      },
      fontFamily: {
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "Liberation Mono",
          "Courier New",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
