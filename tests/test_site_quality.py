import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.images = []
        self.ids = []
        self.headings = []
        self.labels = []
        self.inputs = []
        self.tool_cards = []
        self.quick_tools = []
        self.faq_triggers = []
        self.faq_panels = []
        self.carousel_slides = 0
        self.h1_count = 0

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        classes = set(attributes.get("class", "").split())

        if attributes.get("id"):
            self.ids.append(attributes["id"])
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            self.headings.append(int(tag[1]))
            self.h1_count += tag == "h1"
        if tag == "a" and attributes.get("href"):
            self.links.append(attributes["href"])
            if "home-tool-card" in classes:
                self.tool_cards.append(attributes["href"])
            if "data-quick-tool" in attributes:
                self.quick_tools.append(attributes["href"])
        if tag == "img" and attributes.get("src"):
            self.images.append(attributes["src"])
        if tag == "label" and attributes.get("for"):
            self.labels.append(attributes["for"])
        if tag in {"input", "textarea", "select"}:
            self.inputs.append((tag, attributes))
        if "data-home-faq-trigger" in attributes:
            self.faq_triggers.append(attributes)
        if attributes.get("role") == "region" and attributes.get("aria-labelledby", "").startswith("home-faq-question-"):
            self.faq_panels.append(attributes)
        if "data-spotlight-slide" in attributes:
            self.carousel_slides += 1


def parse_page(path):
    parser = PageParser()
    parser.feed(path.read_text(encoding="utf-8", errors="replace"))
    return parser


def local_target(source, page_path):
    parsed = urlsplit(source)
    if parsed.scheme or parsed.netloc:
        return None, parsed.fragment

    path = unquote(parsed.path)
    if path.startswith("/"):
        target = ROOT.joinpath(*path.lstrip("/").replace("\\", "/").split("/"))
    elif path:
        target = (ROOT / page_path.parent / Path(path)).resolve()
    else:
        target = (ROOT / page_path).resolve()

    if target.is_dir():
        target /= "index.html"

    try:
        target.relative_to(ROOT)
    except ValueError:
        return None, parsed.fragment
    return target, unquote(parsed.fragment)


def parse_variables(css_block):
    return dict(re.findall(r"(--[\w-]+):([^;]+)", css_block))


def contrast_ratio(first, second):
    def luminance(color):
        rgb = [int(color[index : index + 2], 16) / 255 for index in (1, 3, 5)]
        linear = [value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in rgb]
        return sum(weight * value for weight, value in zip((0.2126, 0.7152, 0.0722), linear))

    brighter, darker = sorted((luminance(first), luminance(second)), reverse=True)
    return (brighter + 0.05) / (darker + 0.05)


class SiteQualityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {
            path.relative_to(ROOT): parse_page(path)
            for path in ROOT.rglob("*.html")
            if ".git" not in path.parts
        }
        cls.home_path = Path("index.html")
        cls.home = cls.pages[cls.home_path]

    def test_internal_links_fragments_and_images_resolve(self):
        failures = []
        for page_path, page in self.pages.items():
            for source in page.links:
                target, fragment = local_target(source, page_path)
                if target is None:
                    continue
                if not target.is_file():
                    failures.append(f"{page_path}: missing link target {source}")
                elif fragment and target.suffix.lower() == ".html":
                    target_page = self.pages.get(target.relative_to(ROOT))
                    if target_page and fragment not in target_page.ids:
                        failures.append(f"{page_path}: missing fragment {source}")

            for source in page.images:
                target, _ = local_target(source, page_path)
                if target is not None and not target.is_file():
                    failures.append(f"{page_path}: missing image {source}")

        self.assertEqual([], failures)

    def test_homepage_ids_headings_and_labeled_controls(self):
        self.assertEqual(len(self.home.ids), len(set(self.home.ids)), "homepage IDs must be unique")
        self.assertEqual(1, self.home.h1_count, "homepage must have exactly one H1")
        self.assertTrue(
            all(next_level - level <= 1 for level, next_level in zip(self.home.headings, self.home.headings[1:])),
            "homepage heading levels must not skip",
        )

        for tag, attributes in self.home.inputs:
            if (
                attributes.get("type") == "hidden"
                or attributes.get("aria-hidden") == "true"
                or attributes.get("name") == "botcheck"
                or attributes.get("tabindex") == "-1"
            ):
                continue
            if attributes.get("id") and attributes.get("id") in self.home.labels:
                continue
            if attributes.get("aria-label") or attributes.get("aria-labelledby"):
                continue
            self.fail(f"unlabeled homepage {tag}: {attributes}")

    def test_homepage_tool_destinations_and_complete_search_index(self):
        self.assertEqual(13, len(self.home.tool_cards))
        self.assertEqual(13, len(self.home.quick_tools))
        self.assertEqual(set(self.home.tool_cards), set(self.home.quick_tools))

        source = (ROOT / "assets" / "js" / "main.js").read_text(encoding="utf-8")
        search_index = source.split("const searchData = [", 1)[1].split("];", 1)[0]
        indexed_paths = re.findall(r'url:"([^"]+)"', search_index)
        expected_paths = {
            "/" + path.as_posix()
            for path in self.pages
            if path not in {Path("index.html"), Path("404.html"), Path("blog/index.html")}
        }
        self.assertEqual(expected_paths, set(indexed_paths))
        self.assertEqual(len(indexed_paths), len(set(indexed_paths)), "search results must not duplicate routes")

    def test_homepage_faq_accessibility_and_schema_contracts(self):
        self.assertEqual(4, len(self.home.faq_triggers))
        self.assertEqual(4, len(self.home.faq_panels))
        panels = {attributes.get("id"): attributes for attributes in self.home.faq_panels}
        for trigger in self.home.faq_triggers:
            panel_id = trigger.get("aria-controls")
            self.assertIn(panel_id, panels)
            panel = panels[panel_id]
            self.assertEqual(trigger.get("id"), panel.get("aria-labelledby"))
            self.assertEqual("true", panel.get("aria-hidden"))
            self.assertIn("inert", panel)

        source = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("data-featured-carousel", source)
        json_ld = re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', source)
        graphs = [json.loads(block) for block in json_ld]
        faq_schema = next(
            item
            for graph in graphs
            for item in graph["@graph"]
            if item.get("@type") == "FAQPage"
        )
        self.assertEqual(4, len(faq_schema["mainEntity"]))

    def test_homepage_section_order_latest_guides_and_footer_links(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        sections = (
            '<section class="home-hero"',
            'aria-labelledby="tools-title"',
            '<section class="latest-insights"',
            'aria-labelledby="how-we-work-title"',
            'aria-labelledby="authors-title"',
            'aria-labelledby="home-faq-title"',
            'aria-labelledby="home-subscribe-title"',
            '<footer class="site-footer">',
        )
        positions = [source.index(marker) for marker in sections]
        self.assertEqual(sorted(positions), positions)
        self.assertNotIn("topic-hubs-title", source)
        self.assertNotIn("robots.txt", source)
        self.assertNotIn("sitemap.xml", source)

        latest = source.split('<section class="latest-insights"', 1)[1].split("</section>", 1)[0]
        latest_urls = re.findall(r'<a class="latest-insights__(?:featured|row)" href="([^"]+)"', latest)
        dates = re.findall(r'<time datetime="([^"]+)"', latest)
        self.assertEqual(6, len(latest_urls))
        self.assertEqual(6, len(set(latest_urls)))
        self.assertEqual(sorted(dates, reverse=True), dates)

        json_ld = re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', source)
        graphs = [json.loads(block) for block in json_ld]
        latest_schema = next(
            item
            for graph in graphs
            for item in graph["@graph"]
            if item.get("@type") == "ItemList" and item.get("name", "").startswith("Latest guides")
        )
        schema_urls = [entry["url"].replace("https://freesolution.tech", "") for entry in latest_schema["itemListElement"]]
        self.assertEqual(6, latest_schema["numberOfItems"])
        self.assertEqual(latest_urls, schema_urls)

        footer = source.split('<footer class="site-footer">', 1)[1].split("</footer>", 1)[0]
        tools_column = footer.split('<h2>Tools</h2>', 1)[1].split("</div>", 1)[0]
        footer_tools = re.findall(r'<a href="([^"]+)">', tools_column)
        self.assertEqual(set(self.home.tool_cards), set(footer_tools))
        self.assertEqual(1, footer.count('href="/stories.html"'))

    def test_homepage_light_and_dark_text_contrast(self):
        stylesheet = (ROOT / "assets" / "css" / "style.css").read_text(encoding="utf-8")
        themes = (
            re.search(r"body\.home-page\s*\{([^}]+)\}", stylesheet).group(1),
            re.search(r':root\[data-theme="dark"\]\s+body\.home-page\s*\{([^}]+)\}', stylesheet).group(1),
        )
        for theme in themes:
            variables = parse_variables(theme)
            for foreground, background in (
                ("--text-primary", "--bg-surface"),
                ("--text-secondary", "--bg-page"),
                ("--text-secondary", "--bg-surface"),
                ("--accent-emerald", "--bg-surface"),
                ("--text-on-accent", "--accent-emerald"),
            ):
                with self.subTest(foreground=foreground, background=background):
                    self.assertGreaterEqual(
                        contrast_ratio(variables[foreground], variables[background]),
                        4.5,
                    )

    def test_homepage_has_visible_focus_and_reduced_motion_support(self):
        stylesheet = (ROOT / "assets" / "css" / "style.css").read_text(encoding="utf-8")
        self.assertIn(":focus-visible", stylesheet)
        self.assertIn(".search-box input:focus-visible", stylesheet)
        self.assertIn("@media(prefers-reduced-motion:reduce)", stylesheet)


if __name__ == "__main__":
    unittest.main()
