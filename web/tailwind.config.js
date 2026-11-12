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
      },
    },
  },
  plugins: [],
};
