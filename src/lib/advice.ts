// 「これから何をする？」で選んだことに合わせて、予報からアドバイスを作る
// AI は使わず、ここに書いた決まりで文を選ぶ（料金がかからない）
import type { CurrentWeather, DayForecast, HourForecast } from "./types";

export type Activity = "laundry" | "walk" | "dog";

// 時間帯ごとの評価（犬の散歩・洗濯物で使う）
export type SlotMark = "◎" | "△" | "×";
export type Slot = { time: string; mark: SlotMark; note: string };

export type Advice = {
  headline: string; // いちばん伝えたいこと
  points: string[]; // ワンポイント
  slots?: Slot[]; // 時間帯ごとの表
  footnote?: string; // 目安であることなどの注意書き
};

// 洗濯物：降水確率がこの値（%）以上の時間を「雨が降りそう」とみなす
export const RAIN_POP = 50;

// "15:00" → 15
function hourOf(time: string): number {
  return Number(time.slice(0, 2));
}

// 雨・雪のアイコン（09 にわか雨・10 雨・11 雷雨・13 雪）か
function isRainIcon(icon: string): boolean {
  return ["09", "10", "11", "13"].includes(icon.slice(0, 2));
}

// 晴れ〜うすぐもり（日差しがある）か
function isSunny(icon: string): boolean {
  return ["01", "02", "03"].includes(icon.slice(0, 2));
}

// 昼間か（アイコンの末尾 d＝昼、n＝夜）
function isDaytime(h: HourForecast): boolean {
  return h.icon.endsWith("d");
}

// ---------------------------------------------------------------
// ① 洗濯物を干して出かける：何時までに取りこめば雨にぬれないか
// ---------------------------------------------------------------
export function laundryAdvice(day: DayForecast): Advice {
  // 夜中（0・3時）は洗濯物に関係ないので、6時からを見る
  const hours = day.hours.filter((h) => hourOf(h.time) >= 6);
  if (hours.length === 0) {
    return {
      headline: "この日の洗濯物を干す時間の予報は、もう残っていません。",
      points: ["カレンダーで明日を選ぶと、明日の分が出ます。"],
    };
  }

  const slots: Slot[] = hours.map((h) => ({
    time: h.time,
    mark: h.pop >= RAIN_POP ? "×" : h.pop >= 30 ? "△" : "◎",
    note: `☂ ${h.pop}%`,
  }));

  const points: string[] = [];
  const rainy = hours.find((h) => h.pop >= RAIN_POP);
  let headline: string;

  if (!rainy) {
    const maxPop = Math.max(...hours.map((h) => h.pop));
    headline = `この日は雨の心配はなさそうです（降水確率は最大 ${maxPop}%）。`;
  } else if (rainy === hours[0]) {
    headline = `${hourOf(rainy.time)}時ごろには、もう雨が降りそうです（降水確率 ${rainy.pop}%）。外に干すのはやめておきましょう。`;
  } else {
    headline = `${hourOf(rainy.time)}時ごろから雨が降りそうです（降水確率 ${rainy.pop}%）。${hourOf(rainy.time)}時より前に取りこめば、ぬれずにすみそうです。`;
  }

  if (day.humidity >= 80) {
    points.push(`湿度が ${day.humidity}% と高めなので、乾きにくいかもしれません。`);
  }
  if (Math.max(...hours.map((h) => h.wind)) >= 8) {
    points.push("風が強い時間があります。洗濯ばさみでしっかり留めましょう。");
  }
  points.push("夕方は湿気がもどりやすいので、15時ごろまでに取りこむのがおすすめです。");

  return {
    headline,
    points,
    slots,
    footnote: `予報は3時間ごとなので、時間は目安です。降水確率 ${RAIN_POP}% 以上を「雨が降りそう」としています。`,
  };
}

// ---------------------------------------------------------------
// ② 散歩：持ち物と服装のワンポイント
// ---------------------------------------------------------------

// 体感温度に合う服装
function clothesFor(feels: number): string {
  if (feels <= 5) return "コート・手袋・マフラーで、しっかり防寒を。";
  if (feels <= 10) return "厚手の上着があると安心です。";
  if (feels <= 15) return "1枚はおれる上着を持っていきましょう。";
  if (feels <= 20) return "長袖1枚がちょうどよさそうです。";
  if (feels <= 25) return "半袖でも過ごせそうです。";
  return "半袖で、風通しのよい服を。";
}

