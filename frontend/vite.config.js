import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        wordBlaster: resolve(__dirname, "games/korean-word-blaster/index.html"),
        japaneseBlaster: resolve(__dirname, "games/japanese-word-blaster/index.html"),
        frenchBlaster: resolve(__dirname, "games/french-word-blaster/index.html"),
        spanishBlaster: resolve(__dirname, "games/spanish-word-blaster/index.html"),
        mandarinBlaster: resolve(__dirname, "games/mandarin-word-blaster/index.html"),
        callback: resolve(__dirname, "auth/callback.html"),
        mission: resolve(
          __dirname,
          "mission/mission-1/index.html"
        )
      }
    }
  }
});


