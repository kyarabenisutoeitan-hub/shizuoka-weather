// 画面とサーバーの両方で使う「天気のデータの形」

// 3時間ごとの予報
export type HourForecast = {
  time: string; // 例 "15:00"
  temp: number; // 気温（℃）
  feelsLike: number; // 体感温度（℃）
  wind: number; // 風の強さ（m/秒）
  description: string; // 例 "小雨"
  icon: string; // OpenWeatherMap のアイコン番号（例 "10d"）
  pop: number; // 降水確率（%）
};

// 1日分のまとめ
export type DayForecast = {
  date: string; // 例 "2026-12-11"（その場所の日付）
  tempMax: number;
  tempMin: number;
  humidity: number; // 湿度（%）
  pop: number | null; // その日の降水確率のいちばん高い値（%）。分からないときは null
  description: string;
  icon: string;
  hours: HourForecast[];
};

// 今の天気
export type CurrentWeather = {
  temp: number;
  feelsLike: number; // 体感温度
  humidity: number;
  description: string;
  icon: string;
};

// /api/weather が返すもの
export type WeatherResult = {
  place: string; // 地名（日本語があれば日本語）
  today: string; // その場所の今日の日付
  current: CurrentWeather;
  days: DayForecast[];
};
