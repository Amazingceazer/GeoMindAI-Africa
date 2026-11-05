"""Server-side RSS/Atom aggregation for GeoMindNews."""

from __future__ import annotations

import html
import re
import threading
import xml.etree.ElementTree as ET

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, Query


router = APIRouter(prefix="/news", tags=["news"])

CACHE_TTL_SECONDS = 300
FEED_TIMEOUT_SECONDS = 15
MAX_FEED_BYTES = 3 * 1024 * 1024
MAX_ARTICLES_PER_FEED = 40
ARTICLE_MAX_AGE_DAYS = 14


DIRECT_ENVIRONMENT_TERMS = re.compile(
    r"\b(flood(?:ing|s)?|flash flood(?:ing)?|rainfall|heavy rain|"
    r"rainstorm|weather forecast|extreme weather|thunderstorm|"
    r"storm surge|climate change|climate crisis|climate adaptation|"
    r"global warming|heatwave|drought|desertification|erosion|"
    r"landslide|oil spill|air pollution|water pollution|"
    r"plastic pollution|air quality|waste management|wildfire|"
    r"bushfire|earthquake|natural disaster|meteorological|"
    r"environmental protection|environmental impact|"
    r"environmental regulation|environmental assessment|"
    r"environmental degradation|environmental sustainability|"
    r"nimet|nihsa)\b",
    re.IGNORECASE,
)

CONTEXTUAL_ENVIRONMENT_TERMS = re.compile(
    r"\b(tree planting|planting trees|tree(?:s)? planted|"
    r"reforestation|afforestation|deforestation|"
    r"forest conservation|forest restoration|"
    r"biodiversity|wildlife conservation|endangered species|"
    r"ecosystem restoration|ecosystem protection|"
    r"habitat restoration|mangrove restoration|"
    r"wetland conservation|coastal erosion|"
    r"water quality|river pollution|"
    r"renewable energy|solar power|wind energy|"
    r"energy transition|clean energy|green energy|"
    r"carbon emission|carbon emissions|carbon footprint|"
    r"environmental, social and governance|"
    r"environmental social governance)\b",
    re.IGNORECASE,
)

ENVIRONMENTAL_SUPPORT_TERMS = re.compile(
    r"\b(environment|environmental|climate|ecology|ecological|"
    r"conservation|biodiversity|ecosystem|sustainability|"
    r"pollution|reforestation|afforestation|deforestation|"
    r"renewable|emission|emissions|carbon|habitat|"
    r"wildlife|wetland|mangrove|forest|tree planting|"
    r"energy transition|water quality)\b",
    re.IGNORECASE,
)


def _is_environmentally_relevant(
    title: str,
    summary: str,
    categories: list[str],
) -> bool:
    """Identify genuinely environmental stories using corroborating signals."""

    title_text = title.lower()
    body = summary.lower()

    # These signals provide stronger evidence than generic words such as
    # "environment", "sustainability", or "carbon".
    strong_signals = re.compile(
        r"\b(flood(?:ing|s)?|flash flood(?:ing)?|rainfall|heavy rain|"
        r"rainstorm|weather forecast|extreme weather|thunderstorm|"
        r"storm surge|climate change|climate crisis|climate adaptation|"
        r"global warming|heatwave|drought|desertification|erosion|"
        r"landslide|oil spill|air pollution|water pollution|"
        r"plastic pollution|air quality|wildfire|bushfire|"
        r"earthquake|natural disaster|meteorological|"
        r"conservation|biodiversity|ecosystem|wildlife|"
        r"endangered species|habitat|wetland|mangrove|"
        r"forest|deforestation|reforestation|afforestation|"
        r"tree planting|renewable energy|solar power|wind energy|"
        r"energy transition|clean energy|green energy|"
        r"carbon emission|carbon emissions|carbon footprint|"
        r"remote sensing|satellite imagery|earth observation|"
        r"electricity investment|power capacity|electricity generation|grid infrastructure|energy policy|energy access|land cover|land use|landsat|sentinel satellite)\b",
        re.IGNORECASE,
    )

    # Explicit environmental headlines are sufficient evidence.
    if DIRECT_ENVIRONMENT_TERMS.search(title_text):
        return True

    if CONTEXTUAL_ENVIRONMENT_TERMS.search(title_text):
        return True

    # Count distinct strong signals in the article description.
    signals = set(strong_signals.findall(body))

    # A direct environmental issue in the description needs at least
    # one additional strong signal to rule out incidental mentions.
    if DIRECT_ENVIRONMENT_TERMS.search(body) and len(signals) >= 2:
        return True

    # Contextual subjects, especially energy-transition topics, need
    # at least two independent strong signals in the description.
    if CONTEXTUAL_ENVIRONMENT_TERMS.search(body) and len(signals) >= 2:
        return True

    return False


