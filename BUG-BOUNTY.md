# Bug Bounty Assistant

Dopo l’accesso apri **Menu → Bug Bounty Assistant**.

1. In **Percorso** completa le sei lezioni, poi apri il laboratorio locale. Chiudilo e riapri il modulo dal menu per continuare.
2. In **Programmi** leggi il regolamento ufficiale. Puoi incollare clausole pubbliche in italiano o inglese. La ricerca locale evidenzia fino a tre righe per tema. Controlla eccezioni, date e condizioni direttamente alla fonte. In caso di dubbio fermati e richiedi chiarimenti scritti. Salva la scheda solo dopo aver chiarito i limiti.
3. In **Segnalazioni** seleziona il programma e ricontrolla il perimetro. Usa solo dati sintetici o oscurati. Compila i campi italiani o inglesi e scarica il testo desiderato. I modelli non traducono automaticamente. I campi mancanti restano indicati. Rileggi tutto prima dell’eventuale invio manuale tramite il canale autorizzato.
4. Aggiorna la stessa pratica quando cambia lo stato. Inserisci un importo positivo solo per un premio assegnato o pagato. Il riepilogo separa gli importi in EUR, USD e GBP, senza conversioni.
5. Prima di ricaricare la pagina o uscire, salva ogni pratica e scarica l’archivio dal **Riepilogo**. Il JSON non è cifrato. Conservalo in una cartella privata, senza credenziali, prove sensibili o dati personali. Aprire un archivio sostituisce il registro corrente dopo conferma. Limiti di 100 programmi e 300 pratiche. La ricerca delle clausole non viene archiviata.

Il modulo non interroga i sistemi registrati e non invia segnalazioni, dati a Supabase o comandi all’esecutore. Una conferma nell’interfaccia non concede permessi. I premi sono dichiarati dall’utente.

## Verifiche

Eseguire `node verify-all.cjs` e `python verify-cyber-browser.py` con Playwright e Chromium installati. Il test usa dati fittizi e file locali.
