import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["\"Inter Variable\"", "Inter", "system-ui", "sans-serif"] },
      colors: {
        navy: { 900: "#0b1533", 800: "#121f47", 700: "#1b2b5e" },
        accent: { DEFAULT: "#3b5bfd", soft: "#e8edff" },
        violet: { soft: "#efeaff", DEFAULT: "#7c5cff" },
        ink: { DEFAULT: "#1f2430", muted: "#6b7280" },
      },
      borderRadius: { xl2: "14px" },
      boxShadow: { glass: "0 1px 2px rgba(16,24,64,.04), 0 8px 24px rgba(16,24,64,.06)" },
    },
  },
  plugins: [],
} satisfies Config;
