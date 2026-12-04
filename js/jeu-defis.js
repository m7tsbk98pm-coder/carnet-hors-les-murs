// ==========================================
// DÉFIS DU GRAND JEU : un mini-jeu par station (itération 2)
// Tous les faits viennent des carnets. Types d'étapes :
//   choice : une bonne réponse parmi plusieurs (ok = index de la bonne)
//   order  : remettre des étapes dans l'ordre (items donnés dans le bon ordre, mélangés à l'affichage)
//   multi  : cocher toutes les bonnes réponses (ok = liste des index justes)
//   match  : ranger chaque carte dans la bonne catégorie (une manche par sortie)
// prop = objet 3D qui apparaît sur la station quand l'étape est réussie.
// ==========================================
const JEU_DEFIS = {
    chamrousse: {
        titre: 'Quatre saisons',
        intro: "La régie vit à 97 % de l'hiver, sans subvention, et sa facture d'énergie passe de 280 000 € à un million d'euros. À vous de prendre ses décisions.",
        steps: [
            { type: 'choice', prop: 'canon',
              q: "Neige de culture : comment la produire quand l'énergie coûte 3,6 fois plus cher ?",
              options: ["Au strict nécessaire, avec des canons modernes qui transforment 90 % de l'eau en neige", "Partout et tout l'hiver, avec les anciens canons qui n'en transformaient que 40 %"],
              ok: 0,
              expl: "La neige de culture est devenue un circuit fermé optimisé : 90 % de l'eau projetée devient de la neige, contre 40 % par le passé. Très gourmande en énergie, elle n'est plus produite qu'au strict nécessaire." },
            { type: 'choice', prop: 'dameuse',
              q: "Le damage des pistes coûte environ 300 000 € de carburant. Quel carburant tester ?",
              options: ["Le HVO, un biocarburant issu d'huiles de friture", "Le gasoil classique, moins cher"],
              ok: 0,
              expl: "Le HVO réduit fortement les émissions, mais coûte plus cher que le gasoil : un vrai arbitrage pour une régie sans subvention." },
            { type: 'choice', prop: 'tyrolienne',
              q: "L'été ne pèse que 3 % du chiffre d'affaires. Comment préparer les quatre saisons ?",
              options: ["Investir dans l'été : passerelle himalayenne, tyroliennes, luges sur rail et VTT", "Tout miser sur le ski en attendant le retour de la neige"],
              ok: 0,
              expl: "La station investit dans les activités d'été, mais l'écart reste vertigineux : 31 clients par jour au bike park l'été, contre 13 000 skieurs en hiver." },
            { type: 'choice', prop: 'panneau',
              q: "Les promeneurs piétinent la tourbière millénaire, un milieu très fragile. Que faire ?",
              options: ["Réguler les bivouacs et sensibiliser les visiteurs", "Tracer un sentier au milieu pour attirer plus de monde"],
              ok: 0,
              expl: "Protéger la tourbière et réguler les bivouacs fait partie des actions récompensées par le label Flocon Vert." },
            { type: 'choice', prop: 'voitures',
              q: "La route de Chamrousse est souvent saturée. Quelle était notre idée lors de l'atelier ?",
              options: ["Le Pass VIP, une application de covoiturage avec réductions et parking VIP", "Agrandir les parkings de la station"],
              ok: 0,
              expl: "Le Pass VIP (Véhicule Intelligemment Propre) met en relation les skieurs qui montent le même jour pour partager le trajet." },
        ],
        retenir: "Une station sans subvention arbitre sans cesse entre coût et impact : neige au strict nécessaire, carburant plus propre mais plus cher, pari sur l'été et protection du vivant.",
    },
    fds: {
        titre: 'Du sable à la puce',
        intro: "Au Parvis des sciences, STMicroelectronics racontait la fabrication d'une puce. À La Casemate, on goûtait l'assiette de demain.",
        steps: [
            { type: 'order', prop: 'puce',
              q: "Remettez dans l'ordre la fabrication d'une puce électronique.",
              items: ["Le sable", "Le silicium, extrait puis purifié", "Les plaquettes découpées", "Les puces gravées sur la plaquette"],
              expl: "Le silicium est extrait du sable, purifié puis découpé en plaquettes sur lesquelles sont gravées des centaines de puces." },
            { type: 'choice', prop: 'assiette',
              q: "Selon les experts de la table ronde, sur quoi reposera l'alimentation de demain ?",
              options: ["Plus de légumes, moins de viande, davantage d'insectes et des protéines plus variées", "Plus de viande et moins de légumes", "Surtout des compléments alimentaires"],
              ok: 0,
              expl: "C'est la conclusion des intervenants : plus de végétal, moins de viande, davantage d'insectes et une diversification des sources de protéines." },
            { type: 'choice', prop: 'cookie',
              q: "« Le consommateur n'achète pas des insectes : il achète… »",
              options: ["un biscuit plus durable", "une curiosité exotique", "un produit de luxe"],
              ok: 0,
              expl: "D'où le cookie à la farine d'insectes, emblème des recherches d'Agnès Helme-Guizon : moins d'impact que la farine de blé, et davantage de protéines." },
        ],
        retenir: "La science sert à comprendre avant d'agir, des semi-conducteurs grenoblois à nos assiettes de demain.",
    },
    mastergrid: {
        titre: 'Le poste blindé',
        intro: "Dans l'atelier de MasterGrid, chaque équipement haute tension est suivi pas à pas, et chaque gramme de SF6 compte.",
        steps: [
            { type: 'order', prop: 'tableau',
              q: "Remettez dans l'ordre le parcours d'un équipement dans l'atelier, tel que le suit le grand tableau.",
              items: ["Le montage", "Les essais mécaniques et diélectriques", "La finition", "L'expédition"],
              expl: "Un grand tableau suit chaque équipement du montage aux essais, puis à la finition et à l'expédition : un smiley vert signale chaque étape tenue." },
            { type: 'multi', prop: 'bouteille',
              q: "Le SF6 est environ 24 000 fois plus réchauffant que le CO2. Sur quels fronts MasterGrid agit-elle ? Cochez toutes les bonnes réponses.",
              options: ["Détecter les fuites", "Confiner les rejets", "Récupérer et recycler le gaz usagé", "Former et certifier ceux qui le manipulent", "Innover pour des technologies alternatives", "Relâcher le gaz usagé à l'air libre", "Espacer les tests d'étanchéité"],
              ok: [0, 1, 2, 3, 4],
              expl: "L'entreprise agit sur tous ces fronts. Elle a même racheté Ircamex, spécialiste de la détection des fuites de SF6." },
            { type: 'choice', prop: 'outil',
              q: "60 % du chiffre d'affaires vient de la maintenance. Qu'est-ce que cela change ?",
              options: ["On fait durer les postes existants au lieu de tout remplacer", "On remplace les postes électriques chaque année"],
              ok: 0,
              expl: "Un poste électrique fonctionne pendant des décennies : l'entreprise valorise la durée de vie des équipements plutôt que de vendre seulement du neuf." },
        ],
        retenir: "Même une industrie très technique peut avancer : confiner et remplacer le SF6, faire durer les équipements, former ses équipes.",
    },
    conclusion: {
        titre: 'Le grand réseau',
        intro: "Notre matrice relie chaque sortie aux quatre thèmes du cours. Rangez chaque exemple dans le bon thème pour tisser le réseau.",
        steps: [
            { type: 'match', categories: ['Climat', 'Biodiversité', 'Ressources', 'Transition juste'],
              rounds: [
                { sortie: 'chamrousse', label: 'Chamrousse', cards: [
                    ["Des dameuses au carburant d'huiles de friture", 0],
                    ["Une tourbière millénaire à protéger, le label Flocon Vert", 1],
                    ["La neige de culture au strict nécessaire, une facture d'énergie ×3,6", 2],
                    ["Une station sans subvention qui concilie emplois, prix et sobriété", 3]] },
                { sortie: 'fds', label: 'Fête de la Science', cards: [
                    ["La science pour mesurer et comprendre avant d'agir", 0],
                    ["Moins de viande, plus de végétal et d'insectes", 1],
                    ["Du sable à la puce, l'électricité des matériaux aux réseaux", 2],
                    ["Des légumes plus chers de 40 % en un an : bien manger reste une question d'accès", 3]] },
                { sortie: 'mastergrid', label: 'MasterGrid', cards: [
                    ["Le SF6, à confiner et à remplacer", 0],
                    ["Rénover des sites existants plutôt que d'en construire de nouveaux", 1],
                    ["60 % du chiffre d'affaires dans la maintenance : faire durer les équipements", 2],
                    ["Des alternants embauchés, la sécurité affichée chaque jour", 3]] },
              ],
              expl: "Chaque sortie touche les quatre thèmes à la fois : c'est l'approche systémique du cours." },
        ],
        retenir: "Climat, biodiversité, ressources et justice sont liés : aucune transition n'est simple, mais toutes se tiennent.",
    },
};
