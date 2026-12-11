// Inhalts-Datenbank: Namen, Eigenschaften, Hintergrundgeschichten, Dialoge, Gedanken.
// Alles hier funktioniert komplett ohne KI.

export const NAMES = ['Fynn', 'Mira', 'Bo', 'Tilda', 'Jorin', 'Nele', 'Pip', 'Runa', 'Oke', 'Wim', 'Lotte', 'Knut', 'Ylvi', 'Moos', 'Fenja', 'Tjark', 'Ida', 'Lasse', 'Smilla', 'Hauke', 'Malin', 'Eske', 'Juna', 'Bruno', 'Greta', 'Nuk', 'Tomke', 'Alva', 'Henk', 'Suse', 'Kalle', 'Rike', 'Ole', 'Wanda', 'Flo', 'Birk', 'Lumi', 'Tom', 'Hedda', 'Quirin'];

// w: Gewichtung von Aktivitaeten, decay: Beduerfnis-Multiplikator, social: Bonus auf Gespraechsausgang
export const TRAITS = {
  faulpelz: { name: 'Faulpelz', desc: 'Macht am liebsten nichts – und das sehr gründlich.', w: { nickerchen: 30, schlafen: 15, gaertnern: -15, basteln: -10 }, decay: { energy: 1.25 } },
  tueftler: { name: 'Tüftler', desc: 'Schraubt, hämmert und erfindet ständig etwas.', w: { basteln: 40 }, skill: 'basteln' },
  buecherwurm: { name: 'Bücherwurm', desc: 'Kennt jedes Buch im Haus auswendig.', w: { lesen: 40 }, skill: 'wissen' },
  gruendaumen: { name: 'Grüner Daumen', desc: 'Pflanzen wachsen schneller, wenn dieser Wichtl in der Nähe ist.', w: { gaertnern: 40, giessen: 25 }, skill: 'gaertnern' },
  naschkatze: { name: 'Naschkatze', desc: 'Hat immer Hunger. Immer.', w: { essen: 20 }, decay: { hunger: 1.35 } },
  nachteule: { name: 'Nachteule', desc: 'Wird erst munter, wenn die Sterne rauskommen.', w: { sterne: 35 } },
  fruehaufsteher: { name: 'Frühaufsteher', desc: 'Schon vor Sonnenaufgang putzmunter.', w: {} },
  frohnatur: { name: 'Frohnatur', desc: 'Sieht in jeder Pfütze einen kleinen See.', w: { tanzen: 15 }, mood: 8, social: 10 },
  grantler: { name: 'Grantler', desc: 'Brummelt viel, meint es aber selten böse.', w: {}, mood: -6, social: -15 },
  schuechtern: { name: 'Schüchtern', desc: 'Braucht lange, um aufzutauen.', w: { plaudern: -25, fenster: 15 }, decay: { social: 0.6 } },
  plaudertasche: { name: 'Plaudertasche', desc: 'Kann über einen einzelnen Kieselstein eine Stunde reden.', w: { plaudern: 35 }, decay: { social: 1.4 }, social: 5 },
  ordnungsfan: { name: 'Ordnungsfan', desc: 'Alles hat seinen Platz. Und wehe, nicht.', w: { umraeumen: 14, putzen: 25 } },
  chaot: { name: 'Chaot', desc: 'Hinterlässt eine Spur aus Krümeln und Ideen.', w: { umraeumen: 8, putzen: -20 } },
  traeumer: { name: 'Träumer', desc: 'Schaut stundenlang aus dem Fenster.', w: { fenster: 35, sterne: 20 } },
  abenteurer: { name: 'Abenteurer', desc: 'Will wissen, was hinter dem nächsten Hügel liegt.', w: { spazieren: 35 } },
  musikant: { name: 'Musikant', desc: 'Summt, pfeift oder zupft den ganzen Tag.', w: { musizieren: 45, tanzen: 15 }, skill: 'musik' },
  koch: { name: 'Küchenzauberer', desc: 'Macht aus drei Rüben ein Festmahl.', w: { kochen: 40 }, skill: 'kochen' },
  romantiker: { name: 'Romantiker', desc: 'Verliert das Herz schneller als die Mütze.', w: { sterne: 15 }, flirt: 0.2 },
  angsthase: { name: 'Angsthase', desc: 'Erschrickt vor dem eigenen Schatten.', w: { spazieren: -15 } },
  kuenstler: { name: 'Künstlerseele', desc: 'Malt, was andere nur träumen.', w: { malen: 45 }, skill: 'kunst' },
  wasserratte: { name: 'Wasserratte', desc: 'Würde am liebsten in der Wanne wohnen.', w: { baden: 40 } },
  kuemmerer: { name: 'Kümmerer', desc: 'Merkt sofort, wenn es jemandem schlecht geht.', w: { plaudern: 10 }, social: 12 },
  dickkopf: { name: 'Dickkopf', desc: 'Gibt niemals nach. Niemals.', w: {}, social: -8 },
  frostbeule: { name: 'Frostbeule', desc: 'Sitzt am liebsten direkt am Feuer.', w: { kamin: 40 } },
};
export const TRAIT_IDS = Object.keys(TRAITS);
export const TRAIT_CONFLICTS = [['faulpelz', 'fruehaufsteher'], ['nachteule', 'fruehaufsteher'], ['frohnatur', 'grantler'], ['schuechtern', 'plaudertasche'], ['ordnungsfan', 'chaot'], ['abenteurer', 'angsthase']];

