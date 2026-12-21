import { CefrLevel, CorrectionMode, Scenario, Tutor } from "../types";

export const TUTORS: Tutor[] = [
  {
    id: "claire",
    name: "Claire",
    city: "Londres",
    accentLabel: "Accent britannique",
    specialty: "Débutants & prononciation",
    bio: "Chaleureuse et patiente, parfaite pour apprendre les bases pas à pas, épeler les mots difficiles et prendre confiance.",
    voiceName: "Zephyr",
    sampleGreeting: "Hello! Lovely to see you — how has your week been so far?",
    imageUrl: "/src/assets/images/tutor_claire_1797883326340.jpg",
    speakingImageUrl: "/src/assets/images/tutor_claire_speaking_1797885910717.jpg",
    blinkImageUrl: "/src/assets/images/tutor_claire_blink_1797885910860.jpg",
    imageClassName: "object-[56%_22%] scale-[1.24] origin-[56%_28%]",
    accentColor: "#38BDF8",
  },
  {
    id: "marcus",
    name: "Marcus",
    city: "New York",
    accentLabel: "Accent américain",
    specialty: "Entretiens & anglais pro",
    bio: "Direct, encourageant et précis. Idéal pour préparer un entretien, pitcher un projet ou affiner vos expressions professionnelles.",
    voiceName: "Puck",
    sampleGreeting: "Hey there! Good to hop on a call. What are we working on today?",
    imageUrl: "/src/assets/images/tutor_marcus_1797883326835.jpg",
    speakingImageUrl: "/src/assets/images/tutor_marcus_speaking_1797885910574.jpg",
    blinkImageUrl: "/src/assets/images/tutor_marcus_blink_1797885911292.jpg",
    imageClassName: "object-[50%_23%] scale-[1.68] origin-[50%_27%]",
    accentColor: "#60A5FA",
  },
  {
    id: "sofia",
    name: "Sofia",
    city: "San Francisco",
    accentLabel: "Accent américain",
    specialty: "Voyages, culture & fluidité",
    bio: "Spontanée et curieuse, elle transforme chaque sujet du quotidien en échange vivant pour parler comme un natif.",
    voiceName: "Kore",
    sampleGreeting: "Hi! So nice to finally chat face to face. Tell me something fun about your day!",
    imageUrl: "/src/assets/images/tutor_sofia_1797883326294.jpg",
    speakingImageUrl: "/src/assets/images/tutor_sofia_speaking_1797885912056.jpg",
    blinkImageUrl: "/src/assets/images/tutor_sofia_blink_1797885913247.jpg",
    // Slight crop toward upper-left removes the tiny bottom-right artifact on the speaking frame
    imageClassName: "object-[46%_23%] scale-[1.24] origin-[46%_25%]",
    accentColor: "#2DD4BF",
  },
];

