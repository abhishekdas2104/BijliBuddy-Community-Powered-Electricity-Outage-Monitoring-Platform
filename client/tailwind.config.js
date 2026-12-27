/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'brand-navy': '#20364D',
        'brand-blue': '#315F91',
        'brand-blue-soft': '#EEF3F7',
        'brand-blue-tint': '#F1F6FA',
        'surface-main': '#FFFFFF',
        'surface-warm': '#FCFBF8',
        'surface-stone': '#F5F4F0',
        'surface-secondary': '#F5F4F0',
        'surface-subtle': '#EEF3F7',
        'ink-primary': '#202733',
        'ink-secondary': '#687386',
        'ink-muted': '#8E98A8',
        'enterprise-border': '#E6E9ED',
        'enterprise-border-strong': '#D0D6DF',
        'forest-success': '#477B65',
        'success-soft': '#EFF5F2',
        'muted-amber': '#B68A42',
        'amber-soft': '#FAF5EB',
        'restrained-red': '#B94C48',
        'red-soft': '#FAF0EF'
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace']
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(32, 54, 77, 0.04)',
        'card': '0 4px 16px -4px rgba(32, 54, 77, 0.06), 0 1px 3px rgba(32, 54, 77, 0.04)',
        'elevated': '0 12px 32px -8px rgba(32, 54, 77, 0.10), 0 2px 6px rgba(32, 54, 77, 0.04)'
      }
    }
  },
  plugins: []
};
