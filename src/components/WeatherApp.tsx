"use client";

// 天気アプリの画面：場所を選ぶ → /api/weather から受け取る → カレンダーで選んだ日の予報を出す
import { useEffect, useRef, useState } from "react";
import ActivityAdvice from "./ActivityAdvice";
import Calendar from "./Calendar";
import type { WeatherResult } from "@/lib/types";
import { dateLabel, weatherEmoji } from "@/lib/format";
import { ALL_PLACES, AREAS, QUICK_PLACES, type Place } from "@/lib/places";

function placeQuery(p: Place): string {
  return new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name }).toString();
}

// 現在地が静岡県のどこかの市町から 30km 以内か（おおまかな距離で判断）
function nearShizuoka(lat: number, lon: number): boolean {
  return ALL_PLACES.some((p) => {
    const dy = (p.lat - lat) * 111;
    const dx = (p.lon - lon) * 111 * Math.cos((lat * Math.PI) / 180);
    return Math.hypot(dx, dy) <= 30;
  });
}

type FetchResult = { ok: true; data: WeatherResult } | { ok: false; error: string };

// /api/weather に聞く（画面の状態はさわらない）
async function fetchWeather(query: string): Promise<FetchResult> {
  try {
    const res = await fetch(`/api/weather?${query}`);
    const body = await res.json();
    if (!res.ok) return { ok: false, error: body.error ?? "天気の情報を受け取れませんでした" };
    return { ok: true, data: body as WeatherResult };
  } catch {
    return { ok: false, error: "通信できませんでした。インターネットにつながっているか確かめてください" };
  }
}

