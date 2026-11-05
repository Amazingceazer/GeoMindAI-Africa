/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--color-bg)',
        panel: 'var(--color-surface)',
        raised: 'var(--color-raised)',
        primary: 'var(--color-primary)',
        accent: 'var(--color-accent)',
        navy: 'var(--color-navy)',
        muted: 'var(--color-muted)',
        line: 'var(--color-line)',
        'primary-text': 'var(--color-primary-text)',
        'secondary-text': 'var(--color-secondary-text)',
        'muted-text': 'var(--color-muted-text)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        pill: '999px',
        card: '16px',
        panel: '20px',
      },
      boxShadow: {
        soft: '0 8px 30px rgba(15, 31, 61, 0.06)',
        card: '0 12px 40px rgba(15, 31, 61, 0.08)',
        float: '0 18px 50px rgba(15, 31, 61, 0.12)',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn .45s ease',
        float: 'float 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
