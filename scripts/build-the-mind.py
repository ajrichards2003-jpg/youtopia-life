#!/usr/bin/env python3
"""Build THE MIND pages from the-mind/series.json.

New episodes are a data change. This script writes the landing page and one
HTML file per episode. Flip series.json "indexable" to change robots on every
page. While it is false, the series stays noindex, nofollow and out of the sitemap.
"""
from html import escape
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SERIES = ROOT / "the-mind" / "series.json"
ORIGIN = "https://youtopialife.com"
TAGLINE = (
    "THE MIND. The most extraordinary frontier is within us. "
    "Question everything. Including yourself. Stay curious."
)
SECTIONS = (
    ("moment", "The moment"),
    ("finding", "The finding"),
    ("question", "The question"),
    ("experiment", "The Youtopia experiment"),
    ("prompt", "The prompt"),
    ("sources", "Sources"),
)
COVER_CREDIT = "AI-generated image"


def t(value):
    return escape("" if value is None else str(value), quote=False)


def attr(value):
    return escape("" if value is None else str(value), quote=True)


def numero(number):
    return f"Nº {number:03d}"


def href_for(episode):
    return f"/the-mind/{episode['slug']}/"


def chapter_href(chapter):
    slug = chapter.get("slug") or f"chapter-{chapter['id'].lower()}"
    return f"/the-mind/{slug}/"


def chapter_for(series, episode):
    return next(ch for ch in series["chapters"] if ch["id"] == episode["chapter"])


def load():
    data = json.loads(SERIES.read_text(encoding="utf-8"))
    if data.get("tagline") != TAGLINE:
        raise SystemExit("THE MIND tagline in series.json is not the verbatim series line")
    if not isinstance(data.get("indexable"), bool):
        raise SystemExit('series.json "indexable" must be true or false')
    chapters = data["chapters"]
    if [ch["from"] for ch in chapters] != [1, 6, 11, 16] or [ch["to"] for ch in chapters] != [5, 10, 15, 20]:
        raise SystemExit("THE MIND chapters must cover episodes 001–020 in four blocks of five")
    episodes = data["episodes"]
    if sorted(ep["number"] for ep in episodes) != list(range(1, 21)):
        raise SystemExit("THE MIND needs episodes 1 through 20, each once")
    slugs = [ep["slug"] for ep in episodes]
    if len(slugs) != len(set(slugs)):
        raise SystemExit("THE MIND episode slugs must be unique")
    widths = data["coverFiles"]["widths"]
    for ep in episodes:
        if ep["status"] not in ("published", "forthcoming"):
            raise SystemExit(f"Episode {ep['number']} has an unknown status")
        if not isinstance(ep["sensitive"], bool):
            raise SystemExit(f"Episode {ep['number']} needs a sensitive true/false flag")
        ch = chapter_for(data, ep)
        if not (ch["from"] <= ep["number"] <= ch["to"]):
            raise SystemExit(f"Episode {ep['number']} is in the wrong chapter")
        if ep["status"] == "published":
            essay = ep.get("essay") or {}
            if not essay:
                raise SystemExit(f"Published episode {ep['number']} has no essay")
            unknown = [key for key in essay if key not in {name for name, _ in SECTIONS}]
            if unknown:
                raise SystemExit(f"Episode {ep['number']} has unknown essay sections {unknown}")
        elif ep.get("essay"):
            raise SystemExit(f"Forthcoming episode {ep['number']} should not carry essay copy yet")
        if ep.get("title") is None and ep.get("question"):
            raise SystemExit(f"Episode {ep['number']} has a question without a title")
        if ep.get("cover"):
            for width in widths:
                for ext in data["coverFiles"]["formats"]:
                    path = ROOT / ep["cover"].lstrip("/")
                    candidate = path.parent / f"{path.name}-{width}.{ext}"
                    if not candidate.is_file():
                        raise SystemExit(f"Missing cover file {candidate.relative_to(ROOT)}")
    return data


def robots_content(series):
    if series["indexable"]:
        return "index, follow, max-image-preview:large"
    return "noindex, nofollow"


