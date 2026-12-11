/* Respiro — contenuti. Testi originali; fonti delle strategie indicate in STRATEGIE. */

const TRIGGERS = [
  { id: 'caffe', label: 'Il caffè', plan: 'Se bevo il caffè, allora lo bevo in piedi in un posto diverso dal solito e intanto scrivo a qualcuno.' },
  { id: 'pasti', label: 'Dopo mangiato', plan: 'Se finisco di mangiare, allora mi alzo subito da tavola e mi lavo i denti.' },
  { id: 'stress', label: 'Stress e nervi', plan: 'Se sento salire lo stress, allora apro Respiro e faccio un minuto di respiro guidato.' },
  { id: 'alcol', label: 'Un bicchiere', plan: 'Se bevo alcol, allora tengo il bicchiere nella mano con cui fumavo e resto vicino a chi non fuma.' },
  { id: 'pausa', label: 'Le pause al lavoro', plan: 'Se arriva la pausa, allora esco a camminare cinque minuti con una bottiglia d’acqua.' },
  { id: 'noia', label: 'La noia', plan: 'Se mi annoio, allora faccio una partita in Respiro o chiamo qualcuno.' },
  { id: 'auto', label: 'In auto o in viaggio', plan: 'Se salgo in macchina, allora metto un podcast e tengo gomme da masticare a portata di mano.' },
  { id: 'altri', label: 'Chi fuma vicino a me', plan: 'Se qualcuno fuma vicino a me, allora dico “ho smesso” e mi sposto di qualche passo.' },
  { id: 'sveglia', label: 'Al risveglio', plan: 'Se mi sveglio, allora vado subito in doccia, prima di qualsiasi altra cosa.' },
  { id: 'sera', label: 'La sera sul divano', plan: 'Se sono sul divano la sera, allora tengo le mani occupate: un tè, un gioco, qualcosa da disegnare.' },
  { id: 'telefono', label: 'Al telefono', plan: 'Se faccio una telefonata lunga, allora cammino per casa e tengo una penna in mano.' },
  { id: 'emozioni', label: 'Tristezza o rabbia', plan: 'Se mi salgono tristezza o rabbia, allora do un nome a quello che provo e lo scrivo nel diario di Respiro.' }
];

const REASONS = [
  'Respirare meglio', 'Più soldi per me', 'Sentire di nuovo sapori e odori', 'Non dipendere più da niente',
  'Per chi mi vuole bene', 'Fare sport senza fiatone', 'La mia pelle e i miei denti', 'Vivere più a lungo',
  'Non puzzare di fumo', 'Dare l’esempio'
];

const AIDS = [
  { id: 'ecig', label: 'Sigaretta elettronica con nicotina' },
  { id: 'farmaco', label: 'Citisina o vareniclina, con il medico' },
  { id: 'nrt', label: 'Cerotto più gomme o pastiglie' },
  { id: 'supporto', label: 'Telefono Verde o centro antifumo' },
  { id: 'nessuno', label: 'Per ora solo l’app' }
];

const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];

