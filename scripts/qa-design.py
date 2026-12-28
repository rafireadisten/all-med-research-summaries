"""Check the published page shell and computed typography without external requests."""
from pathlib import Path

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
        browser.close()
    if sizes[0] >= sizes[1]:
        failures.append("The page title no longer scales between mobile and desktop.")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"Verified {len(files)} staged publication pages at 390px and 1440px.")


if __name__ == "__main__":
    main()
