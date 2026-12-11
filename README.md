# Respiro

PWA per smettere di fumare. Niente server e niente account: i dati restano nel `localStorage` del telefono.

## Cosa c'è

- **Onboarding** in 8 passi: nome, giorno X (passato o futuro), metodo (di colpo o scalando), quanto fumi, motivi, momenti a rischio, aiuti, persona di fiducia.
- **Oggi**: contatore dal vivo, traguardi, sigarette evitate, soldi risparmiati, voglie superate, tappa attuale, messaggio del coach, pulsante "Ho voglia di fumare", "Ho fumato".
- **Percorso** a 6 tappe con compiti da spuntare, che si sbloccano in base ai giorni.
- **Ho voglia di fumare**: timer di 5 minuti, respiro 4-2-6, piano "se… allora" e motivi a rotazione, "Cavalca l'onda" (urge surfing, ACT) con voto prima e dopo, 3 minuti di movimento, gioco, chiamata alla persona di fiducia o al Telefono Verde, registrazione dell'esito.
- **Kit**: strategie con le prove più solide (con fonti), piani "se… allora" modificabili, motivi, diario con grafico di 14 giorni e momenti più duri, salvadanaio con premio, giochi (Spegni il fumo, Memory), aiuti e contatti.
- **Coach**: messaggio del giorno per tappa, risposte rapide, promemoria a 3 orari.
- **Ho fumato**: gestione della scivolata senza giudizio, aggiornamento del piano, scelta tra continuare e ripartire.
- **Impostazioni**: dati, promemoria, notifiche, esporta/importa backup JSON, cancella tutto.
- Doppio tocco su "Oggi" controlla gli aggiornamenti e ricarica.

## Strategie e fonti

| Strategia | Prove | Fonte |
|---|---|---|
| Sigaretta elettronica con nicotina, vareniclina, citisina, NRT combinata | Alta | Cochrane CD015226 (2023), CD010216 (2025) |
| Counselling / supporto | Alta | Cochrane CD013229 (2021) |
| Incentivi economici | Alta | Cochrane CD004307 (2025) |
| Accettare la voglia (ACT) | RCT grande | iCanQuit, JAMA Intern Med 2020 |
| Piani se-allora | Meta-analisi | McWilliams 2019, Health Psychology |
| Messaggi di supporto | Moderata | Cochrane CD006611 (2019) |
| Ridurre o smettere di colpo | Moderata, simili | Cochrane CD013183 (2019) |
| Movimento contro la voglia | Effetto sul momento | Taylor 2007 (Addiction); Cochrane CD002295 |

Risorse italiane: Telefono Verde contro il Fumo ISS 800 554088 (lun-ven 10-16), smettodifumare.iss.it per i centri antifumo. Citisina (Recigar) rimborsata SSN dal 2026 se prescritta da un centro antifumo.

L'app non indica dosi né sceglie farmaci al posto del medico.

## Pubblicare su GitHub Pages

1. Crea un repository `respiro` e carica tutti i file di questa cartella nella radice.
2. Settings › Pages › Deploy from a branch › `main` / root.
3. Apri l'indirizzo da Safari su iPhone › Condividi › Aggiungi alla schermata Home.

## Notifiche

I promemoria partono quando l'app è aperta o in sottofondo, e al riavvio il messaggio del momento compare nel coach. Per notifiche ad app chiusa serve Web Push con un piccolo backend (per esempio una Edge Function Supabase con chiavi VAPID): la struttura è pronta in `sw.js` (`notificationclick`), va aggiunto l'evento `push` e la sottoscrizione.

## Aggiornare

Il service worker usa "rete prima": dopo un nuovo deploy basta un doppio tocco su Oggi. Se cambi molti file, aumenta `VERSION` in `sw.js`.