/* Percorso a tappe: from/to in giorni dal giorno X (negativi = prima). */
const STAGES = [
  { id: 1, from: -999, to: -1, when: 'Prima del giorno X', title: 'Prepararsi bene',
    text: 'Chi si prepara arriva al giorno X con un piano, non solo con la forza di volontà. Qui scegli gli aiuti, conosci i tuoi momenti a rischio e scrivi i piani “se… allora”.',
    tasks: [
      { id: 'p1', t: 'Scrivi i tuoi motivi per smettere', go: 'motivi' },
      { id: 'p2', t: 'Segna nel diario le sigarette di 2–3 giorni, con il momento', go: 'diario' },
      { id: 'p3', t: 'Controlla i tuoi piani “se… allora”', go: 'piani' },
      { id: 'p4', t: 'Scegli un aiuto: chiedi al medico o al Telefono Verde', go: 'aiuti' },
      { id: 'p5', t: 'Dillo a una persona e salvala tra i contatti', go: 'impostazioni' },
      { id: 'p6', t: 'Prova una volta il pulsante “Ho voglia di fumare”', go: 'sos' }
    ] },
  { id: 2, from: 0, to: 0, when: 'Il giorno X', title: 'L’ultima sigaretta',
    text: 'Oggi conta solo una regola: neanche un tiro. Le voglie arriveranno a ondate e ognuna, se non la segui, si spegne da sola.',
    tasks: [
      { id: 'x1', t: 'Butta sigarette, accendini e posacenere' },
      { id: 'x2', t: 'Tieni a portata acqua, gomme e qualcosa per le mani' },
      { id: 'x3', t: 'Rileggi i tuoi motivi stasera', go: 'motivi' },
      { id: 'x4', t: 'Se usi un aiuto, inizialo oggi come indicato dal medico' }
    ] },
  { id: 3, from: 1, to: 14, when: 'Giorni 1–14', title: 'Le prime due settimane',
    text: 'È il tratto più intenso. La voglia arriva, sale e passa: impari a lasciarla passare senza combatterla. Ogni ondata superata rende più debole la prossima.',
    tasks: [
      { id: 'a1', t: 'Prova a “cavalcare” una voglia con la guida passo passo', go: 'sos' },
      { id: 'a2', t: 'Cambia la routine del caffè', go: 'piani' },
      { id: 'a3', t: 'Fai 5 minuti di movimento quando la voglia sale', go: 'sos' },
      { id: 'a4', t: 'Segna nel diario le voglie superate', go: 'diario' },
      { id: 'a5', t: 'Racconta a qualcuno come va' }
    ] },
  { id: 4, from: 15, to: 30, when: 'Settimane 3–4', title: 'Nuovi gesti',
    text: 'Le voglie si diradano, ma restano legate ai gesti di sempre. Ora sostituisci ogni gesto con uno nuovo e cominci a premiarti con i soldi risparmiati.',
    tasks: [
      { id: 'b1', t: 'Scegli un premio per il salvadanaio', go: 'salvadanaio' },
      { id: 'b2', t: 'Aggiungi un piano per un momento nuovo', go: 'piani' },
      { id: 'b3', t: 'Guarda nel diario quali sono i tuoi momenti più duri', go: 'diario' }
    ] },
  { id: 5, from: 31, to: 90, when: 'Mesi 2–3', title: 'Le situazioni a rischio',
    text: 'Le ricadute arrivano spesso quando sembra tutto passato: una festa, un brutto giorno, un bicchiere in più. Le prepari prima che arrivino.',
    tasks: [
      { id: 'c1', t: 'Prepara un piano per feste e alcol', go: 'piani' },
      { id: 'c2', t: 'Prepara un piano per una giornata storta', go: 'piani' },
      { id: 'c3', t: 'Leggi cosa fare se scivoli', go: 'strategie' }
    ] },
  { id: 6, from: 91, to: 99999, when: 'Dal quarto mese', title: 'Aria tua',
    text: 'Il percorso è fatto. Respiro resta qui per le giornate storte e per ricordarti quanta strada hai fatto.',
    tasks: [
      { id: 'd1', t: 'Rileggi i motivi di quando hai iniziato', go: 'motivi' },
      { id: 'd2', t: 'Tieni il pulsante della voglia a portata, per sicurezza' }
    ] }
];

