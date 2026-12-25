// Makes the cards whose boards take a moment (a second or more on a phone) away from the page: a module worker that
// casual.js's makeAhead asks, { language, spec }, and answers { language, spec, card } (with its grid as plain data).
import * as core from "../js/core.js";
import { makeCard } from "../js/feed.js";
import { makePaintCatalog, makeWordGroups } from "../js/feed-boards.js";

const json = async (name) => (await fetch(new URL(`../content/${name}`, import.meta.url))).json();
const contents = {};

async function load(language) {
  const [words, groups, paint] = await Promise.all([json(`words-${language}.json`), json(`groups-${language}.json`), json("paint.json")]);
  const bank = core.makeWordBank(words, (name) => name);
  return { bank, groups: makeWordGroups(groups, bank), paintings: makePaintCatalog(paint) };
}

self.onmessage = async ({ data: { language, spec } }) => {
  try {
    const card = makeCard(spec, await (contents[language] ??= load(language)));
    const { width, height, letters } = card.grid, grid = { width, height, letters }, { maze, paint } = card;
    self.postMessage({ language, spec, card: {
      ...card, grid,
      // What its path's words have in common, without its functions.
      maze: maze && { ...maze, grid, group: { category: maze.group.category, name: maze.group.name } },
      paint: paint && { ...paint, grid },
    } });
  } catch (error) {
    delete contents[language];
    self.postMessage({ language, spec, card: null });
  }
};
