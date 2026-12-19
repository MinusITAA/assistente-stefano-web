# Clipping Studio 0.1.0 – Assistente Stefano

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
- Genera fino a 8 clip per lavoro, verticali H.264/AAC MP4 1080×1920, sottotitoli incorporati, hook facoltativo e manifest di titoli/descrizioni. La produzione è locale e non pubblica nulla. Verifica qualità, contenuti, eventuali B-roll o logo richiesti dal brief e coerenza di ogni passaggio.
- Pubblica manualmente tramite gli strumenti ufficiali dei social, attiva eventuale disclosure, poi invia il link alla campagna entro il termine previsto. Registra clip, views e pagamenti confermati. Le stime non sono garanzie; tasse, conversione valuta, limiti del budget e costi di prelievo non sono calcolati.

## Dati e sicurezza

Il servizio è vincolato a `127.0.0.1:8790` (non esposto in rete), verifica Host/Origin e token di sessione per le richieste di modifica. Accetta solo file locali, non URL da scaricare né comandi arbitrari. Non chiede password social/API. Gli originali caricati, le clip prodotte e i modelli sono nella cartella `ClippingStudio` della home utente; cancellala o rimuovi i file che non ti servono a programma chiuso. L'app non elimina automaticamente video, per evitare perdita di lavoro.

Campagne e registro sono memorizzati nel browser (localStorage). La versione GitHub e quella locale hanno registri diversi: usa **Esporta dati / Importa dati** per trasferirli o fare backup. Non caricare dati o credenziali sensibili sulle pagine pubbliche. Il backup JSON sovrascrive il registro corrente solo dopo conferma.

## Limiti della versione pilota

- Ricerca campagne assistita da prompt e import JSON; nessuno scraping o collegamento API in tempo reale.
- Trascrizione con faster-whisper opzionale. Le proposte automatiche sono a base di parole chiave e segmenti, non un modello di viralità. Montaggio semplice: ritaglio o bande, testo e sottotitoli; niente tracciamento del volto, B-roll generato o musica automatica.
- Pubblicazione, invio a campagne, aggiornamento visualizzazioni e pagamenti restano azioni manuali finché non si configurano integrazioni ufficiali autorizzate. Nessuna promessa di guadagno.
- Se il software FFmpeg del PC non include libass/H.264, usa una build completa. I file non vengono inviati al backend Supabase.

Verifica tecnica: `node tests-core.cjs` e `python test_server.py` (quest'ultimo richiede FFmpeg/ffprobe). Il test usa un video sintetico e sottotitoli fittizi, non contenuti di terzi.
