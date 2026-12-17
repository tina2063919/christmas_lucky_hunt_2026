/* 阿里山暖木手札配色與字型（Tailwind Play CDN 設定） */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FCFBF8',
          100: '#F9F6F0',
          200: '#F5EFE6',
          300: '#E8DEC8',
        },
        forest: {
          700: '#2D4F3E',
          800: '#1E3A2F',
          900: '#142820',
        },
        hinoki: {
          400: '#B88E6D',
          500: '#A67B5B',
          600: '#8C5A3C',
          700: '#6E442B',
        },
        berry: {
          600: '#A12E3F',
          700: '#8B2635',
          800: '#6D1C28',
        },
      },
      fontFamily: {
        serifTC: ['"Noto Serif TC"', 'serif'],
        sansTC: ['"Noto Sans TC"', 'sans-serif'],
        display: ['"Playfair Display"', 'serif'],
      },
    },
  },
};
