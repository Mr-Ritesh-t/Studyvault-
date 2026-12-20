/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        border: "#E5E7EB",
        input: "#E5E7EB",
        ring: "#15803D",
        background: "#FFFFFF",
        foreground: "#171717",
        primary: {
          DEFAULT: "#15803D",
          hover: "#166534",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#F3F7F4",
          accent: "#22C55E",
          foreground: "#171717",
        },
        muted: {
          DEFAULT: "#F3F7F4",
          foreground: "#737373",
        },
        accent: {
          DEFAULT: "#F3F7F4",
          foreground: "#15803D",
        },
        destructive: {
          DEFAULT: "#DC2626",
          foreground: "#FFFFFF",
        },
        success: "#16A34A",
        warning: "#F59E0B",
        error: "#DC2626",
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#171717",
        },
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem",
      },
      boxShadow: {
        soft: "0 2px 8px -2px rgba(0, 0, 0, 0.05), 0 1px 3px -1px rgba(0, 0, 0, 0.04)",
        card: "0 4px 16px -4px rgba(21, 128, 61, 0.06), 0 2px 6px -2px rgba(0, 0, 0, 0.04)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
