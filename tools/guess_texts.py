"""The texts of «Guess the country» of the day (guess-page.js, tools/build-pages.py's build_guess): the page's, and
the game's in `game` (its {0}, {1}… filled in by the script)."""

GUESS_PATH = {"en": "/guess-the-country/", "es": "/es/adivina-el-pais/", "de": "/de/errate-das-land/"}

GUESS = {
    "en": {
        "card": "Guess the country of the day",
        "card_text": "Four hints, four countries hidden on the board. A new game every day.",
        "title": "Guess the Country — A Daily Geography Word Game, Free Online",
        "description": "Guess the country from its hints, then find it on the board. Four countries a day, the same for "
                       "everyone: the fewer hints you use, the more points. Free, no sign-up, share your score.",
        "h1": "Guess the country",
        "lead": "Four countries a day. Uncover their hints, guess them and find them on the board.",
        "help_h": "How to play",
        "help": ["Each day there are four countries to guess, one after another.",
                 "Tap the hints to uncover them: the continent, two clues about the country and its first letter. Each one takes 20 of its 100 points.",
                 "When you know it, find it on the board: drag across its letters, or tap them one by one. It goes across, down or diagonally.",
                 "Stuck? After the last hint you can give up and see it, with no points.",
                 "Tomorrow, four new countries. Share your score and keep your streak going!"],
        "help_ok": "Let's play",
        "about_h": "A daily geography game",
        "about": ["Guess the country is a short daily game, like a crossword and a word search in one: every day four "
                  "countries, the same for everyone who plays in English, each with four hints. Guess it with as few "
                  "as you can, then find it hidden among the letters of an 8×8 board.",
                  "It is the “Guess It” mode of Mega Word Search, our word search app, where it goes on with levels, bigger "
                  "boards, backwards words and snakes. Here it's one game a day, in your browser, with nothing to install "
                  "and nothing to sign up for: your streak stays on your device."],
        "faq_h": "Questions",
        "faq": [["How many points is each country worth?",
                 "100 if you find it without any hint; each hint you uncover takes 20. A country you give up on is worth 0, so a perfect day is 400."],
                ["Is it the same game for everyone?",
                 "Yes: everyone playing in English gets the same four countries each day, so you can compare scores. A new game starts at midnight, your time."],
                ["What do the squares of the result mean?",
                 "A line for each country: 🟩 for each hint you didn't need, 🟨 for each one you uncovered, and 🟥🟥🟥🟥 for a country you gave up on. They don't give the countries away."],
                ["Can I play more than once a day?",
                 "Yes: after the day's game, “Play another one” gives you a new board with other countries, as many as you like. Only the day's game counts for your stats."],
                ["Where are my streak and stats saved?",
                 "In your browser, on this device: there are no accounts. If you clear the site's data or change devices, they start again."]],
        "game": {
            "title": "Guess the country", "freeTitle": "Free game", "shareTitle": "Guess the country",
            "labels": ["Continent", "Country hint", "Country hint", "First letter"],
            "tap": "Tap to see it (−{0})", "on": "It's in {0}", "between": "Between {0} and {1}",
            "country": "Country {0} of {1}", "worth": "Worth {0}", "giveUp": "Give up: show it, no points",
            "found": "{0}! +{1}", "was": "It was {0}", "gaveUpShort": "given up",
            "how": "Find it on the board: drag across its letters or tap them.",
            "total": "{0} of {1} points", "played": "Played", "streak": "Streak", "best": "Best streak", "average": "Average",
            "next": "Next game in", "share": "Share result", "copied": "Result copied: paste it anywhere.",
            "another": "Play another one", "backToday": "Back to today's", "helpTitle": "How to play",
        },
    },
    "es": {
        "card": "Adivina el país del día",
        "card_text": "Cuatro pistas, cuatro países escondidos en el tablero. Una partida nueva cada día.",
        "title": "Adivina el país — Juego diario de geografía y palabras, gratis online",
        "description": "Adivina el país con sus pistas y encuéntralo en el tablero. Cuatro países al día, los mismos para "
                       "todos: cuantas menos pistas uses, más puntos. Gratis, sin registro, comparte tu resultado.",
        "h1": "Adivina el país",
        "lead": "Cuatro países al día. Destapa sus pistas, adivínalos y encuéntralos en el tablero.",
        "help_h": "Cómo se juega",
        "help": ["Cada día hay cuatro países que adivinar, uno detrás de otro.",
                 "Toca las pistas para destaparlas: el continente, dos pistas del país y su primera letra. Cada una resta 20 de sus 100 puntos.",
                 "Cuando lo sepas, búscalo en el tablero: arrastra sobre sus letras o tócalas una a una. Va en horizontal, vertical o diagonal.",
                 "¿Atascado? Tras la última pista puedes rendirte y verlo, sin puntos.",
                 "Mañana, cuatro países nuevos. ¡Comparte tu resultado y no pierdas la racha!"],
        "help_ok": "A jugar",
        "about_h": "Un juego diario de geografía",
        "about": ["Adivina el país es un juego diario corto, entre crucigrama y sopa de letras: cada día cuatro países, "
                  "los mismos para todos los que juegan en español, cada uno con cuatro pistas. Adivínalo con las menos "
                  "posibles y encuéntralo escondido entre las letras de un tablero de 8×8.",
                  "Es el modo «Adivina» de Mega Word Search, nuestra app de sopas de letras, donde sigue con niveles, "
                  "tableros más grandes, palabras al revés y serpientes. Aquí es una partida al día, en el navegador, sin "
                  "instalar nada ni registrarte: tu racha se queda en tu dispositivo."],
        "faq_h": "Preguntas",
        "faq": [["¿Cuántos puntos vale cada país?",
                 "100 si lo encuentras sin ninguna pista; cada pista que destapas resta 20. Un país en el que te rindes vale 0, así que un día perfecto son 400."],
                ["¿Es la misma partida para todos?",
                 "Sí: todos los que juegan en español tienen los mismos cuatro países cada día, para que podáis comparar. La partida nueva empieza a medianoche, en tu hora."],
                ["¿Qué significan los cuadrados del resultado?",
                 "Una línea por país: 🟩 por cada pista que no te hizo falta, 🟨 por cada una que destapaste y 🟥🟥🟥🟥 si te rendiste. No desvelan los países."],
                ["¿Puedo jugar más de una vez al día?",
                 "Sí: después de la partida del día, «Jugar otra» te da un tablero nuevo con otros países, tantos como quieras. Para las estadísticas solo cuenta la del día."],
                ["¿Dónde se guardan mi racha y mis estadísticas?",
                 "En tu navegador, en este dispositivo: no hay cuentas. Si borras los datos de la web o cambias de dispositivo, empiezan de cero."]],
        "game": {
            "title": "Adivina el país", "freeTitle": "Partida libre", "shareTitle": "Adivina el país",
            "labels": ["Continente", "Pista del país", "Pista del país", "Primera letra"],
            "tap": "Toca para verla (−{0})", "on": "Está en {0}", "between": "Entre {0} y {1}",
            "country": "País {0} de {1}", "worth": "Vale {0}", "giveUp": "Me rindo: muéstramelo, sin puntos",
            "found": "¡{0}! +{1}", "was": "Era {0}", "gaveUpShort": "rendido",
            "how": "Búscalo en el tablero: arrastra sobre sus letras o tócalas.",
            "total": "{0} de {1} puntos", "played": "Jugadas", "streak": "Racha", "best": "Mejor racha", "average": "Media",
            "next": "Siguiente partida en", "share": "Compartir resultado", "copied": "Resultado copiado: pégalo donde quieras.",
            "another": "Jugar otra", "backToday": "Volver a la del día", "helpTitle": "Cómo se juega",
        },
    },
    "de": {
        "card": "Errate das Land des Tages",
        "card_text": "Vier Hinweise, vier Länder versteckt im Gitter. Jeden Tag ein neues Spiel.",
        "title": "Errate das Land — Tägliches Geografie- und Wörterspiel, kostenlos online",
        "description": "Errate das Land anhand seiner Hinweise und finde es im Gitter. Vier Länder pro Tag, für alle gleich: "
                       "Je weniger Hinweise, desto mehr Punkte. Kostenlos, ohne Anmeldung, teile dein Ergebnis.",
        "h1": "Errate das Land",
        "lead": "Vier Länder pro Tag. Deck ihre Hinweise auf, errate sie und finde sie im Gitter.",
        "help_h": "So wird gespielt",
        "help": ["Jeden Tag gibt es vier Länder zu erraten, eins nach dem anderen.",
                 "Tippe auf die Hinweise, um sie aufzudecken: der Kontinent, zwei Hinweise zum Land und sein erster Buchstabe. Jeder kostet 20 seiner 100 Punkte.",
                 "Wenn du es weißt, such es im Gitter: Zieh über seine Buchstaben oder tippe sie einzeln an. Es steht waagerecht, senkrecht oder diagonal.",
                 "Kommst du nicht weiter? Nach dem letzten Hinweis kannst du aufgeben und es sehen, ohne Punkte.",
                 "Morgen kommen vier neue Länder. Teile dein Ergebnis und halte deine Serie!"],
        "help_ok": "Los geht's",
        "about_h": "Ein tägliches Geografiespiel",
        "about": ["Errate das Land ist ein kurzes tägliches Spiel, halb Kreuzworträtsel, halb Suchrätsel: jeden Tag vier "
                  "Länder, für alle, die auf Deutsch spielen, dieselben, jedes mit vier Hinweisen. Errate es mit möglichst "
                  "wenigen und finde es versteckt zwischen den Buchstaben eines 8×8-Gitters.",
                  "Es ist der Modus „Rate mal“ von Mega Word Search, unserer Suchrätsel-App, wo es mit Stufen, größeren "
                  "Gittern, rückwärts geschriebenen Wörtern und Schlangen weitergeht. Hier ist es ein Spiel pro Tag, im "
                  "Browser, ohne Installation und ohne Anmeldung: Deine Serie bleibt auf deinem Gerät."],
        "faq_h": "Fragen",
        "faq": [["Wie viele Punkte ist jedes Land wert?",
                 "100, wenn du es ohne Hinweis findest; jeder aufgedeckte Hinweis kostet 20. Ein aufgegebenes Land bringt 0, ein perfekter Tag also 400."],
                ["Ist das Spiel für alle gleich?",
                 "Ja: Alle, die auf Deutsch spielen, bekommen jeden Tag dieselben vier Länder, so könnt ihr vergleichen. Das neue Spiel beginnt um Mitternacht, nach deiner Uhrzeit."],
                ["Was bedeuten die Quadrate im Ergebnis?",
                 "Eine Zeile pro Land: 🟩 für jeden Hinweis, den du nicht gebraucht hast, 🟨 für jeden aufgedeckten und 🟥🟥🟥🟥 für ein aufgegebenes Land. Sie verraten die Länder nicht."],
                ["Kann ich mehr als einmal am Tag spielen?",
                 "Ja: Nach dem Spiel des Tages gibt dir „Noch eins spielen“ ein neues Gitter mit anderen Ländern, so viele du willst. Für die Statistik zählt nur das Spiel des Tages."],
                ["Wo werden meine Serie und Statistik gespeichert?",
                 "In deinem Browser, auf diesem Gerät: Es gibt keine Konten. Wenn du die Daten der Website löschst oder das Gerät wechselst, fangen sie von vorn an."]],
        "game": {
            "title": "Errate das Land", "freeTitle": "Freies Spiel", "shareTitle": "Errate das Land",
            "labels": ["Kontinent", "Hinweis zum Land", "Hinweis zum Land", "Erster Buchstabe"],
            "tap": "Tippen zum Aufdecken (−{0})", "on": "Es liegt in {0}", "between": "Zwischen {0} und {1}",
            "country": "Land {0} von {1}", "worth": "Wert: {0}", "giveUp": "Aufgeben: zeig es mir, ohne Punkte",
            "found": "{0}! +{1}", "was": "Es war {0}", "gaveUpShort": "aufgegeben",
            "how": "Such es im Gitter: Zieh über seine Buchstaben oder tippe sie an.",
            "total": "{0} von {1} Punkten", "played": "Gespielt", "streak": "Serie", "best": "Beste Serie", "average": "Schnitt",
            "next": "Nächstes Spiel in", "share": "Ergebnis teilen", "copied": "Ergebnis kopiert: Füg es ein, wo du willst.",
            "another": "Noch eins spielen", "backToday": "Zurück zum Spiel des Tages", "helpTitle": "So wird gespielt",
        },
    },
}
