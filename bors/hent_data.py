"""Henter børsdata fra Yahoo Finance for aksjene i aksjer.txt
og lagrer alt i data/aksjer.json, som nettsiden leser.
Kjøres automatisk av GitHub (se .github/workflows/bors.yml)."""
import json, math, datetime, pathlib
import yfinance as yf

MAPPE = pathlib.Path(__file__).parent


def tall(x, des=2):
    """Gjør om til vanlig tall, eller None hvis verdien mangler."""
    try:
        x = float(x)
        return None if math.isnan(x) or math.isinf(x) else round(x, des)
    except (TypeError, ValueError):
        return None


def les_liste():
    koder = []
    for linje in (MAPPE / "aksjer.txt").read_text(encoding="utf-8").splitlines():
        kode = linje.split("#")[0].strip().upper()
        if kode and kode not in koder:
            koder.append(kode)
    return koder


def hent(kode):
    t = yf.Ticker(kode)
    info = {}
    try:
        info = t.info or {}
    except Exception as e:
        print(kode, "info feilet:", e)

    hist = t.history(period="5y", interval="1d", auto_adjust=False)
    if hist.empty:
        raise ValueError("ingen kurshistorikk")
    kurser = [[d.strftime("%Y-%m-%d"), tall(r["Close"])]
              for d, r in hist.iterrows() if tall(r["Close"]) is not None]

    # Utbytte per år, siste 5 hele år + i år
    utbytte = {}
    for d, v in t.dividends.items():
        utbytte[str(d.year)] = round(utbytte.get(str(d.year), 0) + float(v), 2)
    i_aar = datetime.date.today().year
    utbytte = [[str(a), utbytte.get(str(a), 0)] for a in range(i_aar - 5, i_aar + 1)]

    siste = tall(info.get("currentPrice") or info.get("regularMarketPrice")) or kurser[-1][1]
    return {
        "kode": kode,
        "navn": info.get("longName") or info.get("shortName") or kode,
        "valuta": info.get("currency") or "NOK",
        "kurs": siste,
        "forrige": tall(info.get("regularMarketPreviousClose") or info.get("previousClose")),
        "kjop": tall(info.get("bid")) or None,
        "salg": tall(info.get("ask")) or None,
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
        "kurser": kurser,
        "utbytte": utbytte,
    }


def main():
    fil = MAPPE / "data" / "aksjer.json"
    gammel = {}
    if fil.exists():  # behold forrige data hvis en aksje feiler denne gangen
        gammel = {a["kode"]: a for a in json.loads(fil.read_text()).get("aksjer", [])}
    aksjer, feil = [], []
    for kode in les_liste():
        try:
            aksjer.append(hent(kode))
            print("OK", kode)
        except Exception as e:
            print("FEIL", kode, e)
            feil.append(kode)
            if kode in gammel:
                aksjer.append(gammel[kode])
    fil.parent.mkdir(exist_ok=True)
    fil.write_text(json.dumps({
        "oppdatert": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "feil": feil,
        "aksjer": aksjer,
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