export const SKILLS = { kochen: 'Kochen', gaertnern: 'Gärtnern', basteln: 'Basteln', musik: 'Musik', wissen: 'Wissen', kunst: 'Kunst' };

export const BACK = {
  origin: [
    'wurde als Winzling unter einem Farnblatt am Mühlbach gefunden',
    'kam mit einem Herbststurm in einem Eichelhut angesegelt',
    'wuchs in einer verlassenen Laterne am Waldrand auf',
    'stammt aus einer alten Familie von Pilzzüchtern tief im Moorwald',
    'schlüpfte, so heißt es, aus einer besonders dicken Kastanie',
    'lebte lange allein in einem hohlen Apfelbaum',
    'reiste jahrelang auf dem Rücken einer gemütlichen Schildkröte',
    'wurde von einer Dachsfamilie großgezogen',
    'kam eines Morgens einfach mit dem Nebel ins Tal',
    'ist auf einem Floß aus Rinde den Bach heruntergetrieben',
    'wurde in einer Vollmondnacht zwischen Glockenblumen geboren',
    'ist der jüngste Spross einer Sippe von Wurzelgräbern',
    'wuchs in der Speisekammer einer Menschenmühle auf',
    'fiel als Kind aus einem Storchennest und wurde von Igeln aufgelesen',
  ],
  past: [
    'hat früher Tautropfen gesammelt und an Spinnen verkauft',
    'war Postbote für die Glühwürmchen',
    'hat einem alten Uhu das Lesen beigebracht',
    'verdiente sich Brotkrumen als Laternenputzer',
    'hat einmal einen ganzen Winter in einem Bienenstock überstanden',
    'war Lehrling bei einer mürrischen Kräuterhexe',
    'hat die große Überschwemmung im Maulwurfsbau miterlebt',
    'führte eine kleine Schneckenpost über drei Hügel hinweg',
    'hat als Wanderkoch auf Käferhochzeiten gekocht',
    'baute früher Nussschalenboote für den Frühlingsmarkt',
    'hütete eine Herde eigensinniger Marienkäfer',
    'spielte Flöte in einer reisenden Grillenkapelle',
    'hat schon dreimal das Ende des Regenbogens gesucht',
    'zählte für die Eichhörnchen die Wintervorräte',
  ],
  quirk: [
    'sammelt heimlich Knöpfe',
    'redet im Schlaf mit Pilzen',
    'hat panische Angst vor Schnecken',
    'gibt jedem Möbelstück einen Namen',
    'kann nicht einschlafen, ohne die Sterne zu zählen',
    'behauptet, das Wetter am linken Ohr zu spüren',
    'isst alles nur in alphabetischer Reihenfolge',
    'trägt immer einen Glückskiesel in der Tasche',
    'summt beim Nachdenken immer dieselbe schiefe Melodie',
    'verbeugt sich höflich vor jeder Hummel',
    'schreibt jeden Traum in ein winziges Büchlein',
    'glaubt fest daran, dass der Ofen zuhört',
    'verschenkt ständig selbstgeflochtene Grashalm-Ringe',
    'kann keiner Pfütze widerstehen',
    'riecht an jedem Buch, bevor es gelesen wird',
  ],
  dream: [
    'eines Tages den Gipfel des Großen Maulwurfshügels zu sehen',
    'das beste Brombeermus der Welt zu kochen',
    'einen Tunnel bis zur anderen Seite des Waldes zu graben',
    'ein Lied zu schreiben, das sogar die Frösche zum Schweigen bringt',
    'ein eigenes Zimmer voller Bücher zu haben',
    'ein Baumhaus hoch über den Wipfeln zu bauen',
    'die größte Kürbisernte aller Zeiten einzufahren',
    'einmal auf einer Libelle zu fliegen',
    'eine Karte der ganzen bekannten Welt zu zeichnen',
    'eine Maschine zu erfinden, die Regen in Tee verwandelt',
    'eine große Familie um einen langen Tisch zu versammeln',
    'herauszufinden, wer nachts die Sterne anzündet',
    'ein Bild zu malen, das im Dunkeln leuchtet',
    'endlich einmal richtig auszuschlafen',
  ],
};

