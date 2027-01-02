"""Samler programmet i én HTML-fil til den private prøvesiden: python3 verktoy/enfil.py ut.html"""
import base64, pathlib, re, sys
rot = pathlib.Path(__file__).resolve().parent.parent
les = lambda f: (rot / f).read_text()
s = les("index.html")
s = re.sub(r'<link rel="(manifest|icon)"[^>]*>\n', "", s)
s = re.sub(r"url\(([\w-]+\.woff2)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode((rot / m[1]).read_bytes()).decode() + ")", s)
s = re.sub(r'<script src="([\w.-]+)"></script>', lambda m: "<script>" + les(m[1]).replace("</script", "<\\/script") + "</script>", s)
# Prøvesiden får ikke kontakt med mottakeren, så den sier det rett ut
s = s.replace("Fikk ikke kontakt. Sjekk nettet og prøv igjen.", "Dette virker først når programmet er lagt ut. Prøvesiden kan ikke sende.")
s = s.replace("Det gick inte att ansluta. Kontrollera nätet och försök igen.", "Det här fungerar först när programmet är publicerat. Provsidan kan inte skicka.")
pathlib.Path(sys.argv[1]).write_text(s)
