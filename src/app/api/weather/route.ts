// 画面から呼ばれる受け渡し係：/api/weather?lat=…&lon=…&name=…（name がなければ地名を調べる）
// API キーはここ（サーバー側）でだけ使うので、画面のコードには出ない
import type { NextRequest } from "next/server";
import { getWeather, WeatherError } from "@/lib/weather";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  try {
    const lat = Number(params.get("lat"));
    const lon = Number(params.get("lon"));
    if (!params.get("lat") || !params.get("lon") || Number.isNaN(lat) || Number.isNaN(lon)) {
      return Response.json({ error: "場所が指定されていません" }, { status: 400 });
    }
    const name = params.get("name") ?? undefined;
    return Response.json(await getWeather(lat, lon, name));
  } catch (e) {
    if (e instanceof WeatherError) {
      return Response.json({ error: e.message }, { status: e.status });
    }
    console.error(e);
    return Response.json({ error: "天気の情報を受け取れませんでした" }, { status: 500 });
  }
}