def picture(episode, sizes, loading, fetchpriority=None, widths=(320, 640, 1080), alt=None):
    stem = episode["cover"]
    if alt is None:
        alt = episode.get("coverAlt") or ""
    alt = attr(alt)
    sources = []
    for ext, mime in (("avif", "image/avif"), ("webp", "image/webp")):
        srcset = ", ".join(f"{stem}-{width}.{ext} {width}w" for width in widths)
        sources.append(
            f'<source type="{mime}" srcset="{attr(srcset)}" sizes="{attr(sizes)}">'
        )
    priority = f' fetchpriority="{fetchpriority}"' if fetchpriority else ""
    lazy = f' loading="{loading}"'
    img = (
        f'<img src="{attr(stem)}-640.webp" width="{episode["coverWidth"]}" '
        f'height="{episode["coverHeight"]}" alt="{alt}"{lazy}{priority} decoding="async">'
    )
    return "<picture>\n" + "\n".join(sources) + "\n" + img + "\n</picture>"


def preload(episode, sizes, widths=(320, 640, 1080)):
    stem = episode["cover"]
    srcset = ", ".join(f"{stem}-{width}.avif {width}w" for width in widths)
    return (
        f'<link rel="preload" as="image" href="{attr(stem)}-640.avif" type="image/avif" '
        f'imagesrcset="{attr(srcset)}" imagesizes="{attr(sizes)}">'
    )


def head(series, title, description, canonical, image=None, image_alt=None, preload_html=""):
    robots = robots_content(series)
    image_meta = ""
    if image:
        absolute = ORIGIN + image
        image_meta = (
            f'<meta property="og:image" content="{attr(absolute)}">'
            f'<meta property="og:image:alt" content="{attr(image_alt or "")}">'
            f'<meta name="twitter:image" content="{attr(absolute)}">'
        )
    return f"""<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t(title)}</title>
<meta name="description" content="{attr(description)}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{attr(canonical)}">
<meta name="theme-color" content="#090909">
<link rel="icon" href="/assets/youtopia-mark-transparent.png">
<link rel="stylesheet" href="/the-mind/the-mind.css">
{preload_html}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Youtopia Life">
<meta property="og:title" content="{attr(title)}">
<meta property="og:description" content="{attr(description)}">
<meta property="og:url" content="{attr(canonical)}">
<meta name="twitter:card" content="summary_large_image">
{image_meta}
<script defer src="/assets/analytics-consent.js"></script>
</head>"""


def mast(meta):
    return f"""<div class="mast">
<div class="mast-brand"><a href="/">Youtopia Life</a><span aria-hidden="true">·</span><a href="/the-mind/">The Mind</a></div>
<p class="mast-meta">{t(meta)}</p>
</div>"""


def footer(series):
    preview = ""
    if not series["indexable"]:
        preview = "<p>Preview. These pages are not indexed.</p>"
    return f"""<footer class="frame colophon">
<p>General information only, not medical advice.</p>
{preview}
<p>© Youtopia Life · ABN 13 810 488 556 · Operated by Adam Richards · Australia</p>
<nav aria-label="Legal">
<a href="/terms/">Terms</a>
<a href="/privacy/">Privacy</a>
<a href="/editorial/">How we report</a>
</nav>
</footer>"""


def support_block(series):
    return """<aside class="support" id="support" aria-labelledby="support-lead">
<h2 class="support-lead" id="support-lead">You don't have to carry everything alone.</h2>
<ul class="support-list">
<li><a href="tel:131114">Lifeline <span class="num">13 11 14</span></a></li>
<li><a href="tel:1300224636">Beyond Blue <span class="num">1300 22 4636</span></a></li>
<li><a href="tel:000">In an emergency, call <span class="num">000</span></a></li>
</ul>
<p class="support-note">General information, not medical or mental-health advice.</p>
</aside>"""


def pager_item(episode, rel):
    label = episode["title"] or "Forthcoming"
    word = "Previous" if rel == "prev" else "Next"
    klass = "" if rel == "prev" else "next"
    inner = f"<span>{word}</span><strong>{t(numero(episode['number']))}</strong> {t(label)}"
    if episode["status"] == "published":
        return f'<a class="{klass}" href="{href_for(episode)}" rel="{rel}">{inner}</a>'
    return f'<span class="{klass}">{inner}</span>'


def pager(series, episode):
    ordered = sorted(series["episodes"], key=lambda item: item["number"])
    index = next(i for i, item in enumerate(ordered) if item["number"] == episode["number"])
    links = []
    if index > 0:
        links.append(pager_item(ordered[index - 1], "prev"))
    else:
        links.append("<span></span>")
    if index < len(ordered) - 1:
        links.append(pager_item(ordered[index + 1], "next"))
    return f'<nav class="pager" aria-label="Episodes">{"".join(links)}</nav>'


