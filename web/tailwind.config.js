/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        alpine: {
          50: "#f2f6f7",
          100: "#dce7ea",
          200: "#b9cfd6",
          300: "#8fb0bb",
          400: "#5f8a98",
          500: "#426b7a",
          600: "#335563",
          700: "#2a4551",
          800: "#243a43",
          900: "#1b2b32",
        },
        // "Premium alpine" design tokens - glassmorphism prenova, za zdaj
        // uporabljeni na strani profila, mišljeni za postopen prenos na
        // ostale strani (Vse poti, Moje poti, Dodaj pot).
        ink: "#102A43",
        mist: "#DCEBFA",
        accent: {
          DEFAULT: "#2563EB",
          600: "#2563EB",
          700: "#1D4ED8",
        },
      },
      boxShadow: {
        glass: "0 8px 32px -8px rgba(16, 42, 67, 0.25)",
      },
    },
  },
  plugins: [],
};