export const SCENARIOS: Scenario[] = [
  {
    id: "level_1_intro",
    levelNumber: 1,
    cefrTag: "A1.1",
    isGuidedTopic: true,
    title: "Apprendre à se présenter",
    shortLabel: "Niv. 1 · Se présenter",
    description:
      "Votre tuteur vous enseigne une par une les formules essentielles : dire bonjour, votre prénom, votre pays, votre métier et demander « Et vous ? ».",
    objective: "Tenir une première présentation complète de 30 secondes sans bloquer.",
    recommendedLevel: "Débutant absolu",
    recommendedCefr: "A1-A2",
    formulas: [
      {
        id: "l1_hello",
        en: "Hi! Nice to meet you.",
        fr: "Salut ! Enchanté(e).",
        phoneticFr: "Haï ! Naïss tou miit you.",
        example: "Hi Claire! Nice to meet you.",
      },
      {
        id: "l1_name",
        en: "My name is… / I'm…",
        fr: "Je m'appelle…",
        phoneticFr: "Maï neïm iz… / Aïm…",
        example: "My name is Amin, or you can call me Am.",
      },
      {
        id: "l1_from",
        en: "I'm from France. I live in…",
        fr: "Je viens de France. J'habite à…",
        phoneticFr: "Aïm from Franss. Aï liv inn…",
        example: "I'm from France. I live in Lyon.",
      },
      {
        id: "l1_work",
        en: "I work as a… / I'm a student.",
        fr: "Je travaille comme… / Je suis étudiant(e).",
        phoneticFr: "Aï weurk az e… / Aïm e stiou-dent.",
        example: "I work as a developer.",
      },
      {
        id: "l1_you",
        en: "What about you?",
        fr: "Et vous ? / Et toi ?",
        phoneticFr: "Wot e-baout you ?",
        example: "I'm from Paris. What about you?",
      },
    ],
    starterPhrases: [
      { en: "Hi! My name is… Nice to meet you.", fr: "Salut ! Je m'appelle… Enchanté." },
      { en: "How do you spell that?", fr: "Comment ça s'épelle ?" },
      { en: "Can we practice slowly?", fr: "Pouvons-nous pratiquer lentement ?" },
    ],
  },
  {
    id: "level_2_polite",
    levelNumber: 2,
    cefrTag: "A1.2",
    isGuidedTopic: true,
    title: "Comprendre, épeler & politesse",
    shortLabel: "Niv. 2 · Réflexes",
    description:
      "Apprenez les phrases magiques pour ne jamais rester bloqué : faire répéter, demander un mot ou épeler votre nom en anglais.",
    objective: "Savoir demander de l'aide naturellement en anglais pendant n'importe quelle discussion.",
    recommendedLevel: "Débutant",
    recommendedCefr: "A1-A2",
    formulas: [
      {
        id: "l2_slow",
        en: "Could you speak a bit slower, please?",
        fr: "Pouvez-vous parler un peu plus lentement ?",
        phoneticFr: "Koud you spiik e bit slo-eur, pliiz ?",
      },
      {
        id: "l2_repeat",
        en: "Sorry, I didn't catch that.",
        fr: "Désolé, je n'ai pas bien saisi.",
        phoneticFr: "So-ri, aï di-dent katch zatt.",
      },
      {
        id: "l2_how_say",
        en: "How do you say… in English?",
        fr: "Comment dit-on… en anglais ?",
        phoneticFr: "Haou dou you séï… inn in-glich ?",
      },
      {
        id: "l2_spell",
        en: "How do you spell that word?",
        fr: "Comment épelez-vous ce mot ?",
        phoneticFr: "Haou dou you spel zatt weurd ?",
      },
      {
        id: "l2_mean",
        en: "What does that mean?",
        fr: "Qu'est-ce que ça veut dire ?",
        phoneticFr: "Wot deuz zatt miin ?",
      },
    ],
    starterPhrases: [
      { en: "How do you say 'boulangerie' in English?", fr: "Comment dit-on 'boulangerie' en anglais ?" },
      { en: "Could you spell that for me?", fr: "Pouvez-vous m'épeler ce mot ?" },
      { en: "Sorry, could you repeat?", fr: "Pardon, pouvez-vous répéter ?" },
    ],
  },
  {
    id: "level_3_daily",
    levelNumber: 3,
    cefrTag: "A1.3",
    isGuidedTopic: true,
    title: "Parler de sa journée & ses goûts",
    shortLabel: "Niv. 3 · Quotidien",
    description:
      "Décrivez votre routine du matin, vos loisirs, ce que vous aimez manger ou regarder le soir avec des phrases simples et naturelles.",
    objective: "Raconter une journée type et échanger sur ses passions.",
    recommendedLevel: "Débutant +",
    recommendedCefr: "A1-A2",
    formulas: [
      {
        id: "l3_usually",
        en: "In the morning, I usually…",
        fr: "Le matin, d'habitude je…",
        phoneticFr: "Inn ze mor-ning, aï you-jou-e-li…",
      },
      {
        id: "l3_like",
        en: "I really like / I enjoy…",
        fr: "J'aime vraiment / j'apprécie…",
        phoneticFr: "Aï ri-li laïk / aï inn-djoï…",
      },
      {
        id: "l3_not_fan",
        en: "I'm not a big fan of…",
        fr: "Je ne suis pas très fan de…",
        phoneticFr: "Aïm not e big fan ov…",
      },
      {
        id: "l3_free_time",
        en: "In my free time, I like to…",
        fr: "Pendant mon temps libre, j'aime…",
        phoneticFr: "Inn maï frii taïm, aï laïk tou…",
      },
    ],
    starterPhrases: [
      { en: "I usually wake up at 7 a.m.", fr: "Je me réveille d'habitude à 7h." },
      { en: "I really enjoy cooking.", fr: "J'aime beaucoup cuisiner." },
      { en: "What do you do in your free time?", fr: "Que faites-vous pendant votre temps libre ?" },
    ],
  },
  {
    id: "level_4_cafe",
    levelNumber: 4,
    cefrTag: "A2.1",
    isGuidedTopic: true,
    title: "Commander au café & restaurant",
    shortLabel: "Niv. 4 · Café",
    description:
      "Maîtrisez les formules polies pour commander à boire, choisir un plat, préciser à emporter et payer l'addition.",
    objective: "Passer une commande complète poliment à Londres ou New York.",
    recommendedLevel: "Élémentaire",
    recommendedCefr: "A1-A2",
    formulas: [
      {
        id: "l4_order",
        en: "Could I have a…, please?",
        fr: "Pourrais-je avoir un(e)…, s'il vous plaît ?",
        phoneticFr: "Koud aï hav e…, pliiz ?",
      },
      {
        id: "l4_togo",
        en: "For here or to go?",
        fr: "Sur place ou à emporter ?",
        phoneticFr: "For hiir or tou go ?",
      },
      {
        id: "l4_recommend",
        en: "What do you recommend?",
        fr: "Que recommandez-vous ?",
        phoneticFr: "Wot dou you ré-ko-mend ?",
      },
      {
        id: "l4_bill",
        en: "Could I get the bill, please?",
        fr: "Puis-je avoir l'addition, s'il vous plaît ?",
        phoneticFr: "Koud aï guett ze bil, pliiz ?",
      },
    ],
    starterPhrases: [
      { en: "Hi, could I get an oat latte to go?", fr: "Bonjour, un latte avoine à emporter ?" },
      { en: "Can I pay by card?", fr: "Puis-je payer par carte ?" },
      { en: "That'll be all, thank you.", fr: "Ce sera tout, merci." },
    ],
  },
  {
    id: "level_5_travel",
    levelNumber: 5,
    cefrTag: "A2.2",
    isGuidedTopic: true,
    title: "Aéroport, hôtel & s'orienter",
    shortLabel: "Niv. 5 · Voyage",
    description:
      "Gérez l'enregistrement, trouvez votre porte d'embarquement, demandez votre chemin et réglez un petit imprévu en voyage.",
    objective: "Voyager en autonomie en pays anglophone.",
    recommendedLevel: "Élémentaire +",
    recommendedCefr: "B1-B2",
    formulas: [
      {
        id: "l5_res",
        en: "I have a reservation under…",
        fr: "J'ai une réservation au nom de…",
        phoneticFr: "Aï hav e ré-zeur-véï-cheun eun-deur…",
      },
      {
        id: "l5_where",
        en: "Excuse me, how do I get to…?",
        fr: "Excusez-moi, comment aller à… ?",
        phoneticFr: "Ek-skiouz mi, haou dou aï guett tou… ?",
      },
      {
        id: "l5_gate",
        en: "Which gate does my flight leave from?",
        fr: "De quelle porte part mon vol ?",
        phoneticFr: "Witch guéït deuz maï flaït liiv from ?",
      },
      {
        id: "l5_included",
        en: "Is breakfast included?",
        fr: "Le petit-déjeuner est-il inclus ?",
        phoneticFr: "Iz brek-feust inn-klou-did ?",
      },
    ],
    starterPhrases: [
      { en: "I have a reservation under my name.", fr: "J'ai une réservation à mon nom." },
      { en: "Is it within walking distance?", fr: "Est-ce accessible à pied ?" },
      { en: "Where can I pick up my luggage?", fr: "Où puis-je récupérer mes bagages ?" },
    ],
  },
  {
    id: "level_6_past",
    levelNumber: 6,
    cefrTag: "B1.1",
    isGuidedTopic: true,
    title: "Raconter son week-end au passé",
    shortLabel: "Niv. 6 · Passé",
    description:
      "Passez au niveau intermédiaire : utilisez les verbes au passé, enchaînez vos idées et réagissez avec enthousiasme.",
    objective: "Raconter un souvenir ou un week-end de manière fluide.",
    recommendedLevel: "Intermédiaire",
    recommendedCefr: "B1-B2",
    formulas: [
      {
        id: "l6_went",
        en: "Last weekend, I went to…",
        fr: "Le week-end dernier, je suis allé(e) à…",
        phoneticFr: "Last wiik-end, aï went tou…",
      },
      {
        id: "l6_had_fun",
        en: "I had a great time!",
        fr: "J'ai passé un super moment !",
        phoneticFr: "Aï had e gréït taïm !",
      },
      {
        id: "l6_then",
        en: "First…, then…, and finally…",
        fr: "D'abord…, ensuite…, et enfin…",
        phoneticFr: "Feurst…, zenn…, and faï-ne-li…",
      },
      {
        id: "l6_best",
        en: "The best part was…",
        fr: "Le meilleur moment a été…",
        phoneticFr: "Ze best part woz…",
      },
    ],
    starterPhrases: [
      { en: "Last weekend I met up with friends.", fr: "Le week-end dernier j'ai retrouvé des amis." },
      { en: "It turned out way better than expected.", fr: "C'était encore mieux que prévu." },
    ],
  },
  {
    id: "level_7_interview",
    levelNumber: 7,
    cefrTag: "B1.2",
    isGuidedTopic: true,
    title: "Entretien d'embauche & projets",
    shortLabel: "Niv. 7 · Travail",
    description:
      "Présentez votre parcours, vos points forts, votre motivation et parlez de vos objectifs professionnels avec aisance.",
    objective: "Réussir la présentation et les questions clés d'un entretien en anglais.",
    recommendedLevel: "Intermédiaire +",
    recommendedCefr: "B1-B2",
    formulas: [
      {
        id: "l7_exp",
        en: "Over the past few years, I've worked on…",
        fr: "Ces dernières années, j'ai travaillé sur…",
        phoneticFr: "O-veur ze past fiou yiirz, aïv weurkt on…",
      },
      {
        id: "l7_strength",
        en: "One of my biggest strengths is…",
        fr: "L'une de mes plus grandes forces est…",
        phoneticFr: "Wone ov maï bi-guist strengz iz…",
      },
      {
        id: "l7_excites",
        en: "What excites me most about this role is…",
        fr: "Ce qui m'enthousiasme le plus dans ce poste est…",
        phoneticFr: "Wot ek-saïts mi most e-baout zis rol iz…",
      },
    ],
    starterPhrases: [
      { en: "Let me walk you through my background.", fr: "Laissez-moi vous présenter mon parcours." },
      { en: "Could you tell me more about the team?", fr: "Pouvez-vous m'en dire plus sur l'équipe ?" },
    ],
  },
  {
    id: "level_8_debate",
    levelNumber: 8,
    cefrTag: "B2",
    isGuidedTopic: true,
    title: "Donner son avis & nuancer",
    shortLabel: "Niv. 8 · Débat",
    description:
      "Exprimez un désaccord poli, structurez votre pensée et utilisez des expressions idiomatiques naturelles.",
    objective: "Défendre un point de vue avec nuance et spontanéité.",
    recommendedLevel: "Avancé",
    recommendedCefr: "C1",
    formulas: [
      {
        id: "l8_point",
        en: "I see your point, however…",
        fr: "Je vois votre point de vue, cependant…",
        phoneticFr: "Aï sii your poïnt, haou-é-veur…",
      },
      {
        id: "l8_depends",
        en: "It really depends on the context.",
        fr: "Cela dépend vraiment du contexte.",
        phoneticFr: "Itt ri-li di-pendz on ze kon-tekst.",
      },
      {
        id: "l8_fair",
        en: "That's a fair point, I hadn't thought of that.",
        fr: "C'est un bon point, je n'y avais pas pensé.",
        phoneticFr: "Zats e fèr poïnt, aï ha-dent zot ov zatt.",
      },
    ],
    starterPhrases: [
      { en: "To be honest, I have mixed feelings about it.", fr: "Pour être honnête, j'ai un avis partagé." },
      { en: "On the one hand… on the other hand…", fr: "D'un côté… d'un autre côté…" },
    ],
  },
  {
    id: "free_talk",
    title: "Conversation libre",
    shortLabel: "Libre",
    description: "Un appel détendu sur le sujet de votre choix, avec aide en français dès que vous bloquez.",
    recommendedLevel: "Tous niveaux",
    recommendedCefr: "B1-B2",
    formulas: [],
    starterPhrases: [
      { en: "My day has been pretty busy so far.", fr: "Ma journée a été plutôt chargée jusqu'ici." },
      { en: "How do you say that naturally in English?", fr: "Comment dit-on ça naturellement en anglais ?" },
    ],
  },
  {
    id: "show_and_tell",
    title: "Montrer un objet à la caméra",
    shortLabel: "Caméra",
    description: "Levez un objet devant votre webcam : votre tuteur l'observe en direct, vous le nomme et l'épelle.",
    recommendedLevel: "A1 à B2",
    recommendedCefr: "A1-A2",
    usesCamera: true,
    formulas: [],
    starterPhrases: [
      { en: "Look at what I have right here.", fr: "Regardez ce que j'ai juste ici." },
      { en: "Can you spell the word for this object?", fr: "Pouvez-vous épeler le mot pour cet objet ?" },
    ],
  },
];

