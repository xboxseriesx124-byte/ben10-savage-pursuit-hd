"""Drive the contents of the actual signed APK with Chromium touch input."""

from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
import os, shutil, sys
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
apk = Path(sys.argv[1]) if len(sys.argv) > 1 else base / "Ben10-HD-v5.4-Experimental.apk"
bundle = ZipFile(apk)
origin = "https://appassets.androidplatform.net"
ua = "Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/132.0.0.0 Mobile Safari/537.36 PursuitAndroid/5"
policy = "default-src 'self'; script-src 'self' 'unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"
out = base / "qa" / "mobile"
out.mkdir(exist_ok=True, parents=True)
errors = []


def asset(route):
    u = route.request.url
    path = urlparse(u).path
    name = "assets" + path
    if not u.startswith(origin + "/game/") or name not in bundle.namelist():
        print("NOT LOCAL OR MISSING", u)
        errors.append(u)
        route.abort()
        return
    headers = {"X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"}
    if path.endswith(".html"):
        headers["Content-Security-Policy"] = policy
    ext = path.rsplit(".", 1)[-1]
    mime = {
        "js": "application/javascript",
        "woff2": "font/woff2",
        "json": "application/json",
        "css": "text/css",
        "png": "image/png",
        "jpg": "image/jpeg",
        "wav": "audio/wav",
        "html": "text/html",
    }[ext]
    route.fulfill(body=bundle.read(name), content_type=mime, headers=headers)


def load(width=832, height=384, dpr=2):
    global browser, page, ev, wait, ms, cdp
    p = sync_playwright().start()
    browser = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"),
        args=["--autoplay-policy=no-user-gesture-required", "--disable-webgl"],
    )
    page = browser.new_page(
        viewport={"width": width, "height": height},
        user_agent=ua,
        device_scale_factor=dpr,
        is_mobile=True,
        has_touch=True,
    )
    cdp = page.context.new_cdp_session(page)
    page.on(
        "pageerror",
        lambda err: (print("ERROR", str(err), err.stack), errors.append(str(err))),
    )
    page.on(
        "console",
        lambda m: (
            print(m.type, m.text[:300]) if m.type in ("error", "warning") else None
        ),
    )
    page.route("**/*", asset)
    ev = page.evaluate
    wait = lambda expr: page.wait_for_function(expr, timeout=30000)
    ms = page.wait_for_timeout
    page.goto(origin + "/game/index.html")
    wait('document.querySelector("#main").offsetWidth>0')
    ev(
        "window.G=TProject.Global; window.g=Phaser.GAMES[0];window.A=()=>G.player.action;true;"
    )
    print(
        "boot",
        ev(
            '[TouchPad.enabled,TouchPad.native,innerWidth,innerHeight,devicePixelRatio,g.device.desktop,g.cache.isSoundDecoded("sfx")]'
        ),
    )


def snap(name):
    page.screenshot(path=out / (name + ".jpg"), quality=94)


def btn(name):
    return page.locator('[data-pad="' + name + '"]')


def center(el):
    r = el.bounding_box()
    return [r["x"] + r["width"] / 2, r["y"] + r["height"] / 2]


def touch(kind, *points):
    cdp.send(
        "Input.dispatchTouchEvent",
        dict(
            type="touch" + kind,
            touchPoints=[dict(x=x, y=y, id=i + 1) for i, (x, y) in enumerate(points)],
        ),
    )


def card(x, y):
    r = page.locator("#frontier").bounding_box()
    page.touchscreen.tap(
        round(r["x"] + x * r["width"] / 768), round(r["y"] + y * r["height"] / 432)
    )


def tap(selector):
    page.locator(selector).tap()


def status():
    return ev(
        "[G.level,ClassicForms.id,A().x,A().y,A().shooting,A().onground,ClassicForms.dodgeReady,ClassicForms.target,ClassicForms.projectileCount,Frontier.mode]"
    )


if __name__ == "__main__":
    load()
    try:
        ms(330)
        snap("home")
        tap("#main [data-go=options]")
        ms(200)
        snap("options")
        tap("#content [data-go=padSize]")
        assert ev('document.querySelector("#pad").dataset.size==="large"')
        tap("#content [data-go=padSize]")
        tap("#content [data-go=padSize]")
        assert ev("Remaster.finishers")
        tap("#content [data-go=finishers]")
        assert not ev("Remaster.finishers")
        tap("#content [data-go=finishers]")
        assert ev("Remaster.finishers")
        tap("#content [data-go=autoFire]")
        assert ev("Remaster.autoFire")
        assert ev("Remaster.backAndroid()")
        tap("#main [data-go=help]")
        ms(200)
        snap("help")
        tap("#close")
        tap("#main [data-go=start]")
        wait(
            'Remaster.playable && A().onground && !document.querySelector("#pad").hidden'
        )
        ms(300)
        snap("start")
        print("start", status())
        right, left, attack, jump, dodge, watch = [
            center(btn(x))
            for x in ["right", "left", "attack", "jump", "dodge", "watch"]
        ]
        print(right, left, attack, jump, dodge, watch)
        touch("Start", right)
        touch("Start", right, attack)
        wait("A().x>151 && A().shooting")
        touch("Move", right, [attack[0], attack[1] - 55])
        wait("A().jumping && A().shooting")
        print("jump during attack", status())
        snap("swipe")
        touch("Move", left, attack)
        wait("A().dx<0")
        touch("End")
        wait("A().onground && !A().shooting")
        btn("dodge").tap()
        wait("ClassicForms.dodgeReady<.9")
        print("dodge", status())
        snap("dodge")
        btn("watch").tap()
        tap('[data-live=list]')
        wait('Frontier.mode==="choose"')
        ms(200)
        snap("roster")
        card(94, 130)
        wait("ClassicForms.id===4 && Remaster.playable")
        wait("A().onground")
        touch("Start", right)
        # Advance until a real target and a live shot coincide. Allies may
        # have already eliminated the old stationary test's first target.
        wait("ClassicForms.target && ClassicForms.projectileCount>0")
        touch("End")
        print("ranged", status())
        snap("auto")
        ev("Remaster.backAndroid()")
        wait('g.paused && document.querySelector("#pad").hidden')
        ms(200)
        snap("pause")
        assert ev("Remaster.backAndroid()")
        wait("!g.paused")
        print("resume", status())
        tap("#view [data-go=pause]")
        tap("#content [data-go=home]")
        tap("#main [data-go=frontier]")
        wait('Frontier.mode==="map"')
        ms(250)
        snap("map")
        card(125, 215)
        wait('Frontier.mode==="play" && !document.querySelector("#pad").hidden')
        touch("Start", right)
        touch("Start", right, jump)
        ms(250)
        snap("mutant")
        touch("End")
        btn("dodge").tap()
        wait("Frontier.dodgeReady<.95")
        btn("watch").tap()
        tap('[data-live=list]')
        wait('Frontier.mode==="choose"')
        ms(166)
        card(334, 125)
        wait('Frontier.mode==="play"')
        ev("Remaster.backAndroid()")
        wait('Frontier.mode==="pause"')
        ev("Remaster.backAndroid()")
        wait('Frontier.mode==="play"')
        assert not errors, errors[:2]
        print("MOBILE TOUCH PASS")
    except Exception:
        snap("failure")
        raise
    finally:
        browser.close()