FEEDS = [
    {
        "source": "Daily Trust",
        "url": "https://dailytrust.com/feed/",
        "region": "nigeria",
    },
    {
        "source": "Vanguard Nigeria",
        "url": "https://www.vanguardngr.com/feed/",
        "region": "nigeria",
    },
    {
        "source": "ThisDay",
        "url": "https://www.thisdaylive.com/feed/",
        "region": "nigeria",
    },
    {
        "source": "Arise News",
        "url": "https://www.arise.tv/feed/",
        "region": "nigeria",
    },
    {
        "source": "Channels Television",
        "url": "https://www.channelstv.com/feed/",
        "region": "nigeria",
    },
    {
        "source": "Premium Times",
        "url": "https://www.premiumtimesng.com/feed",
        "region": "nigeria",
    },
    {
        "source": "Punch",
        "url": "https://punchng.com/feed/",
        "region": "nigeria",
    },
    {
        "source": "NASA Earth Observatory",
        "url": "https://science.nasa.gov/feed/?science_org=19791%2C22453",
        "region": "global",
    },
    {
        "source": "BBC Science & Environment",
        "url": "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
        "region": "global",
    },
    {
        "source": "The Guardian Environment",
        "url": "https://www.theguardian.com/environment/rss",
        "region": "global",
    },
    {
        "source": "NPR Environment",
        "url": "https://feeds.npr.org/1025/rss.xml",
        "region": "global",
    },
    {
        "source": "Mongabay",
        "url": "https://news.mongabay.com/feed/",
        "region": "global",
    },
]


_cache_lock = threading.Lock()
_cache: dict | None = None
_cache_expires_at: datetime | None = None

# Keep articles from a source when that source temporarily fails.
_stories_by_source: dict[str, list[dict]] = {}
_source_health: dict[str, dict] = {}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _local_name(tag: str) -> str:
    """Return an XML tag name without its namespace."""
    return tag.rsplit("}", 1)[-1].split(":")[-1].lower()


def _clean_text(value: str | None) -> str:
    if not value:
        return ""
    value = re.sub(r"<[^>]*>", " ", value)
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def _parse_date(value: str | None) -> datetime | None:
    if not value:
        return None

    value = value.strip()

    try:
        parsed = parsedate_to_datetime(value)
    except (TypeError, ValueError, OverflowError):
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None

    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)

    return parsed.astimezone(timezone.utc)



def _direct_child_texts(element: ET.Element, names: set[str]) -> list[str]:
    """Extract matching direct RSS/Atom child fields."""

    values = []

    for child in list(element):
        if _local_name(child.tag) in names:
            value = "".join(child.itertext()).strip()
            if value:
                values.append(value)

    return values


def _child_text(element: ET.Element, names: set[str]) -> str:
    values = _direct_child_texts(element, names)
    return values[0] if values else ""


def _entry_categories(entry: ET.Element) -> list[str]:
    """Extract RSS categories and Atom category terms."""

    categories = []

    for child in list(entry):
        if _local_name(child.tag) != "category":
            continue

        value = child.attrib.get("term", "").strip()
        if not value:
            value = "".join(child.itertext()).strip()

        if value:
            categories.append(_clean_text(value))

    return categories


def _entry_link(entry: ET.Element) -> str:
    for child in entry.iter():
        if _local_name(child.tag) != "link":
            continue

        href = child.attrib.get("href", "").strip()
        if href.startswith(("http://", "https://")):
            return href

        text = (child.text or "").strip()
        if text.startswith(("http://", "https://")):
            return text

    return ""


def _entry_image(entry: ET.Element) -> str | None:
    for child in entry.iter():
        name = _local_name(child.tag)
        candidate = ""

        if name in {"content", "thumbnail"}:
            candidate = child.attrib.get("url", "")
        elif name == "enclosure" and child.attrib.get("type", "").startswith("image/"):
            candidate = child.attrib.get("url", "")

        if candidate.startswith(("http://", "https://")):
            return candidate

    for child in entry.iter():
        if _local_name(child.tag) in {"encoded", "description", "summary"}:
            content = "".join(child.itertext())
            match = re.search(
                r"""<img\b[^>]*?\b(?:src|data-src)=["']([^"']+)["']""",
                content,
                re.IGNORECASE,
            )
            if match and match.group(1).startswith(("http://", "https://")):
                return match.group(1)

    return None



def _parse_feed(xml_content: bytes, feed: dict) -> list[dict]:
    root = ET.fromstring(xml_content)

    entries = [
        element for element in root.iter()
        if _local_name(element.tag) in {"item", "entry"}
    ]

    cutoff = _utc_now() - timedelta(days=ARTICLE_MAX_AGE_DAYS)
    stories = []

    for entry in entries:
        title = _clean_text(_child_text(entry, {"title"}))

        summaries = _direct_child_texts(
            entry,
            {"description", "summary", "encoded", "content"},
        )
        summary = _clean_text(" ".join(summaries))

        categories = _entry_categories(entry)
        url = _entry_link(entry)

        published_text = _child_text(
            entry,
            {"pubdate", "published", "updated", "date"},
        )
        published_at = _parse_date(published_text)

        if (
            not title
            or not url
            or not published_at
            or published_at < cutoff
            or not _is_environmentally_relevant(
                title,
                summary,
                categories,
            )
        ):
            continue

        stories.append({
            "id": f"{feed['source']}:{url}",
            "title": title,
            "url": url,
            "source": feed["source"],
            "publishedAt": published_at.isoformat(),
            "region": feed["region"],
            "imageUrl": _entry_image(entry),
        })

        if len(stories) >= MAX_ARTICLES_PER_FEED:
            break

    return stories


