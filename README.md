# Ricerca operativa · Quiz e ripasso

PWA per consultare le domande d’esame, fare quiz per capitolo e simulazioni da 30 domande in 30 minuti. Include preferiti, ripasso degli errori, storico e archivio dei quiz giornalieri. L’app conserva le risorse scaricate per lo studio offline.

## Avvio locale

```powershell
npm ci
npm test
npm run build
npm run preview
```

Il progetto usa Node.js 24.12 o successivo. L’anteprima è su [localhost, porta 4173](http://127.0.0.1:4173/ricerca-operativa/).

## Origine delle domande

La fonte è la scheda **Domande** del foglio **Esame di Ricerca operativa per ICT**, configurata in `config/source.json`. L’account tecnico `fogli-google@esami-universita.iam.gserviceaccount.com` ha accesso in sola lettura. I capitoli sono ricavati dalla prima colonna del foglio. Il file `data/chapters.json` può assegnare titoli ai singoli capitoli.

`npm run sync` importa le domande con la credenziale in `GOOGLE_SERVICE_ACCOUNT_JSON`. In locale, `node scripts/import-questions.mjs <percorso-chiave>` accetta anche il percorso alla chiave. Il formato del foglio prevede capitolo, domanda, quattro risposte, risposta esatta e note facoltative. Ogni quiz di capitolo usa tutte le sue domande valide. Le righe vuote o incomplete restano fuori dai quiz. Il capitolo Bonus propone fino a dieci domande casuali.

## Pubblicazione

Il workflow **Aggiorna domande e pubblica PWA** pubblica tramite GitHub Actions su GitHub Pages. Il segreto `GOOGLE_SERVICE_ACCOUNT_JSON` abilita la lettura del foglio. In attesa del segreto il workflow pubblica e genera i quiz con il dataset già presente nel repository. Il quiz giornaliero viene generato dopo le 11:00 nel fuso `Europe/Rome`. Ogni quiz archiviato conserva le domande e le soluzioni del momento in cui è stato generato. Il dataset pubblicato contiene domande e soluzioni.

## Account e notifiche

La sincronizzazione richiede la configurazione pubblica dell’app Firebase dedicata in `public/firebase-config.json`, il provider Google abilitato e le regole in `firestore.rules`. Verificare le regole con `npm run test:rules` usando Java 21.

Per abilitare le notifiche, `npm run setup:push` genera le chiavi VAPID dedicate. Impostare i segreti GitHub `VAPID_PRIVATE_KEY` e `PUSH_SERVICE_ACCOUNT_JSON` usando la chiave VAPID privata e la credenziale del mittente Firestore. Attivare le notifiche dalla pagina Account del dispositivo.
