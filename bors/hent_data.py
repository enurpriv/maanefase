"""Henter børsdata fra Yahoo Finance for selskapene i selskaper.txt.

To typer kjøring (styres av GitHub, se .github/workflows/bors.yml):
  python hent_data.py kurs        -> data/kurser.json   (siste kurs og nøkkeltall, hvert 20. min)
  python hent_data.py historikk   -> data/historikk/KODE.json (5 års kurser og utbytte, én gang om dagen)
Nettsiden leser disse filene."""
import json, math, sys, datetime, pathlib, time
import yfinance as yf

MAPPE = pathlib.Path(__file__).parent
DATA = MAPPE / "data"


def tall(x, des=2):
    """Gjør om til vanlig tall, eller None hvis verdien mangler."""
    try:
        x = float(x)
        return None if math.isnan(x) or math.isinf(x) or x == 0 else round(x, des)
    except (TypeError, ValueError):
        return None


def les_liste():
    """Leser selskaper.txt: kode og navnet i kommentaren."""
    ut = {}
    for linje in (MAPPE / "selskaper.txt").read_text(encoding="utf-8").splitlines():
        kode, _, navn = linje.partition("#")
        kode = kode.strip().upper()
        if kode:
            ut[kode] = navn.strip() or kode
    return ut


def nokkeltall(kode, navn):
    info = yf.Ticker(kode).info or {}
    kurs = tall(info.get("currentPrice") or info.get("regularMarketPrice"))
    if kurs is None:
        raise ValueError("fant ingen kurs")
    return {
        "kode": kode,
        "navn": info.get("longName") or info.get("shortName") or navn,
        "valuta": info.get("currency") or "NOK",
        "kurs": kurs,
        "forrige": tall(info.get("regularMarketPreviousClose") or info.get("previousClose")),
        "kjop": tall(info.get("bid")),
        "salg": tall(info.get("ask")),
        "dagHoy": tall(info.get("dayHigh")),
        "dagLav": tall(info.get("dayLow")),
        "volum": info.get("volume") or info.get("regularMarketVolume"),
        "aarHoy": tall(info.get("fiftyTwoWeekHigh")),
        "aarLav": tall(info.get("fiftyTwoWeekLow")),
        "pe": tall(info.get("trailingPE"), 1),
        "pb": tall(info.get("priceToBook"), 2),
        "borsverdi": info.get("marketCap"),
        "direkteavkastning": tall(info.get("dividendYield"), 2),
        "bransje": info.get("industry") or info.get("sector"),
    }


def historikk(kode):
    t = yf.Ticker(kode)
    hist = t.history(period="5y", interval="1d", auto_adjust=False)
    if hist.empty:
        raise ValueError("ingen kurshistorikk")
    # Kompakt lagring: startdato, så antall dager mellom hver kurs og selve kursen
    datoer, kurser, forrige = [], [], None
    for d, r in hist.iterrows():
        k = tall(r["Close"])
        if k is None:
            continue
        d = d.date()
        datoer.append(0 if forrige is None else (d - forrige).days)
        kurser.append(k)
        forrige = d
    start = hist.index[0].date()
    # Utbytte per år, siste 5 hele år + i år
    per_aar = {}
    for d, v in t.dividends.items():
        per_aar[d.year] = per_aar.get(d.year, 0) + float(v)
    i_aar = datetime.date.today().year
    utbytte = [[str(a), round(per_aar.get(a, 0), 2)] for a in range(i_aar - 5, i_aar + 1)]
    return {"kode": kode, "start": str(start), "dager": datoer, "kurser": kurser, "utbytte": utbytte}


def kjor_kurs(liste):
    fil = DATA / "kurser.json"
    gammel = {}
    if fil.exists():  # behold forrige tall hvis et selskap feiler denne gangen
        gammel = {a["kode"]: a for a in json.loads(fil.read_text()).get("aksjer", [])}
    aksjer, feil = [], []
    for kode, navn in liste.items():
        try:
            aksjer.append(nokkeltall(kode, navn))
        except Exception as e:
            print("FEIL", kode, e)
            feil.append(kode)
            if kode in gammel:
                aksjer.append(gammel[kode])
        time.sleep(0.3)
    print(f"Hentet {len(aksjer) - len([k for k in feil if k in gammel])} av {len(liste)}")
    fil.write_text(json.dumps({
        "oppdatert": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "feil": feil,
        "aksjer": aksjer,
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def kjor_historikk(liste):
    mappe = DATA / "historikk"
    mappe.mkdir(parents=True, exist_ok=True)
    for kode in liste:
        try:
            (mappe / f"{kode}.json").write_text(
                json.dumps(historikk(kode), separators=(",", ":")), encoding="utf-8")
        except Exception as e:
            print("FEIL historikk", kode, e)
        time.sleep(0.3)
    # Rydd bort filer for selskaper som er fjernet fra listen
    for f in mappe.glob("*.json"):
        if f.stem not in liste:
            f.unlink()


if __name__ == "__main__":
    DATA.mkdir(exist_ok=True)
    liste = les_liste()
    hva = sys.argv[1:] or ["kurs", "historikk"]
    if "historikk" in hva:
        kjor_historikk(liste)
    if "kurs" in hva:
        kjor_kurs(liste)
