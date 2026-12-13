// Nearest-neighbour intent classifier with character trigrams and cosine similarity.
// Small training set deliberately limited to the three departments of this demo.
const examples = {
  Вкладыши: [
    "для пробежек по парку",
    "для бега по утрам",
    "тренировки в зале",
    "занятия спортом",
    "компактные в уши",
    "чтобы не выпадали из ушей",
  ],
  Колонки: [
    "вечеринка с друзьями",
    "слушать музыку всей компанией",
    "на пикник за город",
    "танцевать на даче",
    "для вечеринки",
    "звук на всю комнату",
    "на пляж к бассейну",
  ],
  Наушники: [
    "работать в шумном офисе",
    "для работы за компьютером",
    "сводить музыку в студии",
    "смотреть фильмы ночью",
    "накрывают уши целиком",
    "поездка в самолете",
  ],
};
function features(text) {
  const v = new Map();
  for (const word of text
    .toLowerCase()
    .replace(/ё/g, "е")
    .match(/[а-я]{4,}/g) || []) {
    for (let i = 0; i < word.length - 2; i++) {
      const token = word.slice(i, i + 3);
      v.set(token, (v.get(token) || 0) + 1);
    }
  }
  const length = Math.hypot(...v.values());
  for (const [key, value] of v) v.set(key, value / length);
  return v;
}
const training = Object.entries(examples).flatMap(([type, rows]) =>
  rows.map((text) => [type, features(text)]),
);
export function classify(query) {
  const v = features(query);
  let confidence = 0.38,
    label = null;
  for (const [type, ex] of training) {
    let score = 0,
      overlap = 0;
    for (const [k, n] of v)
      if (ex.has(k)) {
        score += n * ex.get(k);
        overlap++;
      }
    if (overlap >= 3 && score > confidence) {
      label = type;
      confidence = score;
    }
  }
  return label;
}
