/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/shared/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/store/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f6f4f1',
          100: '#ebe6de',
          200: '#d9cfc0',
          300: '#c2b09a',
          400: '#ab9075',
          500: '#946952',
          600: '#7d5544',
          700: '#674439',
          800: '#563932',
          900: '#2f1f19',
        },
        accent: {
          green: '#3db460',
          blue: '#4264fd',
        },
      },
      backgroundColor: {
        'warm': '#f8f8f8',
        'warm-light': '#f6f4f1',
      },
    },
  },
  plugins: [],
}