def _fetch_feed(feed: dict) -> list[dict]:
    request = Request(
        feed["url"],
        headers={
            "User-Agent": "GeoMindAI/1.0 (environmental news aggregator)",
            "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml",
        },
    )

    try:
        with urlopen(request, timeout=FEED_TIMEOUT_SECONDS) as response:
            content = response.read(MAX_FEED_BYTES + 1)
    except HTTPError as exc:
        raise RuntimeError(f"Publisher returned HTTP {exc.code}") from exc
    except (URLError, TimeoutError) as exc:
        raise RuntimeError("Publisher could not be reached or timed out") from exc

    if len(content) > MAX_FEED_BYTES:
        raise RuntimeError("Publisher feed exceeded the allowed response size")

    # NASA currently returns an RSS namespace declaration with a missing
    # space between two attributes. Correct only that known defect.
    if feed.get("source") == "NASA Earth Observatory":
        malformed = (
            b'https://science.nasa.gov/apod/"xmlns:media='
        )
        corrected = (
            b'https://science.nasa.gov/apod/" xmlns:media='
        )

        if malformed in content:
            content = content.replace(malformed, corrected, 1)

    return _parse_feed(content, feed)


def _build_stories() -> list[dict]:
    deduplicated: dict[str, dict] = {}

    for source_stories in _stories_by_source.values():
        for story in source_stories:
            identity = re.sub(
                r"[^a-z0-9]+",
                " ",
                story["title"].lower(),
            ).strip()

            if identity and identity not in deduplicated:
                deduplicated[identity] = story

    return sorted(
        deduplicated.values(),
        key=lambda story: story["publishedAt"],
        reverse=True,
    )


def _refresh_cache() -> dict:
    global _cache, _cache_expires_at

    checked_at = _utc_now()
    successful_sources = 0

    with ThreadPoolExecutor(max_workers=len(FEEDS)) as executor:
        futures = {
            executor.submit(_fetch_feed, feed): feed
            for feed in FEEDS
        }

        for future in as_completed(futures):
            feed = futures[future]
            source = feed["source"]

            try:
                stories = future.result()
                _stories_by_source[source] = stories
                successful_sources += 1

                previous = _source_health.get(source, {})
                _source_health[source] = {
                    "source": source,
                    "region": feed["region"],
                    "status": "ok",
                    "last_checked_at": checked_at.isoformat(),
                    "last_success_at": checked_at.isoformat(),
                    "last_error": None,
                }

            except Exception as exc:
                previous = _source_health.get(source, {})
                _source_health[source] = {
                    "source": source,
                    "region": feed["region"],
                    "status": "error",
                    "last_checked_at": checked_at.isoformat(),
                    "last_success_at": previous.get("last_success_at"),
                    "last_error": str(exc)[:180],
                }

    if successful_sources:
        _cache = {
            "stories": _build_stories(),
            "sources": list(_source_health.values()),
            "fetched_at": checked_at.isoformat(),
            "last_checked_at": checked_at.isoformat(),
            "stale": False,
        }
    elif _cache is None:
        _cache = {
            "stories": [],
            "sources": list(_source_health.values()),
            "fetched_at": None,
            "last_checked_at": checked_at.isoformat(),
            "stale": True,
        }
    else:
        # Preserve the last successful articles if every publisher fails.
        _cache = {
            **_cache,
            "sources": list(_source_health.values()),
            "last_checked_at": checked_at.isoformat(),
            "stale": True,
        }

    _cache_expires_at = checked_at + timedelta(seconds=CACHE_TTL_SECONDS)

    return {
        **_cache,
        "cache_expires_at": _cache_expires_at.isoformat(),
    }


@router.get("")
def get_news(force_refresh: bool = Query(default=False)) -> dict:
    """Return aggregated environmental news and source health."""

    global _cache, _cache_expires_at

    with _cache_lock:
        now = _utc_now()
        cache_is_expired = (
            _cache is None
            or _cache_expires_at is None
            or now >= _cache_expires_at
        )

        if force_refresh or cache_is_expired:
            result = _refresh_cache()
        else:
            result = {
                **_cache,
                "cache_expires_at": _cache_expires_at.isoformat(),
            }

        return {
            **result,
            "sources": list(result["sources"]),
            "stories": list(result["stories"]),
        }
