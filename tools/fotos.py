"""Freie Fotos für die App: fotos.py <alle.json> <ordner mit N.jpg>. Quelle ist Wikimedia Commons, Autor und Lizenz landen in daten/fotos.json."""
import html, json, pathlib, re, sys
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
# Kürzel: (Teil des Dateinamens auf Commons, Bildunterschrift)
F = {
 'juf': ('Juf, Wengahorn and Juferhorn as seen from above Juf', 'Juf mit Wengahorn und Juferhorn, im März'),
 'jufalp': ('Piz Piot as seen from Juferalpa', 'Auf der Jufer Alp, Blick zum Piz Piot, im März'),
 'forcellina': ('Piz Forcellina and Piz Turba as seen from Juf', 'Talschluss hinter Juf mit Piz Forcellina und Piz Turba, im März'),
 'juppa': ('Piz Mungiroi, Piz Predarossa and Gletscherhorn as seen from Juppa', 'Juppa, Blick ins Bergalga, im März'),
 'bergalga': ('Piz Platta, Jupper Horn and Mazzaspitz as seen from Bergalga', 'Blick aus dem Bergalga zum Piz Platta, im April'),
 'bergalga2': ('Wissberg and Bodagrat as seen from Bergalga', 'Im Bergalga, im April'),
 'flue': ('Mazzaspitz as seen from south-east', 'Oben über Juf, Blick zum Mazzaspitz, im März'),
 'cresta': ('Avers-Cresta Church with Chlin Hüreli and Grosshorn in the background 1', 'Die Kirche von Cresta, im Mai'),
 'puert': ('Wengahorn as seen from Pürt', 'Pürt mit dem Wengahorn, im April'),
 'puert2': ('Tscheischhorn as seen from Pürt', 'Abendlicht in Pürt, im April'),
 'croet': ('Piz Bles as seen from Cröt', 'Cröt, Blick ins Val Madris zum Piz Bles, im Mai'),
 'madris': ('Pizzun as seen from Val Madris', 'Im Val Madris, Blick zum Pizzun, im April'),
 'bles': ('Piz Bles as seen from Val la Bles', 'Piz Bles, im April'),
 'campsut': ('Hougratli, Grosshorn and Chlin Horn as seen from Campsut', 'Campsut unterhalb von Cröt, im April'),
 'spluegen': ('Spluegen view 1', 'Splügen, im Juli'),
 'tambo': ('Teurihorn5', 'Über dem Rheinwald, im Oktober'),
 'sufnersee': ('Sufnersee, Blick nach Westen', 'Der Sufnersee, im Juli'),
 'sufers': ('Dorf Sufers Graubünden', 'Sufers am Sufnersee, im November'),
 'nufenen': ('Guggernüll as seen from Nufenen', 'Bei Nufenen mit dem Guggernüll, im Januar'),
 'medels': ('Tambobrücke über den Hinterrhein', 'Tambobrücke bei Medels, im August'),
 'landbrugg': ('Alte Landbrugg über den Hinterrhein', 'Alte Landbrugg in Hinterrhein, im August'),
 'schams': ('Muntongna da Schons.', 'Blick vom Schamserberg, im Dezember'),
 'schams2': ('Muntogna da Schons.', 'Am Schamserberg, im Dezember'),
 'lohn': ('Lohn im Schams. Unter', 'Lohn über dem Nebel, im November'),
 'mathon': ('Mathon 2020', 'Mathon, im September'),
 'zillis': ('Zillis St. Martin Church 1', 'Kirche St. Martin in Zillis, im Sommer'),
 'decke': ('St. Martin Zillis Decke2', 'Ein Teil der Bilderdecke von Zillis'),
 'andeer': ('Andeer 2020', 'Andeer, im Oktober'),
 'rhein': ('Hinterrheinbrücke über den Hinterrhein, Andeer', 'Hinterrheinbrücke bei Andeer, im August'),
 'inn': ('Dorf Innerferrera', 'Innerferrera, an einem 26. Dezember'),
 'innk': ('Reformierte Kirche in Innerferrera', 'Kirche und Dorf Innerferrera, an einem 26. Dezember'),
}
alle = json.load(open(sys.argv[1])); bilder = pathlib.Path(sys.argv[2]); aus = {}
for k, (t, u) in F.items():
    a = next(x for x in alle if t in x['title']); i = a['imageinfo'][0]; m = i['extmetadata']
    q = bilder/(k+'.jpg'); im = Image.open(q).convert('RGB'); b, h = im.size
    if h > b: im = im.crop((0, int((h-b*.8)*.35), b, int((h-b*.8)*.35+b*.8)))
    im.thumbnail((800, 560)); im.save(R/f'karte/fotos/{k}.jpg', quality=78, optimize=True, progressive=True)
    autor = re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', m['Artist']['value']))).strip()
    aus[k] = {'t': u, 'a': autor[:60], 'l': m['LicenseShortName']['value'], 'lu': m.get('LicenseUrl', {}).get('value', ''), 'q': i['descriptionurl'], 'd': m.get('DateTimeOriginal', {}).get('value', '')[:10]}
(R/'daten/fotos.json').write_text(json.dumps(aus, ensure_ascii=False, indent=1))
print(len(aus), sum(f.stat().st_size for f in (R/'karte/fotos').glob('*.jpg'))//1024, 'kB'); [print(k, v['d'], v['l'], v['a'], '|', v['t']) for k, v in aus.items()]