export function walkAdvice(day: DayForecast, current: CurrentWeather | null): Advice {
  // 昼間（9〜18時）の予報を中心に見る。なければその日のすべて
  const daytime = day.hours.filter((h) => hourOf(h.time) >= 9 && hourOf(h.time) <= 18);
  const hours = daytime.length > 0 ? daytime : day.hours;

  // 今日なら今の体感温度、ほかの日は昼間の体感温度の平均
  const feels =
    current?.feelsLike ??
    (hours.length > 0 ? Math.round(hours.reduce((s, h) => s + h.feelsLike, 0) / hours.length) : day.tempMax);

  const maxPop = hours.length > 0 ? Math.max(...hours.map((h) => h.pop)) : (day.pop ?? 0);
  const maxWind = hours.length > 0 ? Math.max(...hours.map((h) => h.wind)) : 0;

  const points: string[] = [];
  // 持ち物
  if (maxPop >= RAIN_POP) points.push(`☂ 傘を持っていきましょう（降水確率 最大 ${maxPop}%）。`);
  else if (maxPop >= 30) points.push(`☂ 念のため、折りたたみ傘があると安心です（降水確率 最大 ${maxPop}%）。`);
  if (feels >= 25) points.push("🧢 帽子と飲み物を持っていきましょう（熱中症に注意）。");
  if (day.humidity <= 45) points.push("💧 空気が乾燥しています。リップやハンドクリームで保湿を。");
  // 服装
  points.push(`👕 ${clothesFor(feels)}`);
  // 出歩く時間（昼間）の気温の差。夜中の気温は入れない
  if (hours.length > 1) {
    const hi = Math.max(...hours.map((h) => h.temp));
    const lo = Math.min(...hours.map((h) => h.temp));
    if (hi - lo >= 8) {
      points.push(`🌡 昼間でも ${lo}℃〜${hi}℃ と差が大きいので、脱ぎ着しやすい服がおすすめです。`);
    }
  }
  if (maxWind >= 8) points.push("🌬 風が強い時間があります。飛ばされやすい帽子は気をつけて。");
  else if (maxWind >= 5) points.push("🌬 風があるので、思ったより寒く感じそうです。");

  return {
    headline: `体感温度はおよそ ${feels}℃ です。`,
    points,
    footnote: current ? "今日は今の体感温度で選んでいます。" : "昼間（9〜18時）の予報で選んでいます。",
  };
}

// ---------------------------------------------------------------
// ③ 犬の散歩：地面が熱い時間をさけて、おすすめの時間帯を出す
// ---------------------------------------------------------------

// 1つの時間帯の評価。地面の温度は天気の会社からもらえないので、気温と日差しからの目安
export function dogSlot(h: HourForecast): Slot {
  const day = isDaytime(h);
  const sunny = isSunny(h.icon);
  const hour = hourOf(h.time);
  // 日差しで地面が熱くなるのは、おおよそ 9〜17時（3時間ごとの予報で 9・12・15 時の分）
  const strongSun = day && hour >= 9 && hour <= 15;

  if (h.pop >= RAIN_POP) {
    return { time: h.time, mark: "△", note: `雨が降りそう（☂ ${h.pop}%）` };
  }
  if (isRainIcon(h.icon)) {
    return { time: h.time, mark: "△", note: `にわか雨があるかも（☂ ${h.pop}%）` };
  }
  // 日差しのある昼間は、アスファルトが気温より 20℃ ほど熱くなることもある
  if (strongSun && sunny && h.temp >= 25) {
    return { time: h.time, mark: "×", note: `地面が熱い（目安 ${h.temp + 20}℃ ほど）` };
  }
  if (strongSun && h.temp >= 30) {
    return { time: h.time, mark: "×", note: `くもりでも暑い（気温 ${h.temp}℃）` };
  }
  if (strongSun && sunny && h.temp >= 20) {
    return { time: h.time, mark: "△", note: "日なたの地面はあたたまりやすい" };
  }
  // 朝：これから日が高くなる
  if (day && hour < 9 && h.temp >= 25) {
    return { time: h.time, mark: "◎", note: "日が高くなる前に、早めに出かけましょう" };
  }
  // 夕方〜夜：昼間の熱が地面に残る
  if (hour >= 18 && h.temp >= 27) {
    return { time: h.time, mark: "△", note: `地面に熱が残っていそう（気温 ${h.temp}℃）` };
  }
  if (h.temp <= 0) {
    return { time: h.time, mark: "△", note: `冷えこむ（気温 ${h.temp}℃）。小型犬は服を` };
  }
  if (!day) {
    return { time: h.time, mark: "◎", note: "暗いので、光るものを付けると安心" };
  }
  return { time: h.time, mark: "◎", note: `歩きやすい（気温 ${h.temp}℃）` };
}

export function dogAdvice(day: DayForecast): Advice {
  if (day.hours.length === 0) {
    return {
      headline: "この日の3時間ごとの予報は、もう残っていません。",
      points: ["カレンダーで明日を選ぶと、明日の分が出ます。"],
    };
  }

  // 夜中（0・3時）は散歩の時間に入れない
  const walkHours = day.hours.filter((h) => hourOf(h.time) >= 5);
  if (walkHours.length === 0) {
    return {
      headline: "この日の散歩できる時間の予報は、もう残っていません。",
      points: ["カレンダーで明日を選ぶと、明日の分が出ます。"],
    };
  }
  const slots = walkHours.map(dogSlot);
  const good = slots.filter((s) => s.mark === "◎");
  const ok = slots.filter((s) => s.mark === "△");
  const hot = slots.some((s) => s.note.startsWith("地面が熱い") || s.note.startsWith("くもりでも暑い"));

  let headline: string;
  if (good.length > 0) {
    headline = `おすすめは ${good.map((s) => `${hourOf(s.time)}時ごろ`).join("・")} です。`;
  } else if (ok.length > 0) {
    headline = `◎ の時間はありません。行くなら ${ok.map((s) => `${hourOf(s.time)}時ごろ`).join("・")} に、短めに。`;
  } else {
    headline = "この日は地面が熱い時間ばかりです。散歩は短く、日かげや土・芝生の道を選びましょう。";
  }

  const points: string[] = [];
  if (hot) {
    points.push("真夏の晴れた昼間、アスファルトは 50℃ をこえることがあります。犬の足の裏はやけどしやすいので、朝早くか日が沈んでからにしましょう。");
  }
  points.push("出かける前に、手の甲を地面に5秒当ててみてください。熱くてがまんできなければ、犬にも熱すぎます。");
  points.push("飲み水を持っていきましょう。");

  return {
    headline,
    points,
    slots,
    footnote: "地面の温度は天気の会社からはもらえないので、気温と日差しからの目安です。",
  };
}
