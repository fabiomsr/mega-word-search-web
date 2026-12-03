// The daily word search: makes today's board (by the visitor's date) with the web game's generator, as the topic
// pages are made (tools/build-pages.py), with a link that opens the same board in the game.
// Each day has its own seed (YYYYMMDD) and the topics take turns, one a day.
import * as core from "/play/js/core.js";
import { boardMarkup, escape } from "/wsboard.js";

const box = document.getElementById("daily");
const config = JSON.parse(box.getAttribute("data-config"));

async function show() {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const [category, title] = config.topics[day % config.topics.length];

  const data = await (await fetch(`/play/content/words-${config.lang}.json`)).json();
  const bank = core.makeWordBank(data, (name) => name);
  const custom = { ...core.defaultCustom(), size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true, categories: [category] };
  const puzzle = core.generate(core.customSpec(custom, bank, seed, null), bank, seed);
  const play = `/play/?seed=${seed}&lang=${config.lang}&${config.options}&cats=${category}`;
  const date = now.toLocaleDateString(config.lang, { day: "numeric", month: "long", year: "numeric" });

  box.innerHTML = `<h2 class="ws-today">${escape(config.today.replace("{name}", title))} · ${escape(date)}</h2>`
    + boardMarkup(puzzle, config.labels, play);
}

show().catch((error) => console.error(error));
