// 静岡県の35市町と、その位置（緯度・経度）
// 位置は OpenWeatherMap の地名検索で調べた値（2026/12/11）

export type Place = { name: string; lat: number; lon: number };

export const AREAS: { area: string; places: Place[] }[] = [
  {
    area: "中部",
    places: [
      { name: "静岡市", lat: 34.9752, lon: 138.3832 },
      { name: "島田市", lat: 34.8361, lon: 138.1769 },
      { name: "焼津市", lat: 34.8672, lon: 138.3228 },
      { name: "藤枝市", lat: 34.8674, lon: 138.2577 },
      { name: "牧之原市", lat: 34.74, lon: 138.2247 },
      { name: "吉田町", lat: 34.7709, lon: 138.252 },
      { name: "川根本町", lat: 35.0469, lon: 138.0818 },
    ],
  },
  {
    area: "西部",
    places: [
      { name: "浜松市", lat: 34.711, lon: 137.7259 },
      { name: "磐田市", lat: 34.7065, lon: 137.8513 },
      { name: "掛川市", lat: 34.7688, lon: 137.9986 },
      { name: "袋井市", lat: 34.7501, lon: 137.9247 },
      { name: "湖西市", lat: 34.7185, lon: 137.5316 },
      { name: "御前崎市", lat: 34.6381, lon: 138.128 },
      { name: "菊川市", lat: 34.7579, lon: 138.0847 },
      { name: "森町", lat: 34.8356, lon: 137.9271 },
    ],
  },
  {
    area: "東部",
    places: [
      { name: "沼津市", lat: 35.0958, lon: 138.8634 },
      { name: "三島市", lat: 35.1185, lon: 138.9184 },
      { name: "富士宮市", lat: 35.2221, lon: 138.6215 },
      { name: "富士市", lat: 35.1619, lon: 138.6764 },
      { name: "御殿場市", lat: 35.301, lon: 138.8776 },
      { name: "裾野市", lat: 35.1739, lon: 138.9068 },
      { name: "函南町", lat: 35.089, lon: 138.9534 },
      { name: "清水町", lat: 35.0991, lon: 138.9027 },
      { name: "長泉町", lat: 35.1376, lon: 138.8972 },
      { name: "小山町", lat: 35.3601, lon: 138.9872 },
    ],
  },
  {
    area: "伊豆",
    places: [
      { name: "熱海市", lat: 35.0965, lon: 139.0718 },
      { name: "伊東市", lat: 34.9267, lon: 139.0877 },
      { name: "下田市", lat: 34.6795, lon: 138.9454 },
      { name: "伊豆市", lat: 34.9765, lon: 138.9467 },
      { name: "伊豆の国市", lat: 35.0278, lon: 138.9289 },
      { name: "東伊豆町", lat: 34.7728, lon: 139.0412 },
      { name: "河津町", lat: 34.757, lon: 138.9875 },
      { name: "南伊豆町", lat: 34.6511, lon: 138.8585 },
      { name: "松崎町", lat: 34.7528, lon: 138.7787 },
      { name: "西伊豆町", lat: 34.7716, lon: 138.7753 },
    ],
  },
];

export const ALL_PLACES: Place[] = AREAS.flatMap((a) => a.places);

// すぐ押せるボタンにする市（県内の各地域から）
const QUICK_NAMES = ["静岡市", "浜松市", "沼津市", "富士市", "熱海市", "下田市"];
export const QUICK_PLACES: Place[] = QUICK_NAMES.map((n) => ALL_PLACES.find((p) => p.name === n)!);
