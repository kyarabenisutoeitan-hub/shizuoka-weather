# 静岡県の天気予報

静岡県の35市町の天気と、5日先までの予報を見られる Web アプリです。

- 今の気温・体感温度・天気・湿度・降水確率
- カレンダーで日付を選ぶと、その日の予報（最高・最低気温、湿度、降水確率、3時間ごと）に切りかわる
- 静岡県の主な6市はボタンで、そのほかの市町は一覧から選べる。「現在地」ボタンもある

天気のデータは [OpenWeatherMap](https://openweathermap.org/)（無料プラン）を使っています。

## 使っているもの

Next.js 16（App Router）・TypeScript・Tailwind CSS 4。Vercel で公開。

## 動かし方

1. OpenWeatherMap で API キーをもらう
2. `.env.local` を作って、キーを書く（GitHub には上げない）

   ```
   OPENWEATHER_API_KEY=ここにキー
   ```

3. `npm install` → `npm run dev` → http://localhost:3000

Vercel では、プロジェクトの環境変数に `OPENWEATHER_API_KEY` を登録します。

## しくみ

- 画面（`src/components/WeatherApp.tsx`・`Calendar.tsx`）は `/api/weather` に聞くだけで、API キーを持たない
- `/api/weather`（`src/app/api/weather/route.ts`）がサーバー側でキーを使って OpenWeatherMap を呼び、1日ごとにまとめて返す（`src/lib/weather.ts`）
- 市町の位置は `src/lib/places.ts`