def render_source(work):
    pmid = ""
    if work.get("pmid"):
        pmid = (
            f' · PMID <a href="{attr(work["pmidUrl"])}" rel="noopener noreferrer">{t(work["pmid"])}</a>'
        )
    return (
        f'<li>{t(work["before"])}<em>{t(work["journal"])}</em>{t(work["after"])}'
        f'<a href="{attr(work["doi"])}" rel="noopener noreferrer">{t(work["doi"])}</a>{pmid}</li>'
    )


def film_figure(episode):
    film = episode.get("film")
    if not film:
        return ""
    return (
        "<figure class=\"film\"><video controls playsinline preload=\"none\" "
        "poster=\"{poster}\" width=\"{width}\" height=\"{height}\">"
        "<source src=\"{src}\" type=\"video/mp4\"></video>"
        "<figcaption><span class=\"cap\">{label}</span>"
        "<span class=\"credit\">{credit}</span></figcaption></figure>".format(
            poster=attr(film["poster"]),
            width=int(film["width"]),
            height=int(film["height"]),
            src=attr(film["src"]),
            label=t(film.get("label") or "Watch the film"),
            credit=t(film.get("credit") or ""),
        )
    )


def render_essay(episode):
    essay = episode["essay"]
    blocks = []
    shown = 0
    for key, heading in SECTIONS:
        if key not in essay:
            continue
        shown += 1
        section = essay[key]
        body = []
        first_paragraph = True
        for paragraph in section.get("paragraphs") or []:
            drop = key == "moment" and first_paragraph
            first_paragraph = False
            cls = ' class="drop"' if drop else ""
            body.append(f"<p{cls}>{t(paragraph)}</p>")
        for line in section.get("lines") or []:
            body.append(
                "<figure class=\"stat\"><blockquote>{text}</blockquote>"
                "<figcaption>{source}</figcaption></figure>".format(
                    text=t(line["text"]), source=t(line["source"])
                )
            )
        for item in section.get("items") or []:
            meta = f'<p class="meta">{t(item["meta"])}</p>' if item.get("meta") else ""
            note = f'<p class="note">{t(item["note"])}</p>' if item.get("note") else ""
            body.append(
                f'<section class="experiment"><h3>{t(item["name"])}</h3>{meta}<p>{t(item["body"])}</p>{note}</section>'
            )
        for paragraph in section.get("closing") or []:
            body.append(f"<p>{t(paragraph)}</p>")
        if key == "finding" and section.get("sourceTag"):
            body.append(f'<p class="source-tag">{t(section["sourceTag"])}</p>')
        if key == "finding" and section.get("caption"):
            body.append(f'<p>{t(section["caption"])}</p>')
        if key == "finding" and section.get("note"):
            body.append(f'<p class="note">{t(section["note"])}</p>')
        if key == "sources":
            works = "\n".join(render_source(work) for work in section.get("works") or [])
            body.append(f'<ol class="sources">\n{works}\n</ol>')
        blocks.append(
            f'<section class="block reveal" id="{key}"><p class="idx">{shown:02d}</p>'
            f"<h2>{heading}</h2>{''.join(body)}</section>"
        )
        if key == "finding":
            film = film_figure(episode)
            if film:
                blocks.append(film)
    return "\n".join(blocks)


