import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#08090a", panel: "#101214", line: "#24272b", muted: "#92979f" } } },
  plugins: []
};
export default config;