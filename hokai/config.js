/*
 * HOKAI — configuration du loading screen.
 * Tu peux modifier ce fichier sans toucher au reste.
 */
var HOKAI_CONFIG = {
  discord: "discord.gg/hokaids",

  // Durée de chaque souffle à l'écran (ms)
  breathDuration: 14000,
  // Durée d'affichage de chaque carte d'info (ms)
  cardDuration: 9000,
  // Durée de chaque message d'ambiance (ms)
  messageDuration: 7000,

  // Ambiance sonore générée en direct (aucun fichier audio, aucun droit d'auteur).
  // Le volume final = volume du jeu x ce réglage. Mets 0 pour la couper par défaut.
  audioVolume: 0.35,

  // Les souffles qui défilent. fx : lune | eau | flamme | foudre | brume | fleur | vent | demon
  breaths: [
    { fx: "lune",   nom: "Nuit de HOKAI",        jp: "月の夜",     kanji: "月", color: "#a46bff" },
    { fx: "eau",    nom: "Souffle de l'Eau",     jp: "水の呼吸",   kanji: "水", color: "#4fb3ff" },
    { fx: "flamme", nom: "Souffle de la Flamme", jp: "炎の呼吸",   kanji: "炎", color: "#ff5b3a" },
    { fx: "foudre", nom: "Souffle de la Foudre", jp: "雷の呼吸",   kanji: "雷", color: "#ffd23f" },
    { fx: "brume",  nom: "Souffle de la Brume",  jp: "霞の呼吸",   kanji: "霞", color: "#bfd0ee" },
    { fx: "fleur",  nom: "Souffle de la Fleur",  jp: "花の呼吸",   kanji: "花", color: "#ff86c2" },
    { fx: "vent",   nom: "Souffle du Vent",      jp: "風の呼吸",   kanji: "風", color: "#5fe3a1" },
    { fx: "demon",  nom: "Lune démoniaque",      jp: "鬼の月",     kanji: "鬼", color: "#ff3b4e" }
  ],

  messages: [
    "Prépare ton sabre, pourfendeur.",
    "Une nouvelle mission t'attend.",
    "Les démons rôdent dans l'ombre.",
    "Maîtrise ton souffle.",
    "Ton entraînement commence maintenant.",
    "La lune veille sur ceux qui ne dorment pas.",
    "Chaque respiration forge ta lame.",
    "Sous la lune fracturée, la nuit ne pardonne pas.",
    "Les lanternes s'allument. Le village retient son souffle.",
    "Garde ta lame tranchante et ton esprit clair."
  ],

  // Cartes d'info. Dans le texte, [F2] devient une touche de clavier.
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