export const TOPICS = ['das Wetter', 'die Pilze hinterm Haus', 'den seltsamen Geruch aus dem Keller', 'die Sterne', 'einen Traum von letzter Nacht', 'die beste Art, Tee zu kochen', 'den alten Baum', 'die Maus in der Speisekammer', 'früher', 'den neuen Pfad am alten Baum', 'Rezepte für Rübensuppe', 'das Knarzen der Treppe', 'die Wolkenformen', 'eine Erfindung', 'den kommenden Winter', 'Glühwürmchen', 'das Leben an sich', 'den Mond', 'eine verlorene Socke', 'die Nachbarn im Dachsbau'];

// Gespraeche: jede Variante ist eine Liste von Zeilen, abwechselnd a / b
export const TALK = {
  plausch: [
    ['Hast du {topic} bemerkt?', 'Oh ja! Darüber denke ich schon den ganzen Tag nach.'],
    ['Na, {b}, wie läuft dein Tag?', 'Ganz gemütlich. Und deiner?', 'Kann nicht klagen!'],
    ['Ich muss dir was über {topic} erzählen.', 'Erzähl! Ich bin ganz Ohr.'],
    ['Weißt du, was ich an diesem Haus mag?', 'Das Knarzen?', 'Genau das Knarzen!'],
    ['Schön, dich zu sehen, {b}.', 'Gleichfalls, {a}. Setz dich doch.'],
    ['Was hältst du eigentlich von {topic}?', 'Hm. Schwierig. Aber interessant!'],
    ['Riechst du das auch?', 'Das ist bestimmt der Ofen.', 'Oder die Socken von {c}.'],
    ['Ich glaube, heute wird ein guter Tag.', 'Das sagst du jeden Tag.', 'Und meistens stimmt es!'],
  ],
  witz: [
    ['Was sagt ein Pilz, wenn er spät dran ist?', 'Keine Ahnung?', 'Ich muss schnell… sporen!', 'Hihihi!'],
    ['Kennst du den von der Schnecke im Eilbrief?', 'Nein?', 'Ich auch noch nicht – sie ist noch unterwegs.', 'Hahaha!'],
    ['Warum summt die Hummel?', 'Warum?', 'Weil sie den Text vergessen hat!', 'Der war gut!'],
    ['Ich hab gestern mit dem Ofen gestritten.', 'Und?', 'Er war ganz schön aufgeheizt.', 'Pfff, hihi!'],
  ],
  tratsch: [
    ['Hast du gehört, was {c} neulich gemacht hat?', 'Nein! Erzähl!', 'Aber du hast es nicht von mir…'],
    ['Unter uns: {c} schnarcht wie ein Dachs.', 'Das ist mir auch schon aufgefallen!'],
    ['Ich glaube, {c} hat heimlich vom Mus genascht.', 'Dachte ich mir doch!'],
    ['{c} war gestern ganz komisch drauf.', 'Vielleicht Liebeskummer?', 'Oder schlechtes Mus.'],
  ],
  tief: [
    ['Denkst du manchmal darüber nach, wo wir herkommen?', 'Oft. Besonders nachts.', 'Ich auch. Schön, dass du da bist.'],
    ['Ich habe dir nie erzählt, wovon ich träume…', 'Ich höre zu.', 'Danke. Das bedeutet mir viel.'],
    ['Manchmal fühle ich mich ganz klein.', 'Wir sind alle klein. Aber zusammen sind wir ein Haus voll.'],
    ['Was bleibt wohl von uns, wenn wir mal nicht mehr sind?', 'Geschichten. Und hoffentlich ein gutes Rezept.'],
  ],
  streit: [
    ['Du hast schon wieder meinen Platz genommen!', 'Das ist nicht DEIN Platz!', 'Pah!'],
    ['Musst du immer so laut sein, {b}?', 'Musst du immer so empfindlich sein?', 'Unverschämtheit!'],
    ['Wer hat das letzte Mus gegessen? DU warst das!', 'Ich?! Schau dich doch mal an!', 'Das merke ich mir!'],
    ['Deine Unordnung macht mich wahnsinnig!', 'Und deine Ordnung mich erst!', 'Hmpf!'],
    ['Du hörst mir nie zu!', 'Was hast du gesagt?', 'ARGH!'],
  ],
  flirt: [
    ['Deine Augen funkeln heute wie Tautropfen.', 'Ach, {a}… du bringst mich ganz durcheinander.'],
    ['Ich hab dir eine Blume mitgebracht.', 'Für mich? Die ist wunderschön!'],
    ['Wollen wir heute Abend zusammen die Sterne anschauen?', 'Sehr gern. Ich bringe Tee mit.'],
    ['Wenn du lachst, wird das ganze Haus heller.', 'Jetzt werd ich rot!'],
  ],
  korb: [
    ['Deine Augen funkeln heute wie Tautropfen.', 'Äh… danke? Ich muss dann mal… weg.'],
    ['Wollen wir zusammen die Sterne anschauen?', 'Lieber nicht, {a}. Sei mir nicht böse.'],
  ],
  troesten: [
    ['Du siehst traurig aus, {b}. Was ist los?', 'Ach… alles ein bisschen viel heute.', 'Komm, ich mach uns einen Tee.'],
    ['He. Ich bin da, ja?', 'Danke, {a}. Das tut gut.'],
    ['Magst du drüber reden?', 'Eigentlich nicht. Aber bleib ruhig sitzen.', 'Solange du willst.'],
  ],
  lehren: [
    ['Soll ich dir zeigen, wie man das richtig macht?', 'Au ja!', 'Schau, erst so… dann so.', 'Ich hab\'s geschafft!'],
    ['Als ich so klein war wie du…', 'Erzähl weiter!', '…da hab ich das auch nicht gekonnt.'],
    ['Frag mich was über {topic}.', 'Warum ist das so?', 'Gute Frage! Also, pass auf…'],
  ],
  versoehnen: [
    ['Du, {b}… das neulich tut mir leid.', 'Mir auch. Schwamm drüber?', 'Schwamm drüber.'],
    ['Ich war ungerecht zu dir.', 'Ich war auch kein Engel.', 'Freunde?', 'Freunde.'],
  ],
};

