import { goods, price } from "./catalog.js";
const $ = (s) => document.querySelector(s);
let filters = {},
  picked = [],
  cart = {},
  busy = false;
const find = (id) => goods.find((p) => p.id === id);
const info = (p) => p.hours + " ч · " + (p.anc ? "С ANC" : "Без ANC");
function art({ id, type, color }) {
  const fill = "url(#" + id + ")";
  const cups = [-1, 1]
    .map(
      (n) =>
        '<g transform="translate(' +
        n * 54 +
        " 20) rotate(" +
        n * 15 +
        ')"><rect x="-20" y="-35" width="40" height="74" rx="18" fill="#303038"/><rect x="' +
        (n * 8 - 17) +
        '" y="-39" width="34" height="77" rx="17" fill="' +
        fill +
        '"/></g>',
    )
    .join("");
  const buds = [-1, 1]
    .map(
      (n) =>
        '<g transform="translate(' +
        n * 35 +
        " -35) rotate(" +
        n * 19 +
        ')"><rect x="-9" y="0" width="18" height="54" rx="9"/><circle r="23"/><ellipse cx="' +
        n * 12 +
        '" cy="-3" rx="6" ry="11" fill="#27232a"/></g>',
    )
    .join("");
  const shape =
    type === "Наушники"
      ? '<path d="M-65 19V-10 A65 65 0 0 1 65 -10V19" fill="none" stroke="' +
        fill +
        '" stroke-width="16"/>' +
        cups
      : type === "Колонки"
        ? '<rect x="-77" y="-47" width="154" height="108" rx="28"/><rect x="-70" y="-42" width="140" height="96" rx="24" fill="url(#mesh' +
          id +
          ')"/><circle cx="0" cy="5" r="15"/><path stroke="white" stroke-width="3" d="M-5 2v7 M0-2v14 M5 2v7"/>'
        : buds +
          '<rect x="-61" y="7" width="122" height="64" rx="28"/><path stroke="#0005" d="M-60 29H60"/><circle cy="40" r="2" fill="white"/>';
  return `<svg viewBox="-125 -104 250 208" aria-hidden="true"><defs><linearGradient id="${id}" x2=".95" y2=".35"><stop stop-color="${color}"/><stop offset=".27" stop-color="white"/><stop offset=".29" stop-color="${color}"/><stop offset=".76" stop-color="${color}"/><stop offset="1" stop-color="#272630"/></linearGradient><pattern id="mesh${id}" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#0007"/></pattern></defs><ellipse cy="82" rx="65" ry="6" fill="#0001"/><g transform="rotate(${["nova", "bass", "dot"].includes(id) ? 13 : -13})" fill="${fill}">${shape}</g></svg>`;
}
function say(text, me = false) {
  const el = document.createElement("div");
  el.className = "bubble" + (me ? " mine" : "");
  el.textContent = text;
  $("#chat").append(el);
  $("#chat").scrollTop = $("#chat").scrollHeight;
  return el;
}
function draw(list) {
  $("#count").textContent = list.length + " из " + goods.length;
  $("nav").innerHTML = ["Все", "Наушники", "Вкладыши", "Колонки"]
    .map(
      (t) =>
        `<button data-type="${t}" class="${(filters.type || "Все") === t ? "selected" : ""}">${t}</button>`,
    )
    .join("");
  $("#grid").innerHTML =
    list
      .map(
        (p) =>
          `<div class="card"><div class="art" style="background:${p.bg}">${art(p)}<button class="pick" aria-pressed="${picked.includes(p.id)}" aria-label="Сравнить ${p.name}" title="Сравнить" data-pick="${p.id}">${picked.includes(p.id) ? "✓" : "⇄"}</button></div><small>${info(p)}</small><h3>${p.name}</h3><div class="bottom"><b>${price(p.price)}</b><button class="add" data-add="${p.id}" aria-label="В корзину ${p.name}">+</button></div></div>`,
      )
      .join("") || '<button data-type="Все">Сбросить фильтры</button>';
  $("#compare").hidden = !picked.length;
  $("#compare").textContent = "Сравнить (" + picked.length + ")";
  $("#compare").disabled = picked.length < 2;
}
function panel(html) {
  $("#panel").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
function bag() {
  const items = goods.filter((p) => cart[p.id]);
  const total = items.reduce((n, p) => n + p.price * cart[p.id], 0);
  $("#bag b").textContent = Object.values(cart).reduce((a, b) => a + b, 0);
  panel(
    "<h2>Корзина</h2>" +
      items
        .map(
          (p) =>
            `<div class="line"><strong>${p.name}</strong><button data-sub="${p.id}">−</button>${cart[p.id]}<button data-add="${p.id}">+</button>${price(p.price * cart[p.id])}</div>`,
        )
        .join("") +
      (items.length
        ? `<h3 style="margin-top:20px">Итого ${price(total)}</h3><button class="primary" id="checkout">Завершить демо</button>`
        : "<p>Пока пусто</p>"),
  );
}
$("#bag").onclick = bag;
$("#close").onclick = () => $("dialog").close();
$("#compare").onclick = () =>
  panel(
    "<h2>Сравнение</h2>" +
      picked
        .map(find)
        .map(
          (p) =>
            `<div class="line"><strong>${p.name} · ${price(p.price)}</strong><button data-add="${p.id}">В корзину</button><div>${info(p)}<br>${p.detail}</div></div>`,
        )
        .join(""),
  );
document.addEventListener("click", (e) => {
  const { add, sub, pick, type } = e.target.dataset;
  if (add) {
    cart[add] = (cart[add] || 0) + 1;
    bag();
  }
  if (sub) {
    cart[sub]--;
    bag();
  }
  if (e.target.id === "checkout") {
    cart = {};
    $("#bag b").textContent = "0";
    panel("<h2>Демо завершено</h2><p>Оплаты и отправки заказа не было.</p>");
  }
  if (pick) {
    picked = picked.includes(pick)
      ? picked.filter((x) => x !== pick)
      : [...picked, pick];
    draw(
      [...document.querySelectorAll(".pick")].map((b) => find(b.dataset.pick)),
    );
  }
  if (type && !busy) {
    filters = { type };
    draw(goods.filter((p) => type === "Все" || type === p.type));
  }
  if (e.target.matches(".ideas button")) ask(e.target.textContent);
});
async function ask(query) {
  if (busy || !query.trim()) return;
  busy = true;
  $("input").value = "";
  say(query, true);
  const wait = say("Ищу…");
  $("form button").disabled = true;
  try {
    const res = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, filters }),
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    filters = data.filters;
    draw(data.ids.map(find));
    say(data.message);
  } catch {
    say("Не удалось получить ответ. Повторите запрос.");
  } finally {
    wait.remove();
    busy = false;
    $("form button").disabled = false;
    $("#chat").scrollTop = $("#chat").scrollHeight;
  }
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  ask($("input").value);
};
function reset() {
  if (busy) return;
  filters = {};
  picked = [];
  $("#chat").replaceChildren();
  say(
    "Привет! Помогу выбрать звук под ваши задачи. Что слушаете и на какой бюджет рассчитываете?",
  );
  draw(goods);
}
$("#clear").onclick = reset;
reset();
fetch("/mode")
  .then((r) => r.json())
  .then(
    ({ ai }) =>
      ($("#mode").textContent = ai
        ? "Mastra · OpenAI"
        : "Mastra · локальный подбор"),
  );
