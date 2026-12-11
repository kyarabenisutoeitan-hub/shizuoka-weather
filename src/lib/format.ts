// 画面の表示用の小さな道具

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// "2026-12-11" → 曜日の番号（0＝日曜）
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

// "2026-12-11" → "12月11日（金）"
export function dateLabel(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}月${d}日（${WEEKDAYS[weekdayOf(date)]}）`;
}

export { WEEKDAYS };

// OpenWeatherMap のアイコン番号を絵文字にする（外の画像を読まずにすむ）
export function weatherEmoji(icon: string): string {
  const code = icon.slice(0, 2);
  const night = icon.endsWith("n");
  switch (code) {
    case "01":
      return night ? "🌙" : "☀️";
    case "02":
      return night ? "☁️" : "🌤️";
    case "03":
    case "04":
      return "☁️";
    case "09":
      return "🌧️";
    case "10":
      return night ? "🌧️" : "🌦️";
    case "11":
      return "⛈️";
    case "13":
      return "❄️";
    case "50":
      return "🌫️";
    default:
      return "❔";
  }
}