/* Strategie con le prove migliori disponibili. level: alta | moderata | promettente | ridotta */
const STRATEGIE = [
  { id: 'aiuti', title: 'Farsi aiutare da un prodotto', level: 'alta',
    short: 'Sigaretta elettronica con nicotina, citisina, vareniclina e terapia sostitutiva combinata sono gli aiuti più efficaci.',
    body: [
      'Una grande revisione Cochrane ha confrontato tutti gli aiuti studiati: i più efficaci sono la sigaretta elettronica con nicotina, la vareniclina e la citisina, seguiti dall’uso combinato di due forme di nicotina (un cerotto più una gomma o una pastiglia).',
      'In quegli studi, su 100 persone che provano senza aiuti smettono in circa 6; con uno di questi aiuti il numero sale più o meno al doppio.',
      'In Italia la citisina (Recigar) è rimborsata dal Servizio sanitario dal 2026 quando la prescrive un centro antifumo. La vareniclina è tornata in commercio nel 2025.',
      'Respiro non dà dosi né consigli sui farmaci: la scelta va fatta con il medico o con un centro antifumo.'
    ],
    how: 'Parlane con il medico di base o chiama il Telefono Verde contro il Fumo.',
    go: 'aiuti',
    src: [
      { t: 'Cochrane: farmaci e sigarette elettroniche (2023)', u: 'https://www.cochrane.org/CD015226/TOBACCO_how-effective-are-medications-and-e-cigarettes-quitting-smoking-and-what-works-best' },
      { t: 'Cochrane: sigarette elettroniche (aggiornata 2025)', u: 'https://www.cochrane.org/CD010216' }
    ] },
  { id: 'counselling', title: 'Avere qualcuno che ti segue', level: 'alta',
    short: 'Il supporto di un esperto, anche al telefono, aumenta le probabilità di farcela, con o senza farmaci.',
    body: [
      'Le revisioni Cochrane sul supporto comportamentale mostrano con alta certezza che il counselling aiuta a smettere, sia da solo sia insieme agli aiuti farmacologici.',
      'In Italia il Telefono Verde contro il Fumo dell’Istituto Superiore di Sanità è gratuito e anonimo, e ti indica il centro antifumo più vicino.'
    ],
    how: 'Chiama l’800 554088, dal lunedì al venerdì, dalle 10 alle 16.',
    go: 'aiuti',
    src: [{ t: 'Cochrane: supporto comportamentale (2021)', u: 'https://www.cochrane.org/CD013229' }] },
  { id: 'act', title: 'Lasciar passare la voglia invece di combatterla', level: 'moderata',
    short: 'Accettare la voglia e osservarla come un’onda funziona meglio che cercare di scacciarla.',
    body: [
      'È l’approccio dell’Acceptance and Commitment Therapy (ACT). In un grande studio su più di 2.400 persone, un’app basata su ACT ha aiutato a smettere più di un’app basata sulle indicazioni classiche, che insegnavano a evitare i momenti a rischio.',
      'L’effetto passava proprio dall’accettare le sensazioni e le emozioni che spingono a fumare.',
      'In Respiro lo trovi nella guida “Cavalca l’onda” dentro il pulsante della voglia.'
    ],
    how: 'Quando arriva la voglia: notala, dalle un voto, respira, guardala calare.',
    go: 'sos',
    src: [{ t: 'Studio iCanQuit, JAMA Internal Medicine (2020)', u: 'https://pubmed.ncbi.nlm.nih.gov/32955554/' }] },
  { id: 'piani', title: 'Piani “se… allora”', level: 'moderata',
    short: 'Decidere prima cosa fare in ogni momento a rischio rende la scelta quasi automatica.',
    body: [
      'Si chiamano intenzioni di implementazione: “Se succede X, allora faccio Y”. Una meta-analisi di 12 studi ha trovato che chi li usa smette più spesso di chi non li usa.',
      'Funzionano perché la decisione è già presa quando arriva il momento difficile.'
    ],
    how: 'Scrivi un piano per ognuno dei tuoi momenti a rischio e rileggili ogni tanto.',
    go: 'piani',
    src: [{ t: 'McWilliams e colleghi, Health Psychology (2019)', u: 'https://pubmed.ncbi.nlm.nih.gov/31414843/' }] },
  { id: 'incentivi', title: 'Premiarti con i soldi risparmiati', level: 'alta',
    short: 'Le ricompense economiche legate al non fumare aiutano a smettere e a restare senza fumo.',
    body: [
      'La revisione Cochrane del 2025 ha trovato con alta certezza che gli incentivi economici (soldi, buoni o depositi messi da parte da sé) aumentano le probabilità di smettere a lungo termine.',
      'Nel salvadanaio di Respiro scegli un premio: i soldi che non spendi in sigarette si accumulano verso quell’obiettivo.'
    ],
    how: 'Scegli un premio concreto e guarda il salvadanaio riempirsi.',
    go: 'salvadanaio',
    src: [{ t: 'Cochrane: incentivi per smettere (2025)', u: 'https://www.cochrane.org/CD004307/TOBACCO_do-incentives-help-people-quit-smoking' }] },
  { id: 'messaggi', title: 'Messaggi di supporto', level: 'moderata',
    short: 'Ricevere messaggi brevi e regolari durante il percorso aiuta a non mollare.',
    body: [
      'Secondo Cochrane, i programmi di messaggi automatici aumentano le probabilità di smettere rispetto a un supporto minimo, e aggiungono un beneficio anche quando si usano altri aiuti.',
      'Per questo il coach di Respiro ti scrive ogni giorno e puoi scegliere gli orari dei promemoria.'
    ],
    how: 'Tieni attivi i promemoria nei tuoi momenti più difficili.',
    go: 'coach',
    src: [{ t: 'Cochrane: messaggi e app sul cellulare (2019)', u: 'https://www.cochrane.org/CD006611/TOBACCO_mobile-phone-based-interventions-smoking-cessation' }] },
  { id: 'metodo', title: 'Di colpo o scalando: scegli tu', level: 'moderata',
    short: 'Ridurre prima di smettere porta a risultati simili allo smettere di colpo.',
    body: [
      'Le linee guida di solito consigliano di smettere in un giorno preciso. Una revisione Cochrane ha però trovato che chi riduce gradualmente verso un giorno X smette più o meno quanto chi smette di colpo.',
      'Conta avere un giorno X e arrivarci: scegli il metodo che senti più tuo.'
    ],
    how: 'Puoi cambiare metodo nelle impostazioni.',
    go: 'impostazioni',
    src: [{ t: 'Cochrane: ridurre per smettere (2019)', u: 'https://www.cochrane.org/CD013183/TOBACCO_which-way-quit-smoking-cutting-down-first-or-quitting-all-once' }] },
  { id: 'movimento', title: 'Muoversi quando sale la voglia', level: 'ridotta',
    short: 'Pochi minuti di movimento riducono la voglia per un po’; da soli non bastano a smettere.',
    body: [
      'Gli studi su una singola sessione di esercizio mostrano che la voglia e i sintomi d’astinenza calano subito e restano più bassi fino a circa 50 minuti.',
      'I programmi di esercizio, invece, non hanno mostrato di aumentare da soli le probabilità di smettere: usalo come strumento per il momento, non come piano.'
    ],
    how: 'Nel pulsante della voglia trovi 3 minuti di movimento guidato.',
    go: 'sos',
    src: [
      { t: 'Revisione sugli effetti immediati dell’esercizio (Addiction, 2007)', u: 'https://pubmed.ncbi.nlm.nih.gov/17286639/' },
      { t: 'Cochrane: esercizio per smettere (2019)', u: 'https://www.cochrane.org/CD002295' }
    ] },
  { id: 'scivolata', title: 'Se scivoli, non ricominciare da zero', level: 'pratica',
    short: 'Una sigaretta è un incidente da capire, non la prova che hai fallito.',
    body: [
      'Molte persone ci riescono dopo qualche tentativo. Dopo una scivolata la cosa più utile è capire cosa l’ha scatenata e aggiornare il piano per quel momento.',
      'In Respiro, dopo “Ho fumato” scegli tu se continuare il percorso o ripartire con un nuovo giorno X.'
    ],
    how: 'Usa “Ho fumato” per registrarla e aggiornare il piano.',
    go: 'lapse',
    src: [] }
];

