"""The party word searches (party.js, tools/build-pages.py's build_parties): for each party, its seed, its themes
(colours [ink, background, lines], whether the corner flowers go on the other sides, and pictures of img/party) and in
each language its page's texts and its words (a board takes 15)."""

PARTIES = [
    ("baby-shower", 2412, {
        "themes": [
            {"id": "pink", "colors": ["#c2577a", "#fbe6ec", "#efc3d0"], "pictures": {"corner1": "peonies-top-left", "corner2": "peonies-bottom-right", "main": "baby-pink",
                                        "side1": "balloons-pink", "side2": "bear-pink"}},
            {"id": "blue", "colors": ["#4a7fb5", "#e3eef9", "#bcd3ea"], "mirror": True, "pictures": {"corner1": "hydrangeas-top-right", "corner2": "hydrangeas-bottom-left", "main": "baby-blue",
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
    ("wedding", 1406, {
        "themes": [
            {"id": "blush", "colors": ["#b25d73", "#f8e9ea", "#ecc8cf"],
             "pictures": {"corner1": "peonies-top-left-2", "corner2": "peonies-bottom-right", "main": "heart-wreath-2", "side2": "garland-cream"}},
            {"id": "sage", "colors": ["#5e7f68", "#edf3ec", "#c9dacb"], "mirror": True,
             "pictures": {"corner1": "peonies-top-right", "corner2": "hydrangeas-bottom-left", "main": "heart-wreath", "side2": "garland-blue-2"}},
        ],
        "en": {
            "slug": "/wedding-word-search/",
            "card": "Wedding word search", "card_text": "A pretty printable sheet with the couple's names, for the guests' tables.",
            "title": "Wedding Word Search Printable — Free, Pretty and with the Couple's Names",
            "description": "A free wedding word search to print: a watercolor sheet with flowers, {count} wedding words and the "
                           "couple's names at the bottom. For the guests' tables, the kids' table or the bridal shower, with the answer key.",
            "h1": "Wedding word search to print",
            "lead": "A game for the guests' tables: a watercolor sheet with {count} wedding words to find and the couple's names "
                    "at the bottom. Write the names, pick the colours and print one for each guest.",
            "sheet_title": "Word search!", "sheet_subtitle": "OUR WEDDING",
            "name": "The couple's names (optional)", "name_placeholder": "Anna & Luke", "theme": "Colours",
            "themes": {"blush": "Blush pink", "sage": "Sage green"},
            "another": "Other words", "print": "Print", "print_solution": "Print with answer key",
            "show": "Show the answers", "hide": "Hide the answers",
            "how_h": "How to use it at the wedding",
            "how": ["Write the couple's names and choose the colours: the sheet changes as you type. “Other words” makes a "
                    "new board with other wedding words.",
                    "Print it on A4 or Letter paper, as many copies as guests (in the print window), and leave one with a pen "
                    "on each plate or at the kids' table.",
                    "It fills the wait between the ceremony and the dinner. The answer key prints on a second sheet, for "
                    "whoever checks them."],
            "faq_h": "Questions",
            "faq": [["Is it free?", "Yes, completely: no sign-up and no watermark. Print as many as you need."],
                    ["Can I put our names on it?", "Yes: write them in “The couple's names” and they go at the bottom of the sheet, over a garland of flowers."],
                    ["Does it work for a bridal shower or an engagement party?", "Yes: the words are about weddings in general (the rings, the cake, the vows…), so it fits any party before or after the big day."],
                    ["Can I use our own words?", "Yes, with our word search maker: write your words (where you met, your pets, the honeymoon place…) and print it."]],
            "words": ["Bride", "Groom", "Rings", "Wedding", "Love", "Veil", "Bouquet", "Cake", "Toast", "Dance", "Vows", "Kiss",
                      "Altar", "Honeymoon", "Guests", "Flowers", "Dress", "Champagne", "Music", "Family", "Promise", "Forever",
                      "Ceremony", "Couple", "Romance", "Tuxedo", "Party", "Celebrate", "Photos", "Together"],
        },
        "es": {
            "slug": "/es/sopa-de-letras-boda/",
            "card": "Sopa de letras de boda", "card_text": "Una hoja bonita para imprimir con los nombres de los novios, para las mesas.",
            "title": "Sopa de letras para bodas — Para imprimir gratis, bonita y con los nombres de los novios",
            "description": "Sopa de letras de boda gratis para imprimir: una hoja de acuarela con flores, {count} palabras de "
                           "boda y los nombres de los novios abajo. Para las mesas de los invitados o la de los niños, con su solución.",
            "h1": "Sopa de letras para bodas",
            "lead": "Un juego para las mesas de los invitados: una hoja de acuarela con {count} palabras de boda que buscar y los "
                    "nombres de los novios abajo. Escribe los nombres, elige los colores e imprime una para cada invitado.",
            "sheet_title": "¡Sopa de letras!", "sheet_subtitle": "NUESTRA BODA",
            "name": "Nombres de los novios (opcional)", "name_placeholder": "Ana & Luis", "theme": "Colores",
            "themes": {"blush": "Rosa empolvado", "sage": "Verde salvia"},
            "another": "Otras palabras", "print": "Imprimir", "print_solution": "Imprimir con solución",
            "show": "Ver la solución", "hide": "Ocultar la solución",
            "how_h": "Cómo usarla en la boda",
            "how": ["Escribe los nombres de los novios y elige los colores: la hoja cambia mientras escribes. «Otras palabras» "
                    "hace otro tablero con otras palabras de boda.",
                    "Imprímela en A4, tantas copias como invitados (en la ventana de imprimir), y deja una con un boli en cada "
                    "plato o en la mesa de los niños.",
                    "Entretiene la espera entre la ceremonia y la comida. La solución sale en otra hoja, para quien las corrija."],
            "faq_h": "Preguntas",
            "faq": [["¿Es gratis?", "Sí, del todo: sin registro y sin marcas de agua. Imprime todas las que necesites."],
                    ["¿Puedo poner nuestros nombres?", "Sí: escríbelos en «Nombres de los novios» y salen abajo, sobre una guirnalda de flores."],
                    ["¿Sirve para una despedida o una pedida de mano?", "Sí: las palabras son de bodas en general (los anillos, la tarta, el brindis…), así que vale para cualquier fiesta antes o después del gran día."],
                    ["¿Puedo poner nuestras propias palabras?", "Sí, con nuestro creador de sopas de letras: escribe vuestras palabras (dónde os conocisteis, vuestras mascotas, el viaje de novios…) e imprímela."]],
            "words": ["Novia", "Novio", "Anillos", "Boda", "Amor", "Velo", "Ramo", "Tarta", "Brindis", "Banquete", "Vals", "Altar",
                      "Arras", "Alianza", "Invitados", "Padrino", "Madrina", "Testigos", "Flores", "Vestido", "Champán", "Baile",
                      "Fiesta", "Besos", "Promesa", "Familia", "Música", "Fotos", "Ceremonia", "Pareja"],
        },
        "de": {
            "slug": "/de/hochzeit-suchraetsel/",
            "card": "Suchrätsel Hochzeit", "card_text": "Ein hübsches Blatt zum Ausdrucken mit den Namen des Brautpaars, für die Tische.",
            "title": "Suchrätsel Hochzeit zum Ausdrucken — Kostenlos, hübsch und mit den Namen des Brautpaars",
            "description": "Ein kostenloses Hochzeits-Suchrätsel zum Ausdrucken: ein Aquarell-Blatt mit Blumen, {count} "
                           "Hochzeitswörtern und den Namen des Brautpaars unten. Für die Gästetische oder den Kindertisch, mit Lösung.",
            "h1": "Suchrätsel für die Hochzeit",
            "lead": "Ein Spiel für die Gästetische: ein Aquarell-Blatt mit {count} Hochzeitswörtern zum Suchen und den Namen des "
                    "Brautpaars unten. Schreib die Namen, wähl die Farben und drucke eins für jeden Gast.",
            "sheet_title": "Suchrätsel!", "sheet_subtitle": "UNSERE HOCHZEIT",
            "name": "Namen des Brautpaars (optional)", "name_placeholder": "Anna & Lukas", "theme": "Farben",
            "themes": {"blush": "Puderrosa", "sage": "Salbeigrün"},
            "another": "Andere Wörter", "print": "Drucken", "print_solution": "Mit Lösung drucken",
            "show": "Lösung zeigen", "hide": "Lösung verbergen",
            "how_h": "So nutzt du es auf der Hochzeit",
            "how": ["Schreib die Namen des Brautpaars und wähl die Farben: Das Blatt ändert sich beim Schreiben. „Andere Wörter“ "
                    "macht ein neues Gitter mit anderen Hochzeitswörtern.",
                    "Drucke es auf A4, so oft wie Gäste kommen (im Druckfenster), und leg eins mit einem Stift auf jeden Teller "
                    "oder an den Kindertisch.",
                    "Es verkürzt die Wartezeit zwischen Trauung und Essen. Die Lösung kommt auf ein zweites Blatt, für die Kontrolle."],
            "faq_h": "Fragen",
            "faq": [["Ist es kostenlos?", "Ja, ganz: ohne Anmeldung und ohne Wasserzeichen. Drucke so viele, wie du brauchst."],
                    ["Können unsere Namen draufstehen?", "Ja: Schreib sie in „Namen des Brautpaars“, dann stehen sie unten auf dem Blatt, über einer Blumengirlande."],
                    ["Passt es auch zum Junggesellinnenabschied oder zur Verlobung?", "Ja: Die Wörter handeln von Hochzeiten allgemein (die Ringe, die Torte, das Jawort…), also passt es zu jeder Feier vor oder nach dem großen Tag."],
                    ["Können wir eigene Wörter nehmen?", "Ja, mit unserem Suchrätsel-Generator: Schreibt eure Wörter (wo ihr euch kennengelernt habt, eure Haustiere, das Ziel der Flitterwochen…) und druckt es aus."]],
            "words": ["Braut", "Bräutigam", "Ringe", "Hochzeit", "Liebe", "Schleier", "Brautstrauß", "Torte", "Anstoßen", "Tanz",
                      "Jawort", "Kuss", "Altar", "Flitterwochen", "Gäste", "Blumen", "Brautkleid", "Sekt", "Musik", "Familie",
                      "Versprechen", "Ewigkeit", "Trauung", "Paar", "Romantik", "Anzug", "Feier", "Fotos", "Trauzeuge", "Ehering"],
        },
    }),
]
