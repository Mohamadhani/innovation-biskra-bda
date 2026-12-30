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
        'academic-navy': '#1E3A8A',
        'academic-teal': '#0D9488',
        'canvas-bg': '#F8FAFC',
        'surface-line': '#E2E8F0',
        'text-main': '#0B1C30',
        'text-muted': '#38485D',
        'success-bg': '#E6F9EC',
        'success-fg': '#003914',
        'warning-bg': '#FFEDE3',
        'warning-fg': '#4D2600',
        'error-bg': '#FFEDEA',
        'error-fg': '#690005',
        'info-bg': '#EEF0FF',
        'info-fg': '#002A78',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
