// The player's own words: a custom game whose words someone wrote (the word search maker, /word-search-maker/,
// and shared links with w=…). Only the web version has them; the board is made by core.js like any other.
// Nothing is kept anywhere but in the link (and the browser's saved game).
import * as core from "./core.js";
import { BLOCKED } from "./blocked-words.js";

export const OWN_CATEGORY = "propias";
export const MAX_OWN_WORDS = 100;
export const MAX_WORD_TEXT = 30;
export const MAX_TITLE = 60;

/** Whether a word or title has a word of the blocked list (insults and slurs, in any of the languages). */
export function isBlocked(text, language) {
  const parts = text.split(/[\s\-'’.,;:!?¡¿"()]+/).filter(Boolean);
  return [core.normalize(text, language), ...parts.map((part) => core.normalize(part, language))]
    .some((letters) => BLOCKED.has(letters));
}

/**
 * The words written in a text, one per comma, semicolon or line: { words: [texts], rejected: [{ text, reason }] }.
 * Reasons: "short" (under 3 letters), "long" (more than `longest` letters), "digits", "repeated", "blocked", "many".
 */
export function parseOwnWords(text, language, longest = Infinity) {
  const words = [];
  const rejected = [];
  const seen = new Set();
  for (const raw of String(text).split(/[,;\n\r]+/)) {
    const word = raw.replace(/\s+/g, " ").trim().slice(0, MAX_WORD_TEXT);
    if (!word) continue;
    const letters = core.normalize(word, language);
    let reason = null;
    if (/\d/.test(word)) reason = "digits";
    else if (letters.length < 3) reason = "short";
    else if (letters.length > longest) reason = "long";
    else if (isBlocked(word, language)) reason = "blocked";
    else if (seen.has(letters)) reason = "repeated";
    else if (words.length >= MAX_OWN_WORDS) reason = "many";
    if (reason) {
      rejected.push({ text: raw.replace(/\s+/g, " ").trim(), reason });
    } else {
      seen.add(letters);
      words.push(word);
    }
  }
  return { words, rejected };
}

/** A clean title (or "" if it has none or a blocked word). */
export function cleanTitle(text, language) {
  const title = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TITLE);
  return title && !isBlocked(title, language) ? title : "";
}

/** A word bank with only the own words, in one category named after the title. */
export function ownWordsBank(own, language, fallbackName) {
  return core.makeWordBank({
    language,
    categories: [{ id: OWN_CATEGORY, name: own.title || fallbackName, hint: "", words: own.words }],
  }, (name) => name);
}

/** The spec of a custom game with own words: every word (that fits), whatever the custom game's amount says. */
export function ownSpec(custom, ownBank, seed) {
  const spec = core.customSpec({ ...custom, board: core.BoardKind.Letters, categories: [OWN_CATEGORY] }, ownBank, seed, null);
  return { ...spec, wordCount: custom.own.words.length };
}