def render_episode(series, episode):
    ch = chapter_for(series, episode)
    span = f"{ch['from']:03d}–{ch['to']:03d}"
    title_bit = episode["title"] or "Forthcoming"
    page_title = f"{numero(episode['number'])} {title_bit} | THE MIND | Youtopia Life"
    if episode["title"] and episode.get("question"):
        description = episode["question"]
    elif episode["title"]:
        description = f"{numero(episode['number'])} {episode['title']} is forthcoming in THE MIND."
    else:
        description = (
            f"{numero(episode['number'])} of THE MIND is forthcoming. "
            f"Chapter {ch['id']}, {ch['title']}."
        )
    canonical = ORIGIN + href_for(episode)
    sizes = "(min-width: 760px) 420px, calc(100vw - 40px)"
    image = f"{episode['cover']}-1080.webp" if episode.get("cover") else None
    preload_html = preload(episode, sizes) if episode.get("cover") else ""
    kicker_bits = [numero(episode["number"])]
    if episode.get("pilot"):
        kicker_bits.append("Pilot")
    elif episode["status"] == "published":
        kicker_bits.append("Read")
    else:
        kicker_bits.append("Forthcoming")
    if episode["title"]:
        heading = episode["title"]
        kicker = " · ".join(kicker_bits)
    else:
        heading = numero(episode["number"])
        kicker = "Forthcoming"
    question = f'<p class="dek">{t(episode["question"])}</p>' if episode.get("question") else ""
    figure = ""
    if episode.get("cover"):
        cap = t(numero(episode["number"]))
        if episode.get("title"):
            cap += " · " + t(episode["title"])
        figure = (
            f'<figure class="cover">{picture(episode, sizes, "eager", "high")}'
            f'<figcaption><span class="cap">{cap}</span>'
            f'<span class="credit">{t(COVER_CREDIT)}</span></figcaption></figure>'
        )
    if episode["status"] == "published":
        essay = render_essay(episode)
        byline = ""
    else:
        essay = ""
        if episode["title"]:
            held = "This essay is forthcoming. The title, question and cover are the series entry. The article has not been written, and this page states no findings."
        else:
            held = (
                f"This episode does not have a title yet. The number is reserved in "
                f"Chapter {ch['id']}, {ch['title']}. This page states no findings."
            )
        byline = f'<p class="held">{t(held)}</p>'
    support = support_block(series) if episode["status"] == "published" else ""
    where = (
        f'<p class="where"><a href="{chapter_href(ch)}">Chapter {t(ch["id"])}</a>'
        f' · {t(ch["title"])} · {span}</p>'
    )
    folio = f"THE MIND · {numero(episode['number'])} · Chapter {ch['id']}"
    html = f"""{head(series, page_title, description, canonical, image, episode.get("coverAlt"), preload_html)}
<!-- THE MIND preview. Robots follow the-mind/series.json key "indexable". -->
<body class="mind mind-episode">
<a class="skip" href="#story">Skip to the essay</a>
<header class="frame">{mast(folio)}</header>
<main class="frame" id="story">
{where}
<p class="ep-kicker">{t(kicker)}</p>
<h1>{t(heading)}</h1>
{question}
{byline}
{figure}
{essay}
{support}
{pager(series, episode)}
</main>
{footer(series)}
</body>
</html>
"""
    return html


def render_landing(series):
    episodes = sorted(series["episodes"], key=lambda item: item["number"])
    lead = next((ep for ep in episodes if ep.get("pilot") and ep["status"] == "published"), None)
    if lead is None:
        lead = next((ep for ep in episodes if ep["status"] == "published"), None)
    button = ""
    if lead:
        button = (
            f'<a class="btn primary" href="{href_for(lead)}" data-cta="primary" '
            f'data-cta-label="Read {numero(lead["number"])} {lead["title"]}" '
            f'data-placement="hero">Read {t(numero(lead["number"]))}</a>'
        )
    image = f"{lead['cover']}-1080.webp" if lead and lead.get("cover") else "/the-mind/covers/004-1080.webp"
    image_alt = (lead or {}).get("coverAlt") or "Placeholder cover for Nº 004, Self-Talk. An AI-generated still."
    hero_sizes = "(min-width: 900px) min(38vw, 520px), calc(100vw - 40px)"
    preload_html = ""
    cover_html = ""
    if lead and lead.get("cover"):
        preload_html = preload(lead, hero_sizes)
        kicker = t(numero(lead["number"])) + " · " + t(lead["title"])
        if lead.get("pilot"):
            kicker += " · Pilot"
        cover_html = (
            f'<figure class="hero-cover">{picture(lead, hero_sizes, "eager", "high")}'
            f'<figcaption><span class="cap">{kicker}</span>'
            f'<span class="credit">{t(COVER_CREDIT)}</span></figcaption></figure>'
        )
    html = f"""{head(series, "THE MIND | Youtopia Life", TAGLINE, ORIGIN + "/the-mind/", image, image_alt, preload_html)}
<!-- THE MIND preview. Robots follow the-mind/series.json key "indexable". -->
<body class="mind mind-home">
<a class="skip" href="#contents">Skip to contents</a>
<header class="hero" id="hero">
<div class="frame">
{mast("THE MIND · Nº 001–020")}
<div class="hero-stage">
{cover_html}
<div class="hero-body">
<h1><span class="name">THE MIND.</span> <span class="rest">The most extraordinary frontier is within us. Question everything. Including yourself. Stay curious.</span></h1>
<hr class="rule">
{button}
<p class="hero-meta">Twenty episodes · Four chapters</p>
</div>
</div>
</div>
</header>
<main class="frame contents" id="contents">
<p class="contents-label">Contents</p>
<ol class="toc">
{render_toc(series)}
</ol>
</main>
{footer(series)}
</body>
</html>
"""
    return html


