/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pulperia: {
          bg: "#080605",
          wood: "#1b120c",
          woodDark: "#0f0a07",
          felt: "#15241b",
          amber: "#d97706",
          amberLight: "#fbbf24",
          crimson: "#881337",
          smoke: "#262322",
          bone: "#e7e5e4"
        }
      },
      fontFamily: {
        serif: ["Georgia", "serif"]
      }
    },
  },
  plugins: [],
};
