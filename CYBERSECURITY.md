# Cybersecurity Agent

Dopo l’accesso scegli **Cybersecurity Agent** nel menu laterale.

1. Inizia con le quattro lezioni. Una risposta corretta sblocca la successiva. Il browser ricorda solo la posizione del corso sul dispositivo.
2. Nel tutor scegli un argomento e una domanda. Il servizio AI riceve una richiesta predefinita. Se manca la connessione, trovi un ripasso locale.
3. Prova le tre regole del diario nel laboratorio. Per superare la prova proteggi il diario, lascia leggere il proprietario e mantieni pubblici gli avvisi.
4. Per valutare un sistema autorizzato indica uno pseudonimo e rispondi alle tre domande. I risultati dipendono dalle tue risposte.
5. Per il codice autorizzato incolla testo JavaScript privo di segreti oppure abbina prima il programma Windows come descritto in EXECUTOR.md. Indica un singolo nome .js o .cjs nella cartella consentita. Conferma dopo aver scelto il contenuto. Ogni lettura richiede una nuova conferma. Il controllo cerca quattro tipi di indizi testuali e può segnalare anche commenti.
6. Scarica il rapporto prima di una nuova verifica. Il documento può includere lo pseudonimo o il nome del file e la sua impronta. Su un dispositivo condiviso ricarica la pagina per svuotare il modulo.

## Pubblicazione e collaudo

Pubblica anche cyber.js accanto a index.html e aggiorna la funzione Supabase assistente-stefano per attivare cyber_tutor. Restano valide le configurazioni esistenti. Nessuna migrazione o aggiornamento Windows.

Esegui `node verify-all.cjs`. Dopo la pubblicazione verifica che il tutor produca una risposta diversa dal ripasso locale. Con l’esecutore abbinato usa un file dimostrativo contenente solo `element.textContent = "ciao"`. Prima della conferma la lettura deve restare bloccata. Dopo la conferma verifica zero rilievi e la presenza dell’impronta nel rapporto.