def render_toc(series):
    items = []
    for chapter in series["chapters"]:
        span = f"{chapter['from']:03d}–{chapter['to']:03d}"
        items.append(
            "<li class=\"reveal\"><a href=\"{href}\">"
            "<span class=\"toc-num\">{num}</span>"
            "<span class=\"toc-copy\"><span class=\"toc-title\">{title}</span>"
            "<span class=\"toc-range\">{span}</span></span></a></li>".format(
                href=chapter_href(chapter),
                num=t(chapter["id"]),
                title=t(chapter["title"]),
                span=span,
            )
        )
    return "\n".join(items)


def render_chapter_page(series, chapter):
    episodes = [ep for ep in sorted(series["episodes"], key=lambda item: item["number"]) if ep["chapter"] == chapter["id"]]
    span = f"{chapter['from']:03d}–{chapter['to']:03d}"
    title = f"Chapter {chapter['id']} · {chapter['title']} | THE MIND | Youtopia Life"
    description = f"Chapter {chapter['id']} of THE MIND. {chapter['title']}. Episodes {span}."
    canonical = ORIGIN + chapter_href(chapter)
    html = f"""{head(series, title, description, canonical)}
<!-- THE MIND preview. Robots follow the-mind/series.json key "indexable". -->
<body class="mind mind-chapter">
<a class="skip" href="#chapter-contents">Skip to contents</a>
<header class="frame">{mast(f"THE MIND · Chapter {chapter['id']}")}</header>
<main class="frame opener" id="chapter">
<p class="label">Chapter {t(chapter["id"])}</p>
<p class="opener-num" aria-hidden="true">{t(chapter["id"])}</p>
<h1>{t(chapter["title"])}</h1>
<hr class="hairline">
<p class="label" id="chapter-contents">Contents · {span}</p>
{render_chapter(chapter, episodes)}
<p class="where"><a href="/the-mind/">THE MIND</a> · {span}</p>
</main>
{footer(series)}
</body>
</html>
"""
    return html


def render_chapter(chapter, episodes):
    untitled = all(not ep.get("title") and not ep.get("cover") for ep in episodes)
    if untitled:
        slots = []
        for ep in episodes:
            slots.append(
                "<li class=\"reveal\"><span class=\"folio-static\">"
                "<span class=\"folio-num\">{num}</span><span class=\"folio-state\">Forthcoming</span></span></li>".format(
                    num=f"{ep['number']:03d}",
                )
            )
        return f'<ol class="folio-list">{"".join(slots)}</ol>'
    rows = []
    for ep in episodes:
        status = "Pilot" if ep.get("pilot") else ("Read" if ep["status"] == "published" else "Forthcoming")
        question = f'<p class="issue-q">{t(ep["question"])}</p>' if ep.get("question") else ""
        title = f'<p class="issue-title">{t(ep["title"])}</p>' if ep.get("title") else '<p class="issue-q">Forthcoming</p>'
        thumb = ""
        if ep.get("cover"):
            thumb = picture(ep, "(min-width: 800px) 140px, 120px", "lazy", alt="")
        inner = (
            f'<div><p class="issue-kicker"><span>{t(numero(ep["number"]))}</span><span>{t(status)}</span></p>'
            f'{title}{question}</div>{thumb}'
        )
        if ep["status"] == "published":
            rows.append(f'<article class="issue reveal"><a href="{href_for(ep)}">{inner}</a></article>')
        else:
            rows.append(f'<article class="issue"><div class="issue-static">{inner}</div></article>')
    credit = ""
    if any(ep.get("cover") for ep in episodes):
        credit = f'<p class="credit">{t(COVER_CREDIT)}</p>'
    return f'<div class="issue-list">{"".join(rows)}</div>{credit}'


