"""Run with Python Playwright, Pillow, Chromium and a local Vite dev server."""
import base64
import os
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

output = Path(sys.argv[1])
output.mkdir(parents=True, exist_ok=True)
url = os.environ.get("TEST_URL", "http://127.0.0.1:4300")
errors = []


def capture(page, name, position, expected=None):
    # Sample at the end of the render frame before WebGL discards the buffer.
    data, diagnostics = page.evaluate("""async position => {
      window.shot = position;
      for(let i=0;i<2;i++) await new Promise(requestAnimationFrame);
      const canvas = document.querySelector('.world canvas');
      return [canvas.toDataURL('image/jpeg', .95), window.__AEVION_QUALITY__];
    }""", position)
    assert not errors, errors
    path = output / (name + ".jpg")
    path.write_bytes(base64.b64decode(data.split(",")[1]))
    with Image.open(path) as image:
        assert not expected or image.size == expected, (name, image.size, expected)
        assert max(ImageStat.Stat(image).stddev) > 3, "Blank " + name
    print(name, diagnostics["buffer"], diagnostics["scene"], flush=True)


def load(browser, **kwargs):
    page = browser.new_page(**kwargs)
    page.set_default_timeout(240000)
    page.on("pageerror", lambda e: errors.append(str(e)[:500]))
    page.on("console", lambda m: errors.append(m.text[:700]) if m.type == "error" else None)
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_selector(".journey.ready")
    # Scrub the real renderer without replaying long interaction gates.
    page.evaluate("""async () => {
      const src = performance.getEntriesByType('resource').find(e=>e.name.includes('/src/path.ts'));
      const { travel } = await import(src.name);
      window.track = travel;
      Object.defineProperties(travel, {
        requested: {get:()=>5, set:()=>{}},
        position: {get:()=>Math.min(window.shot || 0, travel.limit), set:()=>{}}
      });
    }""")
    page.wait_for_function("track.limit === 5")
    return page


with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path=shutil.which("chromium"),
        args=["--enable-unsafe-swiftshader"] if os.environ.get("SOFTWARE_GL") else [])
    page = load(browser, viewport={"width": 800, "height": 450}, device_scale_factor=.6)
    for point in [0, .59, 1, 1.49, 1.66, 1.84, 2.04, 2.5, 2.6, 2.76, 3, 3.34, 3.49, 3.66, 3.95, 4.22, 4.79, 5]:
        capture(page, f"{point:.3f}", point)
    page.close()
    phone = load(browser, viewport={"width":390,"height":844},
                 device_scale_factor=2, is_mobile=True, has_touch=True)
    capture(phone, "mobile", 1, (780,1688))
    phone.close()
    page = load(browser, viewport={"width":800,"height":450})
    for name, width, height in [("hd",1920,1080),("high",2560,1440),("ultra",3840,2160)]:
        page.locator("select").select_option(name)
        page.set_viewport_size({"width":width,"height":height})
        page.wait_for_function("w=>document.querySelector('.world canvas').width===w",arg=width)
        capture(page, name, 5, (width,height))
        assert page.evaluate("localStorage.getItem('aevion.graphics')") == name
    browser.close()
