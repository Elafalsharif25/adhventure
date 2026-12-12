"""
ADHVENTURE Sprint 1 acceptance tests.

Each test follows a user story from the parent's or the child's point of view
and runs in a real browser (Playwright + Chromium).

Run:  npm start            (in one terminal)
      python3 tests/acceptance/acceptance_test.py
"""
import random
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = "http://localhost:3000"
SHOTS = Path(__file__).parent / "screenshots"
SHOTS.mkdir(exist_ok=True)
results = []


def check(test_id, story, fn, page):
    try:
        fn(page)
        results.append((test_id, story, "PASS", ""))
    except Exception as e:  # noqa: BLE001
        results.append((test_id, story, "FAIL", str(e).splitlines()[0]))


def add_child(page, name, age):
    page.goto(BASE + "/")
    page.fill("#name", name)
    page.fill("#age", str(age))
    page.click("#add-btn")


def at01_add_valid_child(page):
    add_child(page, "Sara", 8)
    expect(page.locator("#form-notice")).to_have_text("Sara's profile was added.")
    expect(page.locator(".child-list li strong", has_text="Sara")).to_be_visible()
    page.screenshot(path=SHOTS / "01_children.png", full_page=True)


def at02_reject_invalid_age(page):
    before = page.locator(".child-list li").count()
    add_child(page, "Omar", 15)
    expect(page.locator("#error-age")).to_contain_text("6 to 12")
    assert page.locator(".child-list li").count() == before, "invalid child was added"
    page.fill("#name", "Omar1")
    page.fill("#age", "abc")
    page.click("#add-btn")
    expect(page.locator("#error-name")).to_contain_text("letters")
    expect(page.locator("#error-age")).to_contain_text("whole number")
    page.screenshot(path=SHOTS / "02_invalid_input.png", full_page=True)


def play_trials(page, count, early_on=(), skip_on=()):
    """Plays `count` stars like a child: presses space shortly after each star."""
    for i in range(count):
        if i in early_on:
            page.wait_for_timeout(150)
            page.keyboard.press("Space")  # too early: no star yet
            continue
        page.wait_for_selector(".target", timeout=5000)
        if i in skip_on:
            page.wait_for_selector(".target", state="detached", timeout=5000)  # let it fly away
            continue
        page.wait_for_timeout(random.randint(200, 380))
        page.keyboard.press("Space")
        page.wait_for_selector(".target", state="detached", timeout=3000)


def at03_play_full_session(page):
    page.goto(BASE + "/")
    page.locator(".child-list li", has_text="Sara").get_by_role("link", name="Play").click()
    expect(page.locator("#child-name")).to_have_text("Sara")
    page.screenshot(path=SHOTS / "03_game_intro.png", full_page=True)

    page.click("#btn-practice")                      # practice round (3 stars)
    expect(page.locator("#hud-mode")).to_have_text("Practice")
    page.wait_for_selector(".target", timeout=5000)
    page.screenshot(path=SHOTS / "04_gameplay.png", full_page=True)
    page.wait_for_timeout(300)
    page.keyboard.press("Space")
    play_trials(page, 2)
    expect(page.locator("#screen-ready")).to_be_visible(timeout=5000)

    page.click("#btn-start")                         # real session (20 stars)
    expect(page.locator("#hud-mode")).to_have_text("Adventure")
    play_trials(page, 20, early_on={4}, skip_on={9})
    expect(page.locator("#save-status")).to_have_text("Your results were saved. Well done!", timeout=8000)
    page.screenshot(path=SHOTS / "05_star_earned.png", full_page=True)


def at04_view_results(page):
    page.click("#btn-results")
    expect(page.locator("#title")).to_have_text("Sara's results")
    expect(page.locator(".metric")).to_have_count(6)
    expect(page.locator(".metric", has_text="Missed stars")).to_contain_text("1")
    expect(page.locator(".metric", has_text="Pressed too early")).to_contain_text("1")
    expect(page.locator(".disclaimer")).to_contain_text("not a")
    page.wait_for_timeout(800)  # let the chart finish its animation
    page.screenshot(path=SHOTS / "06_results.png", full_page=True)


def at05_server_down_while_saving(page):
    """The network fails when the result is sent: the child's result is not lost."""
    page.goto(BASE + "/")
    page.locator(".child-list li", has_text="Sara").get_by_role("link", name="Play").click()
    page.click("#btn-practice")
    play_trials(page, 3)
    page.click("#btn-start")
    page.route("**/results", lambda route: route.abort())   # simulate lost connection
    play_trials(page, 20)
    expect(page.locator("#save-status")).to_contain_text("Cannot reach the server", timeout=8000)
    expect(page.locator("#btn-retry")).to_be_visible()
    page.screenshot(path=SHOTS / "07_save_error.png", full_page=True)
    page.unroute("**/results")                               # connection is back
    page.click("#btn-retry")
    expect(page.locator("#save-status")).to_have_text("Your results were saved. Well done!", timeout=8000)


def at06_no_child_selected(page):
    page.goto(BASE + "/game.html")
    expect(page.locator("#error")).to_have_text("Please choose a child profile first.")
    expect(page.locator("#btn-practice")).to_be_disabled()


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1100, "height": 760})
    page.on("dialog", lambda d: d.accept())
    tests = [
        ("AT01", "Parent adds a child profile with a valid name and age", at01_add_valid_child),
        ("AT02", "Parent enters an invalid age or name and sees a clear error", at02_reject_invalid_age),
        ("AT03", "Child plays the practice round and a full 20-star session", at03_play_full_session),
        ("AT04", "Parent views the results, chart, and disclaimer", at04_view_results),
        ("AT05", "Result is kept and can be re-sent when the connection fails", at05_server_down_while_saving),
        ("AT06", "Game cannot start without selecting a child", at06_no_child_selected),
    ]
    for test_id, story, fn in tests:
        check(test_id, story, fn, page)
    browser.close()

for r in results:
    print(f"{r[0]}  {r[2]:4}  {r[1]}" + (f"  -> {r[3]}" if r[3] else ""))
print(f"\n{sum(r[2] == 'PASS' for r in results)} of {len(results)} acceptance tests passed")
sys.exit(0 if all(r[2] == "PASS" for r in results) else 1)
