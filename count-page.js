// The page of count puzzles: «Another one» under each (count.js), with its seed in the page's link (?few=…&numbers=…),
// which gives the same puzzles again. The page's own ones stay for search engines.
import { countPuzzle, countMarkup } from "./count.js";

const newSeed = () => 100000 + Math.floor(Math.random() * 900000);

for (const box of document.querySelectorAll(".count-box")) {
  const config = JSON.parse(box.getAttribute("data-config"));

  const addButton = () => {
    const button = document.createElement("button");
    button.className = "button secondary";
    button.type = "button";
    button.textContent = config.another;
    button.addEventListener("click", () => show(newSeed()));
    box.querySelector(".ws-actions").appendChild(button);
  };

  const show = (seed) => {
    box.innerHTML = countMarkup(countPuzzle(config.kind, seed), config.labels);
    addButton();
    const params = new URLSearchParams(location.search);
    params.set(config.kind, String(seed));
    history.replaceState(null, "", `${location.pathname}?${params}`);
  };

  const linked = Number(new URLSearchParams(location.search).get(config.kind));
  if (Number.isInteger(linked) && linked > 0 && linked < 2147483647) show(linked);
  else addButton();
}
