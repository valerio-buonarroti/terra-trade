/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0e13',
        panel: '#111720',
        panel2: '#161e29',
        line: '#222d3b',
        accent: '#4cc9f0',
        up: '#2ec4b6',
        down: '#ef476f',
        warn: '#ffd166',
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
