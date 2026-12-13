# Cybersecurity Agent

Dopo l’accesso scegli **Cybersecurity Agent** nel menu laterale.

1. Inizia con le otto lezioni. Una risposta corretta sblocca la successiva. Il browser ricorda solo la posizione del corso sul dispositivo.
2. Nel tutor scegli un argomento e una domanda. Il servizio AI riceve una richiesta predefinita. Se il servizio non risponde, trovi un ripasso locale. Con “Risposta locale senza invio” puoi consultare direttamente 24 spiegazioni senza chiamare il servizio.
3. Prova le tre regole del diario nel laboratorio. Per superare la prova proteggi il diario, lascia leggere il proprietario e mantieni pubblici gli avvisi. Poi prova il recupero delle foto e la gestione della posizione.
4. Per valutare un sistema autorizzato indica uno pseudonimo e rispondi alle sei domande. I risultati dipendono dalle tue risposte.
5. Per il codice autorizzato incolla testo JavaScript privo di segreti oppure abbina prima il programma Windows come descritto in EXECUTOR.md. Indica un singolo nome .js o .cjs nella cartella consentita. Conferma dopo aver scelto il contenuto. Ogni lettura richiede una nuova conferma. Il controllo cerca quattro tipi di indizi testuali e può segnalare anche commenti.
6. Scegli uno degli ultimi cinque rapporti e scaricalo come testo oppure usa Stampa o salva in PDF. Puoi cancellare la cronologia in qualsiasi momento. Il documento può includere lo pseudonimo o il nome del file e la sua impronta. Su un dispositivo condiviso ricarica la pagina per svuotare il modulo.

## Pubblicazione e collaudo

Pubblica anche cyber.js accanto a index.html e aggiorna la funzione Supabase assistente-stefano per attivare cyber_tutor. Restano valide le configurazioni esistenti. Nessuna migrazione o aggiornamento Windows.

Esegui `node verify-all.cjs`. Dopo la pubblicazione verifica che il tutor produca una risposta diversa dal ripasso locale. Con l’esecutore abbinato usa un file dimostrativo contenente solo `element.textContent = "ciao"`. Prima della conferma la lettura deve restare bloccata. Dopo la conferma verifica zero rilievi e la presenza dell’impronta nel rapporto.

## Verifica nel browser

Con Python 3.9 o successivo, Playwright e Chromium installati, esegui `python verify-cyber-browser.py`. Il test usa file locali, simula il tutor e la lettura Windows e controlla le lezioni, le tre esercitazioni, il consenso, la cronologia, il download e la stampa. Nessuna credenziale richiesta.

## Verifica file reali

Scegli **Verifica file** e seleziona due file distinti, oppure un download e la sua impronta SHA-256 ufficiale. Il browser non può distinguere due percorsi identici. Usa la copia in una cartella diversa. Il controllo legge soltanto file autorizzati non vuoti fino a 32 MiB, senza eseguirli. Il rapporto include le impronte, che possono identificare un file noto. Verifica anche il ripristino del backup. Una differenza può dipendere da versioni diverse.

## Controllo PC e modifiche ai file

In **Controllo PC** scarica Controllo-Stefano.zip, scegli Estrai tutto e apri Avvia-Controllo.cmd solo sul PC autorizzato, senza privilegi aggiuntivi. Se la politica di Windows impedisce l’avvio, non modificarla. Lo script è separato dall’esecutore e scrive un nuovo JSON nella propria cartella. Evita cartelle condivise o sincronizzate. Il riepilogo resta sul disco finché lo elimini. Importalo nella scheda per ottenere il rapporto. Non servono Supabase o il collegamento dell’esecutore.

Il rapporto segnala dati più vecchi di 24 ore, definizioni più vecchie di sette giorni e profili firewall inattivi. Le soglie sono indicative. Gli eventi di sistema sono conteggiati nelle 24 ore precedenti alla raccolta. Oltre 1000 eventi o in caso di errore di accesso i conteggi risultano indisponibili. Il JSON non è firmato. Usare solo riepiloghi generati personalmente.

In **Modifiche file** registra un riferimento da una copia fidata. Riseleziona il file dopo un aggiornamento e confrontalo. Il nome e l’impronta restano nella scheda fino alla cancellazione del riferimento o al ricaricamento. I rapporti con le impronte si cancellano separatamente. Non ci sono controlli in background.
