import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8741", rewrite: (p) => p.slice(4) },
    },
  },
};
