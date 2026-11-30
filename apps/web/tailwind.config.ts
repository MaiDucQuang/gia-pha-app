import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF7F2',
        vermilion: {
          50: '#FDF2F2',
          100: '#FDE8E8',
          600: '#9E2A2B',
          700: '#7F1D1D',
          800: '#651616',
        },
        gold: {
          100: '#FEF3C7',
          500: '#C9A227',
          600: '#A17C12',
        },
      },
    },
  },
  plugins: [],
};

export default config;