export const THOUGHTS = {
  hungry: ['Mein Bauch knurrt lauter als ein Dachs.', 'Ob noch Mus da ist?', 'Ich könnte einen ganzen Kürbis verdrücken.'],
  tired: ['Meine Augen fallen gleich zu…', 'Nur fünf Minuten die Augen zumachen.', 'Das Bett ruft.'],
  bored: ['Mir ist langweilig.', 'Irgendwas müsste mal passieren.', 'Jeder Tag gleich…'],
  lonely: ['Ich hätte gern jemanden zum Reden.', 'Es ist so still heute.', 'Wo sind denn alle?'],
  happy: ['Was für ein schöner Tag.', 'Ich mag unser Haus.', 'Das Leben ist gut zu mir.', 'Hach.'],
  sad: ['Heute ist nicht mein Tag.', 'Alles ist doof.', 'Ich will einfach meine Ruhe.'],
  neutral: ['Hm hm hm…', 'Was mache ich als Nächstes?', 'Ob es morgen regnet?', 'Ich sollte mal wieder aufräumen.', 'Wie spät ist es eigentlich?'],
  rain: ['Ich mag das Trommeln auf dem Dach.', 'Gut, dass wir ein Dach haben.'],
  night: ['So viele Sterne.', 'Nachts knarzt das Haus anders.'],
  old: ['Früher ging die Treppe leichter.', 'So viele Jahre in diesem Haus…', 'Ich habe viel gesehen.'],
  child: ['Wenn ich groß bin, baue ich einen Turm!', 'Warum ist der Himmel blau?', 'Ich will noch nicht ins Bett!'],
  love: ['Ich muss dauernd an {x} denken.', 'Mit {x} ist alles schöner.'],
  grief: ['{x} fehlt mir.', 'Ohne {x} ist das Haus leerer.'],
};

