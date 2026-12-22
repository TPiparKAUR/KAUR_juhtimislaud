"""What each topic page shows: the analysis blocks, their headings and the scripts they need.

To add an analysis: describe its data in ``data/andmevood.toml`` and ``site_hub.DATA``, write
``site_src/<kind>-page.js`` (``KaurCharts.mount("<kind>", (d) => ({ part(host) {...} }))``) and
list its parts here.  The tests say what is still missing.
"""

from __future__ import annotations

from collections.abc import Iterable

# (key, heading); a part without a heading continues the section above it.
Parts = list[tuple[str, str]]

# Topic slug -> [(kind, parts)]: one slot ``data-<kind>="<key>"`` per part, in this order.
ANALYSES: dict[str, list[tuple[str, Parts]]] = {
    "ilm-ja-kliima": [
        (
            "climate",
            [
                ("findings", "Peamised tulemused"),
                ("annual", ""),
                ("forest", ""),
                ("grid", ""),
                ("stations", ""),
                ("precip", "Sademed"),
                ("precipForest", ""),
                ("extremes", "Äärmusnäitajad"),
                ("coverage", "Andmete kvaliteet ja katvus"),
                ("methods", ""),
            ],
        ),
    ],
    "vesi": [
        (
            "water",
            [
                ("findings", "Veekogumite seisund: peamised tulemused"),
                ("status", "Pinnaveekogumite seisund"),
                ("paired", ""),
                ("sectors", "Survetegurid"),
                ("impacts", ""),
                ("groundwater", "Põhjavesi"),
                ("methods", ""),
            ],
        ),
        (
            "monitoring",
            [
                ("wqfindings", "Veekvaliteet: seireandmed"),
                ("wqnitrate", ""),
                ("wqnutrients", ""),
                ("wqmethods", ""),
            ],
        ),
        (
            "hydro",
            [
                ("findings", "Jõgede vooluhulk: peamised tulemused"),
                ("regime", ""),
                ("specific", ""),
                ("fdc", ""),
                ("runoff", "Aastane äravool"),
                ("link", ""),
                ("extremes", "Suur- ja madalvesi"),
                ("temp", "Veetemperatuur"),
                ("coverage", "Andmete kvaliteet ja katvus"),
                ("methods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("nitratesites", "Kui paljudes seirekohtades on nitraati üle normi?"),
                ("nitrogenrunoff", "Kas veerikkal aastal on jõgedes rohkem lämmastikku?"),
                ("riverheat", "Kui palju soojendab kuum suvi jõgesid?"),
                ("lowflow", "Kas soojal suvel on jõgedes vähem vett?"),
            ],
        ),
        (
            "wateruse",
            [
                ("wfindings", "Veekasutus ja heitvesi: peamised tulemused"),
                ("wsector", "Veekasutus"),
                ("wsectorRest", ""),
                ("wtype", ""),
                ("wabstraction", "Veevõtt"),
                ("wloads", "Heitvesi ja reostuskoormus"),
                ("wcompliance", ""),
                ("wagglo", "Reoveekogumisalad"),
                ("wreserves", "Põhjaveevarud"),
                ("wgwtype", "Põhjaveebilanss"),
                ("wbalance", ""),
                ("wmethods", ""),
            ],
        ),
    ],
    "valisohk": [
        (
            "monitoring",
            [
                ("afindings", "Välisõhu kvaliteedi seire: jaamade mõõtmised"),
                ("anorm", ""),
                ("apm10", ""),
                ("amethods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("airlevels", "Kui kaugel on õhk 2030. aasta piirväärtustest?"),
            ],
        ),
        (
            "airenergy",
            [
                ("findings", "Käitiste õhuheited: peamised tulemused"),
                ("co2", ""),
                ("bio", ""),
                ("sectors", "Sektorid ja ained"),
                ("pollutants", ""),
                ("counties", "Maakonnad"),
                ("concentration", "Kontsentratsioon ja andmete tundlikkus"),
                ("sensitivity", ""),
                ("methods", ""),
            ],
        ),
    ],
    "energeetika": [
        (
            "energy",
            [
                ("enfindings", "Energiabilanss ja elektritootmine: peamised tulemused"),
                ("enprod", ""),
                ("endep", ""),
                ("enshares", ""),
                ("enfinal", ""),
                ("enelec", "Elektritootmine"),
                ("entrade", ""),
                ("encap", ""),
                ("hchp", "Soojatootmine"),
                ("hfuel", ""),
                ("hyear", ""),
                ("hmonth", ""),
                ("ghgsec", "Kasvuhoonegaaside heide"),
                ("ghgen", ""),
                ("ghgidx", ""),
                ("enmethods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("replacement", "Millega asendus põlevkivielekter?"),
                ("crossover", "Kas tuul ja päike annavad rohkem elektrit kui põlevkivi?"),
                ("ghgfall", "Kust tuli heite vähenemine?"),
                ("energygdp", "Kas majandus kasvab ilma energiatarbimise kasvuta?"),
                ("heatweather", "Kui palju vähendab soe talv soojatoodangut?"),
            ],
        ),
        (
            "airenergy",
            [
                ("efindings", "Soojus- ja elektritoodang: peamised tulemused"),
                ("fuel", ""),
                ("electricity", ""),
                ("methods", ""),
            ],
        ),
    ],
    "mets": [
        (
            "forest",
            [
                ("findings", "Mets: peamised tulemused"),
                ("area", "Metsavarud"),
                ("stock", ""),
                ("perha", ""),
                ("balance", "Juurdekasv ja raie"),
                ("species", "Metsa struktuur"),
                ("owners", ""),
                ("management", ""),
                ("age", ""),
                ("counties", "Maakonnad"),
                ("deadwood", "Surnud puit"),
                ("methods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("countystock", "Kas tagavara vähenes kõikjal Eestis?"),
                ("pinecrown", "Kas mändide võrakahjustus kasvab?"),
            ],
        ),
        (
            "monitoring",
            [
                ("mcfindings", "Metsaseire: puude võrade seisund"),
                ("mcrown", ""),
                ("mcrownclass", ""),
                ("mmethods", ""),
            ],
        ),
    ],
    "okosusteemid": [
        (
            "nature",
            [
                ("efindings", "Kaitsealad ja elupaigad: peamised tulemused"),
                ("areas", "Kaitsealad"),
                ("habgroups", "Natura elupaigad"),
                ("habchange", ""),
                ("keyhab", "Vääriselupaigad"),
                ("keyhabYear", ""),
                ("methods", ""),
            ],
        ),
    ],
    "liigid": [
        (
            "nature",
            [
                ("findings", "Liigid: peamised tulemused"),
                ("spgroups", "Kaitsealused liigid"),
                ("alien", "Võõrliigid"),
                ("spstats", "Natura liigid"),
                ("methods", ""),
            ],
        ),
        (
            "monitoring",
            [
                ("pfindings", "Suurkiskjad: jahipiirkondade vaatlused"),
                ("peffort", ""),
                ("pmethods", ""),
            ],
        ),
        (
            "monitoring",
            [
                ("bfindings", "Haudelinnustik: esialgne koondindeks"),
                ("bindex", ""),
                ("bspecies", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("birddrivers", "Mis liigid kujundavad linnuindeksit?"),
            ],
        ),
        (
            "monitoring",
            [
                ("mspecies", "Seire ulatus: liigid ja näitajad"),
                ("mgroups", ""),
            ],
        ),
    ],
    "muld-ja-maahoive": [
        (
            "monitoring",
            [
                ("sfindings", "Mullaseire: peamised tulemused"),
                ("sph", ""),
                ("sorg", ""),
                ("smetals", ""),
                ("smethods", ""),
            ],
        ),
    ],
    "jaatmed": [
        (
            "waste",
            [
                ("findings", "Jäätmed: peamised tulemused"),
                ("generation", "Jäätmeteke"),
                ("generationRest", ""),
                ("hazardous", ""),
                ("top", ""),
                ("treatment", "Mis jäätmetest saab"),
                ("operations", ""),
                ("smunicipal", "Olme-, pakendi- ja biojäätmed"),
                ("spackaging", ""),
                ("sbio", ""),
                ("trade", "Eksport ja import"),
                ("stocks", "Andmete järjepidevus"),
                ("methods", ""),
            ],
        ),
        (
            "circular",
            [
                ("cfindings", "Ringmajandus ja ressursikasutus: peamised tulemused"),
                ("cdecouple", ""),
                ("crecovery", ""),
                ("ccmu", "Ringleva materjali määr"),
                ("cmat", "Ressursitootlikkus"),
                ("cactivity", "Jäätmeteke tegevusalade kaupa"),
                ("cmethods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("shalewaste", "Kas põlevkivi määrab jäätmetekke?"),
            ],
        ),
    ],
}

# Chart libraries in loading order (a later one may use an earlier one) ...
LIBRARIES = (
    "charts.js",
    "hydro-charts.js",
    "airenergy-charts.js",
    "nature-charts.js",
    "forest-charts.js",
    "water-charts.js",
    "waste-charts.js",
    "lines-chart.js",
    "insight-charts.js",
)
# ... and those that ``<kind>-page.js`` uses besides charts.js.
USES: dict[str, tuple[str, ...]] = {
    "climate": (),
    "hydro": ("hydro-charts.js",),
    "airenergy": ("hydro-charts.js", "airenergy-charts.js"),
    "waste": (
        "hydro-charts.js",
        "airenergy-charts.js",
        "nature-charts.js",
        "waste-charts.js",
        "lines-chart.js",
    ),
    "forest": ("forest-charts.js",),
    "water": ("hydro-charts.js", "airenergy-charts.js", "water-charts.js"),
    "nature": ("hydro-charts.js", "airenergy-charts.js", "nature-charts.js"),
    "wateruse": ("hydro-charts.js", "airenergy-charts.js", "nature-charts.js"),
    "monitoring": ("hydro-charts.js", "airenergy-charts.js", "nature-charts.js", "lines-chart.js"),
    "energy": ("hydro-charts.js", "airenergy-charts.js", "lines-chart.js"),
    "circular": ("hydro-charts.js", "airenergy-charts.js", "nature-charts.js", "lines-chart.js"),
    "derived": ("lines-chart.js", "insight-charts.js"),
}


def scripts(kinds: Iterable[str]) -> list[str]:
    """Scripts of a page with these analyses, each once and in loading order."""
    wanted = set(kinds)
    if not wanted:
        return []
    libraries = {"charts.js"}.union(*(USES[k] for k in wanted))
    return [
        "page-ready.js",
        "chart-keys.js",
        *(n for n in LIBRARIES if n in libraries),
        *(f"{k}-page.js" for k in USES if k in wanted),
    ]
