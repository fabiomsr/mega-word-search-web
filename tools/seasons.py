"""The word searches of the year's dates, after Christmas and New Year (tools/build-pages.py's SEASONS, which adds
these): (id, seed, {lang: texts}), the texts as SEASONS'.

SEASON_DATES has each one's day, a language's own where it differs: "MM-DD", or "easter+N" (days after Easter
Sunday, as Carnival's Tuesday and Germany's Father's Day). Lists of them go from the next to come: in the order
built (build-pages.py) and, as the days go by, in the browser (upcoming.js reads the cards' data-date)."""

import datetime

SEASON_DATES = {
    "valentines": "02-14",
    "carnival": "easter-47",
    "easter": "easter+0",
    "mothers-day": {"en": "05-10", "es": "05-03", "de": "05-10"},
    "fathers-day": {"en": "06-21", "es": "03-19", "de": "easter+39"},
    "summer": "07-01",
    "back-to-school": "09-08",
    "halloween": "10-31",
    "christmas": "12-25",
    "new-year": "12-31",
}


def season_date(season, lang):
    spec = SEASON_DATES[season]
    return spec[lang] if isinstance(spec, dict) else spec


def easter(year):
    """Easter Sunday (the anonymous Gregorian algorithm; upcoming.js has the same)."""
    a, b, c = year % 19, year // 100, year % 100
    d, e = b // 4, b % 4
    g = (8 * b + 13) // 25
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 19 * l) // 433
    month = (h + l - 7 * m + 90) // 25
    return datetime.date(year, month, (h + l - 7 * m + 33 * month + 19) % 32)


def days_until(spec, today):
    """Days from `today` to the next time of `spec` (0 on the day itself)."""
    for year in (today.year, today.year + 1):
        if spec.startswith("easter"):
            day = easter(year) + datetime.timedelta(days=int(spec[6:]))
        else:
            day = datetime.date(year, int(spec[:2]), int(spec[3:]))
        if day >= today:
            return (day - today).days


