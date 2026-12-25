"""Capture README screenshots from a running Ops Brief app.

Writes assets/splash.png, hero.png, brief.png, and demo.gif.

Usage:
    npm start
    python scripts/capture_readme_assets.py

Or pass --start to launch the Node server automatically (uses venue-portrait
venv playwright/pillow if available, else system python).

Requires playwright + pillow (local capture only; not a Railway dependency).
"""

from __future__ import annotations

import argparse
import io
import os
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
URL = "http://localhost:3050"
VIEWPORT = {"width": 1280, "height": 900}


def _wait_for_server(timeout: int = 60) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urlopen(f"{URL}/health", timeout=2) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError(f"Ops Brief did not respond at {URL}")


def _login(page) -> None:
    page.goto(f"{URL}/login", wait_until="networkidle", timeout=60_000)
    page.wait_for_selector(".splash-brand", timeout=30_000)
    page.locator('button.primary:has-text("Open the board")').click()
    page.wait_for_url(f"{URL}/", timeout=30_000)
    page.wait_for_selector(".triage", timeout=30_000)
    page.wait_for_selector(".actions-table tbody tr", timeout=30_000)
    page.wait_for_timeout(800)


def _capture_splash(page) -> None:
    page.goto(f"{URL}/login", wait_until="networkidle", timeout=60_000)
    page.wait_for_selector(".splash-card", timeout=30_000)
    page.wait_for_timeout(500)
    bounds = page.evaluate(
        """
        (pad) => {
            const card = document.querySelector('.splash-card');
            if (!card) return null;
            const rect = card.getBoundingClientRect();
            return {
                x: Math.max(0, rect.left - pad),
                y: Math.max(0, rect.top + window.scrollY - pad),
                width: Math.min(window.innerWidth, rect.width + pad * 2),
                height: Math.max(120, rect.height + pad * 2),
            };
        }
        """,
        24,
    )
    if not bounds:
        raise RuntimeError("Splash card not found")
    page.screenshot(path=str(ASSETS / "splash.png"), clip=bounds)


def _capture_hero(page) -> None:
    """Board hero: header + triage + tabs + toolbar + first rows of the table."""
    _login(page)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(400)
    bounds = page.evaluate(
        """
        (pad) => {
            const shell = document.querySelector('.app-shell');
            const table = document.querySelector('.actions-table');
            if (!shell || !table) return null;
            const shellRect = shell.getBoundingClientRect();
            const rows = [...table.querySelectorAll('tbody tr')].slice(0, 5);
            let bottom = table.querySelector('thead')?.getBoundingClientRect().bottom
                ?? table.getBoundingClientRect().bottom;
            for (const row of rows) {
                bottom = Math.max(bottom, row.getBoundingClientRect().bottom);
            }
            const y = Math.max(0, shellRect.top + window.scrollY - pad);
            return {
                x: Math.max(0, shellRect.left - pad),
                y,
                width: Math.min(window.innerWidth, shellRect.width + pad * 2),
                height: Math.max(200, bottom + window.scrollY - y + pad),
            };
        }
        """,
        12,
    )
    if not bounds:
        raise RuntimeError("Board hero region not found")
    page.screenshot(path=str(ASSETS / "hero.png"), clip=bounds)


def _capture_brief(page) -> None:
    """Send brief now -> email preview (Resend skip path)."""
    page.goto(URL, wait_until="networkidle", timeout=60_000)
    if "/login" in page.url:
        _login(page)
    with page.expect_navigation(wait_until="networkidle"):
        page.locator('form[action="/brief/send"] button').click()
    page.wait_for_selector(".brief-preview", timeout=30_000)
    page.wait_for_timeout(600)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(300)
    bounds = page.evaluate(
        """
        (pad) => {
            const header = document.querySelector('.app-header');
            const preview = document.querySelector('.brief-preview');
            const triage = document.querySelector('.triage');
            if (!header || !preview) return null;
            const top = Math.max(0, header.getBoundingClientRect().top + window.scrollY - pad);
            const bottomEl = triage || preview;
            const bottom = bottomEl.getBoundingClientRect().bottom + window.scrollY;
            const shell = document.querySelector('.app-shell');
            const left = shell ? shell.getBoundingClientRect().left : 0;
            const width = shell ? shell.getBoundingClientRect().width : window.innerWidth;
            return {
                x: Math.max(0, left - pad),
                y: top,
                width: Math.min(window.innerWidth, width + pad * 2),
                height: Math.max(200, bottom - top + pad),
            };
        }
        """,
        12,
    )
    if not bounds:
        raise RuntimeError("Brief preview region not found")
    page.screenshot(path=str(ASSETS / "brief.png"), clip=bounds)


