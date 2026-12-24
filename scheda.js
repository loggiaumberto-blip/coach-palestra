/* Coach Palestra – la scheda.
   Quando la scheda cambia si aggiorna solo questo file (e si alza VERSIONE in sw.js).
   recupero in secondi · partenza = «Riparti da» (null = «da provare»)
   molt = per quanto moltiplicare kg × ripetizioni nel volume (2 manubri = 2, «per lato» = 2, 2 manubri e per gamba = 4)
   I giorni possono cambiare il numero di serie di un esercizio: giorni.X.serie = { id: n } */

const SCHEDA = {
  nome: 'Upper / Lower (dal 21/12/2026)',
  // quanti giorni a settimana (si sceglie in «Altro»): 3 = un solo Lower, per prendere continuità; 4 = Upper/Lower ×2
  programmi: {
    3: { nome: '3 giorni', rotazione: ['U1', 'L', 'U2'] },
    4: { nome: '4 giorni', rotazione: ['U1', 'L1', 'U2', 'L2'] }
  },
  regole: {
    primeSettimane: 14, // giorni con «2–3 ripetizioni in canna»
    progressione: 'Doppia progressione: ogni esercizio ha un intervallo (es. 8–12). Resta allo stesso peso e aggiungi ripetizioni; quando in TUTTE le serie arrivi al massimo dell\'intervallo, la volta dopo sali di peso e riparti dal basso. Se il peso dopo è molto più alto (cavi e macchine di 5 in 5, manubri di 2,5 in 2,5) l\'app ti chiede qualche ripetizione in più e poi sale a scalini: prima una serie al peso nuovo, poi due, poi tutte. Se mancano ripetizioni sotto il minimo, resti o scendi.',
    dolore: 'Fatica e bruciore nel muscolo vanno bene. Dolore in un\'articolazione, pungente o che peggiora serie dopo serie no: scendi meno in profondità, alleggerisci o per oggi cambia esercizio.'
  },

  giorni: {
    U1: {
      nome: 'Upper 1', sotto: 'Panca piana, rematore, spalle, braccia ai cavi',
      mobilita: [
        'Vogatore, ellittica o cyclette 8–10 minuti, ritmo che ti scalda ma ti fa parlare',
        'Circonduzioni delle braccia ×10 avanti e ×10 indietro',
        'Band pull-apart con elastico leggero ×15',
        'Rotazioni esterne della spalla con elastico ×12 per lato',
        'Apertura toracica a terra (libro che si apre) ×8 per lato',
        'Piegamenti sulle braccia facili ×8'
      ],
      esercizi: ['pancamanubri', 'rematoremanubrio', 'shoulderpress', 'trazioni', 'alzatecavo', 'crocicavo', 'supersetcavo', 'estensionecavo']
    },
    L1: {
      nome: 'Lower 1', sotto: 'Squat, stacchi rumeni, macchine, addome',
      mobilita: [
        'Cyclette o tapis roulant in salita 8–10 minuti',
        'Circonduzioni delle anche ×10 per lato',
        'Caviglia al muro: ginocchio in avanti oltre la punta ×10 per lato',
        'Ponte glutei ×10, tieni 1" in alto',
        'Hip hinge con un bastone lungo la schiena ×10',
        'Squat a corpo libero lento ×10'
      ],
      esercizi: ['squat', 'rumeni', 'legext', 'legcurl', 'polpacci', 'addomeL1'],
      serie: { legcurl: 2 }
    },
    /* Lower unico della scheda a 3 giorni (24/12): lungo come gli Upper. Trap bar in pausa: con squat e rumeni pesa troppo sulla schiena bassa */
    L: {
      nome: 'Lower', sotto: 'Squat, stacchi rumeni, affondi, macchine, addome',
      mobilita: [
        'Cyclette o tapis roulant in salita 8–10 minuti',
        'Circonduzioni delle anche ×10 per lato',
        'Caviglia al muro: ginocchio in avanti oltre la punta ×10 per lato',
        'Ponte glutei ×10, tieni 1" in alto',
        'Hip hinge con un bastone lungo la schiena ×10',
        'Squat a corpo libero lento ×10'
      ],
      esercizi: ['squat', 'rumeni', 'affondi', 'legcurl', 'legext', 'polpacci', 'addomecavo', 'addomeplank'],
      rientro: { giorni: 28, serie: 2 } // gambe ferme da 28+ giorni: la prima volta 2 serie per esercizio
    },
    U2: {
      nome: 'Upper 2', sotto: 'Panca 30°, chin-up, dips, spalle, braccia con la EZ',
      mobilita: [
        'Vogatore o ellittica 8–10 minuti',
        'Gatto-mucca a quattro zampe ×8',
        'Wall slide: schiena al muro, braccia a W che salgono a Y ×10',
        'Rotazioni esterne della spalla con elastico ×12 per lato',
        'Appeso alla sbarra 20", spalle attive (tirate giù)',
        'Piegamenti sulle braccia facili ×8'
      ],
      esercizi: ['panca30', 'chinup', 'dips', 'trx', 'alzate', 'facepull', 'supersetez']
    },
    L2: {
      nome: 'Lower 2', sotto: 'Trap bar, affondi, macchine, addome',
      mobilita: [
        'Cyclette o tapis roulant in salita 8–10 minuti',
        'Gatto-mucca a quattro zampe ×8',
        'Ponte glutei ×10, tieni 1" in alto',
        'Hip hinge con un bastone lungo la schiena ×10',
        'Affondi dinamici senza peso ×5 per gamba',
        'Caviglia al muro ×10 per lato'
      ],
      // addome (21/12): crunch al cavo con il peso al posto delle ginocchia al petto, poi il plank
      esercizi: ['trapbar', 'affondi', 'legcurl', 'legext', 'polpacci', 'addomecavo', 'addomeplank']
    },

    /* Giorni della scheda vecchia (fino al 20/12/2026): restano per lo storico */
    A: { vecchio: true, nome: 'Gambe + petto', mobilita: [], esercizi: ['squat', 'panca30', 'dips', 'affondi', 'legext', 'polpacci', 'addomeA'] },
    B: { vecchio: true, nome: 'Tirata + petto', mobilita: [], esercizi: ['trapbar', 'rematore', 'trazioni', 'trx', 'pancamanubri', 'croci', 'legcurl', 'addomeB'] },
    C: { vecchio: true, nome: 'Spalle + braccia', mobilita: [], esercizi: ['military', 'shoulderpress', 'facepull', 'chinup', 'pushdown', 'curlez', 'frenchez'] }
  },

  esercizi: {
    /* ======================= UPPER 1 ======================= */
    pancamanubri: {
      nome: 'Panca piana manubri', tipo: 'kg', attrezzo: 'manubri', molt: 2,
      serie: 3, ripMin: 6, ripMax: 10, recupero: 120,
      partenza: null, incremento: 2, passo: 1, inizio: 12, unita: 'kg per manubrio',
      tecnica: {
        muscoli: 'Petto (grande pettorale), spalla davanti, tricipiti.',
        prepara: [
          'Siediti in fondo alla panca piana con i manubri in piedi sulle cosce.',
          'Sdraiati e porta su i manubri aiutandoti con una spinta delle ginocchia, uno per volta se serve.',
          'Stringi le scapole tra loro e tirale verso il basso (come per metterle nelle tasche dietro): il petto si alza un po\'.',
          'Piedi piantati a terra, sedere e testa appoggiati alla panca.'
        ],
        esegui: [
          'Parti a braccia tese sopra il petto, polsi dritti sopra i gomiti.',
          'Scendi in 2–3 secondi con i gomiti a circa 45–60° dal busto: visti dall\'alto il corpo e le braccia fanno una freccia, non una T.',
          'Fermati quando i manubri arrivano ai lati del petto e senti allungare il pettorale (senza dolore alla spalla).',
          'Spingi su e un po\' verso l\'interno, finché le braccia sono quasi tese. I manubri si avvicinano ma non si sbattono.'
        ],
        errori: [
          'Gomiti larghi a 90° (a T): la spalla davanti lavora in una posizione scomoda e con il tempo può infiammarsi.',
          'Scendere di colpo e rimbalzare: perdi il controllo proprio dove il pettorale e la spalla sono più allungati, il punto più a rischio di strappi.',
          'Sedere che si stacca o schiena molto inarcata per finire la serie: il carico passa sulla schiena bassa. Vuol dire che il peso è troppo.',
          'Polsi piegati all\'indietro: il peso pesa sul polso invece che sull\'avambraccio, e arriva il dolore al polso.',
          'Lasciar cadere i manubri di lato a fine serie: puoi strappare il pettorale o la spalla, e colpire qualcuno.'
        ],
        respiro: 'Inspira mentre scendi, trattieni un attimo in basso, espira mentre spingi.',
        consiglio: 'Finita la serie porta i manubri sul petto, alza le ginocchia e usa il loro peso per tornare seduto: è il modo sicuro di rialzarsi.'
      }
    },
    rematoremanubrio: {
      nome: 'Rematore con manubrio', tipo: 'kg', attrezzo: 'manubri', molt: 2,
      serie: 3, ripMin: 8, ripMax: 12, ripNota: 'per lato', recupero: 90, nuovo: 'al posto del rematore con bilanciere',
      partenza: null, incremento: 2, passo: 1, inizio: 14, unita: 'kg (un manubrio)',
      tecnica: {
        muscoli: 'Dorsale (il «gran dorsale», ai lati della schiena), parte alta della schiena tra le scapole, spalla dietro, bicipite.',
        prepara: [
          'Mano e ginocchio dello stesso lato appoggiati su una panca piana; l\'altro piede a terra, un po\' in fuori, per stare stabile.',
          'Schiena dritta (né curva né inarcata), busto quasi parallelo al pavimento, sguardo verso il pavimento poco avanti.',
          'Il manubrio pende a braccio teso sotto la spalla. La spalla è lontana dall\'orecchio.'
        ],
        esegui: [
          'Tira il manubrio verso l\'anca (non verso il petto) portando il gomito indietro e in alto, vicino al corpo.',
          'In alto stringi la scapola verso la colonna per 1 secondo.',
          'Scendi in 2 secondi fino al braccio teso: devi sentire il dorsale che si allunga.',
          'Fai tutte le ripetizioni con un braccio, poi cambi. Parti dal braccio più debole e fai lo stesso numero con l\'altro.'
        ],
        errori: [
          'Ruotare il busto per tirare su il manubrio: è slancio, il dorsale lavora meno e la schiena bassa si torce sotto carico.',
          'Schiena curva «a gobba»: il peso tira sulla colonna invece che sui muscoli, rischio di mal di schiena.',
          'Tirare verso il petto con il gomito largo: lavorano più trapezio e spalla, e la spalla davanti può dare fastidio.',
          'Spalla che sale verso l\'orecchio: lavora il collo (trapezio alto) e non la schiena.',
          'Mezze ripetizioni senza distendere il braccio: perdi la parte in cui il dorsale si allunga, quella che lo fa crescere di più.'
        ],
        respiro: 'Espira mentre tiri, inspira mentre scendi.',
        consiglio: 'Pensa di «mettere il gomito nella tasca dei pantaloni». Il peso che segni è quello del manubrio, e le ripetizioni sono per ogni braccio.'
      }
    },
    shoulderpress: {
      nome: 'Shoulder press manubri seduto', tipo: 'kg', attrezzo: 'manubri', molt: 2,
      serie: 3, ripMin: 8, ripMax: 10, recupero: 90,
      partenza: null, incremento: 2, passo: 1, inizio: 8, unita: 'kg per manubrio',
      tecnica: {
        muscoli: 'Spalle (soprattutto la parte davanti e laterale), tricipiti, trapezio.',
        prepara: [
          'Panca con lo schienale verticale o una tacca più indietro (circa 80–90°).',
          'Siediti con schiena e testa appoggiate allo schienale, piedi larghi e piantati a terra.',
          'Porta i manubri all\'altezza delle spalle con una spinta delle ginocchia, uno per volta.',
          'Palmi in avanti o un po\' girati verso l\'interno (come ti è più comodo per la spalla). Gomiti leggermente avanti rispetto al busto, sotto i polsi.'
        ],
        esegui: [
          'Spingi in alto finché le braccia sono quasi tese, con i manubri sopra le spalle e un po\' vicini tra loro.',
          'Scendi in 2 secondi finché i manubri arrivano all\'altezza del mento o delle orecchie.',
          'Per tutta la serie la schiena resta attaccata allo schienale.'
        ],
        errori: [
          'Staccare la schiena dallo schienale e inarcarti: il peso scarica sulla schiena bassa. È proprio il fastidio che avevi nel military: se succede, il peso è troppo.',
          'Gomiti tutti aperti di lato e spinti indietro: la spalla lavora in una posizione stretta e può infiammarsi.',
          'Scendere di colpo o rimbalzare in basso: stress inutile sulla spalla.',
          'Sbattere i manubri in alto: perdi tensione e controllo, e ti sbilanci.'
        ],
        respiro: 'Espira mentre spingi, inspira mentre scendi.',
        consiglio: 'Con lo schienale la schiena è protetta, a patto di non staccarla. Meglio 2 kg in meno e la schiena appoggiata.'
      }
    },
    trazioni: {
      nome: 'Trazioni con elastico (presa prona)', tipo: 'elastico', attrezzo: 'sbarra',
      serie: 3, ripMin: 6, ripMax: 10, recupero: 90,
      alternativa: { nome: 'Lat machine', id: 'latmachine' },
      tecnica: {
        muscoli: 'Dorsali, bicipiti, muscoli tra le scapole; l\'addome tiene il corpo fermo.',
        prepara: [
          'Annoda l\'elastico alla sbarra (nodo a bocca di lupo) e tiralo per controllare che tenga.',
          'Sali su uno sgabello e metti un ginocchio o un piede nell\'elastico (con il piede ti aiuta di più).',
          'Palmi in avanti, mani un po\' più larghe delle spalle.',
          'Parti appeso a braccia tese, poi abbassa leggermente le spalle (spalle «attive», non appese come un sacco).'
        ],
        esegui: [
          'Tira portando i gomiti verso i fianchi finché il mento supera la sbarra.',
          'Porta il petto verso la sbarra, non allungare il mento.',
          'Scendi in 2–3 secondi fino alle braccia tese.'
        ],
        errori: [
          'Dondolare o scalciare per salire: lavorano meno i muscoli e la spalla prende strattoni.',
          'Mezze ripetizioni senza tornare a braccia tese: i dorsali lavorano solo a metà.',
          'Lasciarti cadere giù di colpo: gomiti e spalle prendono un colpo, e l\'elastico può schioccare.',
          'Mento proteso verso la sbarra: tira il collo e non fa salire di più.',
          'Elastico appoggiato male: se scivola via dal piede ti colpisce. Controllalo prima di ogni serie.'
        ],
        respiro: 'Espira mentre sali, inspira mentre scendi.',
        consiglio: 'Va bene anche la macchina per le trazioni assistite, se c\'è. L\'obiettivo è arrivare un giorno a «Senza elastico».'
      }
    },
    alzatecavo: {
      nome: 'Alzate laterali al cavo', tipo: 'kg', attrezzo: 'cavo', molt: 2,
      serie: 3, ripMin: 12, ripMax: 15, ripNota: 'per lato', recupero: 60, nuovo: 'spalle larghe, un braccio alla volta',
      partenza: null, incremento: 2.5, passo: 2.5, inizio: 5, unita: 'kg al cavo',
      tecnica: {
        muscoli: 'Deltoide laterale: la parte della spalla che dà la «larghezza».',
        prepara: [
          'Carrucola in basso del tutto, con la maniglia singola.',
          'Mettiti di fianco alla macchina e prendi la maniglia con la mano più lontana: il cavo passa davanti al corpo.',
          'Con l\'altra mano tieniti alla macchina e inclinati appena dalla parte opposta.',
          'Gomito leggermente piegato, e resta così per tutta la serie.'
        ],
        esegui: [
          'Alza il braccio di lato finché la mano arriva all\'altezza della spalla (braccio parallelo al pavimento).',
          'Guida con il gomito: la mano non va più alta del gomito. Pollice e mignolo alla stessa altezza, senza girare il pollice in giù.',
          'Tieni 1 secondo in alto, poi scendi in 2–3 secondi fino a vicino all\'anca. Il cavo tiene il muscolo in tensione anche in basso.',
          'Finisci tutte le ripetizioni con un braccio, poi giri e fai l\'altro.'
        ],
        errori: [
          'Alzare la spalla verso l\'orecchio (scrollata): lavora il trapezio invece della spalla, e in alto la spalla può pizzicare.',
          'Dare slancio con il busto: il peso è troppo e la spalla non lavora.',
          'Salire molto sopra la spalla: il deltoide laterale non lavora di più e aumenta il rischio di pizzicare la spalla.',
          'Girare il pollice in giù («versare la brocca»): ruota la spalla verso l\'interno, posizione che in molte persone dà fastidio.'
        ],
        respiro: 'Espira mentre alzi, inspira mentre scendi.',
        consiglio: 'Qui il peso è basso per forza: 5 kg al cavo sono già tanti. Il numero sale piano, si cresce soprattutto aggiungendo ripetizioni.'
      }
    },
    crocicavo: {
      nome: 'Croci al cavo', tipo: 'kg', attrezzo: 'cavo', molt: 2,
      serie: 2, ripMin: 12, ripMax: 15, recupero: 60, nuovo: 'più petto, ai cavi',
      partenza: null, incremento: 2.5, passo: 2.5, inizio: 5, unita: 'kg per lato',
      tecnica: {
        muscoli: 'Petto; la spalla davanti aiuta.',
        prepara: [
          'Due carrucole all\'altezza delle spalle o poco sopra, una maniglia per lato. Stesso peso sui due lati.',
          'Prendi le maniglie e fai un passo avanti, un piede davanti e uno dietro. Busto appena inclinato in avanti.',
          'Braccia aperte con i gomiti leggermente piegati: resteranno così per tutta la serie. Petto alto, spalle basse.'
        ],
        esegui: [
          'Porta le mani una verso l\'altra davanti al petto con un arco, come per abbracciare un albero.',
          'Stringi il petto per 1 secondo quando le mani si incontrano.',
          'Torna indietro in 2–3 secondi finché senti allungare il petto: le mani restano più o meno in linea con il corpo, non molto dietro.'
        ],
        errori: [
          'Piegare e distendere i gomiti a ogni ripetizione: diventa una spinta e lavora il tricipite invece del petto.',
          'Aprire troppo le braccia all\'indietro: la spalla davanti va in allungamento sotto carico, è il punto in cui si fa male.',
          'Peso così alto che i cavi ti tirano indietro: perdi l\'equilibrio e la spalla finisce in una posizione rischiosa.',
          'Spalle che salgono o si arrotolano in avanti quando chiudi: lavorano spalle e collo, meno il petto.'
        ],
        respiro: 'Inspira mentre apri, espira mentre chiudi.',
        consiglio: 'È un esercizio «di sensazione»: scegli il peso con cui controlli bene il ritorno. Il peso che segni è quello di un lato.'
      }
    },
    pushdown: {
      nome: 'Push down al cavo', tipo: 'kg', attrezzo: 'cavo',
      serie: 3, ripMin: 10, ripMax: 12, recupero: 60,
      partenza: { min: 20, max: 25 }, prima: 'era 30–25 kg', incremento: 2.5, passo: 2.5,
      tecnica: {
        muscoli: 'Tricipiti.',
        prepara: [
          'Carrucola in alto, con la barra dritta, a V o la corda.',
          'In piedi vicino al cavo, piedi alla larghezza delle anche, busto appena inclinato in avanti.',
          'Gomiti attaccati ai fianchi, avambracci più o meno paralleli al pavimento.'
        ],
        esegui: [
          'Spingi giù fino alle braccia tese e stringi il tricipite per 1 secondo.',
          'Risali in 2 secondi finché le mani arrivano all\'altezza del petto: i gomiti restano fermi ai fianchi.'
        ],
        errori: [
          'Gomiti che vanno avanti e indietro: si muove la spalla e lavora il dorsale, non il tricipite.',
          'Buttarti sopra il cavo con il peso del corpo: sposti il peso ma i tricipiti non lavorano.',
          'Polsi piegati: il carico finisce sul polso e arriva il fastidio.',
          'Bloccare di scatto i gomiti in basso: colpi ripetuti sul gomito.'
        ],
        respiro: 'Espira mentre spingi, inspira mentre risali.',
        consiglio: 'Se devi muovere le spalle o il busto per finire la ripetizione, il peso è troppo.'
      }
    },
    curlcavo: {
      nome: 'Curl al cavo basso (attacco EZ)', tipo: 'kg', attrezzo: 'cavo',
      serie: 3, ripMin: 10, ripMax: 12, recupero: 60, nuovo: 'nel superset al cavo',
      partenza: null, incremento: 2.5, passo: 2.5, inizio: 15,
      tecnica: {
        muscoli: 'Bicipiti, brachiale (sotto il bicipite), avambraccio.',
        prepara: [
          'Carrucola in basso del tutto, con la barra corta a zig zag (attacco EZ).',
          'Prendi la barra sulle parti inclinate, palmi verso l\'alto, e fai un piccolo passo indietro: il cavo deve essere già teso.',
          'Gomiti ai fianchi, ginocchia morbide, addome stretto.'
        ],
        esegui: [
          'Porta su la barra piegando solo i gomiti, che restano fermi ai fianchi.',
          'In alto stringi il bicipite per 1 secondo.',
          'Scendi in 2–3 secondi fin quasi a braccia tese (resta un filo di piega, così il muscolo resta in tensione).'
        ],
        errori: [
          'Dondolare con la schiena: lavora la schiena bassa invece del bicipite, ed è la schiena che ti ha già dato fastidio.',
          'Gomiti che vanno avanti in alto: la spalla aiuta e il bicipite riposa.',
          'Lasciar scendere la barra di colpo: strattone sul tendine del bicipite al gomito.',
          'Polsi piegati all\'indietro o in dentro: fastidio al polso.'
        ],
        respiro: 'Espira mentre sali, inspira mentre scendi.',
        consiglio: 'Il cavo tira anche in basso, a differenza della sbarra: per questo con meno peso lo senti molto.'
      }
    },
    supersetcavo: {
      nome: 'Superset braccia al cavo', tipo: 'superset',
      serie: 3, recupero: 60, nuovo: 'tutto ai cavi',
      parti: [{ id: 'pushdown' }, { id: 'curlcavo' }],
      tecnica: {
        muscoli: 'Tricipiti (push down) e bicipiti (curl).',
        prepara: [
          'Un giro = 10–12 push down al cavo alto, subito 10–12 curl al cavo basso, poi 60" di recupero. 3 giri.',
          'Se la stazione ha due carrucole (alta e bassa) prepara tutte e due: così passi da un esercizio all\'altro in pochi secondi.',
          'Se il cavo è uno solo: sposta la carrucola e cambia attacco durante il recupero.'
        ],
        esegui: ['Sotto trovi come si fanno i due esercizi.'],
        errori: ['Correre per fare in fretta: nel superset si va veloci tra un esercizio e l\'altro, non durante le ripetizioni.'],
        respiro: 'Espira nello sforzo, inspira nel ritorno.',
        consiglio: 'Il peso dei due esercizi si segna separato, e ognuno sale per conto suo.'
      }
    },
    estensionecavo: {
      nome: 'Estensione tricipiti sopra la testa al cavo', tipo: 'kg', attrezzo: 'cavo',
      serie: 2, ripMin: 12, ripMax: 15, recupero: 60, nuovo: 'tricipite in allungamento',
      partenza: null, incremento: 2.5, passo: 2.5, inizio: 10,
      tecnica: {
        muscoli: 'Tricipiti, soprattutto il «capo lungo»: è la parte più grande del tricipite e si allunga del tutto solo con il braccio sopra la testa.',
        prepara: [
          'Carrucola in basso o a metà altezza, con la corda.',
          'Prendi la corda, girati di spalle alla macchina e portala dietro la testa, mani vicino alla nuca.',
          'Un piede avanti e uno dietro, busto un po\' inclinato in avanti, addome stretto.',
          'Gomiti in avanti e verso l\'alto, vicini alla testa, alla larghezza delle spalle.'
        ],
        esegui: [
          'Distendi i gomiti spingendo le mani in avanti e in alto finché le braccia sono tese; stringi 1 secondo.',
          'Torna in 2–3 secondi finché le mani sono dietro la testa e senti allungare il tricipite.',
          'Si muovono solo gli avambracci: la parte alta del braccio resta ferma.'
        ],
        errori: [
          'Gomiti che si aprono molto di lato: lavora meno il tricipite e si carica il gomito.',
          'Muovere tutto il braccio avanti e indietro: diventa un movimento di spalla e dorsale.',
          'Inarcare la schiena bassa per spingere: stress sulla zona lombare. Stringi l\'addome e alleggerisci.',
          'Tornare indietro di colpo: il tendine al gomito prende uno strattone proprio dove è più allungato.'
        ],
        respiro: 'Espira mentre distendi, inspira mentre torni.',
        consiglio: 'Peso leggero: qui il muscolo è molto allungato e lo senti tanto anche con poco. Se senti il gomito, alleggerisci e scendi meno dietro la testa.'
      }
    },

    /* ======================= LOWER 1 ======================= */
    squat: {
      nome: 'Back squat', tipo: 'kg', attrezzo: 'bilanciere', carico: 'bilanciere',
      serie: 3, ripMin: 6, ripMax: 8, recupero: 120,
      partenza: { min: 45, max: 50 }, prima: 'era 60 kg', incremento: 2.5, passo: 2.5, avvicinamento: true,
      tecnica: {
        muscoli: 'Quadricipiti, glutei, adduttori (interno coscia); schiena e addome tengono il busto fermo.',
        prepara: [
          'Bilanciere sulla parte alta dei trapezi, sotto la base del collo (non sulle vertebre). Mani poco più larghe delle spalle.',
          'Esci dal rack con le gambe e fai 2–3 passi indietro, non di più.',
          'Piedi alla larghezza delle spalle o poco più, punte un po\' in fuori (15–30°).',
          'Prendi aria nella pancia e stringi l\'addome come se dovessi ricevere un pugno: è la tua «cintura».'
        ],
        esegui: [
          'Scendi piegando insieme anche e ginocchia, come per sederti tra i talloni. Le ginocchia seguono la direzione delle punte.',
          'Le ginocchia che vanno un po\' oltre le punte dei piedi NON sono un errore: è normale, conta che il tallone resti a terra.',
          'Scendi almeno con la coscia parallela al pavimento, finché la schiena resta dritta.',
          'Risali spingendo con tutto il piede: petto e sedere salgono insieme.'
        ],
        errori: [
          'Ginocchia che cadono verso l\'interno: il ginocchio si carica di lato, è la causa più comune di dolore al ginocchio. Spingile in fuori.',
          'Talloni che si staccano: perdi l\'equilibrio in avanti e il carico finisce sulle ginocchia.',
          'Sedere che sale prima del petto: il peso passa sulla schiena bassa, che lavora piegata.',
          'Schiena che si arrotonda in fondo alla discesa: con il bilanciere sulle spalle è il modo più facile di farsi male alla lombare. Scendi un po\' meno.',
          'Squat senza sicure: se non sali resti bloccato sotto il bilanciere. Le sicure del rack vanno sempre messe.'
        ],
        respiro: 'Prendi aria in alto, trattienila durante la discesa e la salita, buttala fuori in cima. Una ripetizione, un respiro.',
        consiglio: 'Sicure del rack poco sotto il punto più basso del tuo squat: se una ripetizione non sale, ti siedi e appoggi il bilanciere.'
      }
    },
    rumeni: {
      nome: 'Stacchi rumeni', tipo: 'kg', attrezzo: 'bilanciere', carico: 'bilanciere',
      serie: 3, ripMin: 8, ripMax: 10, recupero: 120, nuovo: 'tornano per i femorali',
      partenza: { min: 30, max: 35 }, prima: 'era 40 kg', incremento: 2.5, passo: 2.5, avvicinamento: true,
      tecnica: {
        muscoli: 'Femorali (dietro la coscia) e glutei; i muscoli della schiena lavorano da fermi per tenerla dritta; presa.',
        prepara: [
          'Prendi il bilanciere da un rack all\'altezza delle cosce, presa poco più larga delle gambe, palmi verso di te.',
          'Piedi alla larghezza delle anche. Ginocchia appena piegate: restano così, non si piegano di più durante la discesa.',
          'Spalle indietro, addome stretto, schiena dritta.'
        ],
        esegui: [
          'Spingi il sedere indietro, come per chiudere una porta con il sedere. Il bilanciere scivola lungo le cosce.',
          'Scendi finché senti tirare forte i femorali (di solito il bilanciere arriva poco sotto il ginocchio o a metà stinco), con la schiena sempre dritta.',
          'Torna su spingendo le anche in avanti e stringendo i glutei, fino a essere dritto.'
        ],
        errori: [
          'Arrotondare la schiena per scendere di più: il carico va sui dischi della colonna invece che sui femorali, rischio di mal di schiena. La profondità la decidono i femorali.',
          'Piegare troppo le ginocchia: diventa uno stacco normale e i femorali lavorano meno.',
          'Bilanciere lontano dalle gambe: più è lontano, più pesa sulla schiena.',
          'Spingere il bacino oltre in alto e inarcarti all\'indietro: stress sulla lombare senza nessun vantaggio.',
          'Guardare in alto o allo specchio: il collo si piega all\'indietro. Lo sguardo segue il busto.'
        ],
        respiro: 'Inspira e stringi l\'addome in alto, scendi trattenendo, espira tornando su.',
        consiglio: 'Se senti più la schiena dei femorali, il peso è troppo o la schiena si sta curvando. Scala e rallenta la discesa (3 secondi).'
      }
    },
    legext: {
      nome: 'Leg extension', tipo: 'kg', attrezzo: 'macchina',
      serie: 2, ripMin: 12, ripMax: 15, recupero: 60,
      partenza: { min: 30, max: 35 }, prima: 'era 40 kg', incremento: 2.5, passo: 2.5,
      tecnica: {
        muscoli: 'Quadricipiti (davanti alla coscia).',
        prepara: [
          'Regola lo schienale: il ginocchio deve stare in linea con il perno della macchina, cioè il punto in cui ruota.',
          'Il rullo appoggia sulla parte bassa dello stinco, appena sopra la caviglia, non sul piede.',
          'Tieni le maniglie e il sedere ben giù sul sedile.'
        ],
        esegui: [
          'Distendi le gambe fino quasi tese e stringi le cosce per 1 secondo.',
          'Torna giù in 2–3 secondi fino a circa 90° di ginocchio, senza far sbattere i pesi.'
        ],
        errori: [
          'Calciare con lo slancio: il colpo arriva al tendine sotto la rotula, non al muscolo.',
          'Sedere che si alza dal sedile: il peso è troppo e il ginocchio esce dall\'allineamento con il perno.',
          'Scendere di colpo: il carico più forte arriva al ginocchio in un attimo.',
          'Schienale regolato male (ginocchio non in linea con il perno): il ginocchio lavora storto, ed è la causa più comune di dolore in questa macchina.'
        ],
        respiro: 'Espira mentre distendi, inspira mentre torni giù.',
        consiglio: 'Il peso basso con 1 secondo di stretta in alto lavora più di un peso alto lanciato. Se senti il ginocchio, non distendere del tutto.'
      }
    },
    legcurl: {
      nome: 'Leg curl', tipo: 'kg', attrezzo: 'macchina',
      serie: 3, ripMin: 10, ripMax: 12, recupero: 60,
      partenza: null, incremento: 2.5, passo: 2.5, inizio: 20,
      tecnica: {
        muscoli: 'Femorali (dietro la coscia); un po\' anche il polpaccio.',
        prepara: [
          'Va bene la macchina da sdraiato o da seduto, quella della tua palestra.',
          'Ginocchio in linea con il perno della macchina.',
          'Il rullo appoggia appena sopra il tallone, sulla parte bassa del polpaccio.',
          'Da sdraiato: bacino e pancia ben appoggiati. Da seduto: cosce bloccate dal rullo sopra, schiena allo schienale.'
        ],
        esegui: [
          'Piega le gambe portando i talloni verso il sedere e tieni 1 secondo.',
          'Torna in 3 secondi fino a gamba quasi tesa.'
        ],
        errori: [
          'Bacino che si alza (da sdraiato) o sedere che scivola in avanti (da seduto): il peso è troppo e la schiena bassa si inarca.',
          'Slancio e discesa a peso morto: il femorale lavora solo a metà, e i femorali si stirano facilmente sotto uno strattone.',
          'Gamba bloccata tesa di scatto in fondo: stress sul ginocchio.'
        ],
        respiro: 'Espira mentre pieghi, inspira mentre distendi.',
        consiglio: 'La discesa lenta è metà dell\'esercizio: i femorali crescono molto con la fase in cui si allungano sotto carico.'
      }
    },
    polpacci: {
      nome: 'Polpacci alla leg press', tipo: 'kg', attrezzo: 'macchina',
      serie: 3, ripMin: 10, ripMax: 15, recupero: 60,
      partenza: null, incremento: 5, passo: 5, inizio: 40,
      tecnica: {
        muscoli: 'Polpacci (gastrocnemio e soleo).',
        prepara: [
          'Sulla leg press appoggia solo la parte davanti del piede (sotto le dita) sul bordo basso della pedana, talloni fuori.',
          'Gambe quasi tese, ginocchia mai bloccate.',
          'Se la macchina ha i fermi regolabili, mettili appena sotto il punto più basso. Togli le sicure solo con i piedi stabili.'
        ],
        esegui: [
          'Spingi con le punte il più in alto possibile e tieni 1 secondo.',
          'Lascia scendere i talloni lentamente finché senti allungare il polpaccio, tieni 1 secondo in basso.',
          'Niente rimbalzi: il movimento è solo della caviglia.'
        ],
        errori: [
          'Rimbalzare in basso: il tendine d\'Achille prende colpi ripetuti invece del muscolo.',
          'Piegare le ginocchia per aiutarti: spingono le cosce e il polpaccio riposa.',
          'Piede troppo sul bordo o scarpe che scivolano: se il piede scappa, la pedana ti scende addosso. È l\'errore più pericoloso.',
          'Ginocchia bloccate di colpo all\'indietro: dolore dietro il ginocchio.'
        ],
        respiro: 'Respira normale, espira mentre spingi.',
        consiglio: 'Rimetti le sicure prima di togliere i piedi dalla pedana.'
      }
    },
    addomeL1: {
      nome: 'Addome: crunch + plank', tipo: 'circuito',
      serie: 2, serieMax: 3, recupero: 30,
      parti: [
        { id: 'crunch', nome: 'Crunch', rip: 12 },
        { id: 'plank', nome: 'Plank', secondi: 30 }
      ],
      tecnica: {
        muscoli: 'Addome: il crunch lavora il retto dell\'addome (la «tartaruga»), il plank i muscoli profondi che tengono ferma la schiena.',
        prepara: [
          'Un tappetino. Un giro = 12 crunch, subito 30" di plank, poi 30" di recupero. 2 giri (3 se ne hai voglia).',
          'L\'addome non brucia il grasso della pancia: quello cala con l\'alimentazione e l\'allenamento in generale. Qui rinforzi i muscoli, che si vedranno quando il grasso scende.'
        ],
        esegui: [
          'Crunch: sdraiato, ginocchia piegate, piedi a terra, mani leggere alle tempie o incrociate sul petto.',
          'Avvicina le costole al bacino arrotolando la parte alta della schiena: le spalle si staccano, la schiena bassa resta a terra. 1 secondo su, poi giù lento.',
          'Plank: avambracci a terra con i gomiti sotto le spalle, corpo dritto dalla testa ai talloni.',
          'Stringi glutei e addome, costole giù, sguardo al pavimento. Respira.'
        ],
        errori: [
          'Crunch: tirare la testa con le mani: il collo si piega in avanti sotto sforzo e fa male.',
          'Crunch: salire con tutta la schiena e lo slancio: lavorano i flessori dell\'anca e si carica la lombare.',
          'Plank: pancia che cede verso il basso: la schiena bassa si inarca e regge tutto lei.',
          'Plank: sedere troppo alto: è più facile, ma l\'addome non lavora.',
          'Trattenere il fiato: la pressione sale e finisci prima.'
        ],
        respiro: 'Crunch: espira mentre sali. Plank: respiri corti e regolari, senza trattenere.',
        consiglio: 'Un plank dritto per 30" vale più di uno storto per un minuto. Se tremi e la pancia scende, fermati.'
      }
    },

    /* ======================= UPPER 2 ======================= */
    panca30: {
      nome: 'Panca 30° manubri', tipo: 'kg', attrezzo: 'manubri', molt: 2,
      serie: 3, ripMin: 8, ripMax: 12, recupero: 120,
      partenza: { min: 10, max: 10 }, prima: 'era 12,5 kg', incremento: 2, passo: 1, unita: 'kg per manubrio',
      tecnica: {
        muscoli: 'Petto (soprattutto la parte alta, sotto la clavicola), spalla davanti, tricipiti.',
        prepara: [
          'Schienale a circa 30° (2–3 tacche sopra il piano). Più inclinato lavora quasi solo la spalla.',
          'Siediti con i manubri sulle cosce e sdraiati portandoli su con una spinta delle ginocchia.',
          'Scapole strette e basse, piedi piantati, sedere appoggiato.'
        ],
        esegui: [
          'Parti a braccia tese sopra la parte alta del petto, polsi dritti.',
          'Scendi in 2–3 secondi con i gomiti a circa 45–60° dal busto (non a T) fino a sentire allungare il petto.',
          'Spingi su e un po\' verso l\'interno, senza sbattere i manubri.'
        ],
        errori: [
          'Gomiti larghi a 90°: la spalla davanti lavora in posizione scomoda, rischio di infiammarla.',
          'Spalle che salgono verso le orecchie a fine spinta: perdi la posizione delle scapole e la spalla si scopre.',
          'Sedere che si stacca dalla panca: il carico va sulla schiena e cambia l\'inclinazione.',
          'Rimbalzare in basso: strappi al petto e alla spalla nel punto più allungato.',
          'Lasciar cadere i manubri a fine serie: rischio per la spalla e per chi è vicino.'
        ],
        respiro: 'Inspira scendendo, espira spingendo.',
        consiglio: 'Finita la serie porta i manubri sul petto, poi sulle cosce, e tirati su con le ginocchia.'
      }
    },
    chinup: {
      nome: 'Chin-up con elastico (presa supina)', tipo: 'elastico', attrezzo: 'sbarra',
      serie: 3, ripMin: 6, ripMax: 10, recupero: 90,
      alternativa: { nome: 'Lat machine', id: 'latmachine' },
      dolore: true,
      tecnica: {
        muscoli: 'Dorsali e bicipiti (molto), parte alta della schiena.',
        prepara: [
          'Elastico annodato alla sbarra e controllato; ginocchio o piede dentro.',
          'Palmi verso di te, mani alla larghezza delle spalle.',
          'Parti appeso a braccia tese, poi abbassa leggermente le spalle (spalle attive).'
        ],
        esegui: [
          'Tira portando i gomiti verso i fianchi finché il mento supera la sbarra.',
          'Petto verso la sbarra, non il mento.',
          'Scendi in 2–3 secondi fino alle braccia tese.'
        ],
        errori: [
          'Distendere di colpo le braccia in basso: con i palmi verso di te il tendine del bicipite al gomito prende uno strattone. È l\'infortunio tipico di questo esercizio.',
          'Mezze ripetizioni: i dorsali lavorano a metà.',
          'Dondolare o scalciare: strattoni alla spalla.',
          'Spalle che salgono alle orecchie in basso: la spalla resta «appesa» e si carica male.'
        ],
        respiro: 'Espira salendo, inspira scendendo.',
        consiglio: 'Con i palmi verso di te è più facile delle trazioni: è un buon esercizio per arrivare alle prime ripetizioni senza elastico.'
      }
    },
    dips: {
      nome: 'Dips alle parallele', tipo: 'elastico', attrezzo: 'parallele',
      serie: 3, ripMin: 6, ripMax: 10, recupero: 90,
      alternativa: { nome: 'Panca piana (bilanciere)', id: 'pancapiana' },
      dolore: true,
      tecnica: {
        muscoli: 'Petto (soprattutto la parte bassa, con il busto inclinato avanti), tricipiti, spalla davanti.',
        prepara: [
          'Aggancia l\'elastico tra le due parallele e mettici dentro le ginocchia (oppure usa la macchina assistita).',
          'Appoggiati con le mani sulle sbarre a braccia tese, spalle basse, lontane dalle orecchie.',
          'Piedi staccati da terra, busto un po\' inclinato in avanti.'
        ],
        esegui: [
          'Scendi piegando i gomiti, in 2 secondi, finché la parte alta del braccio è circa parallela al pavimento.',
          'I gomiti vanno indietro, non si aprono molto di lato.',
          'Risali spingendo fino alle braccia tese, senza bloccare di colpo i gomiti.'
        ],
        errori: [
          'Scendere troppo in basso: la spalla davanti va in allungamento forte con tutto il peso del corpo sopra. È l\'errore che fa male più spesso nei dips.',
          'Spalle che salgono verso le orecchie: la spalla perde stabilità.',
          'Gomiti che si aprono molto di lato: stress su spalla e gomito.',
          'Dondolare con le gambe per risalire: slancio e strattoni sulle spalle.'
        ],
        respiro: 'Inspira scendendo, espira salendo.',
        consiglio: 'Se senti dolore davanti alla spalla, scendi meno. Se continua, per oggi usa «Fa male?» e passa alla panca.'
      }
    },
    trx: {
      nome: 'Rematore al TRX', tipo: 'corpo', attrezzo: 'TRX',
      serie: 3, ripMin: 10, ripMax: 12, recupero: 90,
      tecnica: {
        muscoli: 'Dorsali, muscoli tra le scapole, spalla dietro, bicipiti; addome e glutei tengono il corpo dritto.',
        prepara: [
          'Cinghie alla stessa lunghezza, una maniglia per mano.',
          'Cammina con i piedi verso il punto di aggancio e inclinati all\'indietro a braccia tese.',
          'Corpo dritto come una tavola, talloni a terra, glutei stretti.'
        ],
        esegui: [
          'Tira il petto verso le maniglie stringendo le scapole; i gomiti stanno a circa 45° dal busto.',
          'Tieni 1 secondo con le mani ai lati del petto.',
          'Torna giù in 2 secondi fino alle braccia tese.'
        ],
        errori: [
          'Sedere che cade e corpo che si piega: la schiena bassa regge il peso e i dorsali lavorano meno.',
          'Tirare solo con le braccia senza stringere le scapole: lavorano soprattutto i bicipiti.',
          'Spalle che salgono verso le orecchie: lavora il collo.',
          'Lasciarti cadere indietro di colpo: strattone a spalle e gomiti.'
        ],
        respiro: 'Espira tirando, inspira scendendo.',
        consiglio: 'Più duro: avvicina i piedi al punto di aggancio (corpo più orizzontale). Più facile: allontanali.'
      }
    },
    alzate: {
      nome: 'Alzate laterali manubri', tipo: 'kg', attrezzo: 'manubri', molt: 2,
      serie: 3, ripMin: 12, ripMax: 15, recupero: 60,
      partenza: { min: 5, max: 6 }, prima: 'era 7/8–7 kg', incremento: 1, passo: 1, unita: 'kg per manubrio',
      tecnica: {
        muscoli: 'Deltoide laterale: la parte della spalla che dà la «larghezza».',
        prepara: [
          'In piedi, manubri ai lati delle cosce, gomiti leggermente piegati e fermi così.',
          'Busto appena inclinato in avanti, addome stretto, spalle basse.'
        ],
        esegui: [
          'Alza le braccia di lato finché le mani arrivano all\'altezza delle spalle.',
          'Guida con i gomiti: la mano non va più alta del gomito. Pollice e mignolo alla stessa altezza.',
          'Tieni 1 secondo, poi scendi in 2–3 secondi.'
        ],
        errori: [
          'Alzare le spalle verso le orecchie: lavora il trapezio (collo), non la spalla.',
          'Slancio con il busto o con le gambe: il peso è troppo e la spalla lavora pochissimo.',
          'Salire oltre le spalle: nessun vantaggio per il deltoide laterale e più rischio di pizzicare la spalla.',
          'Girare il pollice in giù («versare la brocca»): la spalla ruota verso l\'interno, posizione che a molti dà fastidio.'
        ],
        respiro: 'Espira salendo, inspira scendendo.',
        consiglio: 'Qui conta il controllo: meglio 6 kg puliti che 8 kg lanciati. Si progredisce soprattutto con le ripetizioni.'
      }
    },
    facepull: {
      nome: 'Face pull al cavo', tipo: 'kg', attrezzo: 'cavo',
      serie: 3, ripMin: 12, ripMax: 15, recupero: 60,
      partenza: null, incremento: 2.5, passo: 2.5, inizio: 10,
      tecnica: {
        muscoli: 'Spalla dietro, muscoli tra le scapole e i piccoli muscoli che ruotano la spalla verso l\'esterno (cuffia dei rotatori). Aiuta la postura e protegge le spalle.',
        prepara: [
          'Carrucola all\'altezza del viso o poco sopra, con la corda.',
          'Prendi la corda con i palmi verso il basso e i pollici verso di te.',
          'Fai un passo indietro finché le braccia sono tese e il cavo è teso. Un piede avanti e uno dietro, addome stretto.'
        ],
        esegui: [
          'Tira la corda verso la fronte allargando le mani ai lati della testa.',
          'Gomiti alti (all\'altezza delle spalle o poco sopra). Alla fine le mani sono vicino alle orecchie, come per fare «i muscoli».',
          'Stringi le scapole 1 secondo, poi torna avanti in 2–3 secondi.'
        ],
        errori: [
          'Buttarti indietro con il busto per tirare: il peso è troppo e la schiena bassa si inarca.',
          'Gomiti che cadono in basso: diventa un rematore e i muscoli della spalla dietro lavorano poco.',
          'Tirare verso il collo o il mento: si perde la rotazione della spalla, che è lo scopo dell\'esercizio.',
          'Spalle che salgono: lavora il collo.'
        ],
        respiro: 'Espira tirando, inspira tornando.',
        consiglio: 'Se il busto si muove, il peso è troppo: scendi di un gradino. È un esercizio di qualità, non di carico.'
      }
    },
    frenchez: {
      nome: 'French press con sbarra EZ', tipo: 'kg', attrezzo: 'bilanciere', carico: 'ez',
      serie: 3, ripMin: 10, ripMax: 12, recupero: 60,
      partenza: null, incremento: 1.5, passo: 1.5, inizio: 14, unita: 'kg totali',
      tecnica: {
        muscoli: 'Tricipiti (tutti e tre i capi).',
        prepara: [
          'Sdraiato sulla panca piana, sbarra sopra il petto a braccia tese.',
          'Mani strette, sulle parti inclinate interne della sbarra.',
          'Porta le braccia un po\' inclinate verso la testa (non perfettamente verticali): così il tricipite resta in tensione anche in alto.'
        ],
        esegui: [
          'Piega solo i gomiti e porta la sbarra verso la fronte o appena dietro la testa, in 2–3 secondi.',
          'Distendi le braccia senza muovere la parte alta del braccio.'
        ],
        errori: [
          'Gomiti che si aprono verso l\'esterno: si caricano i gomiti e il tricipite lavora meno.',
          'Muovere tutto il braccio: diventa una spinta di petto e spalle.',
          'Scendere veloce verso la faccia: con un peso troppo alto la sbarra può finirti sulla fronte. Sempre controllato.',
          'Peso alto a poche ripetizioni: il French press è l\'esercizio che più facilmente fa male al gomito. Qui si sta tra 10 e 12.'
        ],
        respiro: 'Inspira mentre scendi, espira mentre distendi.',
        consiglio: 'Il peso che segni è il totale: sbarra più dischi. A fine serie porta la sbarra sul petto e poi sulle cosce prima di alzarti.'
      }
    },
    curlez: {
      nome: 'Curl con sbarra EZ', tipo: 'kg', attrezzo: 'bilanciere', carico: 'ez',
      serie: 3, ripMin: 10, ripMax: 12, recupero: 60,
      partenza: null, incremento: 1.5, passo: 1.5, inizio: 14, unita: 'kg totali',
      tecnica: {
        muscoli: 'Bicipiti, brachiale, avambraccio.',
        prepara: [
          'In piedi, sbarra presa sulle parti inclinate esterne, alla larghezza delle spalle.',
          'Gomiti ai fianchi, ginocchia morbide, addome e glutei stretti.'
        ],
        esegui: [
          'Porta su la sbarra piegando solo i gomiti, fin quasi alle spalle.',
          'Stringi 1 secondo, poi scendi in 2–3 secondi fin quasi a braccia tese.'
        ],
        errori: [
          'Oscillare con la schiena: è la schiena bassa che solleva, e la tua ha già dato fastidio.',
          'Gomiti che vanno avanti in alto: la spalla aiuta e il bicipite riposa.',
          'Lasciar cadere la sbarra in basso: strattone sul tendine del bicipite al gomito.',
          'Mezze ripetizioni: il bicipite lavora solo in parte.'
        ],
        respiro: 'Espira mentre sali, inspira mentre scendi.',
        consiglio: 'Il peso che segni è il totale: sbarra più dischi.'
      }
    },
    supersetez: {
      nome: 'Superset braccia con la EZ', tipo: 'superset',
      serie: 3, recupero: 60,
      parti: [{ id: 'frenchez' }, { id: 'curlez' }],
      tecnica: {
        muscoli: 'Tricipiti (French press) e bicipiti (curl).',
        prepara: [
          'Un giro = 10–12 French press, subito 10–12 curl con la stessa sbarra, poi 60" di recupero. 3 giri.',
          'Prepara la sbarra e una panca piana vicine. Se i due pesi sono diversi, cambia i dischi durante il recupero.'
        ],
        esegui: ['Sotto trovi come si fanno i due esercizi.'],
        errori: ['Correre per fare in fretta: nel superset si va veloci tra un esercizio e l\'altro, non durante le ripetizioni.'],
        respiro: 'Espira nello sforzo, inspira nel ritorno.',
        consiglio: 'Il peso dei due esercizi si segna separato e ognuno sale per conto suo.'
      }
    },

    /* ======================= LOWER 2 ======================= */
    trapbar: {
      nome: 'Trap bar deadlift', tipo: 'kg', attrezzo: 'trap bar', carico: 'trapbar',
      serie: 3, ripMin: 5, ripMax: 8, recupero: 120,
      partenza: { min: 40, max: 40 }, prima: 'era 50 kg', incremento: 2.5, passo: 2.5, avvicinamento: true,
      tecnica: {
        muscoli: 'Glutei, quadricipiti, femorali, muscoli della schiena, trapezi e presa: è l\'esercizio che muove più muscoli.',
        prepara: [
          'Entra nella trap bar con i piedi alla larghezza delle anche, al centro esatto (maniglie in linea con la metà del piede).',
          'Scendi piegando anche e ginocchia e afferra le maniglie al centro.',
          'Petto alto, schiena dritta, spalle basse. Braccia tese: sono solo ganci.',
          'Prendi aria nella pancia e stringi l\'addome. Tira leggermente finché il peso «si mette in tensione», senza staccarlo.'
        ],
        esegui: [
          'Spingi il pavimento con i piedi: anche e spalle salgono insieme.',
          'In alto: in piedi dritto, glutei stretti, senza inarcarti all\'indietro.',
          'Scendi controllato con lo stesso movimento al contrario e appoggia i pesi. Ogni ripetizione riparte da ferma.'
        ],
        errori: [
          'Schiena che si arrotonda alla partenza: con carichi alti è il modo più comune di farsi male alla schiena bassa.',
          'Strappare il peso da terra di colpo: la schiena perde la posizione. Prima tensione, poi spinta.',
          'Inarcarti all\'indietro in alto: stress sulla lombare senza nessun vantaggio.',
          'Ginocchia che cadono verso l\'interno: carico storto sul ginocchio.',
          'Piegare i gomiti per tirare: le braccia non sollevano, e il bicipite può farsi male.'
        ],
        respiro: 'Prendi aria e trattienila prima di tirare, butta fuori in alto o dopo aver appoggiato.',
        consiglio: 'Se la trap bar ha le maniglie alte, all\'inizio usa quelle: si parte più in alto ed è più facile tenere la schiena dritta.'
      }
    },
    affondi: {
      nome: 'Affondi con manubri', tipo: 'kg', attrezzo: 'manubri', molt: 4,
      serie: 3, ripMin: 8, ripMax: 10, ripNota: 'per gamba', recupero: 90,
      partenza: { min: 10, max: 10 }, prima: 'era 12,5 kg', incremento: 2, passo: 1, unita: 'kg per manubrio',
      tecnica: {
        muscoli: 'Quadricipiti e glutei; adduttori e polpacci per l\'equilibrio.',
        prepara: [
          'In piedi, un manubrio per mano lungo i fianchi, spalle indietro.',
          'Piedi alla larghezza delle anche, sguardo avanti, addome stretto.'
        ],
        esegui: [
          'Fai un passo lungo in avanti e scendi in verticale: le due ginocchia arrivano a circa 90°.',
          'Il ginocchio dietro sfiora il pavimento senza sbatterlo. Il ginocchio davanti può superare un po\' la punta, se il tallone resta giù.',
          'Spingi con tutto il piede davanti (soprattutto il tallone) e torna in piedi.',
          'Alterna le gambe o fai prima tutte le ripetizioni con una: le ripetizioni sono per ogni gamba.'
        ],
        errori: [
          'Passo troppo corto: il tallone davanti si stacca e il carico si sposta tutto sul ginocchio.',
          'Ginocchio davanti che cade verso l\'interno: il ginocchio lavora storto, rischio di dolore.',
          'Busto che crolla in avanti: la schiena bassa lavora e perdi l\'equilibrio.',
          'Sbattere il ginocchio dietro a terra: colpo diretto sulla rotula.',
          'Piedi sulla stessa linea, come su una corda: perdi l\'equilibrio. I piedi stanno su due binari.'
        ],
        respiro: 'Inspira scendendo, espira risalendo.',
        consiglio: 'Se senti più il ginocchio che la coscia (ti era successo il 23/11), prova l\'affondo all\'indietro: lavora gli stessi muscoli con meno stress sul ginocchio.'
      }
    },
    addomecavo: {
      nome: 'Crunch al cavo in ginocchio', tipo: 'kg', attrezzo: 'cavo',
      serie: 3, ripMin: 10, ripMax: 15, recupero: 45, nuovo: 'al posto delle ginocchia al petto',
      partenza: null, incremento: 5, passo: 5, inizio: 20,
      tecnica: {
        muscoli: 'Retto dell\'addome (la «tartaruga»), soprattutto quando arrotoli la schiena; gli obliqui aiutano. È un crunch con il peso: si può caricare, quindi l\'addome cresce come gli altri muscoli.',
        prepara: [
          'Carrucola in alto del tutto, attacco a corda.',
          'Prendi la corda con le due mani e inginocchiati di fronte alla macchina, a mezzo metro circa (un tappetino o un asciugamano sotto le ginocchia).',
          'Porta le mani con la corda ai lati della testa, all\'altezza della fronte o delle orecchie: restano lì per tutta la serie.',
          'Sedere alto sopra le ginocchia (non seduto sui talloni), busto appena inclinato in avanti: il cavo deve essere già teso.'
        ],
        esegui: [
          'Espira e arrotola la schiena verso il basso: porta le costole verso il bacino e la testa verso le ginocchia, come se ti chiudessi a riccio.',
          'Le anche restano quasi ferme: il movimento lo fa la schiena che si arrotola, non il sedere che va indietro.',
          'In fondo, con i gomiti verso le cosce, stringi l\'addome per 1 secondo.',
          'Risali in 2–3 secondi srotolando la schiena finché senti allungare l\'addome; il peso non si appoggia mai sul pacco.'
        ],
        errori: [
          'Sederti sui talloni e piegarti dalle anche: lavorano i muscoli dell\'anca e il peso ti tira giù, l\'addome fa poco. Il sedere resta alto, si arrotola solo la schiena.',
          'Tirare con le braccia: le mani si staccano dalla testa e lavorano dorsali e tricipiti al posto dell\'addome. Mani incollate ai lati della testa.',
          'Schiena rigida «a tavola»: senza arrotolare è solo un inchino, l\'addome non si accorcia e il carico va sulla schiena bassa. Pensa a guardarti l\'ombelico.',
          'Peso troppo alto e strattoni: la schiena bassa si piega di scatto sotto carico, rischio di fastidio lombare. Movimento lento e controllato.',
          'Lasciar risalire il peso di colpo: lo strattone tira la schiena all\'indietro e perdi proprio la parte che allunga l\'addome.',
          'Tirare giù la testa con il mento: carichi il collo. La testa segue il busto, sguardo verso le ginocchia.'
        ],
        respiro: 'Espira tutta l\'aria mentre arrotoli giù (ti aiuta a chiudere le costole), inspira mentre risali.',
        consiglio: 'Il pacco pesi sale di 5 kg: resta allo stesso peso finché arrivi a 15 ripetizioni in tutte e 3 le serie, poi sali. Se senti la schiena bassa invece dell\'addome, togli 5 kg e accorcia il movimento.'
      }
    },
    addomeplank: {
      nome: 'Addome: plank', tipo: 'circuito',
      serie: 2, serieMax: 3, recupero: 30,
      parti: [{ id: 'plank', nome: 'Plank', secondi: 30 }],
      tecnica: {
        muscoli: 'Muscoli profondi dell\'addome e obliqui, che tengono ferma la schiena; lavorano anche glutei e spalle.',
        prepara: [
          'Un tappetino, subito dopo il crunch al cavo. Un giro = 30" di plank, poi 30" di recupero. 2 giri (3 se ne hai voglia).'
        ],
        esegui: [
          'Avambracci a terra con i gomiti sotto le spalle, piedi uniti o alla larghezza delle anche.',
          'Corpo dritto dalla testa ai talloni: stringi glutei e addome, costole giù, sguardo al pavimento.',
          'Spingi il pavimento lontano con gli avambracci e respira.'
        ],
        errori: [
          'Pancia che cede verso il basso: la schiena bassa si inarca e regge tutto lei, rischio di fastidio lombare.',
          'Sedere troppo alto: è più facile, ma l\'addome smette di lavorare.',
          'Trattenere il fiato: la pressione sale e finisci prima.',
          'Allungare il tempo a costo della forma: un plank storto allena la postura sbagliata.'
        ],
        respiro: 'Respiri corti e regolari, senza trattenere.',
        consiglio: 'Un plank dritto per 30" vale più di uno storto per un minuto. Se tremi e la pancia scende, fermati: il giro vale lo stesso.'
      }
    },
    /* tolto il 21/12 (Umberto non vuole alzare le gambe alla sbarra o alla spalliera): resta per lo storico */
    addomeL2: {
      nome: 'Addome: ginocchia al petto + plank', tipo: 'circuito', vecchio: true,
      serie: 2, serieMax: 3, recupero: 30,
      parti: [
        { id: 'ginocchia', nome: 'Ginocchia al petto alla sbarra', rip: 10 },
        { id: 'plank', nome: 'Plank', secondi: 30 }
      ],
      tecnica: {
        muscoli: 'Addome (soprattutto la parte bassa) e muscoli dell\'anca; presa e spalle tengono il corpo appeso.',
        prepara: [
          'Appeso alla sbarra delle trazioni, spalle attive (tirate giù). Un giro = 10 ginocchia al petto, subito 30" di plank, poi 30" di recupero.',
          'Se la presa cede prima dell\'addome, fai le ginocchia al petto da sdraiato su una panca.'
        ],
        esegui: [
          'Porta le ginocchia verso il petto e alla fine arrotola il bacino verso l\'alto: è in quel momento che lavora l\'addome.',
          'Riabbassale in 2 secondi, senza dondolare.',
          'Poi subito il plank: avambracci sotto le spalle, corpo dritto, glutei e addome stretti.'
        ],
        errori: [
          'Dondolare per tirare su le gambe: lavora lo slancio, non l\'addome, e le spalle prendono strattoni.',
          'Alzare solo le ginocchia senza arrotolare il bacino: lavorano quasi solo i muscoli dell\'anca.',
          'Lasciar cadere le gambe di colpo: la schiena bassa si inarca di scatto.',
          'Plank con la pancia che cede: la lombare regge tutto.'
        ],
        respiro: 'Espira portando su le ginocchia. Nel plank respiri corti e regolari.',
        consiglio: 'Stare appeso ti allena anche la presa: utile per le trazioni.'
      }
    },

    /* ============ Esercizi della scheda vecchia (restano per lo storico) ============ */
    addomeA: {
      nome: 'Addome: crunch + plank', tipo: 'circuito', vecchio: true,
      serie: 3, serieMax: 4, recupero: 30,
      parti: [{ id: 'crunch', nome: 'Crunch', rip: 10 }, { id: 'plank', nome: 'Plank', secondi: 20 }],
      tecnica: { muscoli: 'Addome.', prepara: ['10 crunch, subito 20" di plank.'], esegui: ['Vedi «Addome: crunch + plank» nel giorno Lower 1.'], errori: ['Tirare il collo con le mani.'], respiro: 'Espira salendo.', consiglio: 'Scheda vecchia.' }
    },
    addomeB: {
      nome: 'Addome: ginocchia al petto + plank', tipo: 'circuito', vecchio: true,
      serie: 3, serieMax: 4, recupero: 30,
      parti: [{ id: 'ginocchia', nome: 'Ginocchia al petto alla sbarra', rip: 10 }, { id: 'plank', nome: 'Plank', secondi: 20 }],
      tecnica: { muscoli: 'Addome.', prepara: ['10 ginocchia al petto, subito 20" di plank.'], esegui: ['Vedi «Addome: ginocchia al petto + plank» nel giorno Lower 2.'], errori: ['Dondolare.'], respiro: 'Espira salendo.', consiglio: 'Scheda vecchia.' }
    },
    rematore: {
      nome: 'Rematore con bilanciere', tipo: 'kg', attrezzo: 'bilanciere', carico: 'bilanciere', vecchio: true,
      serie: 4, ripMin: 6, ripMax: 6, recupero: 90,
      partenza: { min: 40, max: 40 }, prima: 'era 50 kg', incremento: 2.5, passo: 2.5,
      tecnica: { muscoli: 'Dorsali, parte alta della schiena, bicipiti.', prepara: ['Busto inclinato a circa 45°, schiena dritta.'], esegui: ['Tira il bilanciere verso l\'ombelico, scendi controllato.'], errori: ['Slancio del busto.', 'Schiena curva.'], respiro: 'Espira tirando.', consiglio: 'Sostituito dal rematore con manubrio.' }
    },
    croci: {
      nome: 'Croci su panca con manubri', tipo: 'kg', attrezzo: 'manubri', molt: 2, vecchio: true,
      serie: 3, ripMin: 10, ripMax: 12, recupero: 60,
      partenza: null, incremento: 1, passo: 1, inizio: 5, unita: 'kg per manubrio',
      tecnica: { muscoli: 'Petto.', prepara: ['Panca piana, manubri sopra il petto.'], esegui: ['Apri le braccia ad arco, richiudi stringendo il petto.'], errori: ['Scendere troppo.'], respiro: 'Inspira aprendo.', consiglio: 'Sostituite dalle croci al cavo.' }
    },
    military: {
      nome: 'Military press', tipo: 'kg', attrezzo: 'bilanciere', carico: 'corto', vecchio: true,
      serie: 4, ripMin: 6, ripMax: 6, recupero: 90,
      partenza: { min: 18, max: 18 }, prima: 'bilanciere da 13 + 2,5 per lato', incremento: 1.5, passo: 1.5, avvicinamento: true, unita: 'kg totali',
      tecnica: { muscoli: 'Spalle, tricipiti.', prepara: ['In piedi, bilanciere sulle clavicole, glutei e addome stretti.'], esegui: ['Spingi in verticale, scendi controllato.'], errori: ['Inarcare la schiena.'], respiro: 'Espira in alto.', consiglio: 'Tolto dalla scheda: resta lo shoulder press seduto.' }
    },
    superset: {
      nome: 'Superset: curl manubri + French press', tipo: 'superset', vecchio: true,
      serie: 3, recupero: 60,
      parti: [
        { id: 'curl', nome: 'Curl manubri', rip: 12, partenza: 2.5, incremento: 1, passo: 0.5, prima: 'era 2,5/3,75 kg' },
        { id: 'french', nome: 'French press', rip: 12, partenza: 2.5, incremento: 1, passo: 0.5, prima: 'era 2,5/3,75 kg' }
      ],
      tecnica: { muscoli: 'Bicipiti e tricipiti.', prepara: ['12 curl, subito 12 French press.'], esegui: ['Gomiti fermi.'], errori: ['Oscillare.'], respiro: 'Espira nello sforzo.', consiglio: 'Scheda vecchia.' }
    }
  },

  /* Esercizi da usare se qualcosa fa male («Fa male?») */
  alternative: {
    pancapiana: { nome: 'Panca piana (bilanciere)', tipo: 'kg', attrezzo: 'bilanciere', carico: 'bilanciere', serie: 3, ripMin: 6, ripMax: 10, recupero: 90, partenza: null, incremento: 2.5, passo: 2.5, inizio: 30,
      tecnica: { muscoli: 'Petto, tricipiti, spalla davanti.', prepara: ['Occhi sotto il bilanciere, scapole strette e basse, piedi a terra.', 'Sicure del rack poco sotto il petto, o uno spotter.'], esegui: ['Scendi al petto controllato, gomiti a 45–60° dal busto.', 'Spingi su fino alle braccia tese.'], errori: ['Rimbalzare sul petto: colpo allo sterno e perdita di controllo.', 'Sedere che si stacca: il carico va sulla schiena.', 'Gomiti a T: spalla in posizione scomoda.'], respiro: 'Inspira scendendo, espira spingendo.', consiglio: 'Con il bilanciere usa sempre le sicure o chiedi uno spotter.' } },
    latmachine: { nome: 'Lat machine', tipo: 'kg', attrezzo: 'macchina', serie: 3, ripMin: 8, ripMax: 12, recupero: 90, partenza: null, incremento: 2.5, passo: 2.5, inizio: 35,
      tecnica: { muscoli: 'Dorsali, bicipiti.', prepara: ['Cosce bloccate sotto i rulli, presa prona un po\' più larga delle spalle (o supina stretta al posto dei chin-up).'], esegui: ['Tira la barra al petto alto portando i gomiti giù e indietro.', 'Risali controllato fino alle braccia tese.'], errori: ['Tirare dietro la nuca: spalla in una posizione rischiosa.', 'Buttarsi indietro con il busto: diventa slancio.'], respiro: 'Espira tirando.', consiglio: 'Pensa di portare i gomiti nelle tasche dei pantaloni.' } }
  }
};
