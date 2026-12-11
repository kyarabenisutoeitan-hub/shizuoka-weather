// OpenWeatherMap から天気を受け取って、画面で使いやすい形にまとめる（サーバー側だけで使う）
// API キーは環境変数 OPENWEATHER_API_KEY から読む。コードには書かない
import type { DayForecast, HourForecast, WeatherResult } from "./types";

const BASE = "https://api.openweathermap.org";

// 画面に出してよい説明と、返す番号を持ったエラー
export class WeatherError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

// ---- OpenWeatherMap から返ってくるデータの形（使う所だけ） ----
type OwmWeather = { description: string; icon: string };
type OwmCurrent = {
  dt: number;
  main: { temp: number; feels_like: number; humidity: number; temp_min: number; temp_max: number };
  weather: OwmWeather[];
};
type OwmForecastItem = {
  dt: number;
  main: { temp: number; feels_like: number; humidity: number };
  wind: { speed: number };
  weather: OwmWeather[];
  pop: number;
};
type OwmForecast = { list: OwmForecastItem[]; city: { name: string; timezone: number } };
type OwmPlace = { name: string; local_names?: Record<string, string>; lat: number; lon: number };

function apiKey(): string {
  // 登録のときに前後へ改行や空白が入ることがあるので取りのぞく
  const key = process.env.OPENWEATHER_API_KEY?.trim();
  if (!key) {
    throw new WeatherError("API キーが設定されていません（OPENWEATHER_API_KEY）", 500);
  }
  return key;
}

// OpenWeatherMap を呼ぶ。エラーの文にキーや URL は入れない
async function callApi<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("appid", apiKey());

  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 401) {
    throw new WeatherError(
      "天気の会社に断られました。API キーがまだ使えないか、まちがっています（登録から使えるまで数時間かかることがあります）",
      502,
    );
  }
  if (!res.ok) {
    throw new WeatherError(`天気の情報を受け取れませんでした（${res.status}）`, 502);
  }
  return (await res.json()) as T;
}

// 地名の日本語があれば日本語を使う
function placeName(p: OwmPlace): string {
  return p.local_names?.ja ?? p.name;
}

// 緯度・経度から地名を探す（現在地のとき）。見つからなければ null
async function reverseName(lat: number, lon: number): Promise<string | null> {
  const found = await callApi<OwmPlace[]>("/geo/1.0/reverse", {
    lat: String(lat),
    lon: String(lon),
    limit: "1",
  });
  return found.length > 0 ? placeName(found[0]) : null;
}

// dt（秒）とその場所の時差（秒）から、その場所の日付と時刻を出す
function localParts(dt: number, tz: number): { date: string; hour: number; time: string } {
  const d = new Date((dt + tz) * 1000);
  const iso = d.toISOString();
  return { date: iso.slice(0, 10), hour: d.getUTCHours(), time: iso.slice(11, 16) };
}

// 緯度・経度の天気を受け取って、1日ごとにまとめる
export async function getWeather(lat: number, lon: number, name?: string): Promise<WeatherResult> {
  const common = { lat: String(lat), lon: String(lon), units: "metric", lang: "ja" };
  const [current, forecast, foundName] = await Promise.all([
    callApi<OwmCurrent>("/data/2.5/weather", common),
    callApi<OwmForecast>("/data/2.5/forecast", common),
    name ? Promise.resolve(name) : reverseName(lat, lon),
  ]);

  const tz = forecast.city.timezone;
  const today = localParts(current.dt, tz).date;

  // 3時間ごとの予報を日付ごとに分ける
  const groups = new Map<string, { item: OwmForecastItem; hour: number; time: string }[]>();
  for (const item of forecast.list) {
    const p = localParts(item.dt, tz);
    if (p.date < today) continue;
    const list = groups.get(p.date) ?? [];
    list.push({ item, hour: p.hour, time: p.time });
    groups.set(p.date, list);
  }

  const days: DayForecast[] = [];
  for (const [date, list] of groups) {
    const temps = list.map((x) => x.item.main.temp);
    // その日の天気は、お昼の12時にいちばん近い予報で決める
    const noon = list.reduce((a, b) => (Math.abs(b.hour - 12) < Math.abs(a.hour - 12) ? b : a));
    const hours: HourForecast[] = list.map((x) => ({
      time: x.time,
      temp: Math.round(x.item.main.temp),
      feelsLike: Math.round(x.item.main.feels_like),
      wind: Math.round(x.item.wind?.speed ?? 0),
      description: x.item.weather[0]?.description ?? "",
      icon: x.item.weather[0]?.icon ?? "",
      pop: Math.round(x.item.pop * 100),
    }));
    const humidity = list.reduce((s, x) => s + x.item.main.humidity, 0) / list.length;
    days.push({
      date,
      tempMax: Math.round(Math.max(...temps)),
      tempMin: Math.round(Math.min(...temps)),
      humidity: Math.round(humidity),
      pop: Math.max(...hours.map((h) => h.pop)),
      description: noon.item.weather[0]?.description ?? "",
      icon: noon.item.weather[0]?.icon ?? "",
      hours,
    });
  }

  // 夜遅くで今日の予報が残っていないときは、今の天気から今日の分を作る
  if (days.length === 0 || days[0].date !== today) {
    days.unshift({
      date: today,
      tempMax: Math.round(current.main.temp_max),
      tempMin: Math.round(current.main.temp_min),
      humidity: current.main.humidity,
      pop: null,
      description: current.weather[0]?.description ?? "",
      icon: current.weather[0]?.icon ?? "",
      hours: [],
    });
  }

  return {
    place: foundName ?? forecast.city.name,
    today,
    current: {
      temp: Math.round(current.main.temp),
      feelsLike: Math.round(current.main.feels_like),
      humidity: current.main.humidity,
      description: current.weather[0]?.description ?? "",
      icon: current.weather[0]?.icon ?? "",
    },
    days,
  };
}
