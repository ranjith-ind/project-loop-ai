/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Core Background System ──
        background:   '#0A0A0A',
        surface:      '#131313',
        card:         '#181818',
        hover:        '#1F1F1F',
        input:        '#111111',
        divider:      '#222222',
        border:       '#2A2A2A',
        'border-2':   '#3B3B3B',

        // ── Typography ──
        primary:   '#FAFAFA',
        secondary: '#A1A1AA',
        muted:     '#71717A',
        accent:    '#FFFFFF',

        // ── Semantic ──
        success:   '#16A34A',
        warning:   '#D97706',
        danger:    '#DC2626',

        // ── Legacy aliases (for backward compatibility) ──
        'on-surface':         '#FAFAFA',
        'on-surface-variant': '#A1A1AA',
        outline:              '#2A2A2A',
        'outline-variant':    '#2A2A2A',
        error:                '#DC2626',
        'surface-container':        '#131313',
        'surface-container-low':    '#131313',
        'surface-container-high':   '#1F1F1F',
        'surface-container-lowest': '#0A0A0A',
        'custom-btn-primary':       '#FAFAFA',
        'custom-card-bg':           '#181818',
        'custom-divider':           '#222222',
        'custom-divider-light':     '#2A2A2A',
      },

      fontFamily: {
        sans:    ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        display: ['var(--font-neue-montreal)', 'Neue Montreal', 'Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
      },

      fontSize: {
        '10': '0.625rem',
        '11': '0.6875rem',
      },

      borderRadius: {
        card:   '18px',
        btn:    '10px',
        input:  '10px',
        badge:  '6px',
        DEFAULT: '10px',
      },

      spacing: {
        xs: '6px',
        sm: '12px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        '2xl': '48px',
      },

      transitionDuration: {
        fast: '150ms',
        DEFAULT: '200ms',
        slow: '300ms',
      },

      transitionTimingFunction: {
        premium: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },

      boxShadow: {
        card:   '0 1px 3px 0 rgba(0,0,0,0.5), 0 1px 2px -1px rgba(0,0,0,0.5)',
        panel:  '0 4px 6px -1px rgba(0,0,0,0.6), 0 2px 4px -2px rgba(0,0,0,0.6)',
        modal:  '0 20px 60px rgba(0,0,0,0.8)',
        glow:   '0 0 20px rgba(255,255,255,0.03)',
      },

      animation: {
        'fade-in':       'fadeIn 0.2s ease-out',
        'slide-up':      'slideUp 0.2s cubic-bezier(0.16,1,0.3,1)',
        'slide-right':   'slideRight 0.2s cubic-bezier(0.16,1,0.3,1)',
        'shimmer':       'shimmer 1.5s infinite',
        'spin-slow':     'spin 20s linear infinite',
        'toast-in':      'toastIn 0.3s cubic-bezier(0.16,1,0.3,1)',
        'toast-out':     'toastOut 0.2s ease-in forwards',
        'scale-in':      'scaleIn 0.15s cubic-bezier(0.16,1,0.3,1)',
        'cmd-in':        'cmdIn 0.2s cubic-bezier(0.16,1,0.3,1)',
      },

      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          from: { opacity: '0', transform: 'translateX(-8px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-700px 0' },
          '100%': { backgroundPosition: '700px 0' },
        },
        toastIn: {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.95)' },
          to:   { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        toastOut: {
          from: { opacity: '1', transform: 'translateY(0) scale(1)' },
          to:   { opacity: '0', transform: 'translateY(4px) scale(0.98)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
        cmdIn: {
          from: { opacity: '0', transform: 'translateY(-16px) scale(0.97)' },
          to:   { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
