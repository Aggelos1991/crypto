/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark futuristic palette
        cyber: {
          50: '#f0fdff',
          100: '#ccf7ff',
          200: '#99eeff',
          300: '#66e5ff',
          400: '#33dbff',
          500: '#00d4ff', // Primary cyan
          600: '#00a8cc',
          700: '#007d99',
          800: '#005266',
          900: '#002633',
          950: '#001a22',
        },
        neon: {
          pink: '#ff00ff',
          purple: '#9d00ff',
          green: '#00ff9d',
          yellow: '#ffff00',
          orange: '#ff6600',
          red: '#ff0044',
        },
        dark: {
          50: '#1a1a2e',
          100: '#16162a',
          200: '#121226',
          300: '#0f0f22',
          400: '#0b0b1e',
          500: '#08081a',
          600: '#060616',
          700: '#040412',
          800: '#02020e',
          900: '#00000a',
          950: '#000005',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Orbitron', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 212, 255, 0.5)',
        'glow-pink': '0 0 20px rgba(255, 0, 255, 0.5)',
        'glow-green': '0 0 20px rgba(0, 255, 157, 0.5)',
        'glow-purple': '0 0 20px rgba(157, 0, 255, 0.5)',
        'glow-red': '0 0 20px rgba(255, 0, 68, 0.5)',
      },
      backgroundImage: {
        'grid-pattern': `linear-gradient(rgba(0, 212, 255, 0.03) 1px, transparent 1px),
                         linear-gradient(90deg, rgba(0, 212, 255, 0.03) 1px, transparent 1px)`,
        'gradient-radial': 'radial-gradient(ellipse at center, var(--tw-gradient-stops))',
      },
      backgroundSize: {
        'grid': '50px 50px',
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'scan-line': 'scan-line 3s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '1', filter: 'brightness(1)' },
          '50%': { opacity: '0.8', filter: 'brightness(1.2)' },
        },
        'scan-line': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
