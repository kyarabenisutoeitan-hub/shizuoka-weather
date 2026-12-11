"use client";

// 月のカレンダー。予報がある日だけ押せて、押すとその日の予報に切りかわる
import type { DayForecast } from "@/lib/types";
import { WEEKDAYS, dateLabel, weatherEmoji } from "@/lib/format";

type Props = {
  days: DayForecast[];
  today: string;
  selected: string;
  onSelect: (date: string) => void;
};

// "2026-12" の月の、マス目に並べる日付（前後の空きは null）
function monthCells(month: string): (string | null)[] {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = Array(first).fill(null);
  for (let d = 1; d <= count; d++) {
    cells.push(`${month}-${String(d).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function Calendar({ days, today, selected, onSelect }: Props) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  // 予報がある月の一覧（月をまたぐときは2つ）
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const month = selected.slice(0, 7);
  const index = months.indexOf(month);
  const [y, m] = month.split("-").map(Number);

  // 別の月に移るときは、その月で予報がある最初の日を選ぶ
  function goMonth(target: string) {
    const first = days.find((d) => d.date.startsWith(target));
    if (first) onSelect(first.date);
  }

  return (
    <section aria-label="日付を選ぶカレンダー" className="rounded-2xl bg-white p-3 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => goMonth(months[index - 1])}
          disabled={index <= 0}
          className="min-h-11 min-w-11 rounded-lg text-lg disabled:opacity-25"
          aria-label="前の月"
        >
          ‹
        </button>
        <h2 className="text-lg font-bold">
          {y}年{m}月
        </h2>
        <button
          type="button"
          onClick={() => goMonth(months[index + 1])}
          disabled={index < 0 || index >= months.length - 1}
          className="min-h-11 min-w-11 rounded-lg text-lg disabled:opacity-25"
          aria-label="次の月"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w, i) => (
          <div
            key={w}
            className={`pb-1 text-base font-bold ${i === 0 ? "text-red-600" : i === 6 ? "text-blue-700" : "text-slate-600"}`}
          >
            {w}
          </div>
        ))}

        {monthCells(month).map((date, i) => {
          if (!date) return <div key={`blank-${i}`} />;
          const day = Number(date.slice(8));
          const f = byDate.get(date);
          const isToday = date === today;

          // 予報がない日は押せない（文字をうすくする）
          if (!f) {
            return (
              <div key={date} className="flex min-h-16 items-start justify-center pt-1 text-base text-slate-300">
                {day}
              </div>
            );
          }

          const isSelected = date === selected;
          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelect(date)}
              aria-pressed={isSelected}
              aria-label={`${dateLabel(date)} ${f.description} 最高${f.tempMax}度${isToday ? "（今日）" : ""}`}
              className={`flex min-h-16 flex-col items-center justify-start rounded-lg border-2 pt-1 text-base leading-tight transition-colors ${
                isSelected
                  ? "border-sky-700 bg-sky-700 font-bold text-white"
                  : "border-sky-200 bg-sky-50 hover:bg-sky-100"
              }`}
            >
              <span>{day}</span>
              <span aria-hidden="true">{weatherEmoji(f.icon)}</span>
              {isToday && <span className="text-base">今日</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-base text-slate-600">枠のある日を押すと、その日の予報が出ます（5日先まで）。</p>
    </section>
  );
}