export default function WeatherApp() {
  const [data, setData] = useState<WeatherResult | null>(null);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 現在地が静岡県の外だったときのお知らせ
  const [notice, setNotice] = useState<string | null>(null);
  // いちばん新しい問い合わせの番号（古い答えがあとから届いても無視するため）
  const latest = useRef(0);

  // 天気を受け取る。状態を変えるのは答えが届いてから（then の中）
  function load(query: string) {
    const id = ++latest.current;
    fetchWeather(query).then((r) => {
      // 古い問い合わせの答えは使わない
      if (id !== latest.current) return;
      if (r.ok) {
        setData(r.data);
        setSelected(r.data.today);
        setError(null);
      } else {
        setError(r.error);
      }
      setLoading(false);
    });
  }

  // ボタンや入力から場所を選んだとき
  function choose(p: Place) {
    setLoading(true);
    setError(null);
    setNotice(null);
    load(placeQuery(p));
  }

  // 最初に開いたときは静岡市
  useEffect(() => {
    load(placeQuery(QUICK_PLACES[0]));
  }, []);

  function findCurrentLocation() {
    if (!navigator.geolocation) {
      setError("このブラウザーでは現在地が使えません");
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!nearShizuoka(pos.coords.latitude, pos.coords.longitude)) {
          setNotice("今いる場所は静岡県の外のようです。その場所の天気を出しています");
        }
        load(
          new URLSearchParams({
            lat: pos.coords.latitude.toFixed(4),
            lon: pos.coords.longitude.toFixed(4),
          }).toString(),
        );
      },
      () => {
        setLoading(false);
        setError("現在地が分かりませんでした。ブラウザーで位置情報を「許可」にしてください");
      },
      { timeout: 10000 },
    );
  }

  // 一覧から市町を選んだとき
  function pickFromList(name: string) {
    const p = ALL_PLACES.find((x) => x.name === name);
    if (p) choose(p);
  }

  const inList = !!data && ALL_PLACES.some((p) => p.name === data.place);

  const day = data?.days.find((d) => d.date === selected) ?? data?.days[0];
  const isToday = !!data && day?.date === data.today;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-3 py-6 sm:px-6">
      <h1 className="mb-4 text-2xl font-bold">静岡県の天気予報</h1>

      {/* 場所を選ぶ */}
      <section aria-label="場所を選ぶ" className="mb-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_PLACES.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => choose(p)}
              aria-pressed={data?.place === p.name}
              className={`min-h-11 rounded-full border-2 px-4 text-base ${
                data?.place === p.name
                  ? "border-sky-700 bg-sky-700 font-bold text-white"
                  : "border-sky-300 bg-white hover:bg-sky-50"
              }`}
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={findCurrentLocation}
            className="min-h-11 rounded-full border-2 border-emerald-400 bg-white px-4 text-base hover:bg-emerald-50"
          >
            📍 現在地
          </button>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="place" className="shrink-0 text-base">
            ほかの市町：
          </label>
          <select
            id="place"
            value={inList ? data.place : ""}
            onChange={(e) => pickFromList(e.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-lg border-2 border-slate-300 bg-white px-3 text-base"
          >
            <option value="" disabled>
              一覧から選ぶ（35市町）
            </option>
            {AREAS.map((a) => (
              <optgroup key={a.area} label={a.area}>
                {a.places.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </section>

      {/* 読み込み中・エラー */}
      <div aria-live="polite">
        {loading && <p className="mb-4 rounded-lg bg-sky-50 p-3 text-base">天気を受け取っています…</p>}
        {notice && !loading && (
          <p className="mb-4 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-base">ℹ️ {notice}</p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-base text-red-800">
            ⚠️ {error}
          </p>
        )}
      </div>

      {data && day && (
        <div className={`space-y-4 ${loading ? "opacity-50" : ""}`}>
          {/* 選んだ日の予報 */}
          <section aria-label="選んだ日の予報" className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-base text-slate-600">{data.place}</p>
            <h2 className="text-xl font-bold">
              {dateLabel(day.date)}
              {isToday && <span className="ml-2 rounded bg-amber-100 px-2 text-base">今日</span>}
            </h2>

            <div className="my-4 flex items-center gap-4">
              <span className="text-6xl" aria-hidden="true">
                {weatherEmoji(isToday ? data.current.icon : day.icon)}
              </span>
              <div>
                <p className="text-xl font-bold">{isToday ? data.current.description : day.description}</p>
                {isToday && (
                  <p className="text-base">
                    今 <span className="text-3xl font-bold">{data.current.temp}℃</span>
                    <span className="ml-2 text-slate-600">（体感 {data.current.feelsLike}℃）</span>
                  </p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-base sm:grid-cols-4">
              <div className="rounded-lg bg-red-50 p-2">
                <dt className="text-slate-600">最高気温</dt>
                <dd className="text-lg font-bold">{day.tempMax}℃</dd>
              </div>
              <div className="rounded-lg bg-blue-50 p-2">
                <dt className="text-slate-600">最低気温</dt>
                <dd className="text-lg font-bold">{day.tempMin}℃</dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <dt className="text-slate-600">湿度</dt>
                <dd className="text-lg font-bold">{isToday ? data.current.humidity : day.humidity}%</dd>
              </div>
              <div className="rounded-lg bg-sky-50 p-2">
                <dt className="text-slate-600">降水確率</dt>
                <dd className="text-lg font-bold">{day.pop === null ? "―" : `${day.pop}%`}</dd>
              </div>
            </dl>
            {isToday && day.hours.length > 0 && (
              <p className="mt-2 text-base text-slate-600">
                ※ 今日の最高・最低と降水確率は、これから先の時間の予報から出しています
              </p>
            )}

            {/* 3時間ごと */}
            {day.hours.length > 0 && (
              <div className="mt-4">
                <h3 className="mb-2 text-base font-bold">3時間ごと</h3>
                <ul className="flex gap-2 overflow-x-auto pb-2">
                  {day.hours.map((h) => (
                    <li key={h.time} className="min-w-20 rounded-lg bg-slate-50 p-2 text-center text-base">
                      <p className="text-slate-600">{h.time}</p>
                      <p className="text-2xl" aria-label={h.description}>
                        {weatherEmoji(h.icon)}
                      </p>
                      <p className="font-bold">{h.temp}℃</p>
                      <p className="text-sky-800">☂ {h.pop}%</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <ActivityAdvice day={day} current={isToday ? data.current : null} />

          <Calendar days={data.days} today={data.today} selected={day.date} onSelect={setSelected} />
        </div>
      )}

      <p className="mt-6 text-base text-slate-500">天気のデータ：OpenWeatherMap</p>
    </main>
  );
}