export const COMPLAINTS = {
  hunger: ['Es gibt nichts Anständiges zu essen!', 'Ich verhungere hier noch!', 'Wer kümmert sich eigentlich um die Vorräte?!'],
  energy: ['Ich bin todmüde!', 'Kann man hier nicht mal in Ruhe schlafen?'],
  fun: ['Hier ist nie was los!', 'Mir fällt die Decke auf den Kopf!'],
  social: ['Niemand redet mit mir!', 'Ich fühle mich so allein.'],
  bed: ['Ich habe nicht mal ein eigenes Bett!', 'Auf dem Boden schlafen – eine Zumutung!'],
};

export const ACT_LABEL = {
  idle: 'steht herum', schlafen: 'schläft', nickerchen: 'macht ein Nickerchen', essen: 'isst', kochen: 'kocht', gaertnern: 'gärtnert',
  lesen: 'liest', basteln: 'bastelt', musizieren: 'macht Musik', tanzen: 'tanzt', plaudern: 'plaudert', fenster: 'schaut aus dem Fenster',
  kamin: 'wärmt sich am Feuer', baden: 'badet', umraeumen: 'räumt Möbel um', sterne: 'beobachtet die Sterne', spazieren: 'geht spazieren',
  malen: 'malt', putzen: 'putzt', giessen: 'gießt die Pflanzen', schmollen: 'schmollt', feiern: 'feiert', gehen: 'läuft', getragen: 'zappelt in der Luft',
  bauen: 'baut etwas', trauern: 'trauert', spielen: 'spielt', wandern: 'schlendert durchs Haus',
};

export const ROOM_NAMES = { kueche: 'Küche', stube: 'Stube', werkstatt: 'Werkstatt', bibliothek: 'Bibliothek', schlaf: 'Schlafkammer', bad: 'Badestube', vorrat: 'Speisekammer', dachkammer: 'Dachkammer', sternwarte: 'Sternwarte', garten: 'Garten', flur: 'Flur' };

export const FURN_NAMES = { bett: 'Bett', tisch: 'Esstisch', herd: 'Herd', kamin: 'Kamin', sessel: 'Sessel', werkbank: 'Werkbank', buecherregal: 'Bücherregal', schrank: 'Kleiderschrank', wanne: 'Badewanne', fass: 'Fass', vorratsregal: 'Vorratsregal', kiste: 'Truhe', teleskop: 'Teleskop', laute: 'Laute', staffelei: 'Staffelei', beet: 'Gemüsebeet', bank: 'Gartenbank', pflanze: 'Topfpflanze', bild: 'Bild', laterne: 'Laterne', teppich: 'Teppich', hocker: 'Hocker', pilzlampe: 'Pilzlampe', schaukelstuhl: 'Schaukelstuhl' };

export const WEATHER_NAMES = { sonne: 'sonnig', wolken: 'bewölkt', regen: 'Regen', gewitter: 'Gewitter', schnee: 'Schnee', nebel: 'neblig' };

export const INVENTIONS = ['eine Nussknack-Maschine', 'einen selbstrührenden Löffel', 'eine Regenorgel', 'einen Wecker aus Tannenzapfen', 'eine Käfer-Schaukel', 'ein Fernrohr aus Grashalmen', 'einen Tee-Aufzug', 'eine Krümel-Falle', 'einen Windfänger'];
export const PAINTINGS = ['den Sonnenuntergang über dem Moor', 'ein Porträt des Ofens', 'einen sehr dicken Käfer', 'das Haus bei Nacht', 'einen Traum in Blau', 'die ganze Wichtl-Familie', 'einen einzelnen, stolzen Pilz', 'den alten Baum im Nebel'];
export const BOOKS = ['„Die Wanderungen des Schneckenkönigs“', '„Moos für Fortgeschrittene“', '„1001 Rübengerichte“', '„Das große Buch der Wolken“', '„Der Dachs, der nicht schlafen wollte“', '„Sternbilder für kleine Leute“', '„Geschichte des Waldes, Band 7“', '„Knoten, Schleifen, Zöpfe“'];
export const MEALS = ['Rübensuppe', 'Brombeermus', 'Pilzpfanne', 'Kräuterfladen', 'Nusseintopf', 'Kürbisbrei', 'Honigbrot', 'Wurzelgratin'];
