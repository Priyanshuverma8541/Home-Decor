export default {
  content: ["./index.html","./src/**/*.{js,jsx,ts,tsx}"],
  theme: { extend: {
    colors: { arch: { ink: "#10131e", panel: "#1b2130", cyan: "#e5bd79", steel: "#b9c4d5", paper: "#fff6e8", brass: "#e5bd79" } },
    fontFamily: {
      "arch-display": ["'Cormorant Garamond'", "Georgia", "serif"],
      "arch-mono": ["ui-monospace", "monospace"],
      display: ["'Cormorant Garamond'","Georgia","serif"],
      body:    ["'DM Sans'","system-ui","sans-serif"],
    },
  }},
  plugins: [],
};