const LEVELS = {
  alta: { label: 'Prove forti', cls: 'lv-alta' },
  moderata: { label: 'Prove buone', cls: 'lv-mod' },
  ridotta: { label: 'Aiuta sul momento', cls: 'lv-rid' },
  pratica: { label: 'Buona pratica', cls: 'lv-rid' }
};

/* Messaggi del coach, per tappa. {n} = nome */
const COACH_DAILY = {
  1: [
    'Ciao {n}. Prepararsi non è rimandare: è la parte che rende il giorno X più leggero.',
    'Oggi osserva le tue sigarette: quando, dove, con chi. Ognuna ti dice qualcosa sui tuoi momenti a rischio.',
    'Hai già pensato a un aiuto? Il Telefono Verde contro il Fumo ti risponde gratis, dal lunedì al venerdì.',
    'Scegli tre motivi che senti davvero. Li rileggerai nei momenti difficili.'
  ],
  2: [
    'È il tuo giorno X. Una regola sola, oggi: neanche un tiro.',
    'Le voglie di oggi saranno forti e brevi. Il pulsante rosso è qui per ognuna.'
  ],
  3: [
    'Ogni voglia che lasci passare insegna al cervello che non serve fumare per stare bene.',
    'Il caffè senza sigaretta all’inizio sembra incompleto. Fra qualche settimana sarà solo un caffè.',
    'Se oggi hai i nervi più tesi del solito è normale: è l’astinenza che lavora, e passa.',
    'Mangia qualcosa a orari regolari e bevi acqua: la fame a volte si traveste da voglia di fumare.',
    'Una voglia dura pochi minuti. Tu ne hai a disposizione molti di più.',
    'Stasera rileggi i tuoi motivi. Sono la tua bussola.',
    'Sei nella parte più dura. Ogni giorno qui conta doppio.'
  ],
  4: [
    'Le voglie si diradano. Quelle che restano sono attaccate a gesti precisi: cambiali uno alla volta.',
    'Guarda il salvadanaio: quei soldi sono tuoi, spendili per qualcosa che ti fa stare bene.',
    'Se un momento ti mette ancora in difficoltà, scrivi un piano nuovo per quel momento.'
  ],
  5: [
    'Le feste e le serate con un bicchiere in più sono i momenti a rischio di questa fase. Hai un piano?',
    'Non c’è “una sola” sigaretta. Se ti viene il pensiero, notalo e lascialo passare.',
    'Hai fatto molta strada. Prenditi un momento per accorgertene.'
  ],
  6: [
    'Aria tua. Respiro resta qui per le giornate storte.',
    'Se un giorno torna la voglia, non vuol dire che hai sbagliato qualcosa: è un’onda, come le altre.'
  ]
};

