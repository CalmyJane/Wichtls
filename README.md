# Wichtls

Little people in your pocket.

Ein kleines Haus voller Wichtl, die ihr eigenes Leben führen. Zum Hinstellen
unter den Bildschirm, zum Zuschauen zwischendurch – am Schreibtisch oder auf
dem Handy.

Prototyp. Alles läuft lokal im Browser, ohne Server, ohne Build, ohne KI.
Wer mag, schaltet eine KI mit eigenem API-Schlüssel dazu.

## Starten

Die Seite braucht nur einen statischen Webserver (ES-Module laden nicht über
`file://`):

```bash
python3 -m http.server 8000
```

Dann `http://localhost:8000` öffnen. Genauso läuft sie auf GitHub Pages
(Settings → Pages → Branch auswählen, Ordner `/`).

URL-Parameter: `?fresh` startet eine neue Welt, `?seed=42` eine bestimmte.

## Was passiert da?

- **Haus und Bewohner sind generiert**: Zimmer, Treppen, Möbel, Aussehen,
  Namen, Herkunft, Eigenschaften, Macken und Lebenstraum entstehen aus einem
  Seed. Alle Grafik wird im Canvas gezeichnet, es gibt keine Bilddateien.
- **Ein Tag in echt ist ein Wichtl-Jahr.** Tag und Nacht folgen deiner Uhr.
  Wichtl werden geboren (aus dem Zauberpilz), wachsen auf, werden alt und
  sterben; ein Bild an der Wand erinnert an sie.
- **Bedürfnisse und Laune**: Hunger, Schlaf, Spaß, Gesellschaft. Daraus
  ergeben sich Kochen, Gärtnern, Basteln, Lesen, Musizieren, Malen, Baden,
  Sterneschauen – und Beschwerden, wenn etwas fehlt.
- **Beziehungen**: Plaudern, Witze, Tratsch, tiefe Gespräche, Streit,
  Versöhnung, Flirts, Körbe, Paare, beste Freunde, Rivalen.
- **Ereignisse**: Wetter, Feste, Wanderer, die einziehen wollen, Mäuse im
  Vorrat, Geistesblitze, Zusammenbrüche und mehr.
- **Die Wichtl verändern ihr Haus**: Sie bauen Möbel, räumen um und zimmern
  Stockbetten, wenn es eng wird. Es wohnen höchstens acht im Haus.
- **Gedächtnis**: Jeder Wichtl führt Erinnerungen und eine Zusammenfassung
  seines Lebens. Wichtige Erinnerungen bleiben für immer; unwichtiger Alltag
  wird ab 500 Einträgen ausgedünnt.
- **Aufholen**: War der Tab zu oder im Hintergrund, wird die verpasste Zeit
  beim Zurückkommen nachsimuliert (bis zu 30 Tage) und zusammengefasst.

## Bedienung

| | |
|---|---|
| Wichtl antippen | auswählen, Steckbrief öffnen |
| noch mal antippen | streicheln |
| ziehen | hochheben und woanders absetzen |
| Textfeld unten | Kommando, z. B. „alle tanzen“, „Ida schlafen“ |
| 1× / 20× / 200× / 2000× | Zeitraffer |
| Knöpfe rechts unten | Chronik, Vollbild, Einstellungen |

Der Spielstand liegt im `localStorage` des Browsers.

## KI (optional, eigener Schlüssel)

In den Einstellungen Anbieter, Schlüssel und Modell eintragen:

- **Anthropic** – Schlüssel aus der [Claude Console](https://console.anthropic.com/).
  Voreingestellt ist `claude-opus-5-5`; `claude-haiku-5-5` ist deutlich
  günstiger und reicht für den Anfang.
- **OpenAI-kompatibel** – beliebige Basis-URL, also auch lokale Modelle
  (Ollama, LM Studio …).

Ein Claude-Abo (claude.ai) lässt sich dafür nicht benutzen; die API wird
getrennt abgerechnet.

Mit KI denken die Wichtl in Abständen gemeinsam nach – ein gebündelter Aufruf
für alle, mit den Zusammenfassungen statt des ganzen Gedächtnisses. Die KI
darf dann Gedanken und Sätze formulieren, Gespräche schreiben, Erinnerungen
und Lebenszusammenfassungen festhalten, Eigenschaften und Aussehen ändern,
Beziehungen verschieben, Baupläne und Umräumen beschließen und auf deine
Kommandos antworten. Ohne KI läuft alles unverändert weiter.

Der Schlüssel bleibt im `localStorage` dieses Browsers und geht nur direkt an
den gewählten Anbieter.

## Aufbau

```
index.html, style.css   Bühne und HUD
src/main.js             Start, Schleife, Eingabe, HUD
src/sim.js              Simulation: Bedürfnisse, Handlungen, Gespräche, Leben
src/house.js            Hausgenerator, Möbel, Wegfindung
src/scene.js            Himmel, Landschaft, Haus, Licht, Wetter
src/wdraw.js            Wichtl zeichnen
src/furn.js             Möbel zeichnen
src/data.js             Namen, Eigenschaften, Geschichten, Gesprächsbausteine
src/ai.js               KI-Anbindung
src/util.js             Zufall, Farben, Zeit
```

## Stand und Ideen

Getestet mit Chromium (Desktop und Handy im Querformat). Der KI-Aufruf selbst
ist bisher nur mit nachgestellten Antworten geprüft, nicht gegen eine echte
API.

Als Nächstes denkbar: mehr Platz erarbeiten (Anbau, Tunnel, zweites Haus),
die Welt draußen erkunden, Sprachkommandos, Hochformat fürs Handy.
