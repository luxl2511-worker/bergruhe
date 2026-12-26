"""Freie Tierfotos von Wikimedia Commons nach karte/fotos/t_*.jpg, Autor und Lizenz in daten/fotos.json. Aufruf: tiere.py (braucht Pillow, curl)"""
import html, io, json, pathlib, re, subprocess, time
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
# Kürzel: (Datei auf Commons, Bildunterschrift, Ausschnitt x, y, Breite als Anteil)
T = {
 't_steinbock': ('002 Wild Alpine Ibex Swiss Alps and Creux du Van Photo by Giles Laurent.jpg', 'Steinbock am Creux du Van, im Dezember', .30, .12, .52),
 't_gaemse': ('007 Wild Alpine Chamois Creux du Van and Swiss Alps Sunset colors Photo by Giles Laurent (cropped).jpg', 'Gämse im Winterfell am Creux du Van, im Dezember', .1, 0, .9),
 't_adler': ('016 Wild Golden Eagle in flight at Pfyn-Finges (Switzerland) Photo by Giles Laurent.jpg', 'Junger Steinadler im Wallis, im Dezember', .22, 0, .62),
 't_geier': ('010a Wild Bearded Vulture in flight at Pfyn-Finges (Switzerland) Photo by Giles Laurent.jpg', 'Bartgeier im Wallis, im Dezember', .08, 0, .8),
 't_amsel': ('Strömstare (Cinclus cinclus), Eskilstuna, Sweden, February 2015 0002.jpg', 'Wasseramsel am winterlichen Bach, im Februar', .42, .3, .3),
 't_haeher': ('Nucifraga caryocatactes Davos 1.jpg', 'Tannenhäher in Davos, im Januar', .2, .05, .66),
 't_dohle': ('Alpine chough (Pyrrhocorax graculus) in flight Wengen.jpg', 'Alpendohle bei Wengen, im Juni', .35, .1, .55),
 't_sperling': ('2018.01.05.-01-Paradiski-Plagne Villages--Schneesperlinge-im Schlichtkleid.jpg', 'Schneesperlinge auf einem Dach, im Januar', .32, .02, .5),
}
hol = lambda *a: subprocess.run(['curl', '-sfL', '--retry', '3', '--retry-delay', '8', '-A', 'photo-credit-tool/1.0', *a], capture_output=True, check=True).stdout
d = json.loads(hol('-G', 'https://commons.wikimedia.org/w/api.php', '-d', 'action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280', '--data-urlencode', 'titles='+'|'.join('File:'+t[0] for t in T.values())))
P = {p['title']: p['imageinfo'][0] for p in d['query']['pages'].values()}; F = json.loads((R/'daten/fotos.json').read_text())
for k, (t, u, x, y, w) in T.items():
    i = P['File:'+t]; m = i['extmetadata']; im = Image.open(io.BytesIO(hol(i['thumburl']))).convert('RGB'); B, H = im.size; s = min(w*B, H, B)
    X = min(x*B, B-s); Y = min(y*H, H-s); im.crop((int(X), int(Y), int(X+s), int(Y+s))).resize((400, 400), Image.LANCZOS).save(R/f'karte/fotos/{k}.jpg', quality=80, optimize=True, progressive=True)
    F[k] = {'t': u, 'a': re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', m['Artist']['value']))).strip()[:60], 'l': m['LicenseShortName']['value'], 'lu': m.get('LicenseUrl', {}).get('value', ''), 'q': i['descriptionurl'], 'd': m.get('DateTimeOriginal', {}).get('value', '')[:10]}
    print(k, F[k]['a'], F[k]['l'], F[k]['d']); time.sleep(2)
(R/'daten/fotos.json').write_text(json.dumps(F, ensure_ascii=False, indent=1))