const COACH_REPLIES = {
  'Ho voglia di fumare': [
    'Ok, è un’onda. Apri il pulsante della voglia: respiriamo insieme per qualche minuto.',
    'sos'
  ],
  'Ho fumato una sigaretta': [
    'Una sigaretta non cancella il percorso fatto. Capiamo cosa è successo, così il prossimo momento simile lo prepari meglio.',
    'lapse'
  ],
  'Ho i nervi tesi': [
    'L’irritabilità è uno dei sintomi più comuni dell’astinenza e di solito si attenua nelle prime settimane. Prova un minuto di respiro lento o qualche minuto di camminata.',
    null
  ],
  'Ho paura di ingrassare': [
    'È una paura comune. Mangiare a orari regolari, tenere a portata spuntini leggeri e muoversi un po’ ogni giorno aiuta. Ricorda che smettere di fumare resta una delle scelte migliori per il corpo.',
    null
  ],
  'Dammi un’idea': [
    'Tieni qualcosa tra le dita: una penna, un elastico, un mazzo di chiavi. Spesso manca il gesto, non solo la nicotina.',
    null
  ],
  'Perché ho smesso?': [
    '__reasons__',
    'motivi'
  ]
};

const MOVES = [
  { t: 'Marcia sul posto, ginocchia alte', s: 45 },
  { t: 'Piegamenti sulle gambe, lenti', s: 45 },
  { t: 'Scale o camminata veloce', s: 60 },
  { t: 'Allunga le braccia verso l’alto e respira', s: 30 }
];

const SURF_STEPS = [
  { t: 'Fermati e nota la voglia', d: 'Non devi fare niente, solo accorgerti che c’è. Dille: “eccoti”.' },
  { t: 'Dove la senti nel corpo?', d: 'Gola, petto, mani, stomaco? Descrivila come se la vedessi da fuori: calda, stretta, pulsante.' },
  { t: 'Respira dentro quella zona', d: 'Inspira lentamente verso il punto in cui la senti. Non spingerla via: lasciale spazio.' },
  { t: 'Guarda l’onda', d: 'Sale, arriva in cima, poi cala. Tu resti sulla tavola. Nota anche i piccoli cambiamenti.' },
  { t: 'Torna a quello che conta', d: 'Pensa a uno dei tuoi motivi. Poi scegli la prossima cosa da fare, anche piccola.' }
];
