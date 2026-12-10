import { type Config } from 'tailwindcss';

// Design tokens from Stitch — Subastas Inversas B2B
// Primary: #001c70 (deep blue) · Surface: #f8fafc · Accent second: #a5d7d0

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── Base palette (Stitch) ──────────────────────────────
        bg:       '#f8fafc',
        surface:  '#ffffff',

        // ── Primary ───────────────────────────────────────────
        primary: {
          DEFAULT: '#001c70',
          light:   '#3a42b0',
          dark:    '#001144',
          faint:   '#eceffc',
        },

        // ── Second ────────────────────────────────────────────
        second: {
          DEFAULT: '#0f766e',
          light:   '#52c4ba',
          dark:    '#0b5249',
          faint:   '#e6f9f5',
        },

        // ── Neutral / Slate ───────────────────────────────────
        neutral: {
          900:     '#0d1c2e',
          700:     '#334155',
          600:     '#475569',
          500:     '#64748b',
          400:     '#94a3b8',
          300:     '#cbd5e1',
          200:     '#e2e8f0',
          100:     '#f1f5f9',
        },

        // ── Semantic ──────────────────────────────────────────
        success:  '#16a34a',
        warning:  '#d97706',
        danger:   '#dc2626',
        info:     '#2563eb',
      },

      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        headline: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        label:  ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },

      borderRadius: {
        sm:  '0.125rem',  // 2px   (micro controls)
        md:  '0.375rem',  // 6px   (default)
        lg:  '0.5rem',    // 8px   (cards)
        xl:  '0.75rem',   // 12px  (modals, panels)
        '2xl': '1rem',    // 16px  (hero surfaces)
      },

      boxShadow: {
        'sm': '0 1px 2px rgba(15,23,42,0.06)',
        DEFAULT: '0 1px 3px rgba(15,23,42,0.1), 0 1px 2px rgba(15,23,42,0.06)',
        md: '0 4px 6px -1px rgba(15,23,42,0.08), 0 2px 4px -2px rgba(15,23,42,0.06)',
        lg: '0 12px 24px -4px rgba(15,23,42,0.08)',
        xl: '0 24px 48px -12px rgba(15,23,42,0.12)',
      },

      fontSize: {
        // Tailwind CSS v4 uses the v3 scale plus our extras
        xs:     ['11px', { lineHeight: '14px', letterSpacing: '0.04em', fontWeight: '600' }],   // label-xs
        sm:     ['12px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '600' }],
        base:   ['14px', { lineHeight: '20px' }],
        lg:     ['16px', { lineHeight: '24px' }],
        title:  ['18px', { lineHeight: '26px', fontWeight: '600' }],
        heading:['24px', { lineHeight: '32px', fontWeight: '600', letterSpacing: '-0.015em' }],
        hero:   ['36px', { lineHeight: '44px', fontWeight: '700', letterSpacing: '-0.02em' }],
      },

      spacing: {
        xs: '0.25rem',
        md: '1rem',
        lg: '1.5rem',
        xl: '2rem',
      },

      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'slide-up': 'slide-up 250ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;