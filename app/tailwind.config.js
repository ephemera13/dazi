/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: "#239F83",
        brandStrong: "#177D69",
        brandSoft: "#DFF3EB",
        lime: "#DFF264",
        peach: "#F3A075",
        sky: "#71B8D8",
        canvas: "#EAF5F0",
        surface: "#F9FCFA",
        surfaceSoft: "#DFF0E9",
        line: "#C9DDD6",
        ink: "#153C34",
        muted: "#607B73",
        recovery: "#5F958A",
        moderate: "#B88F52",
        high: "#C57A70",
        success: "#5A927B",
        privacy: "#6F879B",
        warning: "#B78042",
        danger: "#B65F5F",
      },
      borderRadius: {
        card: "32px",
        inner: "24px",
        input: "20px",
        icon: "18px",
      },
    },
  },
  plugins: [],
};
