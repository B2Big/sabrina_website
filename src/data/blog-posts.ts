/**
 * Articles de blog — contenu de fond pour le SEO et le GEO (moteurs de réponse IA).
 * Le contenu est statique et validé : il sert de source factuelle citée par les LLM.
 */

export type BlogSection = {
  heading?: string;
  paragraphs?: string[];
  list?: string[];
};

export type BlogPost = {
  slug: string;
  title: string;
  metaDescription: string;
  category: 'Coaching' | 'Massage' | 'Bien-être';
  date: string; // ISO
  readTime: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  sections: BlogSection[];
  faq?: { q: string; a: string }[];
  relatedServices?: { title: string; slug: string }[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'perte-de-poids-combien-de-temps-resultats',
    title: 'Perte de poids : combien de temps pour voir des résultats ?',
    metaDescription:
      'Combien de temps faut-il pour maigrir durablement ? Sabrina, coach sportive dans le Var, explique le rythme réaliste d\'une perte de poids saine et comment l\'accélérer sans danger.',
    category: 'Coaching',
    date: '2026-09-05',
    readTime: '5 min',
    excerpt:
      'Un kilo par semaine, des résultats visibles en un mois : voici ce qu\'il faut réellement attendre d\'un programme de perte de poids accompagné.',
    image: '/img/sabrina/sport/webp/IMG_9920_1_1.webp',
    imageAlt: 'Séance de coaching sportif personnalisé pour la perte de poids dans le Var (83)',
    sections: [
      {
        paragraphs: [
          'C\'est LA question que posent la plupart des personnes qui démarrent un coaching : « En combien de temps vais-je voir des résultats ? » La réponse honnête est rarement celle qu\'on espère, mais elle est encourageante : une perte de poids saine et durable se mesure en semaines et en mois, pas en jours.',
        ],
      },
      {
        heading: 'Le rythme réaliste d\'une perte de poids saine',
        paragraphs: [
          'Les recommandations des professionnels de santé convergent vers un objectif de 0,5 à 1 kg par semaine. Au-delà, le corps puise dans la masse musculaire, le métabolisme ralentit et l\'effet yo-yo devient quasi inévitable.',
          'Concrètement, avec un programme alliant entraînement régulier et ajustements alimentaires simples, la plupart des clients de Sab-Fit ressentent une différence dès la 3ème séance et observent des résultats visibles après 4 semaines : vêtements plus amples, meilleure énergie, sommeil amélioré.',
        ],
      },
      {
        heading: 'Pourquoi l\'accompagnement change tout',
        paragraphs: [
          'Perdre du poids seul repose sur la motivation, qui fluctue. Perdre du poids avec un coach repose sur un plan : séances programmées, objectifs mesurables, ajustements réguliers. Un coach sportif diplômé d\'État comme Sabrina adapte chaque séance à votre niveau, vos contraintes et vos progrès.',
        ],
        list: [
          'Programme 100 % personnalisé selon votre niveau et vos objectifs',
          'Suivi hebdomadaire et ajustements en continu',
          'Combinaison renforcement musculaire + cardio pour un métabolisme actif',
          'Objectifs réalistes pour éviter l\'abandon',
        ],
      },
      {
        heading: 'Les 3 piliers d\'une perte de poids durable',
        paragraphs: [
          '1. L\'entraînement : 2 à 3 séances par semaine suffisent pour relancer le métabolisme, surtout en combinant renforcement musculaire (qui augmente la dépense au repos) et travail cardio.',
          '2. L\'alimentation : sans régime restrictif, de petits ajustements — portions, hydratation, qualité des aliments — font la différence sur le long terme.',
          '3. La régularité : c\'est le vrai facteur de succès. Les packs de 5 ou 10 séances structurent l\'engagement et garantissent un suivi sans rupture.',
        ],
      },
      {
        heading: 'Et la récupération dans tout ça ?',
        paragraphs: [
          'Un corps qui récupère bien progresse plus vite. C\'est pour cette raison que Sab-Fit combine coaching sportif et massages (massage sportif, drainage lymphatique) : la récupération accélère les résultats visibles et prévient les blessures.',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien de temps pour perdre 5 kilos ?',
        a: 'À un rythme sain de 0,5 à 1 kg par semaine, comptez entre 5 et 10 semaines avec un accompagnement régulier. Un rythme plus rapide est rarement durable.',
      },
      {
        q: 'Le coaching est-il adapté aux débutants ?',
        a: 'Oui, chaque programme est 100 % adapté au niveau, aux objectifs et aux contraintes de chacun, que vous soyez débutant ou sportif confirmé.',
      },
    ],
  },
  {
    slug: 'maderotherapie-bienfaits-deroulement',
    title: 'Madérothérapie : bienfaits et déroulement d\'une séance',
    metaDescription:
      'La madérothérapie est un massage sculptant aux accessoires en bois. Découvrez ses bienfaits (silhouette affinée, drainage, détox), le déroulement d\'une séance et les tarifs dans le Var.',
    category: 'Massage',
    date: '2026-09-05',
    readTime: '4 min',
    excerpt:
      'Massage sculptant aux bois de rose, la madérothérapie affine la silhouette et relance le drainage. Voici ce qui vous attend pendant une séance.',
    image: '/img/sabrina/massage/webp/112233.webp',
    imageAlt: 'Séance de madérothérapie — massage sculptant aux accessoires en bois dans le Var',
    sections: [
      {
        paragraphs: [
          'Popularisée par les célébrités, la madérothérapie est bien plus qu\'un effet de mode : c\'est une technique de massage remodelant qui utilise des accessoires en bois (palets, rouleaux, ventouses en bois) pour travailler la silhouette en profondeur.',
        ],
      },
      {
        heading: 'Les principaux bienfaits',
        list: [
          'Affinement de la silhouette et travail des capitons',
          'Stimulation de la circulation sanguine et lymphatique',
          'Effet drainant et détoxifiant',
          'Raffermissement des tissus',
          'Détente profonde malgré l\'intensité du travail',
        ],
      },
      {
        heading: 'Comment se déroule une séance ?',
        paragraphs: [
          'Une séance de madérothérapie dure environ 1h15. Après un échange sur vos objectifs (ventre, jambes, bras, dos), la praticienne applique une huile de massage puis utilise les accessoires en bois avec des mouvements rythmés et précis.',
          'Les manœuvres sont fermes — c\'est un massage sculptant — mais jamais douloureuses. La peau peut être légèrement rougie après la séance, signe que la circulation est activée. Les effets sont souvent visibles dès la première séance, mais c\'est en cure de 5 séances que les résultats s\'installent durablement.',
        ],
      },
      {
        heading: 'Pour qui ?',
        paragraphs: [
          'La madérothérapie convient à toute personne souhaitant affiner sa silhouette, réduire l\'aspect peau d\'orange ou simplement relancer sa circulation. Elle est particulièrement appréciée en complément d\'un programme de perte de poids, car elle potentialise les effets de l\'entraînement et de l\'alimentation.',
          'Quelques contre-indications existent (grossesse, problèmes circulatoires importants, certaines pathologies) : un échange préalable avec votre praticienne permet de les écarter.',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien coûte une séance de madérothérapie ?',
        a: 'La madérothérapie est proposée à 70 € la séance d\'1h (ou 90 € la version intense de 1h30) dans le Var (83). Réservation en ligne possible sur sab-fit.com.',
      },
      {
        q: 'La madérothérapie fait-elle vraiment maigrir ?',
        a: 'Elle n\'élimine pas la graisse à elle seule, mais elle affine la silhouette, draine et raffermit. Combinée au sport et à une alimentation équilibrée, elle accélère visiblement les résultats.',
      },
    ],
  },
  {
    slug: 'coaching-domicile-var-5-raisons',
    title: 'Coaching à domicile dans le Var : 5 bonnes raisons de se lancer',
    metaDescription:
      'Pourquoi choisir un coach sportif à domicile dans le Var (83) ? Gain de temps, programme sur mesure, matériel fourni : voici 5 raisons de vous lancer avec Sab-Fit.',
    category: 'Coaching',
    date: '2026-09-05',
    readTime: '4 min',
    excerpt:
      'Toulon, Hyères, La Seyne-sur-Mer : le coaching à domicile lève tous les obstacles entre vous et la régularité sportive.',
    image: '/img/sabrina/sport/webp/IMG_9800_1.webp',
    imageAlt: 'Coaching sportif à domicile avec matériel fourni dans le Var (83)',
    sections: [
      {
        paragraphs: [
          '« Je n\'ai pas le temps d\'aller à la salle. » C\'est la première objection que l\'on s\'entend dire. Le coaching à domicile y répond de façon radicale : le coach vient à vous, avec tout le matériel nécessaire.',
        ],
      },
      {
        heading: '1. Zéro temps de trajet',
        paragraphs: [
          'Plus besoin de traverser la ville après le travail : la séance commence chez vous, à l\'heure convenue. Dans le Var, entre Toulon, Hyères et La Seyne-sur-Mer, ce gain de temps est souvent le déclic qui permet enfin d\'être régulier.',
        ],
      },
      {
        heading: '2. Un programme 100 % sur mesure',
        paragraphs: [
          'En salle, on suit des machines standardisées. À domicile, le coach construit chaque séance autour de vous : votre niveau, vos objectifs (perte de poids, tonification, préparation physique), vos contraintes physiques, votre espace et votre emploi du temps.',
        ],
      },
      {
        heading: '3. Le matériel est fourni',
        paragraphs: [
          'Haltères, élastiques, tapis, lestes : Sabrina apporte tout. Vous n\'avez besoin que d\'une tenue de sport confortable et de baskets.',
        ],
      },
      {
        heading: '4. Un cadre sans jugement',
        paragraphs: [
          'Beaucoup de personnes hésitent à se lancer à cause du regard des autres. Chez vous, vous progressez en confiance, avec un coach entièrement focalisé sur vos progrès — idéal pour les débutants et pour la reprise après une longue pause.',
        ],
      },
      {
        heading: '5. Un suivi qui dure',
        paragraphs: [
          'Au-delà des séances, Sabrina ajuste votre programme au fil des semaines : intensité, exercices, récupération. Les packs de 5 ou 10 séances structurent cet engagement et donnent un cadre clair à vos progrès.',
        ],
      },
    ],
    faq: [
      {
        q: 'Quelles villes couvrez-vous dans le Var ?',
        a: 'Sab-Fit intervient dans tout le Var (83), notamment à Toulon, Hyères, La Seyne-sur-Mer, La Valette-du-Var et leurs environs, à domicile ou en cabinet.',
      },
      {
        q: 'Que faut-il prévoir pour une séance à domicile ?',
        a: 'Seulement une tenue de sport confortable, des baskets et un espace d\'environ 2 m². Tout le matériel est fourni par le coach.',
      },
    ],
  },
  {
    slug: 'massage-sportif-recuperation-blessures',
    title: 'Massage sportif : récupération et prévention des blessures',
    metaDescription:
      'Le massage sportif ne sert pas qu\'aux athlètes : il accélère la récupération, soulage les tensions et prévient les blessures. Explications et conseils par Sabrina, praticienne dans le Var.',
    category: 'Massage',
    date: '2026-09-05',
    readTime: '4 min',
    excerpt:
      'Courbatures, tensions, risque de blessure : le massage sportif est l\'allié de tous ceux qui s\'entraînent, du joggeur du dimanche au compétiteur.',
    image: '/img/sabrina/massage/webp/756.webp',
    imageAlt: 'Massage sportif pour la récupération musculaire et la prévention des blessures',
    sections: [
      {
        paragraphs: [
          'On imagine le massage sportif réservé aux athlètes de haut niveau. En réalité, il s\'adresse à tous ceux qui bougent : joggeurs, pratiquants de fitness, personnes en reprise sportive... et même aux salariés dont le corps accumule les tensions.',
        ],
      },
      {
        heading: 'À quoi sert le massage sportif ?',
        list: [
          'Accélérer la récupération après l\'effort',
          'Détendre les muscles et soulager les courbatures',
          'Améliorer la souplesse et l\'amplitude de mouvement',
          'Prévenir les blessures (tendinites, contractures, élongations)',
          'Favoriser l\'évacuation des toxines',
        ],
      },
      {
        heading: 'Quand programmer une séance ?',
        paragraphs: [
          'En récupération : 24 à 48 h après un effort intense, le massage aide le muscle à se reconstruire. En préparation : la veille ou l\'avant-veille d\'une échéance sportive, il libère les tensions sans fatiguer le muscle.',
          'Pour les sportifs réguliers, une séance toutes les 2 à 4 semaines suffit en entretien ; en période de préparation intense, une séance hebdomadaire peut être bénéfique.',
        ],
      },
      {
        heading: 'Massage sportif et Deep Tissue',
        paragraphs: [
          'Le massage sportif alterne manœuvres profondes, pressions glissées et étirements passifs ciblés sur les groupes musculaires sollicités. La variante Deep Tissue travaille les couches musculaires profondes, idéale pour les contractures anciennes.',
          'Sabrina, praticienne formée à l\'école Dubarry, adapte l\'intensité à votre sensibilité et à vos objectifs : la séance peut être profonde sans jamais être douloureuse.',
        ],
      },
      {
        heading: 'Le duo gagnant : entraînement + massage',
        paragraphs: [
          'Un corps qui récupère bien s\'entraîne mieux. C\'est toute la philosophie de Sab-Fit : le coaching construit la performance, le massage en protège la progression. Les forfaits combinés (coaching + soins) permettent d\'intégrer la récupération à votre routine sportive.',
        ],
      },
    ],
    faq: [
      {
        q: 'Le massage sportif est-il douloureux ?',
        a: 'Les pressions sont fermes et profondes mais toujours adaptées à votre sensibilité. Une légère sensation d\'inconfort sur une zone contracturée est normale, la douleur non.',
      },
      {
        q: 'Faut-il être sportif pour bénéficier d\'un massage sportif ?',
        a: 'Non : il soulage aussi les tensions liées à la sédentarité, au travail de bureau ou au port de charges. Toute personne active peut en bénéficier.',
      },
    ],
  },

  {
    slug: 'drainage-lymphatique-bienfaits-seance',
    title: 'Drainage lymphatique : bienfaits, déroulement et contre-indications',
    metaDescription:
      'Jambes lourdes, rétention d\'eau, récupération : découvrez les bienfaits du drainage lymphatique, comment se passe une séance et quand le pratiquer dans le Var (83).',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '5 min',
    excerpt:
      'Le drainage lymphatique stimule la circulation et allège les jambes. Voici comment se déroule une séance, ce qu\'elle soulage et pour qui elle est conseillée.',
    image: '/img/blog/drainage-lymphatique-bienfaits-seance.jpg',
    imageAlt: 'Drainage lymphatique : bienfaits et déroulement — blog Sab-Fit Var (83)',
    sections: [
      {
        paragraphs: [
          'Le drainage lymphatique est un massage doux et rythmé qui stimule la circulation de la lymphe, ce réseau qui évacue les déchets et l\'excès d\'eau des tissus. Il ne s\'agit pas d\'un massage profond : les manœuvres sont légères, lentes et enveloppantes, dans le sens du flux lymphatique.',
        ],
      },
      {
        heading: 'Les bienfaits du drainage lymphatique',
        list: [
          'Réduit la sensation de jambes lourdes et les gonflements',
          'Aide à diminuer la rétention d\'eau',
          'Favorise l\'élimination des toxines',
          'Accélère la récupération après l\'effort',
          'Apaise les tensions et la fatigue générale',
          'Apporte une profonde sensation de légèreté',
        ],
      },
      {
        heading: 'Comment se déroule une séance ?',
        paragraphs: [
          'La séance dure environ 1h. Après un échange sur vos besoins et vos antécédents, la praticienne applique une huile de massage puis enchaîne des manœuvres douces et régulières, des pieds vers le haut du corps. On ne force jamais : le drainage se fait en douceur et sans douleur.',
          'L\'effet est souvent ressenti dès la première séance (jambes plus légères, sensation de détente), mais pour une rétention d\'eau installée, plusieurs séances espacées d\'une semaine donnent de meilleurs résultats.',
        ],
      },
      {
        heading: 'Pour qui et quand ?',
        paragraphs: [
          'Le drainage lymphatique est particulièrement indiqué en cas de jambes lourdes, de rétention d\'eau, de sédentarité, ou en complément d\'un programme sportif et d\'une démarche de perte de poids. Il est également très apprécié en période de fatigue ou avant les beaux jours.',
          'Comme pour tout soin, certaines contre-indications existent (phlébite, infection en cours, insuffisance cardiaque non stabilisée, grossesse sans avis médical). Un échange préalable permet de vérifier que le soin vous convient.',
        ],
      },
      {
        heading: 'Drainage lymphatique dans le Var (83)',
        paragraphs: [
          'Sabrina propose le drainage lymphatique à domicile ou en cabinet dans le Var, notamment à Toulon, Hyères et La Seyne-sur-Mer. Les soins sont réservés aux femmes et réservables en ligne sur sab-fit.com.',
        ],
      },
    ],
    faq: [
      {
        q: 'Quelle est la différence entre drainage lymphatique et madérothérapie ?',
        a: 'Le drainage lymphatique est un massage doux destiné à stimuler la circulation et l\'élimination de l\'eau ; la madérothérapie est un massage sculptant plus ferme, réalisé aux accessoires en bois. Les deux peuvent se compléter.',
      },
      {
        q: 'Combien de séances de drainage lymphatique faut-il ?',
        a: 'Une à deux séances suffisent pour une sensation de légèreté. Pour une rétention d\'eau persistante, un protocole de plusieurs séances hebdomadaires est souvent conseillé.',
      },
      {
        q: 'Combien coûte un drainage lymphatique ?',
        a: 'Le massage lymphatique d\'1h est proposé à 70 € dans le Var (83), à domicile ou en cabinet, sur réservation en ligne.',
      },
    ],
  },
  {
    slug: 'coach-sportif-domicile-tarifs-prix-var',
    title: 'Combien coûte un coach sportif à domicile dans le Var ? (tarifs 2026)',
    metaDescription:
      'Tarifs d\'un coach sportif à domicile dans le Var (83) : séance découverte 35 €, séance individuelle 50 €, packs de 5 à 20 séances. Explications claires par Sab-Fit.',
    category: 'Coaching',
    date: '2026-12-21',
    readTime: '5 min',
    excerpt:
      'Séance à l\'unité, pack, programme mensuel : voici les vrais prix d\'un coaching sportif à domicile dans le Var, et comment choisir la formule adaptée à vos objectifs.',
    image: '/img/blog/coach-sportif-domicile-tarifs-prix-var.jpg',
    imageAlt: 'Tarifs coach sportif à domicile dans le Var (83) — blog Sab-Fit',
    sections: [
      {
        paragraphs: [
          'C\'est souvent la première question avant de se lancer : combien coûte un coach sportif à domicile ? Les prix varient selon la formule, la durée des séances et l\'accompagnement choisi. Voici une grille claire, sans surprise, telle qu\'elle est appliquée chez Sab-Fit dans le Var (83).',
        ],
      },
      {
        heading: 'Séance à l\'unité et séance découverte',
        paragraphs: [
          'La séance individuelle de coaching d\'1h coûte 50 €. Pour tester l\'accompagnement sans engagement, la première séance est proposée à 35 € (offre découverte, réglable sur place). C\'est la formule idéale pour découvrir la méthode, évaluer votre niveau et fixer vos objectifs.',
        ],
        list: [
          'Séance découverte (1ère séance) : 35 €',
          'Séance individuelle 1h : 50 €',
          'Coaching en duo : 50 € (soit 25 € par personne)',
          'Coaching en trio : 60 € (soit 20 € par personne)',
          'Small Group Bootcamp (min. 5 personnes) : 15 € par personne',
        ],
      },
      {
        heading: 'Les packs de séances : le meilleur rapport qualité/prix',
        paragraphs: [
          'Plus le pack est grand, plus le prix par séance baisse. Les packs sont pensés pour installer une routine et obtenir des résultats durables :',
        ],
        list: [
          'Pack Initial — 5 séances d\'1h : 225 € (45 €/séance, au lieu de 50 €)',
          'Pack Transformation — 10 séances d\'1h : 400 € (40 €/séance, au lieu de 50 €)',
          'Pack Ultime — 20 séances d\'1h : 700 € (35 €/séance, au lieu de 50 €)',
        ],
      },
      {
        heading: 'Les programmes mensuels et formules combinées',
        paragraphs: [
          'Pour ceux qui veulent un cadre complet sur un ou deux mois, des programmes couplent coaching, suivi et parfois soins bien-être : Mix Running & Renfo à 149 €/mois, Pack Essentiel à 185 € (3 coachings + 1 massage), Pack Performance à 330 € et Pack Premium à 650 € sur 2 mois. Les formules combinées sont intéressantes si vous voulez intégrer la récupération à votre progression.',
        ],
      },
      {
        heading: 'Comment choisir sa formule ?',
        paragraphs: [
          'Si vous débutez ou hésitez : commencez par la séance découverte à 35 €. Si vous êtes décidé à progresser sur plusieurs semaines : un pack de 5 ou 10 séances est plus économique et plus motivant. Si votre objectif est global (sport + récupération) : une formule combinée coaching + soin est adaptée.',
          'À noter : le paiement se fait en ligne (CB, PayPal, 3x sans frais avec Klarna) ou sur place en espèces ou CB le jour de la séance.',
        ],
      },
    ],
    faq: [
      {
        q: 'Quel est le prix d\'un coach sportif à domicile dans le Var ?',
        a: 'Chez Sab-Fit, la séance individuelle d\'1h coûte 50 € et la première séance découverte 35 €. Les packs font baisser le prix à 45 €, 40 € ou 35 € la séance selon la formule choisie (5, 10 ou 20 séances).',
      },
      {
        q: 'Peut-on payer en plusieurs fois ?',
        a: 'Oui, le paiement en 3 fois sans frais est disponible avec Klarna pour les prestations à partir de 35 €, en ligne lors de la réservation.',
      },
      {
        q: 'Le matériel est-il inclus dans le prix ?',
        a: 'Oui, Sabrina apporte tout le matériel nécessaire (haltères, élastiques, tapis...). Vous n\'avez besoin que d\'une tenue de sport et de baskets.',
      },
    ],
  },
  {
    slug: 'reprendre-le-sport-apres-une-pause',
    title: 'Reprendre le sport après une longue pause : 7 conseils d\'une coach',
    metaDescription:
      'Reprise sportive après plusieurs mois d\'arrêt : comment reprendre sans se blesser, retrouver la régularité et progresser durablement. Les conseils de Sabrina, coach dans le Var.',
    category: 'Coaching',
    date: '2026-12-21',
    readTime: '5 min',
    excerpt:
      'Une pause de quelques mois ne veut pas dire repartir de zéro. Voici comment reprendre le sport progressivement, sans courbatures qui découragent ni blessure.',
    image: '/img/blog/reprendre-le-sport-apres-une-pause.jpg',
    imageAlt: 'Reprendre le sport après une pause : conseils coach — blog Sab-Fit',
    sections: [
      {
        paragraphs: [
          'Arrêt après les fêtes, longue période de travail, blessure, fatigue... Reprendre le sport après une pause est un cap difficile : le mental veut aller vite, mais le corps a perdu ses repères. La bonne nouvelle : quelques principes simples suffisent pour recoller aux bonnes habitudes sans découragement.',
        ],
      },
      {
        heading: '1. Repartir volontairement plus bas que votre niveau d\'avant',
        paragraphs: [
          'C\'est l\'erreur numéro un : vouloir refaire la séance d\'avant dès la première semaine. Les muscles ont une mémoire, mais les tendons et les articulations ont besoin de réadaptation. Commencez par 60 à 70 % de l\'intensité et de la durée habituelles pendant 2 à 3 semaines.',
        ],
      },
      {
        heading: '2. Se fixer 2 à 3 séances par semaine, pas plus',
        paragraphs: [
          'La régularité compte plus que la quantité. Deux à trois séances courtes (30 à 45 min) par semaine suffisent pour relancer progressivement la condition physique, sans accumuler une fatigue écrasante.',
        ],
      },
      {
        heading: '3. Miser sur la technique avant la performance',
        paragraphs: [
          'Reprenez les mouvements de base avec une technique propre : squat, fentes, gainage, push-ups adaptés, mouvements de cardio modéré. Une bonne exécution protège les articulations et donne des bases solides pour progresser.',
        ],
      },
      {
        heading: '4. Accepter les courbatures... sans les subir',
        paragraphs: [
          'Des courbatures légères après les premières séances sont normales. Elles diminuent avec la régularité. Étirements doux, sommeil et hydratation aident à mieux récupérer. Si la douleur est vive ou localisée, on lève le pied et on adapte.',
        ],
      },
      {
        heading: '5. Mixer cardio et renforcement',
        paragraphs: [
          'Pour retrouver de l\'énergie et tonifier le corps, alternez cardio modéré (marche rapide, course douce, vélo) et renforcement musculaire. Le renforcement augmente la dépense d\'énergie au repos et protège les articulations.',
        ],
      },
      {
        heading: '6. Se faire accompagner pour sécuriser la reprise',
        paragraphs: [
          'Un coach sportif diplômé adapte chaque séance à votre niveau du moment, corrige les mouvements et sécurise la progression. C\'est particulièrement utile après une longue pause : on évite les blessures et on avance plus vite qu\'en se seul.',
        ],
      },
      {
        heading: '7. Suivre ses progrès autrement que par la balance',
        paragraphs: [
          'Énergie, sommeil, vêtements qui tombent mieux, facilité à monter les escaliers : ce sont aussi des signes de progrès. Se concentrer sur ces marqueurs aide à rester motivé pendant les premières semaines.',
          'Sabrina accompagne les reprises sportives à domicile ou en cabinet dans le Var (83), avec des séances adaptées et du matériel fourni.',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien de temps pour retrouver son niveau après une pause ?',
        a: 'En règle générale, comptez environ 2 à 3 semaines pour récupérer les habitudes et 1 à 3 mois pour retrouver un bon niveau de condition physique, selon la durée de l\'arrêt et la régularité de la reprise.',
      },
      {
        q: 'Faut-il consulter un médecin avant de reprendre le sport ?',
        a: 'Si vous avez plus de 40 ans, un problème de santé ou une blessure récente, un bilan médical préalable est recommandé. Sinon, une reprise progressive et encadrée suffit dans la plupart des cas.',
      },
      {
        q: 'Vaut-il mieux reprendre seul ou avec un coach ?',
        a: 'Reprendre seul fonctionne pour certaines personnes très régulières. Un coach aide à doser l\'effort, corriger la technique et éviter les blessures, ce qui limite fortement le risque d\'abandon.',
      },
    ],
  },
  {
    slug: 'massage-bien-etre-a-domicile-deroulement',
    title: 'Massage bien-être à domicile : déroulement, matériel et conseils',
    metaDescription:
      'Comment se passe un massage bien-être à domicile ? Matériel, huiles, durée, conseils avant et après : Sabrina, praticienne dans le Var (83), vous explique tout.',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'Recevoir son massage à domicile, sans trajet ni stress : voici concrètement comment ça se passe, ce que la praticienne apporte et comment en profiter au maximum.',
    image: '/img/blog/massage-bien-etre-a-domicile-deroulement.jpg',
    imageAlt: 'Massage bien-être à domicile : déroulement — blog Sab-Fit',
    sections: [
      {
        paragraphs: [
          'Le massage à domicile séduit de plus en plus : pas de trajet, une ambiance familière, un vrai moment pour soi sans organisation compliquée. Mais concrètement, comment ça se passe ? Voici le déroulement d\'une séance bien-être chez vous, dans le Var (83).',
        ],
      },
      {
        heading: 'Avant la séance : un échange sur vos besoins',
        paragraphs: [
          'La praticienne commence toujours par quelques questions : zones sensibles, tensions habituelles, allergies, attentes (détente, récupération, jambes lourdes...). Cet échange permet d\'adapter le massage et d\'écarter d\'éventuelles contre-indications.',
        ],
      },
      {
        heading: 'Le matériel apporté',
        paragraphs: [
          'Sabrina vient avec son matériel : table de massage, linge propre, huiles adaptées. Il suffit de prévoir un espace d\'environ 2 m × 1,5 m au calme, un sol plat et une ambiance confortable (lumière douce, température agréable).',
        ],
      },
      {
        heading: 'Le déroulement du massage',
        paragraphs: [
          'Selon la formule choisie (détente, massage ciblé, sportif, madérothérapie, drainage...), le massage dure de 30 min à 1h30. Vous restez couvert(e) en dehors des zones travaillées et l\'intensité est toujours adaptée à votre sensibilité. L\'objectif : une pression juste, ni trop forte ni trop légère, pour un relâchement réel.',
        ],
      },
      {
        heading: 'Après le massage : les bons réflexes',
        list: [
          'Boire un grand verre d\'eau pour favoriser l\'élimination',
          'Se laisser un peu de temps au calme avant de reprendre l\'activité',
          'Ne pas refaire d\'effort intense immédiatement après un massage profond',
          'Signaler tout inconfort pendant la séance pour ajuster la pression',
        ],
      },
      {
        heading: 'Bon à savoir dans le Var',
        paragraphs: [
          'Les soins à domicile et en cabinet sont proposés dans tout le Var (83), notamment Toulon, Hyères et La Seyne-sur-Mer. Les soins sont réservés aux femmes. Réservation simple en ligne sur sab-fit.com, avec paiement en ligne ou sur place.',
        ],
      },
    ],
    faq: [
      {
        q: 'Faut-il prévoir quelque chose pour un massage à domicile ?',
        a: 'Un espace au calme d\'environ 2 m × 1,5 m, un sol plat et une température agréable. Le matériel (table, linge, huiles) est apporté par la praticienne.',
      },
      {
        q: 'Quelle durée choisir pour un massage à domicile ?',
        a: '30 min pour un massage ciblé (dos ou jambes), 1h pour un massage bien-être complet, 1h30 pour un soin long et en profondeur comme la madérothérapie intense.',
      },
      {
        q: 'Les soins à domicile sont-ils ouverts à tous ?',
        a: 'Les soins (massages) Sab-Fit sont réservés aux femmes, à domicile ou en cabinet. Le coaching sportif, lui, est ouvert à toutes et à tous.',
      },
    ],
  },

  {
    slug: 'soin-des-pieds-signature',
    title: 'Soin des pieds Signature : déroulement, bienfaits et durée',
    metaDescription:
      'Soin des pieds Signature (45 min, 49 €) : exfoliation, massage et hydratation. Découvrez le déroulement du soin, ses bienfaits et comment réserver dans le Var (83).',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'Un soin complet de 45 minutes pour retrouver des pieds doux et légers : exfoliation, massage enveloppant et hydratation. Voici comment se passe le Soin des pieds Signature.',
    image: '/img/blog/soin-des-pieds-signature.jpg',
    imageAlt: 'Soin des pieds Signature 45 min — blog Sab-Fit Var (83)',
    relatedServices: [{ title: 'Soin des pieds Signature', slug: 'soin-des-pieds-signature' }],
    sections: [
      {
        paragraphs: [
          'Le Soin des pieds Signature est une véritable parenthèse de douceur : 45 minutes consacrées entièrement à vos pieds, souvent malmenés par la marche, la course ou les chaussures fermées. Un soin complet qui associe détente, soin de la peau et relaxation profonde.',
        ],
      },
      {
        heading: 'Les étapes du soin',
        list: [
          'Exfoliation douce pour retirer les peaux mortes et assouplir la peau',
          'Massage enveloppant des pieds et des chevilles',
          'Hydratation nourrissante pour terminer en douceur',
          'Un moment de lâcher-prise jusqu\'au bout des pieds',
        ],
      },
      {
        heading: 'Pourquoi choisir ce soin ?',
        paragraphs: [
          'Le Soin des pieds Signature est idéal en complément d\'une pratique sportive (course à pied, randonnée, fitness), en cas de pieds secs ou fatigués, ou simplement pour une pause bien-être. La durée du soin est de 45 minutes et son tarif est de 49 €.',
          'Comme tous les soins Sab-Fit, il est proposé à domicile ou en cabinet dans le Var (83), uniquement pour les femmes, et réservable en ligne.',
        ],
      },
      {
        heading: 'À quelle fréquence ?',
        paragraphs: [
          'Une séance par mois ou toutes les 3 à 4 semaines permet d\'entretenir la douceur de la peau. En période de préparation sportive intense, une séance plus rapprochée peut être très appréciable.',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien de temps dure le Soin des pieds Signature ?',
        a: '45 minutes, incluant l\'exfoliation, le massage et l\'hydratation.',
      },
      {
        q: 'Combien coûte le Soin des pieds Signature ?',
        a: 'Le Soin des pieds Signature est proposé à 49 € dans le Var (83), à domicile ou en cabinet.',
      },
      {
        q: 'Le soin est-il adapté aux hommes ?',
        a: 'Les soins (massages) Sab-Fit sont réservés aux femmes. Le coaching sportif, lui, est ouvert à toutes et à tous.',
      },
    ],
  },
  {
    slug: 'signature-visage-glow-recovery',
    title: 'Signature Visage Glow Recovery : le soin visage éclat en 1h',
    metaDescription:
      'Signature Visage Glow Recovery (1h, 65 €) : démaquillage, exfoliation, masque, massage du visage et de la nuque. Déroulement et bienfaits du soin visage dans le Var (83).',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'Un soin visage et relaxation complet d\'une heure pour retrouver un teint éclatant et relâcher les tensions de la nuque et des trapèzes.',
    image: '/img/blog/signature-visage-glow-recovery.jpg',
    imageAlt: 'Signature Visage Glow Recovery 1h — blog Sab-Fit',
    relatedServices: [{ title: 'Signature Visage Glow Recovery', slug: 'signature-visage-glow-recovery' }],
    sections: [
      {
        paragraphs: [
          'Le Signature Visage Glow Recovery est un soin signature dédié au visage et à la relaxation : une parenthèse d\'une heure qui associe soin de la peau, massage du visage et relâchement des tensions de la nuque et des trapèzes.',
        ],
      },
      {
        heading: 'Ce que comprend le soin',
        list: [
          'Démaquillage, nettoyage et exfoliation douce',
          'Masque hydratant avec massage des mains et des pieds',
          'Massage relaxant du visage',
          'Travail de la nuque et des trapèzes',
          'Sérum et crème hydratante pour un effet glow immédiat',
        ],
      },
      {
        heading: 'Les bienfaits',
        paragraphs: [
          'La peau est nettoyée en profondeur et réhydratée, le teint paraît plus frais et éclatant. Le massage du visage et le travail de la nuque apportent une détente profonde, idéale en cas de stress, de tensions liées au travail sur écran ou de fatigue générale.',
        ],
      },
      {
        heading: 'Infos pratiques',
        paragraphs: [
          'Durée : 1h. Tarif : 65 €. Le soin est disponible à domicile ou en cabinet dans le Var (83), réservé aux femmes, et réservable en ligne sur sab-fit.com.',
        ],
      },
    ],
    faq: [
      {
        q: 'Quelle est la durée du Signature Visage Glow Recovery ?',
        a: '1 heure, avec démaquillage, exfoliation, masque hydratant, massage du visage et travail de la nuque et des trapèzes.',
      },
      {
        q: 'Le soin visage convient-il aux peaux sensibles ?',
        a: 'Les produits et les gestes sont adaptés à votre peau. Signalez toute sensibilité ou allergie avant la séance pour ajuster le protocole.',
      },
      {
        q: 'Combien coûte le Signature Visage Glow Recovery ?',
        a: 'Le soin est proposé à 65 € dans le Var (83), à domicile ou en cabinet.',
      },
    ],
  },
  {
    slug: 'madero-1h-ou-intense-1h30',
    title: 'Madérothérapie 1h ou Intense 1h30 : quelle séance choisir ?',
    metaDescription:
      'Madérothérapie classique (1h, 70 €) ou Madérothérapie Intense (1h30, 90 €) : différences, indications et conseils pour choisir la séance adaptée à vos objectifs.',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'Même technique sculptante, deux formats : découvrez laquelle des deux madérothérapies correspond le mieux à votre silhouette et à vos besoins.',
    image: '/img/blog/madero-1h-ou-intense-1h30.jpg',
    imageAlt: 'Madérothérapie 1h ou Intense 1h30 — blog Sab-Fit',
    relatedServices: [
      { title: 'Madérothérapie', slug: 'maderotherapie' },
      { title: 'Madérothérapie Intense', slug: 'maderotherapie-intense' },
    ],
    sections: [
      {
        paragraphs: [
          'La madérothérapie est un massage remodelant réalisé avec des accessoires en bois pour stimuler la circulation, drainer et raffermir les tissus. Chez Sab-Fit, elle existe en deux formats : 1h (70 €) et Intense 1h30 (90 €).',
        ],
      },
      {
        heading: 'La Madérothérapie 1h (70 €)',
        paragraphs: [
          'Idéale pour une première découverte ou un entretien régulier : elle cible les zones de rétention d\'eau, les tensions musculaires et l\'aspect cellulite, tout en offrant un vrai moment de récupération. C\'est la séance polyvalente à programmer une fois par mois ou en complément du sport.',
        ],
      },
      {
        heading: 'La Madérothérapie Intense 1h30 (90 €)',
        paragraphs: [
          'Format long pour un travail plus complet et plus profond : plus de temps par zone, ce qui permet de cibler davantage le ventre, les jambes ou le dos selon vos besoins. Recommandée pour une cure de 5 séances (Cure Profonde) ou lorsque vous souhaitez un effet sculptant plus marqué.',
        ],
      },
      {
        heading: 'Comment choisir ?',
        list: [
          'Vous découvrez la technique → Madérothérapie 1h',
          'Vous voulez un entretien régulier → 1h, 1 fois par mois',
          'Vous ciblez plusieurs zones ou voulez un effet intense → Intense 1h30',
          'Vous suivez une cure → la version 1h30 est idéale en Cure Profonde',
        ],
      },
    ],
    faq: [
      {
        q: 'Quelle différence entre madérothérapie 1h et Intense 1h30 ?',
        a: 'La technique est la même (accessoires en bois), mais la version Intense dure 1h30 au lieu d\'1h : le travail est plus complet et plus profond sur les zones ciblées.',
      },
      {
        q: 'Combien coûtent les deux madérothérapies ?',
        a: 'La Madérothérapie d\'1h est à 70 € et la Madérothérapie Intense de 1h30 à 90 €, dans le Var (83).',
      },
      {
        q: 'La madérothérapie est-elle douloureuse ?',
        a: 'Les manœuvres sont fermes mais adaptées à votre sensibilité. Une sensation d\'intensité est normale, la douleur non.',
      },
    ],
  },
  {
    slug: 'massage-signature-equilibre-ou-performance',
    title: 'Massage Signature Equilibre ou Performance : lequel choisir ?',
    metaDescription:
      'Massage Signature Equilibre (détente) ou Performance (récupération) en 1h à 70 € ou 1h30 à 95 € : méthodes, bienfaits et conseils pour choisir le massage adapté.',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'Deux massages signature, deux intentions : Equilibre pour apaiser, Performance pour récupérer. Voici comment choisir entre les deux, en 1h ou 1h30.',
    image: '/img/blog/massage-signature-equilibre-ou-performance.jpg',
    imageAlt: 'Massage Signature Equilibre ou Performance — blog Sab-Fit',
    relatedServices: [
      { title: 'Massage Signature Equilibre', slug: 'massage-signature-equilibre' },
      { title: 'Massage Signature Performance', slug: 'massage-signature-performance' },
    ],
    sections: [
      {
        paragraphs: [
          'Le Massage Signature Equilibre et le Massage Signature Performance sont les deux piliers des soins Sab-Fit. Ils partagent une méthode professionnelle et des huiles de qualité, mais répondent à deux besoins différents.',
        ],
      },
      {
        heading: 'Massage Signature Equilibre : détente et lâcher-prise',
        paragraphs: [
          'Orienté apaisement, il combine drainage, californien, balinais, kobido et massage crânien. Objectif : relâcher le stress, libérer les tensions et retrouver un profond bien-être. Idéal pour une pause détente ou après une période chargée.',
        ],
      },
      {
        heading: 'Massage Signature Performance : récupération et douleurs',
        paragraphs: [
          'Orienté sport et récupération, il associe massage sportif, deep tissue, drainage et étirements. Objectif : soulager les douleurs, accélérer la récupération et retrouver un corps plus libre. Idéal après une séance intense ou en cas de tensions musculaires.',
        ],
      },
      {
        heading: '1h ou 1h30 ?',
        list: [
          'Equilibre 1h : 70 €',
          'Equilibre + 1h30 : 95 €',
          'Performance 1h : 70 €',
          'Performance + 1h30 : 95 €',
          'Conseil : la version 1h30 permet un travail plus complet sur tout le corps',
        ],
      },
    ],
    faq: [
      {
        q: 'Quelle différence entre Equilibre et Performance ?',
        a: 'Equilibre est un massage de détente et lâcher-prise (méthodes douces : californien, balinais, kobido), Performance est orienté récupération sportive et soulagement des douleurs (massage sportif, deep tissue, étirements).',
      },
      {
        q: 'Quel est le prix des Massages Signature ?',
        a: 'Les deux massages sont à 70 € en 1h et 95 € en 1h30 dans le Var (83).',
      },
      {
        q: 'Puis-je alterner les deux ?',
        a: 'Oui, alterner un Equilibre pour la détente et un Performance pour la récupération est une excellente façon d\'équilibrer bien-être et pratique sportive.',
      },
    ],
  },
  {
    slug: 'cure-essentielle-ou-cure-profonde',
    title: 'Cure Essentielle ou Cure Profonde : quelle cure de massage choisir ?',
    metaDescription:
      'Cure Essentielle (5 séances d\'1h, 320 €) ou Cure Profonde (5 séances d\'1h30, 450 €) : bienfaits, rythme et conseils pour choisir votre cure bien-être dans le Var.',
    category: 'Massage',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'Une cure de 5 massages est le meilleur moyen d\'installer des résultats durables. Essentielle ou Profonde : voici la différence et comment choisir.',
    image: '/img/blog/cure-essentielle-ou-cure-profonde.jpg',
    imageAlt: 'Cure Essentielle ou Cure Profonde — blog Sab-Fit',
    relatedServices: [
      { title: 'Cure Essentielle', slug: 'cure-essentielle' },
      { title: 'Cure Profonde', slug: 'cure-profonde' },
    ],
    sections: [
      {
        paragraphs: [
          'Une séance isolée fait du bien ; une cure de 5 séances transforme en profondeur. Les deux cures Sab-Fit reposent sur le même principe — un rituel régulier de massages — mais avec un format et une intensité différents.',
        ],
      },
      {
        heading: 'Cure Essentielle : 5 séances d\'1h (320 €)',
        paragraphs: [
          '5 massages Signature d\'1h, au rythme d\'une séance par semaine ou tous les 10 jours. Idéale pour maintenir l\'équilibre physique et mental, entretenir la récupération et installer une vraie routine bien-être (64 € la séance au lieu de 70 €).',
        ],
      },
      {
        heading: 'Cure Profonde : 5 séances d\'1h30 (450 €)',
        paragraphs: [
          '5 grands soins de 1h30, pensés pour un travail en profondeur sur le corps et l\'esprit (90 € la séance au lieu de 95 €). Le format est adapté aux cures de madérothérapie intense ou aux besoins de récupération importants.',
        ],
      },
      {
        heading: 'Laquelle choisir ?',
        list: [
          'Vous voulez une routine douce et régulière → Cure Essentielle',
          'Vous avez des tensions importantes ou un objectif sculptant → Cure Profonde',
          'Vous manquez de temps → Cure Essentielle (1h)',
          'Vous voulez aller au bout du travail → Cure Profonde (1h30)',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien coûte une cure de massage ?',
        a: 'La Cure Essentielle (5 séances d\'1h) est à 320 € et la Cure Profonde (5 séances d\'1h30) à 450 € dans le Var (83).',
      },
      {
        q: 'En combien de temps réaliser une cure ?',
        a: 'Le rythme idéal est d\'environ une séance par semaine, sur 5 à 7 semaines, pour laisser au corps le temps d\'intégrer les effets du soin.',
      },
      {
        q: 'Les cures sont-elles réservées aux femmes ?',
        a: 'Oui, les soins (massages) Sab-Fit sont réservés aux femmes, à domicile ou en cabinet.',
      },
    ],
  },
  {
    slug: 'pack-coaching-initial-transformation-ultime',
    title: 'Pack Initial, Transformation ou Ultime : quel pack de coaching choisir ?',
    metaDescription:
      'Pack Initial 5 séances (225 €), Pack Transformation 10 séances (400 €) ou Pack Ultime 20 séances (700 €) : prix par séance, objectifs et conseils pour bien choisir.',
    category: 'Coaching',
    date: '2026-12-21',
    readTime: '5 min',
    excerpt:
      '5, 10 ou 20 séances : plus le pack est grand, plus le prix par séance baisse et plus les résultats s\'installent. Voici comment choisir votre pack de coaching.',
    image: '/img/blog/pack-coaching-initial-transformation-ultime.jpg',
    imageAlt: 'Quel pack de coaching choisir — blog Sab-Fit',
    relatedServices: [
      { title: 'Pack Initial', slug: 'pack-initial' },
      { title: 'Pack Transformation', slug: 'pack-transformation' },
      { title: 'Pack Ultime', slug: 'pack-ultime' },
    ],
    sections: [
      {
        paragraphs: [
          'La séance individuelle coûte 50 €. Les packs permettent de baisser le prix à la séance tout en structurant votre engagement dans la durée : 5, 10 ou 20 séances. Lequel choisir ? Tout dépend de votre objectif et du temps que vous voulez y consacrer.',
        ],
      },
      {
        heading: 'Pack Initial — 5 séances d\'1h : 225 € (45 €/séance)',
        paragraphs: [
          'Le pack pour démarrer et ancrer de nouvelles habitudes. Sur 5 séances, on pose les bases, on apprend les bons mouvements et on observe les premiers résultats visibles. Idéal pour tester le coaching régulier ou pour un objectif ciblé (tonification, reprise).',
        ],
      },
      {
        heading: 'Pack Transformation — 10 séances d\'1h : 400 € (40 €/séance)',
        paragraphs: [
          'Le pack le plus demandé. Dix séances donnent le temps d\'installer une vraie routine, de progresser en force comme en endurance et d\'obtenir une transformation physique et mentale complète. C\'est aussi 100 € d\'économie par rapport au prix unitaire.',
        ],
      },
      {
        heading: 'Pack Ultime — 20 séances d\'1h : 700 € (35 €/séance)',
        paragraphs: [
          'Pour un objectif ambitieux ou un ancrage durable : l\'offre la plus rentable (300 € d\'économie vs séances à l\'unité). Le suivi long permet d\'ajuster régulièrement le programme et de rendre les habitudes sportives naturelles.',
        ],
      },
      {
        heading: 'Comment choisir votre pack ?',
        list: [
          'Vous débutez ou voulez tester → séance découverte 35 € ou Pack Initial',
          'Vous voulez des résultats complets sur 2-3 mois → Pack Transformation',
          'Vous visez un objectif long terme → Pack Ultime',
          'Paiement échelonné possible avec Klarna 3x sans frais',
        ],
      },
    ],
    faq: [
      {
        q: 'Quel pack de coaching offre le meilleur prix par séance ?',
        a: 'Le Pack Ultime (20 séances) ramène le prix à 35 € la séance, soit le meilleur tarif, avec 700 € au total.',
      },
      {
        q: 'Peut-on payer un pack en plusieurs fois ?',
        a: 'Oui, le paiement en 3 fois sans frais avec Klarna est disponible en ligne lors de la réservation.',
      },
      {
        q: 'Les séances du pack doivent-elles être utilisées rapidement ?',
        a: 'Elles sont planifiées ensemble avec Sabrina selon votre rythme, de préférence à 1 ou 2 séances par semaine pour des résultats réguliers.',
      },
    ],
  },
  {
    slug: 'coaching-en-groupe-duo-trio-bootcamp',
    title: 'Coaching sportif en groupe : Duo, Trio ou Small Group Bootcamp',
    metaDescription:
      'Coaching Duo (25 €/pers), Trio (20 €/pers) ou Small Group Bootcamp (15 €/pers, min. 5 personnes) : prix, ambiance et conseils pour choisir la formule collective dans le Var.',
    category: 'Coaching',
    date: '2026-12-21',
    readTime: '4 min',
    excerpt:
      'S\'entraîner à plusieurs booste la motivation et fait baisser le prix. Duo, Trio ou Bootcamp : découvrez quelle formule collective vous correspond.',
    image: '/img/blog/coaching-en-groupe-duo-trio-bootcamp.jpg',
    imageAlt: 'Coaching en groupe : Duo, Trio, Bootcamp — blog Sab-Fit',
    relatedServices: [
      { title: 'Coaching Duo', slug: 'coaching-duo' },
      { title: 'Coaching Trio', slug: 'coaching-trio' },
      { title: 'Small Group Bootcamp', slug: 'small-group-bootcamp' },
    ],
    sections: [
      {
        paragraphs: [
          'Certaines personnes progressent mieux à plusieurs : la motivation se transmet, on se dépasse pour le groupe et l\'ambiance rend les séances plus fun. Sab-Fit propose trois formules collectives, à domicile ou en extérieur dans le Var (83).',
        ],
      },
      {
        heading: 'Coaching Duo — 50 € la séance (25 €/personne)',
        paragraphs: [
          'À deux, avec un partenaire, un ami ou un collègue : la même séance d\'1h que le coaching individuel, adaptée à deux niveaux, avec un esprit de challenge sympa. Le prix par personne est divisé par deux.',
        ],
      },
      {
        heading: 'Coaching Trio — 60 € la séance (20 €/personne)',
        paragraphs: [
          'À trois, l\'énergie du groupe est encore plus forte. Idéal pour les amis ou collègues qui veulent se motiver ensemble, avec des exercices adaptables à chacun.',
        ],
      },
      {
        heading: 'Small Group Bootcamp — 15 €/personne (min. 5 participants)',
        paragraphs: [
          'Le format collectif le plus accessible : entraînement type bootcamp en petit groupe (minimum 5 personnes), idéal pour les team buildings, les groupes d\'amis ou les structures. Parfait pour découvrir l\'activité physique dans une ambiance motivante.',
        ],
      },
      {
        heading: 'Quelle formule choisir ?',
        list: [
          'Vous voulez un suivi personnalisé à deux → Duo',
          'Vous êtes un petit groupe d\'amis → Trio',
          'Vous voulez le prix le plus accessible et l\'énergie de groupe → Bootcamp',
        ],
      },
    ],
    faq: [
      {
        q: 'Combien coûte le coaching sportif en groupe ?',
        a: 'Chez Sab-Fit, le Coaching Duo est à 50 € la séance (25 €/personne), le Trio à 60 € (20 €/personne) et le Small Group Bootcamp à 15 € par personne (minimum 5 participants).',
      },
      {
        q: 'Le Bootcamp est-il adapté aux débutants ?',
        a: 'Oui, l\'intensité est adaptée au niveau de chaque participant. Le groupe est motivant et permet de progresser à son rythme.',
      },
      {
        q: 'Où se déroulent les séances de groupe ?',
        a: 'À domicile ou en extérieur dans le Var (83), notamment Toulon, Hyères et La Seyne-sur-Mer, selon vos préférences.',
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
