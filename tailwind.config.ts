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
        brand: {
          blue: "#004B7A",
          ocean: "#005A89",
          orange: "#FF7A00",
          orangeHover: "#F07000",
          dark: "#212C2F",
          charcoal: "#1F2937",
          border: "#E2E8F0",
          bg: "#F8FAFC",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(0, 75, 122, 0.08)",
        card: "0 10px 30px -5px rgba(0, 75, 122, 0.06)",
        hover: "0 20px 40px -10px rgba(0, 75, 122, 0.12)",
      },
    },
  },
  plugins: [],
};
export default config;
