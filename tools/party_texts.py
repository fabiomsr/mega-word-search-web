"""The party word searches (party.js, tools/build-pages.py's build_parties): for each party, its seed, its themes
(colours and pictures of img/party) and in each language its page's texts and its words (a board takes 15)."""

PARTIES = [
    ("baby-shower", 2412, {
        "themes": [
            {"id": "pink", "pictures": {"corner1": "peonies-top-left", "corner2": "peonies-bottom-right", "main": "baby-pink",
                                        "side1": "balloons-pink", "side2": "bear-pink"}},
            {"id": "blue", "pictures": {"corner1": "hydrangeas-top-right", "corner2": "hydrangeas-bottom-left", "main": "baby-blue",
                                        "side1": "balloons-blue", "side2": "bear-blue"}},
        ],
        "en": {
            "slug": "/baby-shower-word-search/",
            "card": "Baby shower word search", "card_text": "A pretty printable sheet with the baby's name, pink or blue.",
            "title": "Baby Shower Word Search Printable — Free, Pretty and with the Baby's Name",
            "description": "A free baby shower word search to print: a pretty watercolor sheet in pink or blue, with {count} baby "
                           "words and the baby's name at the bottom. Print as many as guests, with the answer key.",
            "h1": "Baby shower word search to print",
            "lead": "A party game for the guests: a watercolor sheet with {count} baby words to find, in pink or blue and with "
                    "the baby's name. Write the name, pick the colours and print one for each guest.",
            "sheet_title": "Word search!", "sheet_subtitle": "BABY SHOWER",
            "name": "Baby's name (optional)", "name_placeholder": "Sophia", "theme": "Colours",
            "themes": {"pink": "Pink (girl)", "blue": "Blue (boy)"},
            "another": "Other words", "print": "Print", "print_solution": "Print with answer key",
            "show": "Show the answers", "hide": "Hide the answers",
            "how_h": "How to use it at the party",
            "how": ["Write the baby's name and choose pink or blue: the sheet changes as you type. “Other words” makes a new "
                    "board with other baby words.",
                    "Print it on A4 or Letter paper, as many copies as guests (in the print window). It's in colour, but it "
                    "looks fine in black and white too.",
                    "Hand it out with a pen: the first guest to find every word wins a small prize. The answer key prints on "
                    "a second sheet, for whoever checks them."],
            "faq_h": "Questions",
            "faq": [["Is it free?", "Yes, completely: no sign-up and no watermark. Print as many as you need."],
                    ["Can I put the baby's name on it?", "Yes: write it in “Baby's name” and it goes at the bottom of the sheet, in big letters. Leave it empty if the name is a secret."],
                    ["Can each guest get a different one?", "Press “Other words” before printing each batch: every board is different. The link of the page keeps the board, the colours and the name."],
                    ["Can I use my own words?", "Yes, with our word search maker: write your words (the parents' names, the baby's room…) and print it."]],
            "words": ["Baby", "Bottle", "Diaper", "Crib", "Stroller", "Rattle", "Pacifier", "Blanket", "Bib", "Onesie", "Teddy",
                      "Lullaby", "Cradle", "Booties", "Mommy", "Daddy", "Cuddle", "Nursery", "Stork", "Bath", "Giggle", "Tiny",
                      "Sleep", "Milk", "Mobile", "Bonnet", "Wipes", "Toys", "Smile", "Family"],
        },
        "es": {
            "slug": "/es/sopa-de-letras-baby-shower/",
            "card": "Sopa de letras de baby shower", "card_text": "Una hoja bonita para imprimir con el nombre del bebé, en rosa o azul.",
            "title": "Sopa de letras para baby shower — Para imprimir gratis, bonita y con el nombre del bebé",
            "description": "Sopa de letras de baby shower gratis para imprimir: una hoja de acuarela en rosa o azul con {count} "
                           "palabras de bebé y el nombre del bebé abajo. Imprime una por invitado, con su solución.",
            "h1": "Sopa de letras para baby shower",
            "lead": "Un juego para los invitados: una hoja de acuarela con {count} palabras de bebé que buscar, en rosa o azul y "
                    "con el nombre del bebé. Escribe el nombre, elige los colores e imprime una para cada invitado.",
            "sheet_title": "¡Sopa de letras!", "sheet_subtitle": "BABY SHOWER",
            "name": "Nombre del bebé (opcional)", "name_placeholder": "Sofía", "theme": "Colores",
            "themes": {"pink": "Rosa (niña)", "blue": "Azul (niño)"},
            "another": "Otras palabras", "print": "Imprimir", "print_solution": "Imprimir con solución",
            "show": "Ver la solución", "hide": "Ocultar la solución",
            "how_h": "Cómo usarla en la fiesta",
            "how": ["Escribe el nombre del bebé y elige rosa o azul: la hoja cambia mientras escribes. «Otras palabras» hace "
                    "otro tablero con otras palabras de bebé.",
                    "Imprímela en A4, tantas copias como invitados (en la ventana de imprimir). Va en color, pero en blanco y "
                    "negro también queda bien.",
                    "Repártela con un boli: quien encuentre antes todas las palabras gana un pequeño premio. La solución sale "
                    "en otra hoja, para quien las corrija."],
            "faq_h": "Preguntas",
            "faq": [["¿Es gratis?", "Sí, del todo: sin registro y sin marcas de agua. Imprime todas las que necesites."],
                    ["¿Puedo poner el nombre del bebé?", "Sí: escríbelo en «Nombre del bebé» y sale abajo, en grande. Déjalo vacío si el nombre es sorpresa."],
                    ["¿Puede tener cada invitado una distinta?", "Pulsa «Otras palabras» antes de imprimir cada tanda: cada tablero es distinto. El enlace de la página guarda el tablero, los colores y el nombre."],
                    ["¿Puedo poner mis propias palabras?", "Sí, con nuestro creador de sopas de letras: escribe tus palabras (los nombres de los papás, la habitación del bebé…) e imprímela."]],
            "words": ["Bebé", "Biberón", "Pañal", "Cuna", "Carrito", "Sonajero", "Chupete", "Mantita", "Babero", "Body",
                      "Peluche", "Nana", "Moisés", "Patucos", "Mamá", "Papá", "Abrazo", "Cigüeña", "Baño", "Risas", "Dormir",
                      "Leche", "Móvil", "Gorrito", "Toallitas", "Juguetes", "Sonrisa", "Familia", "Embarazo", "Ternura"],
        },
        "de": {
            "slug": "/de/babyparty-suchraetsel/",
            "card": "Suchrätsel Babyparty", "card_text": "Ein hübsches Blatt zum Ausdrucken mit dem Namen des Babys, rosa oder blau.",
            "title": "Suchrätsel Babyparty zum Ausdrucken — Kostenlos, hübsch und mit dem Namen des Babys",
            "description": "Ein kostenloses Suchrätsel für die Babyparty: ein Aquarell-Blatt in Rosa oder Blau mit {count} "
                           "Babywörtern und dem Namen des Babys unten. Drucke eins pro Gast, mit Lösung.",
            "h1": "Suchrätsel für die Babyparty",
            "lead": "Ein Spiel für die Gäste: ein Aquarell-Blatt mit {count} Babywörtern zum Suchen, in Rosa oder Blau und mit "
                    "dem Namen des Babys. Schreib den Namen, wähl die Farben und drucke eins für jeden Gast.",
            "sheet_title": "Suchrätsel!", "sheet_subtitle": "BABYPARTY",
            "name": "Name des Babys (optional)", "name_placeholder": "Sophie", "theme": "Farben",
            "themes": {"pink": "Rosa (Mädchen)", "blue": "Blau (Junge)"},
            "another": "Andere Wörter", "print": "Drucken", "print_solution": "Mit Lösung drucken",
            "show": "Lösung zeigen", "hide": "Lösung verbergen",
            "how_h": "So nutzt du es auf der Party",
            "how": ["Schreib den Namen des Babys und wähl Rosa oder Blau: Das Blatt ändert sich beim Schreiben. „Andere Wörter“ "
                    "macht ein neues Gitter mit anderen Babywörtern.",
                    "Drucke es auf A4, so oft wie Gäste kommen (im Druckfenster). Es ist farbig, sieht aber auch schwarz-weiß gut aus.",
                    "Verteil es mit einem Stift: Wer zuerst alle Wörter findet, bekommt einen kleinen Preis. Die Lösung kommt auf "
                    "ein zweites Blatt, für die Kontrolle."],
            "faq_h": "Fragen",
            "faq": [["Ist es kostenlos?", "Ja, ganz: ohne Anmeldung und ohne Wasserzeichen. Drucke so viele, wie du brauchst."],
                    ["Kann ich den Namen des Babys draufschreiben?", "Ja: Schreib ihn in „Name des Babys“, dann steht er groß unten auf dem Blatt. Lass das Feld leer, wenn der Name eine Überraschung ist."],
                    ["Kann jeder Gast ein anderes bekommen?", "Drück vor jedem Stapel „Andere Wörter“: Jedes Gitter ist anders. Der Link der Seite behält Gitter, Farben und Namen."],
                    ["Kann ich eigene Wörter nehmen?", "Ja, mit unserem Suchrätsel-Generator: Schreib deine Wörter (die Namen der Eltern, das Babyzimmer…) und drucke es aus."]],
            "words": ["Baby", "Flasche", "Windel", "Wiege", "Kinderwagen", "Rassel", "Schnuller", "Decke", "Lätzchen", "Strampler",
                      "Teddy", "Schlaflied", "Babybett", "Söckchen", "Mama", "Papa", "Kuscheln", "Storch", "Baden", "Lachen",
                      "Schlafen", "Milch", "Mobile", "Mützchen", "Feuchttücher", "Spielzeug", "Lächeln", "Familie", "Glück", "Klein"],
        },
    }),
]
