"use client";

// 「これから何をする？」：選んだことに合わせて、選んだ日の予報からアドバイスを出す
import { useState } from "react";
import type { CurrentWeather, DayForecast } from "@/lib/types";
import { type Activity, type Advice, dogAdvice, laundryAdvice, walkAdvice } from "@/lib/advice";

type Props = {
  day: DayForecast;
  current: CurrentWeather | null; // 今日を選んでいるときだけ渡す
};

const ACTIVITIES: { id: Activity; label: string }[] = [
  { id: "laundry", label: "👕 洗濯物を干す" },
  { id: "walk", label: "🚶 散歩" },
  { id: "dog", label: "🐕 犬の散歩" },
];

// 時間帯の印ごとの見た目（色だけでなく ◎△× の印でも分かる）
const MARK_STYLE = {
  "◎": "bg-emerald-50 border-emerald-300",
  "△": "bg-amber-50 border-amber-300",
  "×": "bg-red-50 border-red-300",
};

function makeAdvice(activity: Activity, day: DayForecast, current: CurrentWeather | null): Advice {
  if (activity === "laundry") return laundryAdvice(day);
  if (activity === "walk") return walkAdvice(day, current);
  return dogAdvice(day);
}

export default function ActivityAdvice({ day, current }: Props) {
  const [activity, setActivity] = useState<Activity | null>(null);
  const advice = activity ? makeAdvice(activity, day, current) : null;

  return (
    <section aria-label="これから何をする？" className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-bold">これから何をする？</h2>
      <div className="flex flex-wrap gap-2">
        {ACTIVITIES.map((a) => {
          const on = activity === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => setActivity(on ? null : a.id)}
              aria-pressed={on}
              className={`min-h-11 rounded-full border-2 px-4 text-base ${
                on ? "border-violet-700 bg-violet-700 font-bold text-white" : "border-violet-300 bg-white hover:bg-violet-50"
              }`}
            >
              {on && "✓ "}
              {a.label}
            </button>
          );
        })}
      </div>

      {!advice && <p className="mt-3 text-base text-slate-600">押すと、選んでいる日の予報からアドバイスを出します。</p>}

      {advice && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="rounded-lg bg-violet-50 p-3 text-lg font-bold">{advice.headline}</p>

          {advice.slots && (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {advice.slots.map((s) => (
                <li key={s.time} className={`flex items-center gap-3 rounded-lg border-2 p-2 text-base ${MARK_STYLE[s.mark]}`}>
                  <span className="w-14 shrink-0 text-slate-700">{s.time}</span>
                  <span className="text-xl font-bold" aria-label={s.mark === "◎" ? "よい" : s.mark === "△" ? "注意" : "さける"}>
                    {s.mark}
                  </span>
                  <span>{s.note}</span>
                </li>
              ))}
            </ul>
          )}

          <ul className="space-y-1 text-base">
            {advice.points.map((p) => (
              <li key={p} className="leading-relaxed">
                {p.match(/^\p{Extended_Pictographic}/u) ? p : `・${p}`}
              </li>
            ))}
          </ul>

          {advice.footnote && <p className="text-base text-slate-600">※ {advice.footnote}</p>}
        </div>
      )}
    </section>
  );
}
