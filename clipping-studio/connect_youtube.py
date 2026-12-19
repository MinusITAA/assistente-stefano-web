"""One-time OAuth consent on the user's own computer."""
import os,sys
from pathlib import Path
import youtube_client as y
DATA=Path(os.environ.get('CLIPPING_STUDIO_DATA',str(Path.home()/'ClippingStudio'))).expanduser().resolve()
try:
    path=sys.argv[1] if len(sys.argv)>1 else ''
    if not path:
        try:
            import tkinter as tk
            from tkinter import filedialog
            root=tk.Tk();root.withdraw();path=filedialog.askopenfilename(title='Seleziona il JSON client OAuth Desktop di Google Cloud',filetypes=[('JSON','*.json')]);root.destroy()
        except Exception:path=input('Percorso del file JSON OAuth Desktop: ').strip().strip('"')
    if not path:raise SystemExit('Operazione annullata.')
    y.validate_client(path)
    if (DATA/y.TOKEN_NAME).is_file():
        if input('Sostituire il canale già collegato? [s/N] ').strip().lower()!='s':raise SystemExit('Operazione annullata.')
        y.disconnect(DATA)
    result=y.connect(DATA,path)
    print('Canale collegato:',result['title'],'—',result['id'])
    print('Torna a Clipping Studio e premi Verifica canale. Non condividere file OAuth o token.')
except (KeyboardInterrupt,SystemExit):raise
except Exception:
    print('Collegamento non riuscito. Verifica il file OAuth Desktop, abilita YouTube Data API v3 e controlla che il tuo account sia autorizzato come utente di test. Non condividere credenziali.')
    raise SystemExit(1)
