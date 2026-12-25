#!/bin/bash
# Checks that play/js/core.js generates the same boards as the game: every stage of every challenge in the three
# languages, some custom games, boards of «Beat the kitten» (with the order of their words) of «Guess» (each turn's), cards of the casual mode's feed and its word mazes, against the game's tools/PrintPuzzle. macOS (jsc), with the game's repository
# at ../mega-word-search-game or the path given, and .NET.
#   tools/check-generator.sh [path to the game's repository]
set -u
cd "$(dirname "$0")/.."
GAME="${1:-../mega-word-search-game}"
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
export PATH="$HOME/.dotnet:$PATH"
dotnet build "$GAME/tools/PrintPuzzle" -v q -nologo > /dev/null || exit 1
PRINT=$(ls "$GAME"/tools/PrintPuzzle/bin/Debug/*/PrintPuzzle.dll | head -1)

failed=0
total=0
# The board, the words placed and the Worditto, from PrintPuzzle's output.
expected() {
  dotnet "$PRINT" "$@" | awk '
    /^[0-9]+x[0-9]+, / { split($2, n, ","); print n[1] " words"; state = 1; next }
    state == 1 { state = 2; next }
    state == 2 { if ($0 == "") state = 3; else print }
    /^Worditto:/ { cells = $0; sub(/^[^(]*/, "", cells); print "Worditto: " cells }'
}
# A board of «Beat the kitten» and its words in order (without the shape's name).
expected_kitten() {
  dotnet "$PRINT" "$@" | awk 'NR > 2' | sed -E -e '/^$/d' -e 's/^([0-9]+)\. (.*[^ ]) +[A-Za-z]+ +(\(.*)$/\1. \2 \3/'
}
# A board of «Guess»: its countries, and each turn's country, hints and board.
expected_guess() {
  dotnet "$PRINT" "$@" | sed -E -e '1d' -e '/^$/d' -e 's/^Countries \(for guess.json\)/Countries/' -e 's/^(Turn [0-9]+: [^(]*[^ (]) \(.*$/\1/'
}
# Cards of the casual mode's feed: what each is made from, its board, what there is to find and its hints.
expected_feed() {
  dotnet "$PRINT" "$@" | sed -E -e '/^$/d' -e '/^Count /d' -e '/^Picture /d' -e 's/^Card [0-9]+: //' -e 's/, [0-9]+x[0-9]+, shapes .*, topic /, topic /' \
    -e 's/^  Hint/Hint/' -e 's/^  (.*[^ ]) +[A-Za-z]+(, [A-Za-z]+)* +(\(.*)$/\1 \3/'
}
check_feed() {
  local name="$1" js="$2"; shift 2
  total=$((total + 1))
  if ! diff <(expected_feed "$@") <($JSC -m tools/print-puzzle.mjs -- $js) > /dev/null; then
    echo "DIFFERENT: $name"
    failed=$((failed + 1))
  fi
}
# A word maze: the group of its path, its board, and the board with only its words.
expected_maze() {
  dotnet "$PRINT" "$@" | awk '/^ *[0-9]+\. / { exit } NR > 1 && $0 != "" && !/^Path / { print }' | sed -E 's/ +$//'
}
check_maze() {
  local name="$1" js="$2"; shift 2
  total=$((total + 1))
  if ! diff <(expected_maze "$@") <($JSC -m tools/print-puzzle.mjs -- $js) > /dev/null; then
    echo "DIFFERENT: $name"
    failed=$((failed + 1))
  fi
}
check_guess() {
  local name="$1" js="$2"; shift 2
  total=$((total + 1))
  if ! diff <(expected_guess "$@") <($JSC -m tools/print-puzzle.mjs -- $js) > /dev/null; then
    echo "DIFFERENT: $name"
    failed=$((failed + 1))
  fi
}
check_kitten() {
  local name="$1" js="$2"; shift 2
  total=$((total + 1))
  if ! diff <(expected_kitten "$@") <($JSC -m tools/print-puzzle.mjs -- $js) > /dev/null; then
    echo "DIFFERENT: $name"
    failed=$((failed + 1))
  fi
}
check() {
  local name="$1" js="$2"; shift 2
  total=$((total + 1))
  if ! diff <(expected "$@") <($JSC -m tools/print-puzzle.mjs -- $js) > /dev/null; then
    echo "DIFFERENT: $name"
    failed=$((failed + 1))
  fi
}

for language in es en de; do
  worlds=$(python3 -c "import json; print(' '.join(str(len(w['stages'])) for w in json.load(open('play/content/worlds.json'))['worlds']))")
  w=0
  for count in $worlds; do
    w=$((w + 1))
    for s in $(seq 1 "$count"); do
      check "$language $w-$s" "$language world $w $s" --language "$language" --world "$w" --stage "$s"
    done
  done
done
check "custom all" "es custom 40 40 30 All 123456" --width 40 --height 40 --words 30 --shapes All --seed 123456
check "custom de" "de custom 60 60 50 Straight,Diagonals,Reversed 987654 frutas,colores" --language de --width 60 --height 60 --words 50 --categories frutas,colores --shapes Straight,Diagonals,Reversed --seed 987654
check "custom symbols" "es custom 20 20 12 Horizontal,Vertical,SnakeOrthogonal 555555 - symbols:#1" --width 20 --height 20 --words 12 --shapes Horizontal,Vertical,SnakeOrthogonal --board symbols:●■▲◆★ --seed 555555
check "custom en snakes" "en custom 80 80 98 Snake,Horizontal -42" --language en --width 80 --height 80 --words 98 --shapes Snake,Horizontal --seed -42
for language in es en de; do
  for level in 1 9 10 15 21 30 45 60 61 90 101 120 135; do
    for seed in 7 12345 987654321 1680080554 2147483646; do
      check_kitten "$language kitten $level/$seed" "$language kitten $level $seed" --language "$language" --kitten "$level" --seed "$seed"
    done
  done
done
for language in es en de; do
  for level in 1 15 25 45 75 85 111; do
    for seed in 42 777 20261219; do
      check_guess "$language guess $level/$seed" "$language guess $level $seed" --language "$language" --guess "$level" --seed "$seed"
    done
  done
done
# Feeds at levels with all their kinds (but the mazes, which PrintPuzzle's feeds do not have) and the mazes.
for language in es en de; do
  for level in 1 5 9 13 17 23 30 45; do
    for seed in 42 2147483646; do
      check_feed "$language feed $level/$seed" "$language feed 25 $level $seed" --language "$language" --feed 25 --level "$level" --seed "$seed"
    done
  done
  for level in 19 25 30 40; do
    for seed in 7 12345 987654321; do
      check_maze "$language maze $level/$seed" "$language maze $level $seed" --language "$language" --maze "$level" --seed "$seed"
    done
  done
done
echo "$((total - failed))/$total boards are the same"
[ "$failed" -eq 0 ]
