import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ink: "#0a0a0a", panel: "#111111", panel2: "#161616", line: "#262626", mute: "#a3a3a3" },
      fontFamily: { sans: ["Inter", "ui-sans-system", "system-ui", "sans-serif"], mono: ["ui-monospace", "SF Mono", "Menlo", "monospace"] },
      animation: { fadein: "fadein .25s ease both", pulseDot: "pulseDot 1.6s ease-in-out infinite" },
      keyframes: {
        fadein: { from: { opacity: "0", transform: "translateY(4px)" }, to: { opacity: "1", transform: "none" } },
        pulseDot: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } },
      },
    },
  },
  plugins: [],
};
export default config;
