import type { MetadataRoute } from "next";

// ホーム画面に追加したときの名前・アイコン・開き方。
// 開くと「/」から始まり、proxy がスマホは /home、PC は /dashboard、未ログインは /login に振り分ける
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MineBook",
    short_name: "MineBook",
    description: "古本との出会いを、持ち帰れる本棚へ。",
    lang: "ja",
    start_url: "/",
    scope: "/",
    // ブラウザのアドレスバーなどを出さず、アプリのように開く
    display: "standalone",
    // 起動中の画面の背景と、上のバーの色。画面のヘッダーに合わせて白にする
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [192, 512].flatMap((px) =>
      (["any", "maskable"] as const).map((purpose) => ({
        // any は角丸、maskable は Android が好きな形に切り抜けるよう四隅まで塗った版
        src: `/icons/${purpose === "any" ? "icon" : "maskable"}-${px}.png`,
        sizes: `${px}x${px}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
}