def _capture_demo_gif(browser) -> None:
    """Splash -> board -> scroll -> filter owner -> archived -> brief preview."""
    context = browser.new_context(viewport=VIEWPORT, device_scale_factor=1)
    gif_page = context.new_page()

    frames: list[Image.Image] = []

    def snap(delay_ms: int = 500) -> None:
        gif_page.wait_for_timeout(delay_ms)
        raw = gif_page.screenshot(type="png")
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        w, h = img.size
        img = img.resize((max(1, w * 3 // 4), max(1, h * 3 // 4)), Image.Resampling.LANCZOS)
        frames.append(img.convert("P", palette=Image.ADAPTIVE, colors=64))

    try:
        # 1. Splash
        gif_page.goto(f"{URL}/login", wait_until="networkidle", timeout=60_000)
        gif_page.wait_for_selector(".splash-brand", timeout=30_000)
        snap(700)

        # 2. Open the board
        gif_page.locator('button.primary:has-text("Open the board")').click()
        gif_page.wait_for_selector(".triage", timeout=30_000)
        gif_page.wait_for_selector(".actions-table tbody tr", timeout=30_000)
        snap(800)

        # 3. Scroll down the action list
        gif_page.evaluate("window.scrollTo(0, Math.min(420, document.body.scrollHeight))")
        snap(700)

        # 4. Filter by an owner (first named option)
        owner = gif_page.locator("#owner")
        options = owner.locator("option").all()
        pick = None
        for opt in options:
            val = opt.get_attribute("value") or ""
            if val:
                pick = val
                break
        if pick:
            owner.select_option(pick)
            gif_page.locator('form.toolbar-filters button[type="submit"]').click()
            gif_page.wait_for_load_state("networkidle")
            gif_page.wait_for_selector(".actions-table", timeout=15_000)
            snap(800)

        # 5. Clear filter, open Archived
        gif_page.goto(f"{URL}/?tab=archived", wait_until="networkidle", timeout=60_000)
        gif_page.wait_for_selector(".tab.is-active", timeout=15_000)
        snap(800)

        # 6. Back to open + brief preview
        gif_page.goto(URL, wait_until="networkidle", timeout=60_000)
        gif_page.wait_for_selector(".triage", timeout=15_000)
        with gif_page.expect_navigation(wait_until="networkidle"):
            gif_page.locator('form[action="/brief/send"] button').click()
        gif_page.wait_for_selector(".brief-preview", timeout=30_000)
        gif_page.evaluate("window.scrollTo(0, 0)")
        snap(900)
    finally:
        context.close()

    if len(frames) < 3:
        raise RuntimeError("Not enough frames for demo.gif")

    out = ASSETS / "demo.gif"
    frames[0].save(
        out,
        save_all=True,
        append_images=frames[1:],
        duration=850,
        loop=0,
        optimize=True,
    )


def capture() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport=VIEWPORT, device_scale_factor=2)
        _capture_splash(page)
        _capture_hero(page)
        _capture_brief(page)
        page.close()
        _capture_demo_gif(browser)
        browser.close()

    for name in ("splash.png", "hero.png", "brief.png", "demo.gif"):
        path = ASSETS / name
        if not path.exists():
            raise RuntimeError(f"Missing capture: {path}")
        print(f"wrote {path} ({path.stat().st_size:,} bytes)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Capture Ops Brief README assets.")
    parser.add_argument(
        "--start",
        action="store_true",
        help="Start npm start on port 3050 before capturing.",
    )
    args = parser.parse_args()

    node_proc = None
    if args.start:
        env = os.environ.copy()
        # Ensure local demo gate works even if .env is missing placeholders.
        env.setdefault("ALLOW_INSECURE_DEMO", "1")
        env.setdefault("SESSION_SECRET", "change-me-to-a-long-random-string")
        env.setdefault("PORT", "3050")
        env.setdefault("TZ", "Europe/London")
        env.setdefault("DATABASE_PATH", str(ROOT / "data" / "ops-brief.sqlite"))
        node_proc = subprocess.Popen(
            ["npm", "start"],
            cwd=ROOT,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            env=env,
            shell=(os.name == "nt"),
            text=True,
        )
        try:
            _wait_for_server()
        except RuntimeError:
            out = ""
            if node_proc.stdout is not None:
                try:
                    out = node_proc.stdout.read() or ""
                except Exception:
                    pass
            raise RuntimeError(
                f"Ops Brief did not respond at {URL}. Server output:\n{out[:2000]}"
            ) from None
    else:
        _wait_for_server(timeout=10)

    try:
        capture()
    finally:
        if node_proc is not None:
            node_proc.terminate()
            try:
                node_proc.wait(timeout=15)
            except subprocess.TimeoutExpired:
                node_proc.kill()


if __name__ == "__main__":
    main()
