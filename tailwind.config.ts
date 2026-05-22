import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'matatu-yellow': '#FFD600',
        'matatu-yellow-dark': '#E6C000',
        charcoal: '#1A1A1A',
        surface: '#FFFFFF',
        'surface-secondary': '#F5F5F5',
        'confidence-high': '#16A34A',
        'confidence-medium': '#D97706',
        'confidence-low': '#DC2626',
        'rain-blue': '#3B82F6',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        base: '16px',
        sm: '14px',
      },
    },
  },
  plugins: [],
}
export default config