MORE_SEASONS = [
    ("valentines", 214, {
        "en": {"slug": "valentines-day", "card": "Valentine's Day word search",
               "title": "Valentine's Day Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free Valentine's Day word search to print: {count} words like love, roses and sweetheart "
                              "hidden in a {size}×{size} grid, with its answer key. For the class, a card or a date: print it or play it online.",
               "lead": "Find the {count} words of love hidden across, down and diagonally. Print it for the class or tuck it "
                       "into a card, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Valentine", "Love", "Heart", "Roses", "Cupid", "Sweetheart", "Chocolates", "Kiss", "Hug",
                         "Romance", "February", "Card", "Flowers", "Darling", "Arrow", "Candy", "Friendship", "Date",
                         "Red", "Pink", "Teddy bear", "Poem", "Dinner", "Crush"],
               "more": ["Honey", "Sweet", "Adore", "Cherish", "Bouquet", "Candles", "Lace", "Ribbon", "Gift", "Smile",
                        "Together", "Forever", "Couple", "Promise", "Letter", "Lovebirds", "Dance", "Cuddle", "Admirer",
                        "Strawberries", "Cupcake", "Valentine card", "Be mine", "Sweetie"]},
        "es": {"slug": "san-valentin", "card": "Sopa de letras de San Valentín",
               "title": "Sopa de letras de San Valentín para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras de San Valentín gratis para imprimir: {count} palabras como amor, rosas y "
                              "corazón escondidas en una cuadrícula de {size}×{size}, con su solución. Para clase, una tarjeta o una cita: imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras de amor escondidas en horizontal, vertical y diagonal. Imprímela para "
                       "la clase o métela en una tarjeta, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["San Valentín", "Amor", "Corazón", "Rosas", "Cupido", "Flecha", "Besos", "Abrazos", "Cariño",
                         "Bombones", "Febrero", "Tarjeta", "Flores", "Pareja", "Amistad", "Cita", "Rojo", "Rosa",
                         "Peluche", "Poema", "Cena", "Regalo", "Ternura", "Enamorados"],
               "more": ["Querer", "Mimos", "Sonrisa", "Ramo", "Velas", "Lazo", "Carta", "Juntos", "Siempre", "Promesa",
                        "Detalle", "Dulce", "Fresas", "Corazones", "Romántico", "Ilusión", "Suspiro", "Pasión", "Novios",
                        "Bailar", "Bombonera", "Te quiero", "Media naranja", "Cupcake"]},
        "de": {"slug": "valentinstag", "card": "Suchrätsel Valentinstag",
               "title": "Suchrätsel Valentinstag zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Suchrätsel zum Valentinstag: {count} Wörter wie Liebe, Rosen und Herz in "
                              "einem {size}×{size}-Gitter, mit Lösung. Für die Klasse, eine Karte oder ein Date: ausdrucken oder online spielen.",
               "lead": "Finde die {count} Wörter der Liebe waagerecht, senkrecht und diagonal. Drucke es für die Klasse aus "
                       "oder leg es in eine Karte, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Valentinstag", "Liebe", "Herz", "Rosen", "Amor", "Pfeil", "Kuss", "Umarmung", "Schatz",
                         "Pralinen", "Februar", "Karte", "Blumen", "Paar", "Freundschaft", "Verabredung", "Rot", "Rosa",
                         "Teddybär", "Gedicht", "Abendessen", "Geschenk", "Zärtlich", "Verliebt"],
               "more": ["Liebling", "Kuscheln", "Lächeln", "Strauß", "Kerzen", "Schleife", "Brief", "Zusammen", "Für immer",
                        "Versprechen", "Süß", "Erdbeeren", "Herzen", "Romantisch", "Sehnsucht", "Leidenschaft",
                        "Tanzen", "Ich liebe dich", "Schokolade", "Turteltauben", "Muffin", "Glück", "Treue", "Traum"]},
    }),
    ("carnival", 1302, {
        "en": {"slug": "carnival", "card": "Carnival word search",
               "title": "Carnival and Mardi Gras Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free Carnival and Mardi Gras word search to print: {count} words like masks, parade and "
                              "costumes hidden in a {size}×{size} grid, with its answer key. Print it or play it online.",
               "lead": "Find the {count} Carnival and Mardi Gras words hidden across, down and diagonally, between parades "
                       "and costumes. Print it, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Carnival", "Mardi Gras", "Mask", "Costume", "Parade", "Float", "Confetti", "Feathers",
                         "Beads", "Music", "Dance", "Samba", "Drums", "Clown", "Glitter", "Jester", "Party", "Colors",
                         "Pancakes", "Streamers", "King cake", "Sequins", "Masquerade", "Festival"],
               "more": ["Disguise", "Wig", "Makeup", "Crown", "Cape", "Trumpet", "Band", "Crowd", "Street", "Laughter",
                        "Juggler", "Balloons", "Purple", "Gold", "Green", "Rio", "Venice", "New Orleans", "Fat Tuesday",
                        "Lent", "Doughnuts", "Fireworks", "Stilts", "Carnival queen"]},
        "es": {"slug": "carnaval", "card": "Sopa de letras de Carnaval",
               "title": "Sopa de letras de Carnaval para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras de Carnaval gratis para imprimir: {count} palabras como máscara, disfraz y "
                              "comparsa escondidas en una cuadrícula de {size}×{size}, con su solución. Imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras de Carnaval escondidas en horizontal, vertical y diagonal, entre "
                       "disfraces y comparsas. Imprímela, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Carnaval", "Disfraz", "Máscara", "Antifaz", "Comparsa", "Chirigota", "Murga", "Desfile",
                         "Carroza", "Confeti", "Serpentinas", "Plumas", "Música", "Baile", "Samba", "Tambores", "Payaso",
                         "Purpurina", "Fiesta", "Colores", "Cádiz", "Tenerife", "Entierro de la sardina", "Peluca"],
               "more": ["Maquillaje", "Corona", "Capa", "Trompeta", "Charanga", "Calle", "Risas", "Malabares", "Globos",
                        "Reina", "Febrero", "Copla", "Pito", "Bombo", "Venecia", "Río", "Martes", "Cuaresma",
                        "Rosquillas", "Orejas", "Lentejuelas", "Zancos", "Pirata", "Bruja"]},
        "de": {"slug": "fasching", "card": "Suchrätsel Fasching",
               "title": "Suchrätsel Fasching und Karneval zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Suchrätsel zu Fasching und Karneval: {count} Wörter wie Kostüm, Umzug und "
                              "Konfetti in einem {size}×{size}-Gitter, mit Lösung. Ausdrucken oder online spielen.",
               "lead": "Finde die {count} Wörter zu Fasching und Karneval waagerecht, senkrecht und diagonal, zwischen "
                       "Umzügen und Kostümen. Drucke es aus, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Fasching", "Karneval", "Fastnacht", "Kostüm", "Maske", "Umzug", "Rosenmontag", "Helau",
                         "Alaaf", "Konfetti", "Luftschlangen", "Kamelle", "Prinz", "Narren", "Clown", "Musik", "Tanzen",
                         "Krapfen", "Perücke", "Schminke", "Festwagen", "Garde", "Weiberfastnacht", "Aschermittwoch"],
               "more": ["Verkleidung", "Krone", "Umhang", "Trompete", "Kapelle", "Straße", "Lachen", "Jongleur",
                        "Luftballons", "Prinzessin", "Pirat", "Hexe", "Cowboy", "Zauberer", "Kölle", "Mainz", "Düsseldorf",
                        "Venedig", "Glitzer", "Pailletten", "Berliner", "Bonbons", "Party", "Jecken"]},
    }),
    ("easter", 1404, {
        "en": {"slug": "easter", "card": "Easter word search",
               "title": "Easter Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free Easter word search to print: {count} words like bunny, eggs and spring hidden in a "
                              "{size}×{size} grid, with its answer key. For kids, the class or Sunday lunch: print it or play it online.",
               "lead": "Find the {count} Easter words hidden across, down and diagonally, a hunt of a different kind. Print it "
                       "for the kids or the class, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Easter", "Bunny", "Eggs", "Basket", "Chocolate", "Chick", "Spring", "Lamb", "Lily", "Hunt",
                         "Jelly beans", "Bonnet", "Tulips", "Daffodil", "Sunday", "Hot cross buns", "Carrot", "Grass",
                         "Pastel", "Ribbon", "Duckling", "Blossom", "Hop", "Paint"],
               "more": ["Rabbit", "Candy", "Nest", "Garden", "Flowers", "Butterfly", "Sunshine", "Church", "Family",
                        "Brunch", "Ham", "Parade", "Dye", "Hide", "Seek", "Treats", "April", "Bells", "Feathers",
                        "Cross", "Marshmallow", "Egg hunt", "Robin", "Picnic"]},
        "es": {"slug": "semana-santa", "card": "Sopa de letras de Semana Santa y Pascua",
               "title": "Sopa de letras de Semana Santa y Pascua para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras de Semana Santa y Pascua gratis para imprimir: {count} palabras como torrijas, "
                              "procesión y huevos de Pascua en una cuadrícula de {size}×{size}, con su solución. Imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras de Semana Santa y Pascua escondidas en horizontal, vertical y diagonal. "
                       "Imprímela para los niños o la clase, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Semana Santa", "Pascua", "Procesión", "Paso", "Nazareno", "Cofradía", "Capirote", "Saeta",
                         "Torrijas", "Mona", "Huevos", "Conejo", "Primavera", "Palmas", "Domingo", "Ramos", "Velas",
                         "Tambor", "Cirio", "Incienso", "Vacaciones", "Chocolate", "Pestiños", "Flores"],
               "more": ["Jueves Santo", "Viernes Santo", "Penitente", "Costalero", "Trono", "Mantilla", "Peineta",
                        "Campanas", "Hermandad", "Romería", "Pollito", "Cesta", "Pintar", "Abril", "Marzo", "Buñuelos",
                        "Hornazo", "Excursión", "Playa", "Pueblo", "Familia", "Sol", "Lirios", "Cordero"]},
        "de": {"slug": "ostern", "card": "Suchrätsel Ostern",
               "title": "Suchrätsel Ostern zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Oster-Suchrätsel: {count} Wörter wie Osterhase, Ostereier und Frühling in "
                              "einem {size}×{size}-Gitter, mit Lösung. Für Kinder, die Klasse oder den Osterbrunch: ausdrucken oder online spielen.",
               "lead": "Finde die {count} Osterwörter waagerecht, senkrecht und diagonal – eine Ostereiersuche der anderen "
                       "Art. Drucke es aus, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Ostern", "Osterhase", "Ostereier", "Osternest", "Körbchen", "Schokolade", "Küken", "Frühling",
                         "Lamm", "Narzisse", "Tulpen", "Eiersuche", "Bemalen", "Ostersonntag", "Ostermontag", "Karfreitag",
                         "Osterfeuer", "Osterstrauß", "Möhre", "Gras", "Hefezopf", "Glocken", "Ferien", "Familie"],
               "more": ["Hase", "Eier", "Nest", "Garten", "Blumen", "Schmetterling", "Sonne", "Kirche", "Brunch",
                        "Färben", "Verstecken", "Suchen", "April", "Federn", "Kreuz", "Marzipan", "Picknick", "Zweige",
                        "Kätzchen", "Osterlamm", "Bunt", "Pastell", "Schleife", "Spaziergang"]},
    }),
    ("mothers-day", 1505, {
        "en": {"slug": "mothers-day", "card": "Mother's Day word search",
               "title": "Mother's Day Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free Mother's Day word search to print: {count} words like mom, love and flowers hidden in a "
                              "{size}×{size} grid, with its answer key. A little gift from the kids or the class: print it or play it online.",
               "lead": "Find the {count} words for mom hidden across, down and diagonally. Print it as a little gift from the "
                       "kids or the class, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Mother", "Mom", "Mommy", "Love", "Flowers", "Hugs", "Kisses", "Family", "Card", "Gift",
                         "Breakfast in bed", "Thank you", "Caring", "Kind", "Strong", "Smile", "Grandma", "Roses",
                         "Bouquet", "Cake", "Tulips", "Heart", "May", "Sunday"],
               "more": ["Mama", "Mum", "Mother's Day", "Gentle", "Patient", "Wise", "Brave", "Funny", "Beautiful",
                        "Special", "Laughter", "Cuddles", "Home", "Children", "Daughter", "Son", "Picnic", "Tea",
                        "Necklace", "Poem", "Drawing", "Pancakes", "Best mom", "Hero"]},
        "es": {"slug": "dia-de-la-madre", "card": "Sopa de letras del Día de la Madre",
               "title": "Sopa de letras del Día de la Madre para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras del Día de la Madre gratis para imprimir: {count} palabras como mamá, cariño y "
                              "flores en una cuadrícula de {size}×{size}, con su solución. Un pequeño regalo de los niños o de la clase: imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras para mamá escondidas en horizontal, vertical y diagonal. Imprímela como "
                       "un pequeño regalo de los niños o de la clase, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Madre", "Mamá", "Amor", "Cariño", "Flores", "Abrazos", "Besos", "Familia", "Tarjeta",
                         "Regalo", "Desayuno", "Gracias", "Ternura", "Cuidar", "Fuerte", "Sonrisa", "Abuela", "Rosas",
                         "Ramo", "Tarta", "Corazón", "Mayo", "Domingo", "Paciencia"],
               "more": ["Mami", "Día de la Madre", "Dulce", "Sabia", "Valiente", "Divertida", "Guapa", "Especial",
                        "Risas", "Mimos", "Hogar", "Hijos", "Hija", "Hijo", "Comida", "Collar", "Poema", "Dibujo",
                        "Manualidad", "Bizcocho", "La mejor", "Heroína", "Te quiero", "Siempre"]},
        "de": {"slug": "muttertag", "card": "Suchrätsel Muttertag",
               "title": "Suchrätsel Muttertag zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Suchrätsel zum Muttertag: {count} Wörter wie Mama, Liebe und Blumen in einem "
                              "{size}×{size}-Gitter, mit Lösung. Ein kleines Geschenk von den Kindern oder der Klasse: ausdrucken oder online spielen.",
               "lead": "Finde die {count} Wörter für Mama waagerecht, senkrecht und diagonal. Drucke es als kleines Geschenk "
                       "der Kinder oder der Klasse aus, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Mutter", "Mama", "Mami", "Liebe", "Blumen", "Umarmung", "Küsschen", "Familie", "Karte",
                         "Geschenk", "Frühstück", "Danke", "Fürsorge", "Herzlich", "Stark", "Lächeln", "Oma", "Rosen",
                         "Blumenstrauß", "Kuchen", "Tulpen", "Herz", "Mai", "Sonntag"],
               "more": ["Muttertag", "Sanft", "Geduldig", "Klug", "Mutig", "Lustig", "Schön", "Besonders", "Lachen",
                        "Kuscheln", "Zuhause", "Kinder", "Tochter", "Sohn", "Picknick", "Kaffee", "Kette", "Gedicht",
                        "Bild", "Basteln", "Pfannkuchen", "Beste Mama", "Heldin", "Für immer"]},
    }),
    ("fathers-day", 1906, {
        "en": {"slug": "fathers-day", "card": "Father's Day word search",
               "title": "Father's Day Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free Father's Day word search to print: {count} words like dad, hero and barbecue hidden in "
                              "a {size}×{size} grid, with its answer key. A little gift from the kids or the class: print it or play it online.",
               "lead": "Find the {count} words for dad hidden across, down and diagonally. Print it as a little gift from the "
                       "kids or the class, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Father", "Dad", "Daddy", "Papa", "Hero", "Love", "Hugs", "Family", "Card", "Gift", "Tie",
                         "Barbecue", "Tools", "Fishing", "Football", "Jokes", "Strong", "Brave", "Grandpa", "Thank you",
                         "June", "Sunday", "Best dad", "Coach"],
               "more": ["Pop", "Father's Day", "Kind", "Funny", "Wise", "Patient", "Helper", "Builder", "Garden",
                        "Car", "Camping", "Hiking", "Grill", "Golf", "Socks", "Mug", "Breakfast", "Pancakes", "Smile",
                        "Laughter", "Son", "Daughter", "Home", "Teacher"]},
        "es": {"slug": "dia-del-padre", "card": "Sopa de letras del Día del Padre",
               "title": "Sopa de letras del Día del Padre para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras del Día del Padre gratis para imprimir: {count} palabras como papá, héroe y "
                              "corbata en una cuadrícula de {size}×{size}, con su solución. Un pequeño regalo de los niños o de la clase: imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras para papá escondidas en horizontal, vertical y diagonal. Imprímela como "
                       "un pequeño regalo de los niños o de la clase, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Padre", "Papá", "Papi", "Héroe", "Amor", "Abrazos", "Familia", "Tarjeta", "Regalo", "Corbata",
                         "Barbacoa", "Herramientas", "Pesca", "Fútbol", "Chistes", "Fuerte", "Valiente", "Abuelo",
                         "Gracias", "Marzo", "San José", "Domingo", "El mejor", "Paciencia"],
               "more": ["Día del Padre", "Bueno", "Divertido", "Sabio", "Ayudante", "Bricolaje", "Jardín", "Coche",
                        "Acampada", "Excursión", "Paella", "Calcetines", "Taza", "Desayuno", "Sonrisa", "Risas", "Hijo",
                        "Hija", "Hogar", "Maestro", "Bigote", "Cariño", "Te quiero", "Siempre"]},
        "de": {"slug": "vatertag", "card": "Suchrätsel Vatertag",
               "title": "Suchrätsel Vatertag zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Suchrätsel zum Vatertag: {count} Wörter wie Papa, Held und Grillen in einem "
                              "{size}×{size}-Gitter, mit Lösung. Ein kleines Geschenk von den Kindern oder der Klasse: ausdrucken oder online spielen.",
               "lead": "Finde die {count} Wörter für Papa waagerecht, senkrecht und diagonal. Drucke es als kleines Geschenk "
                       "der Kinder oder der Klasse aus, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Vater", "Papa", "Papi", "Held", "Liebe", "Umarmung", "Familie", "Karte", "Geschenk",
                         "Krawatte", "Grillen", "Werkzeug", "Angeln", "Fußball", "Witze", "Stark", "Mutig", "Opa",
                         "Danke", "Vatertag", "Himmelfahrt", "Bollerwagen", "Wandern", "Bester Papa"],
               "more": ["Lieb", "Lustig", "Klug", "Geduldig", "Helfer", "Heimwerker", "Garten", "Auto", "Zelten",
                        "Ausflug", "Socken", "Tasse", "Frühstück", "Lächeln", "Lachen", "Sohn", "Tochter", "Zuhause",
                        "Lehrer", "Schnurrbart", "Fahrrad", "Bier", "Würstchen", "Für immer"]},
    }),
    ("summer", 1621, {
        "en": {"slug": "summer", "card": "Summer word search",
               "title": "Summer Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free summer word search to print: {count} words like beach, sunscreen and ice cream hidden "
                              "in a {size}×{size} grid, with its answer key. For the holidays, a trip or a rainy afternoon: print it or play it online.",
               "lead": "Find the {count} summer words hidden across, down and diagonally. Take it on holiday, on a long trip "
                       "or to the beach, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Summer", "Beach", "Sunshine", "Holidays", "Swimming", "Sunscreen", "Ice cream", "Sandcastle",
                         "Waves", "Sunglasses", "Flip flops", "Picnic", "Camping", "Barbecue", "Lemonade", "Pool",
                         "Shells", "Towel", "Umbrella", "July", "August", "Watermelon", "Surfing", "Road trip"],
               "more": ["Sand", "Sea", "Ocean", "Island", "Hat", "Shorts", "Swimsuit", "Bucket", "Spade", "Kite",
                        "Sailing", "Boat", "Hammock", "Tent", "Campfire", "Fireflies", "Popsicle", "Heat", "Sunset",
                        "Seagull", "Crab", "Snorkel", "Postcard", "Suitcase"]},
        "es": {"slug": "verano", "card": "Sopa de letras de verano",
               "title": "Sopa de letras de verano para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras de verano gratis para imprimir: {count} palabras como playa, crema solar y "
                              "helado en una cuadrícula de {size}×{size}, con su solución. Para las vacaciones, un viaje o una tarde de calor: imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras del verano escondidas en horizontal, vertical y diagonal. Llévala de "
                       "vacaciones, a un viaje largo o a la playa, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Verano", "Playa", "Sol", "Vacaciones", "Nadar", "Crema solar", "Helado", "Castillo de arena",
                         "Olas", "Gafas de sol", "Chanclas", "Pícnic", "Acampada", "Barbacoa", "Limonada", "Piscina",
                         "Conchas", "Toalla", "Sombrilla", "Julio", "Agosto", "Sandía", "Surf", "Viaje"],
               "more": ["Arena", "Mar", "Océano", "Isla", "Gorra", "Bañador", "Cubo", "Pala", "Cometa", "Barco",
                        "Velero", "Hamaca", "Tienda", "Hoguera", "Luciérnagas", "Polo", "Calor", "Atardecer", "Gaviota",
                        "Cangrejo", "Snorkel", "Postal", "Maleta", "Chiringuito"]},
        "de": {"slug": "sommer", "card": "Suchrätsel Sommer",
               "title": "Suchrätsel Sommer zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Sommer-Suchrätsel: {count} Wörter wie Strand, Sonnencreme und Eis in einem "
                              "{size}×{size}-Gitter, mit Lösung. Für die Ferien, die Reise oder einen heißen Nachmittag: ausdrucken oder online spielen.",
               "lead": "Finde die {count} Sommerwörter waagerecht, senkrecht und diagonal. Nimm es mit in den Urlaub, auf "
                       "eine lange Fahrt oder an den Strand, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Sommer", "Strand", "Sonne", "Ferien", "Schwimmen", "Sonnencreme", "Eis", "Sandburg", "Wellen",
                         "Sonnenbrille", "Badelatschen", "Picknick", "Zelten", "Grillen", "Limonade", "Freibad",
                         "Muscheln", "Handtuch", "Sonnenschirm", "Juli", "August", "Wassermelone", "Surfen", "Urlaub"],
               "more": ["Sand", "Meer", "Ozean", "Insel", "Hut", "Badehose", "Badeanzug", "Eimer", "Schaufel", "Drachen",
                        "Segeln", "Boot", "Hängematte", "Zelt", "Lagerfeuer", "Glühwürmchen", "Hitze",
                        "Sonnenuntergang", "Möwe", "Krabbe", "Schnorchel", "Postkarte", "Koffer", "Wohnmobil"]},
    }),
    ("back-to-school", 1909, {
        "en": {"slug": "back-to-school", "card": "Back to school word search",
               "title": "Back to School Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free back to school word search to print: {count} words like backpack, pencil and teacher "
                              "hidden in a {size}×{size} grid, with its answer key. For the first days of class: print it or play it online.",
               "lead": "Find the {count} school words hidden across, down and diagonally: a gentle start to the year for the "
                       "first days of class. Print it, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["School", "Backpack", "Pencil", "Notebook", "Teacher", "Classroom", "Eraser", "Ruler",
                         "Crayons", "Scissors", "Glue", "Lunchbox", "Recess", "Friends", "Library", "Homework",
                         "Desk", "Books", "Bus", "Math", "Reading", "September", "Markers", "Calculator"],
               "more": ["Pen", "Paper", "Folder", "Binder", "Sharpener", "Pencil case", "Whiteboard", "Principal",
                        "Classmates", "Playground", "Lessons", "Spelling", "Science", "History", "Art", "Music",
                        "Gym", "Lunch", "Bell", "Test", "Grades", "Uniform", "First day", "Learning"]},
        "es": {"slug": "vuelta-al-cole", "card": "Sopa de letras de la vuelta al cole",
               "title": "Sopa de letras de la vuelta al cole para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras de la vuelta al cole gratis para imprimir: {count} palabras como mochila, lápiz "
                              "y profesora en una cuadrícula de {size}×{size}, con su solución. Para los primeros días de clase: imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras del cole escondidas en horizontal, vertical y diagonal: un comienzo "
                       "de curso tranquilo para los primeros días. Imprímela, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Colegio", "Mochila", "Lápiz", "Cuaderno", "Profesora", "Clase", "Goma", "Regla", "Ceras",
                         "Tijeras", "Pegamento", "Almuerzo", "Recreo", "Amigos", "Biblioteca", "Deberes", "Pupitre",
                         "Libros", "Autobús", "Matemáticas", "Lectura", "Septiembre", "Rotuladores", "Calculadora"],
               "more": ["Bolígrafo", "Papel", "Carpeta", "Sacapuntas", "Estuche", "Pizarra", "Director", "Compañeros",
                        "Patio", "Lecciones", "Dictado", "Ciencias", "Historia", "Plástica", "Música", "Gimnasia",
                        "Comedor", "Timbre", "Examen", "Notas", "Uniforme", "Primer día", "Aprender", "Agenda"]},
        "de": {"slug": "schulanfang", "card": "Suchrätsel Schulanfang",
               "title": "Suchrätsel Schulanfang zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Suchrätsel zum Schulanfang: {count} Wörter wie Schulranzen, Bleistift und "
                              "Lehrerin in einem {size}×{size}-Gitter, mit Lösung. Für die ersten Schultage: ausdrucken oder online spielen.",
               "lead": "Finde die {count} Schulwörter waagerecht, senkrecht und diagonal: ein sanfter Start ins Schuljahr für "
                       "die ersten Tage. Drucke es aus, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Schule", "Schulranzen", "Bleistift", "Heft", "Lehrerin", "Klasse", "Radiergummi", "Lineal",
                         "Wachsmalstifte", "Schere", "Kleber", "Brotdose", "Pause", "Freunde", "Bücherei", "Hausaufgaben",
                         "Tafel", "Bücher", "Schulbus", "Mathe", "Lesen", "Schultüte", "Filzstifte", "Federmäppchen"],
               "more": ["Füller", "Papier", "Mappe", "Spitzer", "Ordner", "Rektor", "Mitschüler", "Schulhof",
                        "Unterricht", "Diktat", "Sachkunde", "Kunst", "Musik", "Sport", "Mittagessen", "Klingel", "Test",
                        "Noten", "Erster Schultag", "Lernen", "Stundenplan", "Turnbeutel", "September", "Einschulung"]},
    }),
    ("halloween", 1031, {
        "en": {"slug": "halloween", "card": "Halloween word search",
               "title": "Halloween Word Search Free Printable — with Answer Key, or Play Online",
               "description": "A free Halloween word search to print: {count} spooky words like pumpkin, ghost and witch hidden "
                              "in a {size}×{size} grid, with its answer key. For kids, the class or a party: print it or play it online.",
               "lead": "Find the {count} spooky words hidden across, down and diagonally, if you dare. Print it for the kids, "
                       "the class or a party, with its solution on a second page (or save it as a PDF), or play it online.",
               "words": ["Halloween", "Pumpkin", "Ghost", "Witch", "Bat", "Spider", "Skeleton", "Zombie", "Vampire",
                         "Mummy", "Monster", "Costume", "Candy", "Trick or treat", "Haunted", "Spooky", "Broom",
                         "Cauldron", "Black cat", "Cobweb", "Jack o lantern", "October", "Graveyard", "Moon"],
               "more": ["Owl", "Werewolf", "Goblin", "Potion", "Spell", "Wand", "Coffin", "Candle", "Lantern", "Scary",
                        "Boo", "Fangs", "Cape", "Mask", "Treats", "Caramel apple", "Scarecrow", "Hayride", "Bones",
                        "Shadow", "Midnight", "Creepy", "Eyeball", "Candy corn"]},
        "es": {"slug": "halloween", "card": "Sopa de letras de Halloween",
               "title": "Sopa de letras de Halloween para imprimir — Gratis, con solución y online",
               "description": "Sopa de letras de Halloween gratis para imprimir: {count} palabras terroríficas como calabaza, "
                              "fantasma y bruja en una cuadrícula de {size}×{size}, con su solución. Para niños, la clase o una fiesta: imprímela o juégala online.",
               "lead": "Encuentra las {count} palabras terroríficas escondidas en horizontal, vertical y diagonal, si te "
                       "atreves. Imprímela para los niños, la clase o una fiesta, con la solución en otra hoja (o guárdala en PDF), o juégala online.",
               "words": ["Halloween", "Calabaza", "Fantasma", "Bruja", "Murciélago", "Araña", "Esqueleto", "Zombi",
                         "Vampiro", "Momia", "Monstruo", "Disfraz", "Caramelos", "Truco o trato", "Encantada", "Miedo",
                         "Escoba", "Caldero", "Gato negro", "Telaraña", "Calavera", "Octubre", "Cementerio", "Luna"],
               "more": ["Búho", "Hombre lobo", "Duende", "Poción", "Hechizo", "Varita", "Ataúd", "Vela", "Farolillo",
                        "Susto", "Colmillos", "Capa", "Máscara", "Golosinas", "Espantapájaros", "Huesos", "Sombra",
                        "Medianoche", "Tenebroso", "Castañas", "Todos los Santos", "Brujería", "Gritos", "Sangre"]},
        "de": {"slug": "halloween", "card": "Suchrätsel Halloween",
               "title": "Suchrätsel Halloween zum Ausdrucken — Kostenlos, mit Lösung und online",
               "description": "Ein kostenloses Halloween-Suchrätsel: {count} gruselige Wörter wie Kürbis, Gespenst und Hexe "
                              "in einem {size}×{size}-Gitter, mit Lösung. Für Kinder, die Klasse oder eine Party: ausdrucken oder online spielen.",
               "lead": "Finde die {count} gruseligen Wörter waagerecht, senkrecht und diagonal – wenn du dich traust. Drucke "
                       "es aus, mit der Lösung auf einer zweiten Seite (oder als PDF), oder spiel es online.",
               "words": ["Halloween", "Kürbis", "Gespenst", "Hexe", "Fledermaus", "Spinne", "Skelett", "Zombie",
                         "Vampir", "Mumie", "Monster", "Kostüm", "Süßigkeiten", "Süßes oder Saures", "Spukhaus",
                         "Gruselig", "Besen", "Hexenkessel", "Schwarze Katze", "Spinnennetz", "Totenkopf", "Oktober",
                         "Friedhof", "Vollmond"],
               "more": ["Eule", "Werwolf", "Kobold", "Zaubertrank", "Zauberspruch", "Zauberstab", "Sarg", "Kerze",
                        "Laterne", "Schreck", "Buh", "Reißzähne", "Umhang", "Maske", "Vogelscheuche", "Knochen",
                        "Schatten", "Mitternacht", "Unheimlich", "Grusel", "Kürbisgesicht", "Geister", "Fluch", "Nebel"]},
    }),
]
