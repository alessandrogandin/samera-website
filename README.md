# Samera — Dalla materia al dato

Sito in italiano realizzato con HTML, CSS e JavaScript, con file pronti per la pubblicazione nella cartella `dist`.

## Avvio locale

Esegui `python3 -m http.server 4173 --directory dist` dalla radice e apri `http://localhost:4173/`.

La demo animata è in `src/model.js`. Per ricompilarla esegui `npm ci` e `npm run model`. Three.js viene servito dal sito solo all’apertura della demo. In assenza di WebGL 2 rimangono disponibili l’illustrazione e i tre passaggi. La lettura NFC e la scheda tecnica sono simulazioni locali.

## Contenuti e interazioni

Navigazione responsive, filtri degli ambiti applicativi, approfondimenti accessibili in dialog, creazione e download di un brief di progetto. I moduli non inviano dati e non usano archiviazione persistente. La sezione Contatti e il footer includono email e telefono cliccabili: info@samera.tech, +39 350 027 3037. I collegamenti aprono il client email o l’app telefonica del visitatore. Gli ambiti illustrati sono possibilità da valutare, non prodotti già a catalogo.

La cookie policy è disponibile in `dist/cookie-policy.html` e collegata dal footer. Il titolare indicato è Ste.Mar. S.r.l., con i dati societari tratti dalla nota legale di stemarweb.com; l’hosting pubblico è IONOS, come confermato dal committente. La pagina è consultabile anche senza JavaScript.

`dist/cookie-consent.js`, condiviso da tutte le pagine, presenta accettazione, rifiuto e personalizzazione. Google Fonts è l’unico servizio facoltativo: nessun foglio di stile o preconnect verso Google viene caricato prima del consenso. Il rifiuto mantiene tutte le funzioni del sito e usa i caratteri del dispositivo. Il cookie tecnico `samera_cookie_consent` ricorda scelta, versione dell’informativa e data per sei mesi; il footer permette di modificare o revocare la scelta. La X del banner salva il rifiuto. La chiusura del pannello delle preferenze non modifica le scelte. Con JavaScript disattivato i servizi esterni rimangono bloccati.

La versione del consenso (`2026-10-29.2`) è riportata nello script e nell’informativa: va aggiornata quando cambiano sostanzialmente servizi, finalità o destinatari. Non sono presenti analytics, marketing o altre categorie facoltative. Prima di aggiungere altri servizi occorre includerli nel blocco preventivo, nel pannello e nella policy. I log, la conservazione e gli eventuali servizi aggiunti dalla configurazione IONOS devono essere verificati sul servizio pubblico: non sono controllati da questo codice statico.

## Direzione grafica

Il logo Samera e la palette carta da zucchero e grigio accompagnano un percorso dalla produzione alle applicazioni software. La pagina iniziale integra i contenuti di `Samera-anteprima.html` e presenta Hyperware come divisione software di Samera. Le pagine di stampa 3D, metodo, automazione e AI, contatti e cookie rimangono disponibili ai rispettivi indirizzi.

La sezione Soluzioni mostra cinque scenari illustrativi su progetto. Le immagini e il modello 3D rappresentano esempi, senza riferimenti a impianti o prodotti già consegnati. Origine delle risorse e prompt in `ASSETS.md`.