export const GUIDED_TOPICS = SCENARIOS.filter((s) => s.isGuidedTopic);
export const OPEN_SCENARIOS = SCENARIOS.filter((s) => !s.isGuidedTopic);

export const LEVELS: Array<{ id: CefrLevel; label: string; hint: string }> = [
  { id: "A1-A2", label: "A1–A2", hint: "Débutant · rythme posé" },
  { id: "B1-B2", label: "B1–B2", hint: "Intermédiaire · fluide" },
  { id: "C1", label: "C1", hint: "Avancé · naturel" },
];

export const CORRECTION_MODES: Array<{
  id: CorrectionMode;
  label: string;
  description: string;
}> = [
  {
    id: "gentle",
    label: "Douce",
    description: "L'agent reformule subtilement sans couper votre élan.",
  },
  {
    id: "coach",
    label: "Coach actif",
    description: "Correction en français, épellation et répétition.",
  },
  {
    id: "immersion",
    label: "Immersion",
    description: "100 % en anglais (aide FR si vous bloquez).",
  },
];

export function getTutorById(id: string): Tutor {
  return TUTORS.find((t) => t.id === id) || TUTORS[0];
}

export function getScenarioById(id: string): Scenario {
  return SCENARIOS.find((s) => s.id === id) || SCENARIOS[0];
}
