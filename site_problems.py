"""The problem behind each topic page: why it matters, how big it is, the target, what is unknown.

``size`` is computed from the published results, so it always agrees with the charts.  Targets are
quoted only from law or an international agreement; where none applies, the text says so.
"""

from __future__ import annotations

import html
from collections.abc import Callable
from dataclasses import dataclass

from site_hub import Results, good_share, last, num

EURLEX = "https://eur-lex.europa.eu/eli/"


@dataclass(frozen=True)
class Problem:
    """``size`` returns one or two sentences, or an empty string when the data are missing."""

    why: str
    needs: tuple[str, ...]
    size: Callable[[Results], str]
    anchor: str  # section that shows the evidence
    target: str
    unknown: str
    law: str = ""  # link to the source of the target


def climate(res: Results) -> str:
    annual = res["climate"]["temperature"]["annual"]
    t = annual["trend"]
    if t["slope_per_decade"] is None or t["lo"] <= 0:
        return ""
    return (
        f"Eesti õhutemperatuur on tõusnud {num(t['slope_per_decade'], 1)} °C iga kümne aastaga "
        f"({annual['years'][0]}\u2013{annual['years'][-1]}; 95% vahemik "
        f"{num(t['lo'], 1)}\u2026{num(t['hi'], 1)} °C)."
    )


def energy(res: Results) -> str:
    goal = res["derived"]["sections"].get("renewgoal")
    if not goal:
        return ""
    text = f"Taastuvenergia osa oli {goal['last_year']}. aastal {num(goal['last_pct'])}%."
    if goal["gap_pp"] > 0:
        text += (
            f" Sihist on puudu {num(goal['gap_pp'])} protsendipunkti ja aega on "
            f"{num(goal['goal_year'] - goal['last_year'])} aastat."
        )
    trade = last(res["energy"].get("electricity_trade") or [])
    if trade and (net := trade["imports"] - trade["exports"]) > 0:
        share = 100 * net / (trade["production"] + net)
        text += f" Netoimport kattis {num(share)}% elektrivajadusest ({trade['year']})."
    return text


def air(res: Results) -> str:
    levels = res["derived"]["sections"].get("airlevels")
    if not levels:
        return ""
    rows = levels["pollutants"]
    year = rows[-1]["year"]
    above = [r for r in rows if r["max"] > r["limit2030"]]
    who = [r for r in rows if r["max"] > r["who"]]
    first = (
        f"{year}. aastal ületas EL-i 2030. aasta piirväärtust {len(above)} ainet {len(rows)}-st."
        if above
        else f"{year}. aastal olid jaamade aastakeskmised alla EL-i 2030. aasta piirväärtuste."
    )
    names = " ja ".join(r["name"].lower().replace("pm ", "PM") for r in who)
    return first + (f" WHO rangemat soovitust ületas vähemalt ühes jaamas {names}." if who else "")


def forest(res: Results) -> str:
    stock = res["forest"]["national"]["stock"]
    if not stock:
        return ""
    now, peak = stock[-1], max(stock, key=lambda r: float(r["value"]))
    fall = 100 * (1 - now["value"] / peak["value"])
    if fall < 1:
        return f"Metsa tagavara oli {now['year']}. aastal {num(now['value'] / 1000)} mln m³."
    return (
        f"Metsa tagavara oli {now['year']}. aastal {num(fall)}% väiksem kui "
        f"{peak['year']}. aastal: {num(now['value'] / 1000)} mln m³."
    )


def species(res: Results) -> str:
    v = last(res["nature"]["species_stats"]["per_version"])
    if not v or not v["records"]:
        return ""
    missing = 100 * (1 - v["rated"] / v["records"])
    return (
        f"{num(missing)}% Natura liigikirjetest on seisundi hinnanguta ({v['version']}). "
        "Nende puhul ei tea, kas liigil läheb sellel alal hästi või halvasti."
    )


