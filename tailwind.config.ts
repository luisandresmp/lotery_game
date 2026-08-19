import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      keyframes: {
        popIn: {
          "0%": { opacity: "0", transform: "scale(0.5)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        confettiFall: {
          "0%": { transform: "translateY(-20px) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(320px) rotate(360deg)", opacity: "0" },
        },
        countdownPulse: {
          "0%": { transform: "scale(1.6)", opacity: "0" },
          "40%": { transform: "scale(1)", opacity: "1" },
          "100%": { transform: "scale(0.85)", opacity: "0" },
        },
      },
      animation: {
        "pop-in": "popIn 0.4s ease-out",
        "confetti-fall": "confettiFall 1.6s ease-in forwards",
        "countdown-pulse": "countdownPulse 1s ease-in-out",
      },
    },
  },
  plugins: [],
};
export default config;
