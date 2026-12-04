// ==========================================
// QUESTIONS COMMUNES AU GRAND JEU (jeu.html) ET AU QUIZZ TEXTE (quizz.html)
// ==========================================
// ==========================================
// CARNETS DISPONIBLES DANS LE QUIZZ
// Ajouter une ligne par nouvelle sortie (id utilisé dans les questions ci-dessous).
// ==========================================
const QUIZ_SORTIES = [
    { id: 'chamrousse', label: 'Chamrousse', page: 'chamrousse.html' },
    { id: 'fds', label: 'Fête de la Science', page: 'fete-de-la-science.html' },
    { id: 'mastergrid', label: 'MasterGrid', page: 'mastergrid.html' },
    { id: 'conclusion', label: 'Le bilan', page: 'conclusion.html' },
];

// ==========================================
// BASE DE QUESTIONS (Facilement extensible)
// correctAnswer = position de la bonne réponse dans "options" (0 = la première).
// Les réponses sont mélangées automatiquement à l'affichage.
// ==========================================
const QUIZ_QUESTIONS = [
    {
        sortie: 'chamrousse',
        category: "Économie de l'environnement",
        question: "Quel est le coût annuel estimé de la facture énergétique de Chamrousse pour 2026 ?",
        options: ["280 000 €", "500 000 €", "1 000 000 €", "2 500 000 €"],
        correctAnswer: 2,
        explanation: "L'inflation énergétique frappe durement le modèle économique de la station, passant de 280 000€ en 2023 à 1 million d'euros prévus pour 2026."
    },
    {
        sortie: 'chamrousse',
        category: "Stratégie de diversification",
        question: "Quel pourcentage du chiffre d'affaires de Chamrousse est actuellement généré par la seule saison hivernale ?",
        options: ["55 %", "75 %", "85 %", "97 %"],
        correctAnswer: 3,
        explanation: "La station souffre d'une hyper-dépendance à l'hiver (97% du CA). L'été ne représente pour l'instant que 3%, d'où l'urgence de la stratégie de diversification 4 saisons."
    },
    {
        sortie: 'chamrousse',
        category: "Aménagement du territoire",
        question: "Quel type de massif géologique caractérise Belledonne et Chamrousse ?",
        options: ["Massif Calcaire", "Massif Cristallin", "Massif Volcanique", "Massif Sablonneux"],
        correctAnswer: 1,
        explanation: "Contrairement au Vercors qui est calcaire, Belledonne est un massif cristallin, soulevé par des forces tectoniques colossales."
    },
    {
        sortie: 'chamrousse',
        category: "Économie de l'environnement",
        question: "Quelle solution de biocarburant est expérimentée par la station pour ses dameuses ?",
        options: ["Le bioéthanol (E85)", "L'hydrogène vert", "Le HVO (huile végétale hydrotraitée)", "Le gaz naturel comprimé"],
        correctAnswer: 2,
        explanation: "Le HVO, issu d'huiles de friture, réduit drastiquement les émissions, bien qu'il représente un surcoût important par rapport au gasoil classique."
    },
    {
        sortie: 'chamrousse',
        category: "Démarche RSE",
        question: "Quel label écologique la station a-t-elle obtenu pour valoriser sa politique de protection des biens communs ?",
        options: ["Pavillon Bleu", "Flocon Vert", "Station Verte", "B Corp"],
        correctAnswer: 1,
        explanation: "Le label 'Flocon Vert' vient récompenser les actions concrètes de la station, comme la protection de sa tourbière millénaire et la régulation des bivouacs."
    },
    {
        sortie: 'chamrousse',
        category: "Atelier créatif",
        question: "Dans notre projet de covoiturage pour Chamrousse, que signifie « VIP » ?",
        options: ["Voyage Individuel Privilégié", "Véhicule Intelligemment Propre", "Village Inter-Pistes", "Voiture Interdite en Piste"],
        correctAnswer: 1,
        explanation: "Le Pass VIP (Véhicule Intelligemment Propre) met en relation les skieurs qui montent le même jour pour partager le trajet, avec réductions, parking VIP et points à la clé."
    },
    {
        sortie: 'fds',
        category: "Fête de la Science 2026",
        question: "Quel était le thème national de la Fête de la science 2026 ?",
        options: ["Énergies d'avenir", "Saveurs savantes", "Océan de savoirs", "Intelligence et société"],
        correctAnswer: 1,
        explanation: "« Saveurs savantes » invitait à explorer les liens entre sciences, cuisine, goût et alimentation, du 2 au 12 octobre 2026."
    },
    {
        sortie: 'fds',
        category: "Comportement du consommateur",
        question: "99 % de la population connaît le message « 5 fruits et légumes par jour ». Quelle part l'applique réellement, selon les intervenants ?",
        options: ["13 %", "35 %", "52 %", "78 %"],
        correctAnswer: 0,
        explanation: "Seulement 13 % : un exemple frappant de l'écart entre ce que l'on sait et ce que l'on fait."
    },
    {
        sortie: 'fds',
        category: "Alimentation de demain",
        question: "Quelle quantité d'insectes ingérons-nous involontairement chaque année, selon les intervenants ?",
        options: ["Environ 10 g", "Environ 100 g", "Environ 1 kg", "Environ 5 kg"],
        correctAnswer: 2,
        explanation: "Environ un kilo par an, dans la farine, dans le vin ou même en dormant. Perturbant, mais finalement assez logique !"
    },
    {
        sortie: 'fds',
        category: "Santé & réseaux sociaux",
        question: "Qu'est-ce que l'orthorexie, évoquée lors de la table ronde ?",
        options: ["Une allergie aux protéines d'insectes", "L'obsession de manger « sain »", "Un régime sans glucides", "La peur de goûter un aliment nouveau"],
        correctAnswer: 1,
        explanation: "L'orthorexie est l'obsession de manger « sain ». Les intervenants ont alerté sur ce risque chez les jeunes, renforcé par les influenceurs « healthy »."
    },
    {
        sortie: 'fds',
        category: "Parvis des sciences",
        question: "Où se tenait le Parvis des sciences 2026 à Grenoble ?",
        options: ["À La Casemate", "À la Maison Minatec, sur le campus GIANT", "Au Muséum de Grenoble", "Sur le campus de Saint-Martin-d'Hères"],
        correctAnswer: 1,
        explanation: "Le Parvis des sciences se tient à la Maison Minatec, au cœur du campus d'innovation GIANT. La table ronde, elle, avait lieu à La Casemate."
    },
    {
        sortie: 'fds',
        category: "Parvis des sciences",
        question: "Selon le stand du G2Elab, combien d'électricité la France a-t-elle produite en 2024 ?",
        options: ["48 TWh", "548 TWh", "1 200 TWh", "5 480 TWh"],
        correctAnswer: 1,
        explanation: "548 TWh produits en 2024, pour 410 TWh consommés en France, d'après le panneau du laboratoire de génie électrique de Grenoble."
    },
    {
        sortie: 'mastergrid',
        category: "Histoire industrielle",
        question: "De quelle entreprise historique grenobloise MasterGrid a-t-elle repris l'activité haute tension ?",
        options: ["Neyrpic", "Merlin Gerin", "Bouchayer-Viallet", "Allibert"],
        correctAnswer: 1,
        explanation: "MasterGrid est née en 2019 du rachat des actifs haute tension de la marque Merlin Gerin, fondée en 1920, passés entre-temps par Schneider Electric, VA Tech et Siemens."
    },
    {
        sortie: 'mastergrid',
        category: "Modèle économique",
        question: "Quelle part du chiffre d'affaires de MasterGrid provient de la maintenance, selon la présentation ?",
        options: ["10 %", "35 %", "60 %", "90 %"],
        correctAnswer: 2,
        explanation: "60 % : entretenir, rénover et moderniser les postes existants assure à l'entreprise un revenu récurrent."
    },
    {
        sortie: 'mastergrid',
        category: "RSE & finance durable",
        question: "Sur quels indicateurs repose le prêt à impact positif obtenu par MasterGrid ?",
        options: ["Chiffre d'affaires, export et marge", "Décarbonation, réduction des déchets et offres en alternance", "Nombre de brevets et de clients", "Cours de bourse et dividendes"],
        correctAnswer: 1,
        explanation: "Le taux du prêt dépend de trois indicateurs : la décarbonation, la réduction des déchets industriels banals et les offres d'emploi en alternance."
    },
    {
        sortie: 'mastergrid',
        category: "Transition énergétique",
        question: "Le SF6, gaz isolant des postes blindés, est environ combien de fois plus réchauffant que le CO2 ?",
        options: ["24 fois", "240 fois", "2 400 fois", "24 000 fois"],
        correctAnswer: 3,
        explanation: "Environ 24 000 fois, et il persiste plus de 3 000 ans dans l'atmosphère : c'est le gaz à effet de serre le plus puissant connu."
    },
    {
        sortie: 'mastergrid',
        category: "Sécurité",
        question: "Combien de jours sans accident affichait le tableau de sécurité le jour de notre visite ?",
        options: ["15 jours", "150 jours", "512 jours", "1 000 jours"],
        correctAnswer: 1,
        explanation: "150 jours, pour un record de 512 jours. Le compteur rappelle que « la sécurité est l'affaire de tous »."
    },
    {
        sortie: 'mastergrid',
        category: "Management visuel",
        question: "Dans l'atelier, que signale un smiley vert sur le grand tableau de suivi ?",
        options: ["Un salarié de bonne humeur", "Une étape de fabrication tenue", "Un client satisfait", "Une machine à l'arrêt"],
        correctAnswer: 1,
        explanation: "Chaque équipement est suivi étape par étape, du montage aux essais puis à l'expédition : un smiley vert signale une étape tenue. C'est du management visuel."
    },
    {
        sortie: 'conclusion',
        category: "Bilan du cours",
        question: "Selon le principe de la transition juste et équitable, à quelle condition une transition a-t-elle du sens ?",
        options: ["Si elle est la plus rapide possible", "Si elle ne laisse personne de côté", "Si elle est financée uniquement par l'État", "Si elle ne concerne que l'industrie"],
        correctAnswer: 1,
        explanation: "Une transition n'a de sens que si elle ne laisse personne de côté : il faut toujours se demander qui en paie le prix."
    },
    {
        sortie: 'conclusion',
        category: "Approche systémique",
        question: "Que propose l'approche systémique étudiée en cours ?",
        options: ["Traiter chaque problème séparément", "Regarder les relations entre les éléments plutôt que chaque élément isolé", "Privilégier les solutions technologiques", "Laisser les experts décider seuls"],
        correctAnswer: 1,
        explanation: "Climat, biodiversité et ressources sont liés : l'approche systémique s'intéresse aux relations entre les éléments d'un système."
    },
    {
        sortie: 'conclusion',
        category: "Bilan des sorties",
        question: "Quel point commun avons-nous retrouvé à Chamrousse et chez MasterGrid ?",
        options: ["Des subventions publiques importantes", "Des choix concrets pour réduire leur impact, avec des compromis", "Une activité uniquement saisonnière", "L'abandon de toute activité industrielle"],
        correctAnswer: 1,
        explanation: "Carburant d'huiles de friture plus cher à Chamrousse, lutte contre les fuites de SF6 chez MasterGrid : dans les deux cas, des choix concrets, avec leurs compromis."
    },
    {
        sortie: 'conclusion',
        category: "Ressources du cours",
        question: "Selon le cours, comment faut-il penser la pollution plastique ?",
        options: ["Uniquement comme un déchet", "Sur l'ensemble de son cycle de vie, de l'extraction aux microplastiques", "Comme un problème réglé par le recyclage", "Comme un enjeu uniquement marin"],
        correctAnswer: 1,
        explanation: "Le plastique doit être pensé sur tout son cycle de vie, de l'extraction du pétrole à sa dégradation en microplastiques invisibles."
    },
    // ---------- Questions avec photo ----------
    {
        sortie: 'chamrousse',
        category: "Notre atelier",
        photo: 'assets/images/IMG_1024.webp',
        photoAlt: "Notre affiche du Pass VIP",
        question: "Sur notre affiche, que signifie « VIP » ?",
        options: ["Véhicule Intelligemment Propre", "Voyageur Invité Prioritaire", "Voiture Individuelle Partagée", "Very Important Person"],
        correctAnswer: 0,
        explanation: "Le Pass VIP, pour « Véhicule Intelligemment Propre », est notre application de covoiturage dédiée à Chamrousse."
    },
    {
        sortie: 'fds',
        category: "Parvis des sciences",
        photo: 'assets/images/fds/electrostatique-1.webp',
        photoAlt: "Des cheveux dressés au contact d'un générateur électrostatique",
        question: "Pourquoi les cheveux se dressent-ils au contact du générateur électrostatique ?",
        options: ["Chargés de la même électricité, ils se repoussent", "La chaleur du générateur les dilate", "La machine souffle un courant d'air", "Ils sont attirés par un aimant"],
        correctAnswer: 0,
        explanation: "Chaque cheveu reçoit une charge de même signe : ils se repoussent, comme lors de la petite décharge ressentie en touchant une poignée de porte."
    },
    {
        sortie: 'fds',
        category: "Parvis des sciences",
        photo: 'assets/images/fds/stmicro-wafers.webp',
        photoAlt: "Des plaquettes de silicium sur le stand de STMicroelectronics",
        question: "Sur le stand de STMicroelectronics, ces plaquettes de silicium racontent le passage…",
        options: ["du sable à la puce électronique", "du pétrole au plastique", "du cuivre au câble électrique", "de l'argile à la céramique"],
        correctAnswer: 0,
        explanation: "Le silicium est extrait du sable, purifié puis découpé en plaquettes sur lesquelles sont gravées des centaines de puces."
    },
    {
        sortie: 'mastergrid',
        category: "SF6",
        photo: 'assets/images/mastergrid/bouteille-sf6.webp',
        photoAlt: "Une bouteille de gaz étiquetée UN 1080",
        question: "Cette bouteille porte le code de transport UN 1080. Quel gaz contient-elle ?",
        options: ["Du SF6 (hexafluorure de soufre)", "Du CO2", "De l'hydrogène", "De l'azote"],
        correctAnswer: 0,
        explanation: "Le SF6 est un excellent isolant électrique, mais aussi le gaz à effet de serre le plus puissant connu : environ 24 000 fois plus réchauffant que le CO2."
    },
    {
        sortie: 'mastergrid',
        category: "Sécurité",
        photo: 'assets/images/mastergrid/tableau-securite.webp',
        photoAlt: "Le tableau de sécurité à l'entrée de l'atelier",
        question: "Combien de jours sans accident affichait ce tableau le jour de notre visite ?",
        options: ["50 jours", "150 jours", "365 jours", "512 jours"],
        correctAnswer: 1,
        explanation: "150 jours sans accident, pour un record de 512 jours : chez MasterGrid, la sécurité se compte chaque jour, sous les yeux de tous."
    },
];
// ==========================================
