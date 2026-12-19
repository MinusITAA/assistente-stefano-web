# Clipping Studio 0.2.0 – Assistente Stefano

Modulo autonomo: il menu dell'assistente apre il registro web; sul PC lo stesso studio viene servito da un motore locale. Non modifica Supabase né il vecchio esecutore. Non sono necessarie API a pagamento.

## Avvio Windows

1. Scarica `clipping-studio.zip` ed estrailo in una cartella. Non avviare i file dentro lo ZIP.
2. Serve Python 3.10–3.12 consigliato (https://www.python.org/downloads/): durante l'installazione abilita l'opzione PATH. Se già installato, non serve reinstallarlo.
3. Se FFmpeg non è disponibile, esegui `Installa-FFmpeg.cmd`: mostra e chiede conferma per il comando Winget. Alternativa: https://ffmpeg.org/download.html. Chiudi e riapri le finestre dopo l'installazione.
4. Per trascrivere senza abbonamenti, esegui `Installa-AI.cmd` (facoltativo se hai già SRT). Crea un ambiente virtuale e installa faster-whisper; al primo utilizzo del modello serviranno connessione e spazio. In alternativa importa un SRT con tempi coerenti con il filmato originale.
5. Avvia `Start-Clipping.cmd`. Il browser apre http://127.0.0.1:8790/. Mantieni aperta la finestra del motore durante le esportazioni. Non abilitare port forwarding o accesso da rete esterna.

Su macOS/Linux: installa Python 3 e FFmpeg con il package manager appropriato (con filtro `subtitles`/libass); da terminale, `python3 -m venv .venv`, `.venv/bin/python -m pip install -r requirements-ai.txt` se desideri Whisper, e `sh Start-Clipping.sh`.

## Flusso

- Campagne: apri le directory ufficiali Content Rewards e Vyro. Compila i dati verificati o copia il prompt di ricerca nel tuo Assistente Stefano/ChatGPT con accesso web, poi incolla il JSON restituito. I dati importati sono marcati da verificare. Non esiste un collegamento diretto alle campagne; i budget non vengono aggiornati automaticamente. Controlla contenuti autorizzati, pubblico/Paese, requisiti, durata, minimi, cap, disclosure e commissioni.
- Produzione: seleziona la campagna (o progetto personale) e un file video autorizzato MP4/MOV/MKV/WebM, fino a 1 GB e 4 ore. Non scaricare materiale da YouTube se la fonte/condizioni non lo consentono. Conferma l'autorizzazione e carica il video sul motore del tuo PC.
- Trascrivi con Whisper (CPU locale; può richiedere tempo) oppure importa SRT. La trascrizione non viene inviata online dal motore. I suggerimenti automatici sono euristici, non predizioni di viralità. Puoi usare il prompt con un assistente AI esterno solo se autorizzato a condividere la trascrizione: il pulsante copia testo, non effettua invii. Importa il JSON, oppure inserisci tagli manualmente. Verifica testi, intervalli e inquadrature. Il ritaglio centrale non traccia automaticamente i volti; 'Intero video' evita di tagliare parti dell'inquadratura.
- Genera fino a 8 clip per lavoro, verticali H.264/AAC MP4 1080×1920, sottotitoli incorporati, hook facoltativo e manifest di titoli/descrizioni. La produzione è locale e non pubblica nulla senza un’azione esplicita nella sezione Pubblicazione. Verifica qualità, contenuti, eventuali B-roll o logo richiesti dal brief e coerenza di ogni passaggio.
- Pubblica manualmente tramite gli strumenti ufficiali dei social, attiva eventuale disclosure, poi invia il link alla campagna entro il termine previsto. Registra clip, views e pagamenti confermati. Le stime non sono garanzie; tasse, conversione valuta, limiti del budget e costi di prelievo non sono calcolati.

## Dati e sicurezza

Il servizio è vincolato a `127.0.0.1:8790` (non esposto in rete), verifica Host/Origin e token di sessione per le richieste di modifica. Accetta solo file locali, non URL da scaricare né comandi arbitrari. Non chiede password social; il connettore YouTube opzionale usa il consenso OAuth ufficiale. Gli originali caricati, le clip prodotte e i modelli sono nella cartella `ClippingStudio` della home utente; cancellala o rimuovi i file che non ti servono a programma chiuso. L'app non elimina automaticamente video, per evitare perdita di lavoro.

Campagne e registro sono memorizzati nel browser (localStorage). La versione GitHub e quella locale hanno registri diversi: usa **Esporta dati / Importa dati** per trasferirli o fare backup. Non caricare dati o credenziali sensibili sulle pagine pubbliche. Il backup JSON sovrascrive il registro corrente solo dopo conferma.

## Limiti della versione pilota

- Ricerca campagne assistita da prompt e import JSON; nessuno scraping o collegamento API in tempo reale.
- Trascrizione con faster-whisper opzionale. Le proposte automatiche sono a base di parole chiave e segmenti, non un modello di viralità. Montaggio semplice: ritaglio o bande, testo e sottotitoli; niente tracciamento del volto, B-roll generato o musica automatica.
- Per YouTube sono disponibili caricamento e aggiornamento via OAuth (vedi aggiornamento 0.2). Per le altre piattaforme, invio alle campagne e verifica dei pagamenti restano azioni manuali. Nessuna promessa di guadagno.
- Se il software FFmpeg del PC non include libass/H.264, usa una build completa. I file non vengono inviati al backend Supabase.

Verifica tecnica: `node tests-core.cjs` e `python test_server.py` (quest'ultimo richiede FFmpeg/ffprobe). Il test usa un video sintetico e sottotitoli fittizi, non contenuti di terzi.


## Aggiornamento 0.2 – pubblicazione e sincronizzazione YouTube

- **Ricerca integrata:** apri Clipping Studio dal menu dell'Assistente Stefano già autenticato e premi *Cerca con Assistente Stefano*. Il backend esistente cerca fonti web pubbliche di Content Rewards e Vyro e restituisce riassunti/fonti, senza passare la password alla scheda. Puoi importare le fonti come voci da verificare; i budget/le tariffe non vengono dedotti automaticamente. Il pulsante di copia prompt rimane disponibile in locale e quando il backend non risponde.
- **OAuth YouTube:** da Google Cloud Console (https://console.cloud.google.com/apis/library/youtube.googleapis.com) abilita YouTube Data API v3. Configura la schermata di consenso OAuth, aggiungi il tuo account come utente di test se richiesto, crea un client OAuth *Applicazione desktop* e scarica il JSON. Esegui `Connetti-YouTube.cmd` (installa le librerie ufficiali in `.venv` e apre il consenso Google). Seleziona il file, autorizza il canale desiderato e riavvia il motore. Su Linux/macOS, nell'ambiente virtuale esegui `pip install -r requirements-youtube.txt` e `python connect_youtube.py /percorso/client.json`. I token di app OAuth in modalità Test possono scadere dopo un periodo: se necessario autorizza nuovamente. Non condividere il JSON o il token.
- **Upload:** vai a Pubblicazione, verifica nome/ID del canale, genera e controlla la clip. Premi Carica su YouTube, modifica titolo/descrizione, scegli visibilità (privata di default) e indica esplicitamente le dichiarazioni richieste. Ogni caricamento necessita della tua approvazione. Un video pubblico è inserito nella coda di consegna quando YouTube lo segnala elaborato. Aggiorna i dati per verificare lo stato. Un'esportazione MP4 non è di per sé un post.
- **Sicurezza:** il file OAuth autorizzato è salvato nella home locale; non è nel repository o nel browser. Il registro persistente impedisce di caricare lo stesso file sullo stesso canale una seconda volta; in caso di esito incerto controlla YouTube Studio, senza ritentare automaticamente. La funzione Scollega cancella il token locale e tenta la revoca Google; se la revoca non riesce, rimuovi l'accesso anche da https://myaccount.google.com/permissions. Rimuove i contatori YouTube dal registro locale. Trasferisci il registro campagne con Export/Import; non esporta token o chiavi.
- **Views e consegne:** aggiorna le statistiche del tuo canale dal pulsante (o attiva il refresh ogni 15 minuti mentre la pagina è aperta). Le views YouTube sono separate dalle views riconosciute dalla campagna; nessuna stima di pagamento si basa automaticamente sulle views pubbliche. Puoi copiare il link di un post pubblico e aprire la relativa campagna, con un termine configurabile in minuti, poi confermare manualmente l'invio. L'API di Content Rewards/Vyro per inviare clip e incassare non è documentata pubblicamente; resta manuale. TikTok/Instagram restano manuali: nessun account è stato collegato in automatico. Non viene eseguito alcun pagamento o prelievo.
- **Collaudo:** `python test_youtube.py` usa trasporti simulati senza effettuare pubblicazioni, autenticazioni o chiamate reali. Conferma l'integrità dei metadati, prevenzione duplicati e separazione delle views. La prova OAuth con il tuo canale e la prima clip privata vanno effettuate sul PC.