def ecosystems(res: Results) -> str:
    hab = res["nature"]["habitats"]
    v = last(hab["per_version"])
    if not v or not v["rated"]:
        return ""
    text = (
        f"{num(100 - good_share(v))}% Natura elupaikade hinnangutest on „keskmiselt või vähe "
        f"säilinud“ ({v['version']})."
    )
    meadow = next((g for g in hab["groups_latest"] if g["name"] == "Niidud" and g["rated"]), None)
    return text + (f" Niitudel on see {num(100 - good_share(meadow))}%." if meadow else "")


def water(res: Results) -> str:
    goal = res["derived"]["sections"].get("watergoal")
    if not goal:
        return ""
    return (
        f"{num(goal['not_good_pct'])}% jõgedest, järvedest ja rannikumere osadest ei olnud heas "
        f"seisundis ({goal['year']}, viimane täielik hinnang). Pärast seda uuesti hinnatutest on "
        f"heas seisundis {num(goal['again_after_pct'])}%, enne oli "
        f"{num(goal['again_before_pct'])}%."
    )


def soil(res: Results) -> str:
    ind = ((res["monitoring"].get("soil") or {}).get("indicators") or {}).get("pH")
    r = last(ind["periods"]) if ind else None
    if not r:
        return ""
    return (
        f"Pooltes proovides oli mulla pH alla {num(r['median'], 1)} ja kümnendikus alla "
        f"{num(r['p10'], 1)} ({r['period'].replace('-', chr(0x2013))}). Mida väiksem on pH, seda "
        "happelisem on muld."
    )


def waste(res: Results) -> str:
    r = last(res["circular"]["waste"])
    if not r or not r["generated"]:
        return ""
    return (
        f"{r['year']}. aastal tekkis {num(r['generated'] / 1e6, 1)} mln t jäätmeid ja prügilasse "
        f"läks {num(r['landfilled'] / 1e6, 1)} mln t."
    )


