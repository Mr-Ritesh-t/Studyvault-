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
        ring: "#2563EB",
        background: "#FFFFFF",
        foreground: "#171717",
        primary: {
          DEFAULT: "#2563EB",
          hover: "#1D4ED8",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#EFF6FF",
          accent: "#38BDF8",
          foreground: "#171717",
        },
        muted: {
          DEFAULT: "#EFF6FF",
          foreground: "#737373",
        },
        accent: {
          DEFAULT: "#EFF6FF",
          foreground: "#2563EB",
        },
        destructive: {
          DEFAULT: "#DC2626",
          foreground: "#FFFFFF",
        },
        success: "#2563EB",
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
