/*
 * Configuration du loading screen.
 * Modifie uniquement ce fichier pour personnaliser l'écran.
 */
var CONFIG = {
  // Durée de chaque monde avant la bascule (ms)
  slayerDuration: 11000,
  demonDuration: 9000,

  // Personnages : PNG détourés (fond transparent), placés dans le dossier images/
  // Un seul à la fois, un différent à chaque retour dans le monde.
  // color / effect : Souffle du personnage (couleur de la barre et du contour lumineux)
  // height : taille à l'écran en fraction de la hauteur (0.8 = 80 %)
  // x : position horizontale (0 = gauche, 1 = droite), lift : décollage du sol (personnage en lévitation)
  characters: {
    slayer: [
      { src: "images/muichiro.png", color: "#9fe3dc", effect: "mist", height: 0.82 },
      { src: "images/rengoku.png", color: "#ff6a1f", effect: "flame", height: 0.84 },
      { src: "images/mitsuri.png", color: "#ff7eb8", effect: "love", height: 0.8 }
    ],
    demon: [
      { src: "images/akaza.png", height: 0.78 },
      { src: "images/douma.png", height: 0.84 },
      { src: "images/rui.png", height: 0.6, x: 0.26, lift: 0.1 }
    ]
  },

  // Musique par monde (fondu enchaîné à chaque bascule). Laisse "" pour aucune.
  // Avec une seule musique, elle joue en continu sur les deux mondes.
  // Le volume respecte le réglage du joueur dans GMod.
  music: {
    slayer: "music/infinity_train.mp3",
    demon: ""
  },
  musicVolume: 0.45,

  // Couleur de la lame dans le monde des démons
  demonColor: "#d1102e",

  // Couleurs des Souffles, une par passage dans le monde des Pourfendeurs
  // effect : flame (braises) | mist (brume dense) | love (pétales roses) | none (lucioles)
  breathingStyles: [
    { color: "#3fa9f5", effect: "water" },
    { color: "#ff6a1f", effect: "flame" },
    { color: "#ffd23f", effect: "thunder" },
    { color: "#9fe3dc", effect: "mist" },
    { color: "#b57cff", effect: "none" },
    { color: "#ff3b2a", effect: "sun" }
  ]
};

/*
 * Interface HOKAI (logo, infos serveur, textes de chargement).
 */
var HUD_CONFIG = {
  discord: "discord.gg/hokaids",
  cardDuration: 9000,      // durée de chaque carte d'info (ms)
  messageDuration: 7000,   // durée de chaque message d'ambiance (ms)

  // Nom et kanji affichés selon l'effet du souffle (effect dans characters / breathingStyles)
  souffles: {
    water:   { nom: "Souffle de l'Eau",     kanji: "水" },
    flame:   { nom: "Souffle de la Flamme", kanji: "炎" },
    thunder: { nom: "Souffle de la Foudre", kanji: "雷" },
    mist:    { nom: "Souffle de la Brume",  kanji: "霞" },
    love:    { nom: "Souffle de l'Amour",   kanji: "恋" },
    sun:     { nom: "Souffle du Soleil",    kanji: "日" },
    none:    { nom: "Souffle de la Lune",   kanji: "月" },
    demon:   { nom: "Lune démoniaque",      kanji: "鬼" }
  },

  messagesPourfendeurs: [
    "Prépare ton sabre, pourfendeur.",
    "Une nouvelle mission t'attend.",
    "Maîtrise ton souffle.",
    "Ton entraînement commence maintenant.",
    "Chaque respiration forge ta lame.",
    "Les lanternes s'allument. Le village retient son souffle."
  ],
  messagesDemons: [
    "Les démons rôdent dans l'ombre.",
    "La nuit appartient aux démons.",
    "Ne baisse jamais ta garde.",
    "Sous la lune rouge, rien ne dort."
  ],

  // Cartes d'info. [F2] devient une touche, /commande est mise en valeur.
  cards: [
    { titre: "Bienvenue sur HOKAI", texte: "Un serveur roleplay inspiré de Demon Slayer. Pourfendeur ou démon : forge ta propre légende." },
    { titre: "Ton style de combat", texte: "Ouvre ton arbre de compétences avec [F4] ou /skills, et développe ton souffle." },
    { titre: "Missions", texte: "Tape /missions pour voir les missions disponibles." },
    { titre: "Combats classés", texte: "Tape /ranked pour lancer un combat classé et grimper au classement." },
    { titre: "Boutique", texte: "[F2] ouvre la boutique. Les cristaux soutiennent le serveur." },
    { titre: "Besoin d'aide ?", texte: "[F6] ou /ticket pour contacter le staff." },
    { titre: "Le règlement", texte: "Respecte le roleplay et les autres joueurs. Le règlement complet est sur le Discord." },
    { titre: "Rejoins la communauté", texte: "Annonces, events et entraide sur discord.gg/hokaids" }
  ]
};
