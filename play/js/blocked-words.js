// Words a player's own word search may not have (own-words.js): strong insults and slurs in Spanish, English and
// German, as they go on the board (core.normalize: capitals, no accents, Ä as AE, ß as SS). A word or any part of
// it that is exactly one of these is left out; words that merely contain one are not, so «Scunthorpe» is fine.
// Words with an innocent meaning too (cock, pussy, concha, paja…) are not here.
export const BLOCKED = new Set([
  // Spanish
  "PUTA", "PUTAS", "PUTO", "PUTOS", "PUTITA", "HIJOPUTA", "HIJOPUTAS", "MIERDA", "MIERDAS", "COÑO", "CABRON", "CABRONA",
  "CABRONES", "GILIPOLLAS", "MARICON", "MARICONES", "MARICA", "ZORRA", "ZORRAS", "PENDEJO", "PENDEJA", "PENDEJOS",
  "JODER", "JODIDO", "JODIDA", "CULERO", "CULERA", "CHINGAR", "CHINGADA", "CHINGADO", "POLLA", "POLLAS", "VERGA",
  "FOLLAR", "MAMON", "MAMONA", "SUBNORMAL", "RETRASADO", "RETRASADA", "NEGRATA", "SUDACA", "SUDACAS", "MALPARIDO",
  "MALPARIDA", "CORNUDO", "TORTILLERA", "BOLLERA", "PUTERO", "PUTON",
  // English
  "FUCK", "FUCKS", "FUCKER", "FUCKERS", "FUCKING", "FUCKED", "MOTHERFUCKER", "SHIT", "SHITS", "SHITTY", "BULLSHIT",
  "BITCH", "BITCHES", "CUNT", "CUNTS", "ASSHOLE", "ASSHOLES", "WHORE", "WHORES", "SLUT", "SLUTS", "NIGGER", "NIGGERS",
  "NIGGA", "NIGGAS", "FAGGOT", "FAGGOTS", "FAG", "FAGS", "RETARD", "RETARDS", "DICKHEAD", "WANKER", "TWAT", "KIKE",
  "SPIC", "CHINK", "TRANNY", "RAPIST", "PORN",
  // German
  "SCHEISSE", "ARSCHLOCH", "ARSCHLOECHER", "FICKEN", "FICK", "FICKER", "FOTZE", "FOTZEN", "HURE", "HUREN",
  "HURENSOHN", "WICHSER", "SCHLAMPE", "NUTTE", "NUTTEN", "MISSGEBURT", "MISTGEBURT", "SCHWUCHTEL", "SPAST", "SPASTI",
  "MONGO", "NEGER", "KANAKE", "KANAKEN", "PISSER",
]);