PROBLEMS: dict[str, Problem] = {
    "ilm-ja-kliima": Problem(
        "Soojem kliima muudab talve, põllutööd ja loodust, millega Eestis ollakse harjunud.",
        ("climate",),
        climate,
        "climate-annual",
        "Pariisi kokkulepe: hoida maailma soojenemine selgelt alla 2 °C ja püüda piirduda "
        "1,5 °C-ga. See on kogu maailma siht, mitte Eesti oma.",
        "Need andmed ei näita, kui suur osa soojenemisest on inimese põhjustatud.",
        "https://unfccc.int/process-and-meetings/the-paris-agreement",
    ),
    "energeetika": Problem(
        "Eesti peab tootma puhtamat energiat nii, et elektrit ka jätkuks.",
        ("energy", "derived"),
        energy,
        "derived-renewgoal",
        "Taastuvenergia osa vähemalt 65% energia lõpptarbimisest 2030. aastaks (energiamajanduse "
        "korralduse seadus, § 32¹). Sihi alandamist on arutatud, seega kontrolli kehtivat teksti.",
        "Andmed ei näita, millised uued elektrijaamad ja võrgud 2030. aastaks valmivad.",
        "https://faolex.fao.org/docs/pdf/est178396.pdf",
    ),
    "valisohk": Problem(
        "Peened osakesed ja lämmastikdioksiid kahjustavad tervist ka siis, kui õhk tundub puhas.",
        ("monitoring", "derived"),
        air,
        "derived-airlevels",
        "EL-i uued rangemad piirväärtused kehtivad alates 2030. aastast.",
        "Jaamade tüüp (liiklus, linn, taust) puudub andmetest, seega ei tea, kui palju saastet "
        "inimesed tegelikult sisse hingavad.",
        EURLEX + "dir/2024/2881/oj",
    ),
    "mets": Problem(
        "Metsalt oodatakse korraga puitu, süsiniku sidumist ja elupaiku.",
        ("forest",),
        forest,
        "forest-stock",
        "Metsa tagavarale me ametlikku arvulist sihti ei leidnud, seega võrdleme varasemate "
        "aastatega.",
        "Keskkonnaagentuur on tagavara uue meetodiga ümber arvutanud. Siin on veel vana arvutus; "
        "uue järgi on 2024. aasta tagavara 465 mln m³.",
    ),
    "liigid": Problem(
        "Liiki saab kaitsta ainult siis, kui on teada, kuidas tal läheb.",
        ("nature",),
        species,
        "nature-findings",
        "EL-i loodusdirektiiv: tagada looduslike liikide ja elupaikade soodne seisund.",
        "Kaitsealuste liikide leiukohtade arv sõltub sellest, kui palju on neid otsitud.",
        EURLEX + "dir/1992/43/oj",
    ),
    "okosusteemid": Problem(
        "Kui elupaik kehveneb, kaovad ka seal elavad liigid.",
        ("nature",),
        ecosystems,
        "nature-habgroups",
        "EL-i looduse taastamise määrus: 2030. aastaks peavad taastamistööd käima vähemalt 30%-l "
        "halvas seisus elupaikade pindalast.",
        "Enamik hinnanguid on samad mis 2010. aastal. Me ei tea, kas elupaigad on püsinud või "
        "hinnangud on uuendamata.",
        EURLEX + "reg/2024/1991/oj",
    ),
    "vesi": Problem(
        "Reostus, paisud ja süvendatud jõed rikuvad vee-elustikku.",
        ("water", "derived"),
        water,
        "derived-watergoal",
        "EL-i veepoliitika raamdirektiiv: kõik veekogud peavad üldjuhul olema heas seisundis "
        "hiljemalt 2027. aastaks.",
        "Ei ole selge, kui suur osa halvenemisest on tegelik ja kui suur tuleb hindamise viisist.",
        EURLEX + "dir/2000/60/oj",
    ),
    "muld-ja-maahoive": Problem(
        "Happeline või huumusvaene muld annab vähem saaki ja hoiab halvemini vett.",
        ("monitoring",),
        soil,
        "monitoring-sph",
        "EL-i mullaseire direktiiv: mullad peavad olema terved 2050. aastaks. Eesti piirväärtusi "
        "me siin ei võrdle.",
        "Proovikohad vahetuvad, seega ei saa öelda, kas muld on aja jooksul paremaks või halvemaks "
        "läinud.",
        EURLEX + "dir/2025/2360/oj",
    ),
    "jaatmed": Problem(
        "Prügilasse pandud materjal läheb kaduma ja koormab keskkonda.",
        ("circular",),
        waste,
        "waste-treatment",
        "EL-i prügiladirektiiv: olmejäätmetest tohib 2035. aastal prügilasse panna kuni 10%. "
        "Kõigi jäätmete kohta sellist sihti ei ole.",
        "Siinsed olmejäätmete arvud ei sisalda sortimisest järele jäänud ja prügilasse viidud "
        "jäätmeid, seega ei saa neid otse sihiga võrrelda.",
        EURLEX + "dir/2018/850/oj",
    ),
}


def size(slug: str, res: Results) -> str:
    p = PROBLEMS.get(slug)
    return p.size(res) if p and all(n in res for n in p.needs) else ""


def why_html(slug: str) -> str:
    """The reason to care, for the topic card on the front page."""
    p = PROBLEMS.get(slug)
    return f"<p>{html.escape(p.why)}</p>" if p else ""


def problem_html(slug: str, res: Results) -> str:
    """The box at the top of a topic page; nothing when the size cannot be computed."""
    found = size(slug, res)
    if not found:
        return ""
    p, e = PROBLEMS[slug], html.escape
    law = f' <a href="{e(p.law)}">Allikas</a>' if p.law else ""
    rows = (
        ("Miks see on oluline", e(p.why)),
        ("Kui suur see on", f'{e(found)} <a href="#{p.anchor}">Vaata graafikut</a>'),
        ("Siht või võrdlus", e(p.target) + law),
        ("Mida me ei tea", e(p.unknown)),
    )
    items = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in rows)
    return (
        '<section class="problem above" aria-label="Probleem lühidalt">'
        f"<h2>Probleem lühidalt</h2><dl>{items}</dl></section>"
    )
