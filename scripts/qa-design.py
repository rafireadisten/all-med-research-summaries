"""Check the published page shell and computed typography without external requests."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


ROOT = Path("pages-ready").resolve()
UTILITIES = {"developer-access/index.html", "prototype/radio.html"}
CHECKS = {
    "brand": ".site-header .brand",
    "drawer": '#site-menu nav[aria-label="All Medicine menu"]',
    "banner": ".artwork-banner",
    "title": "h1",
    "footer": 'nav.bottom-nav[aria-label="Site navigation"]',
    "accessibility": 'script[src*="accessibility.js"]',
    "player": 'script[src*="background-player.js"]',
}


def inspect(page, file, width):
    page.set_viewport_size({"width": width, "height": 900})
    page.goto(file.as_uri(), wait_until="domcontentloaded")
    errors = []
    for label, selector in CHECKS.items():
        count = page.locator(selector).count()
        if count != 1:
            errors.append(f"expected one {label}, found {count}")
    if errors:
        return errors, None
    if page.locator(".site-header .brand").inner_text().strip() != "All Medicine":
        errors.append("unexpected menu label")
    banner = page.locator(".artwork-banner").bounding_box()
    title = page.locator("h1").bounding_box()
    if not banner or abs(banner["width"] - width) > 1 or abs(banner["x"]) > 1:
        errors.append("banner does not span the viewport")
    if not title or not banner or title["y"] < banner["y"] + banner["height"] - 1:
        errors.append("title missing or above banner")
    typography = page.locator("h1").evaluate("""(element) => {
        const style = getComputedStyle(element);
        return [style.fontSize, style.fontFamily, style.fontWeight, style.lineHeight,
                style.letterSpacing, getComputedStyle(document.documentElement).backgroundColor];
    }""")
    return errors, typography


def check_department_ui(browser):
    """Exercise actual staged UI at desktop and phone widths, using only local assets."""
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *_args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    page = browser.new_page()
    # This is narration/navigation QA; do not load or play background-music media.
    def local_only(route):
        url = urlparse(route.request.url)
        if url.netloc != urlparse(origin).netloc or (url.path.startswith("/prototype/") and url.path.lower().endswith((".mp3", ".wav", ".ogg", ".m4a"))):
            route.abort()
        else:
            route.continue_()
    page.route("**/*", local_only)
    try:
        for width in (390, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            page.goto(origin + "/all-specialties-playlist.html?department=legacy-pulmonary-sleep", wait_until="domcontentloaded")
            page.wait_for_function("document.querySelector('#specialty-tracks').children.length >= 2")
            page.wait_for_function("document.querySelector('#specialty-reader-status').textContent.includes('Matching narration text')")
            latest = page.locator("#specialty-audio").get_attribute("src")
            assert "2026-12-31" in latest, latest
            assert "2026-12-31" in page.locator("#specialty-reader-download").get_attribute("href")
            assert page.locator("#department-directory a").count() >= 68
            assert page.locator("#specialty-tracks li").count() < page.locator("#department-directory a").count()
            # Mobile layout stacks player + reader before queue; desktop uses two columns.
            grid = page.locator(".ser-split").evaluate("(el) => getComputedStyle(el).gridTemplateAreas")
            assert ('"player" "reader" "queue"' in grid) if width == 390 else ('"player reader"' in grid)
            page.locator("#specialty-next").click()
            page.wait_for_function("document.querySelector('#specialty-reader-download').getAttribute('href')?.includes('2026-12-24')")
            assert "2026-12-24" in page.locator("#specialty-audio").get_attribute("src")
            # Test wrap and independent narration control through actual UI events.
            page.locator("#specialty-tracks li button").last.click()
            page.locator("#playlist-loop").check()
            page.locator("#specialty-audio").dispatch_event("ended")
            assert page.locator("#specialty-audio").get_attribute("src") == latest
            page.locator("#specialty-volume").evaluate("(el) => {el.value='0.35';el.dispatchEvent(new Event('input'))}")
            assert page.locator("#specialty-volume-level").inner_text() == "35%"
            page.locator("#specialty-audio").evaluate("(el) => el.pause()")

            page.goto(origin + "/specialty-weekly.html?mode=read")
            page.wait_for_selector("#specialty-section-legacy-pulmonary-sleep", state="attached")
            page.locator("#specialty-section-legacy-pulmonary-sleep summary").click()
            assert "department=legacy-pulmonary-sleep" in page.locator("#specialty-section-legacy-pulmonary-sleep a", has_text="Open department playlist").get_attribute("href")

            for route in ("/index.html", "/today.html", "/listen.html", "/read.html", "/view.html",
                          "/navigation-test/developer.html", "/prototype/index.html", "/prototype/contribute/index.html"):
                page.goto(origin + route, wait_until="domcontentloaded")
                view = page.locator('#site-menu nav').get_by_text('VIEW', exact=True)
                assert view.count() == 1, route
                assert view.evaluate("(el) => new URL(el.href).pathname") == "/view.html", route
                assert (view.get_attribute("aria-current") == "page") == (route == "/view.html"), route
                assert page.locator('nav.bottom-nav a').count() == 6
            page.locator("#category").select_option(label="Research Bite")
            page.locator("#title").fill("Synthetic QA example")
            page.locator("#summary").fill("A sample proposal; no personal details.")
            page.locator("#sources").fill("Synthetic test only.")
            page.locator("#draft-form input[type=checkbox]").check()
            page.locator("#check-draft").click()
            assert "No submission created" in page.locator("#status").inner_text()
            assert page.url.endswith("/prototype/contribute/index.html")
            assert not page.locator('a[href^="mailto:"]').count()
        print("Department UI passed: 390/1440 px, matched narration, loop, volume, VIEW routes and inert contribution form.")
    finally:
        page.close()
        server.shutdown()
        server.server_close()


def main():
    failures = []
    files = [file for file in ROOT.rglob("*.html") if file.relative_to(ROOT).as_posix() not in UTILITIES]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(java_script_enabled=False)
        page.route("http*://**/*", lambda route: route.abort())
        sizes = []
        for width in (390, 1440):
            errors, reference = inspect(page, ROOT / "index.html", width)
            if errors:
                raise SystemExit(f"Homepage at {width}px: {errors}")
            sizes.append(float(reference[0].removesuffix("px")))
            for file in files:
                errors, actual = inspect(page, file, width)
                if actual and actual != reference:
                    errors.append(f"computed theme differs from homepage: {actual}")
                for error in errors:
                    failures.append(f"{file.relative_to(ROOT)} at {width}px: {error}")
        if not failures:
            check_department_ui(browser)
        browser.close()
    if sizes[0] >= sizes[1]:
        failures.append("The page title no longer scales between mobile and desktop.")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"Verified {len(files)} staged publication pages at 390px and 1440px.")


if __name__ == "__main__":
    main()
