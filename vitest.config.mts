import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig.json の paths（@/ で始まる import）をテストでも使えるようにする
  resolve: { tsconfigPaths: true },
  test: {
    // 今は DB や画面を使わない関数だけをテストする。ファイルはテスト対象の隣に置く
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
