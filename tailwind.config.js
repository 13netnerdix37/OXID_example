/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: '#0B0D14',
        card: '#151822',
        elevated: '#1C2030',
        accent: '#7C5CFC',
        accentSoft: '#A78BFA',
        textPrimary: '#FFFFFF',
        textSecondary: '#9298AD',
      },
      borderColor: {
        line: 'rgba(255,255,255,0.08)',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '22px',
        btn: '16px',
      },
      maxWidth: {
        app: '480px',
      },
    },
  },
  plugins: [],
};
