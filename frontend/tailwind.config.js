export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0f172a',
        foreground: '#f8fafc',
        card: '#1e293b',
        border: '#334155',
        muted: '#334155',
        'muted-foreground': '#94a3b8',
        brand: '#3b82f6',
        'brand-hover': '#2563eb',
        up: '#10b981',
        down: '#ef4444',
      },
      fontFamily: {
        sans: ["Inter", "Roboto", "Helvetica Neue", "Arial Nova", "Nimbus Sans", "Arial", "sans-serif"],
      }
    },
  },
  plugins: [],
}
