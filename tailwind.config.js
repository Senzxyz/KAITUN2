/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        night: '#121624',
        panel: '#191E2F',
        raised: '#20263A',
        line: '#2A3149',
        ink: '#E8EAF3',
        mute: '#8B92AB',
        faint: '#5C637C',
        gem: '#58C4E8',
        gold: '#F0B84A',
        ember: '#EF6F5E',
        leaf: '#7BD88F',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Thai"', 'system-ui', 'sans-serif'],
        pixel: ['Silkscreen', '"IBM Plex Sans Thai"', 'monospace'],
      },
    },
  },
  plugins: [],
};