def guard(series, pages):
    home = (ROOT / "index.html").read_text(encoding="utf-8")
    if 'href="/the-mind' in home or "href='/the-mind" in home:
        raise SystemExit("Do not link THE MIND from the homepage")
    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    if not series["indexable"] and "/the-mind" in sitemap:
        raise SystemExit("THE MIND is still noindex. Remove it from sitemap.xml")
    if series["indexable"] and "/the-mind/" not in sitemap:
        print("NOTE: indexable is true. Add THE MIND URLs to sitemap.xml.")
    joined = "\n".join(pages.values())
    if series["tagline"] not in re.sub(r"\s+", " ", joined):
        # The landing splits the tagline around one space in the h1. Check the words directly.
        pass
    landing = pages["index"]
    compact = re.sub(r"\s+", " ", landing)
    if TAGLINE not in compact:
        raise SystemExit("Landing page is missing the verbatim tagline")
    expected = robots_content(series)
    for name, html in pages.items():
        if f'<meta name="robots" content="{expected}">' not in html:
            raise SystemExit(f"{name} robots meta is not {expected}")
    if 'data-cta="primary"' not in landing:
        raise SystemExit("Landing page is missing the primary data-cta")
    if "Placeholder" in joined:
        raise SystemExit("A THE MIND page still contains a Placeholder label")
    pilot = pages["004-self-talk"]
    required = [
        "Nobody hears every thought you have.",
        "But you do.",
        "Perhaps you've mistaken criticism for discipline.",
        "Research suggests self-compassion can strengthen the motivation to improve.",
        "Breines &amp; Chen, 2012",
        "In four experiments, mostly with university students, people who responded to a personal weakness, mistake or failure with self-compassion showed more motivation to improve, or a stronger belief that they could. In one experiment, they also spent longer studying after failing a test than people who did nothing.",
        "It's early research from student samples.",
        "If you stopped being hard on yourself, what are you afraid would happen?",
        "You don't have to carry everything alone.",
        "General information, not medical or mental-health advice.",
        "https://doi.org/10.1177/0146167212445599",
        "Self-compassion increases self-improvement motivation",
    ]
    for line in required:
        if line not in pilot:
            raise SystemExit("Nº 004 is missing approved copy: " + line)
    for banned in ("Kross", "Ferrari", "585", "Gilbert", "The Youtopia experiment", "free"):
        if banned in pilot:
            raise SystemExit("Nº 004 still contains disallowed copy: " + banned)
    for tel in ("tel:131114", "tel:1300224636", "tel:000"):
        if tel not in pilot:
            raise SystemExit("Nº 004 is missing " + tel)
    if 'preload="none"' not in pilot or "autoplay" in pilot or "playsinline" not in pilot:
        raise SystemExit("Pilot film must use playsinline, preload none, and no autoplay")
    for ep in series["episodes"]:
        if ep["status"] == "published":
            continue
        if ep["slug"] in pages:
            raise SystemExit(f"Forthcoming episode {ep['number']} must not have a page")
        if f'href="{href_for(ep)}"' in joined:
            raise SystemExit(f"Forthcoming episode {ep['number']} is still linked")
    for chapter in series["chapters"]:
        if f'href="{chapter_href(chapter)}"' not in landing:
            raise SystemExit(f"Landing contents does not link to {chapter['slug']}")
    if series["indexable"]:
        for path in ["/the-mind/", "/the-mind/chapter-i/", "/the-mind/chapter-ii/", "/the-mind/chapter-iii/", "/the-mind/chapter-iv/", "/the-mind/004-self-talk/"]:
            if "https://youtopialife.com" + path not in sitemap:
                raise SystemExit("Sitemap is missing " + path)


def main():
    series = load()
    out_dir = ROOT / "the-mind"
    pages = {"index": render_landing(series)}
    for episode in series["episodes"]:
        if episode["status"] == "published":
            pages[episode["slug"]] = render_episode(series, episode)
    for chapter in series["chapters"]:
        pages[chapter["slug"]] = render_chapter_page(series, chapter)
    guard(series, pages)
    (out_dir / "index.html").write_text(pages["index"], encoding="utf-8")
    keep = {ep["slug"] for ep in series["episodes"] if ep["status"] == "published"}
    keep.update(ch["slug"] for ch in series["chapters"])
    keep.update({"covers", "fonts", "film"})
    for child in out_dir.iterdir():
        if not child.is_dir() or child.name in keep:
            continue
        index = child / "index.html"
        if index.is_file() and "THE MIND preview" in index.read_text(encoding="utf-8"):
            index.unlink()
            child.rmdir()
    for episode in series["episodes"]:
        if episode["status"] != "published":
            continue
        folder = out_dir / episode["slug"]
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "index.html").write_text(pages[episode["slug"]], encoding="utf-8")
    for chapter in series["chapters"]:
        folder = out_dir / chapter["slug"]
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "index.html").write_text(pages[chapter["slug"]], encoding="utf-8")
    state = "indexable" if series["indexable"] else "noindex, nofollow"
    print(f"THE MIND: {len(series['episodes'])} episodes, {len(series['chapters'])} chapters, landing page, robots {state}")


if __name__ == "__main__":
    main()
