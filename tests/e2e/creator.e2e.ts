// The creator's journey in headless Chrome: sign up, create, edit by mouse and by touch, autosave and its conflicts.
// Run against a production server on a fresh database (see vitest.e2e.config.mts).

import puppeteer, { KnownDevices, type Browser, type ElementHandle, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE = "http://localhost:3124";
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";

let browser: Browser;
let editorUrl: string;

/** The save state the editor announces: "Saved", "Saving…", "Not saved yet", … */
const status = (p: Page) => p.$eval("[aria-live=polite]", (e) => e.textContent);
/** Waits for an edit to start saving and then to be saved. */
async function saved(p: Page) {
  await p.waitForFunction(() => document.querySelector("[aria-live=polite]")?.textContent !== "Saved", { timeout: 3000 }).catch(() => {});
  await p.waitForFunction(() => document.querySelector("[aria-live=polite]")?.textContent === "Saved", { timeout: 20_000 });
}
async function openEditor(device?: (typeof KnownDevices)[keyof typeof KnownDevices]) {
  const p = await browser.newPage();
  if (device) await p.emulate(device);
  else await p.setViewport({ width: 1280, height: 900 });
  await p.goto(editorUrl);
  await p.waitForSelector("::-p-text(Add text)", { visible: true }); // streamed content arrives hidden, then shows
  await p.waitForSelector("::-p-text(The video covers the photo)", { visible: true }); // the canvas draws once it knows its size
  return p;
}
async function reload(p: Page, url?: string) {
  await (url ? p.goto(url) : p.reload());
  await p.waitForSelector("::-p-text(The video covers the photo)", { visible: true });
}
const box = async (p: Page, text: string) => (await (await p.waitForSelector(`::-p-text(${text})`, { visible: true }))!.boundingBox())!;
const field = (p: Page, label: string) => p.waitForSelector(`::-p-xpath(//label[span[starts-with(text(), '${label}')]]/*[self::input or self::textarea])`, { visible: true }) as Promise<ElementHandle<HTMLInputElement>>;
async function retype(p: Page, label: string, value: string) {
  const input = await field(p, label);
  await input.click({ count: 3 });
  await input.type(value);
}
const centre = (b: { x: number; y: number; width: number; height: number }) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

beforeAll(async () => {
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const p = await browser.newPage();
  await p.goto(`${BASE}/signup`, { waitUntil: "networkidle0" }); // the form works once its script has loaded
  await p.type("input[name=name]", "Asha");
  await p.type("input[name=email]", `creator-${Date.now()}@example.com`);
  await p.type("input[name=password]", "correct horse battery");
  await Promise.all([p.waitForNavigation(), p.click("button")]);
  await p.goto(`${BASE}/studio/new`);
  await p.type("input[name=name]", "Our wedding");
  await p.type("input[name=youtube]", "https://youtu.be/aqz-KE-bpKQ");
  await Promise.all([p.waitForNavigation({ timeout: 30_000 }), p.click("::-p-text(Create and open the editor)")]);
  editorUrl = p.url();
  await p.close();
});
afterAll(() => browser?.close());

describe("creator journey", () => {
  it("laptop: adds text, drags it onto the photo, edits it, and keeps it all after a reload", async () => {
    const p = await openEditor();
    await p.click("::-p-text(Add text)");
    await saved(p);
    const photo = await box(p, "The video covers the photo");
    const start = centre(await box(p, "Your text"));
    await p.mouse.move(start.x, start.y);
    await p.mouse.down();
    await p.mouse.move(centre(photo).x, centre(photo).y, { steps: 8 });
    await p.mouse.up();
    await saved(p);
    expect(overlaps(await box(p, "Your text"), photo)).toBe(false); // pushed back off the photo

    await p.click("::-p-text(Your text)");
    await retype(p, "Wording", "Asha & Ravi");
    await (await p.waitForSelector("input[type=color]"))!.evaluate((input) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "#ff0000");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await saved(p);
    const placed = await box(p, "Asha & Ravi");
    await reload(p);
    const after = await box(p, "Asha & Ravi");
    expect(Math.abs(after.x - placed.x) + Math.abs(after.y - placed.y)).toBeLessThan(2);
    expect(await p.$eval("::-p-text(Asha & Ravi)", (e) => getComputedStyle(e).color)).toBe("rgb(255, 0, 0)");
    await p.close();
  });

  it("phone: drags a tap box with a finger and turns it with its handle", async () => {
    const p = await openEditor(KnownDevices["iPhone 13"]);
    await p.tap("::-p-text(Add tap box)");
    await saved(p);
    const photo = await box(p, "The video covers the photo");
    const from = centre(await box(p, "Tap"));
    await p.touchscreen.touchStart(from.x, from.y);
    await p.touchscreen.touchMove(photo.x + photo.width + 25, centre(photo).y);
    await p.touchscreen.touchEnd();
    await saved(p);
    const moved = await box(p, "Tap");
    expect(moved.x).toBeGreaterThan(photo.x + photo.width - 1); // now to the right of the photo

    const pivot = centre(moved);
    const handle = centre((await (await p.waitForSelector("button[aria-label=Turn]"))!.boundingBox())!);
    await p.touchscreen.touchStart(handle.x, handle.y);
    await p.touchscreen.touchMove(pivot.x + 60, pivot.y); // straight to the right: a quarter turn
    await p.touchscreen.touchEnd();
    await saved(p);
    await reload(p);
    expect(await p.$eval("::-p-text(Tap)", (e) => e.parentElement!.style.transform)).toBe("rotate(90deg)");
    await p.close();
  });

  it("two devices: an older edit saved later is refused, and the other device's change survives", async () => {
    const phone = await openEditor();
    const laptop = await openEditor();
    await phone.bringToFront(); // Chrome throttles background tabs: each "device" acts in front
    await phone.click("::-p-text(Asha & Ravi)");
    await retype(phone, "Wording", "from the phone");
    await saved(phone);
    await laptop.bringToFront();
    await laptop.click("::-p-text(Asha & Ravi)");
    await retype(laptop, "Wording", "from the laptop");
    await laptop.waitForSelector("::-p-text(changed on another device)", { timeout: 20_000 });
    await phone.bringToFront();
    await reload(phone);
    await phone.waitForSelector("::-p-text(from the phone)");
    expect(await phone.$("::-p-text(from the laptop)")).toBeNull();

    await laptop.bringToFront();
    await laptop.click("::-p-text(Load the other version)");
    await laptop.waitForSelector("::-p-text(Put my version back)");
    expect(await status(laptop)).toBe("Saved");
    await phone.close();
    await laptop.close();
  });

  it("offline: keeps an edit while saving fails, and saves it when the connection returns", async () => {
    const p = await openEditor();
    const net = await p.createCDPSession();
    await net.send("Network.enable");
    const offline = (on: boolean) => net.send("Network.emulateNetworkConditions", { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await p.click("::-p-text(from the phone)");
    await offline(true);
    await retype(p, "Wording", "written offline");
    await p.waitForFunction(() => document.querySelector("[aria-live=polite]")?.textContent === "Not saved yet", { timeout: 10_000 });
    await new Promise((r) => setTimeout(r, 1500));
    expect(await status(p)).toBe("Not saved yet");
    await offline(false);
    await saved(p);
    await reload(p);
    await p.waitForSelector("::-p-text(written offline)");
    await p.close();
  });

  it("hides an element (greyed in the editor) and deletes it for good", async () => {
    const p = await openEditor();
    await p.click("::-p-text(written offline)");
    await p.click("::-p-text(Hide)");
    await saved(p);
    expect(await p.$eval("::-p-text(written offline)", (e) => e.parentElement!.className)).toContain("opacity-35");
    await p.click("::-p-text(Delete)");
    await saved(p);
    await reload(p);
    await p.waitForSelector("::-p-text(Add text)");
    expect(await p.$("::-p-text(written offline)")).toBeNull();
    await p.close();
  });
  it("preview: the 3D scene follows an edit within a second", async () => {
    const p = await openEditor();
    await p.click("::-p-text(Add text)");
    await saved(p);
    await p.click("::-p-text(Preview in 3D)");
    const view = (await p.waitForSelector("canvas[aria-label='3D preview of the scene']", { visible: true }))!;
    await new Promise((r) => setTimeout(r, 1500)); // fonts and the thumbnail arrive
    const before = Buffer.from(await view.screenshot());
    await retype(p, "Wording", "A much longer line of words");
    await new Promise((r) => setTimeout(r, 1000));
    const after = Buffer.from(await view.screenshot());
    expect(after.equals(before)).toBe(false);
    await p.close();
  });

  it("publish: the code shows a not-ready page until the creator publishes, then the latest edit", async () => {
    const p = await browser.newPage(); // one tab: Chrome throttles a tab in the background
    await p.setViewport({ width: 1280, height: 900 });
    await p.goto(`${BASE}/studio`);
    const code = (await p.$eval("::-p-text(· code)", (e) => e.textContent!.match(/code (\w{10})/)![1]))!;
    const visit = () => fetch(`${BASE}/x/${code}`).then((r) => r.text());
    const before = await visit();
    expect(before).toContain("ready yet");
    expect(before).toMatch(/<meta name="robots" content="noindex/);

    await reload(p, editorUrl);
    await p.click("::-p-text(A much longer line of words)");
    await retype(p, "Wording", "Published words");
    await saved(p);
    await p.click('::-p-aria([name="Publish"][role="button"])');
    await p.waitForSelector("::-p-text(Open it)", { visible: true });
    expect(await visit()).toContain("Published words");

    await retype(p, "Wording", "Saved, then published from the list");
    await saved(p);
    await p.goto(`${BASE}/studio`, { waitUntil: "networkidle0" }); // the button works once its script has loaded
    await (await p.waitForSelector("::-p-text(Publish saved draft)", { visible: true }))!.click();
    await p.waitForFunction(() => document.body.textContent!.includes("Published · code"), { timeout: 20_000 });
    expect(await visit()).toContain("Saved, then published from the list");

    const png = await p.evaluate((url) => fetch(url).then((r) => [r.status, r.headers.get("content-type")]), `${editorUrl}/qr?format=png`);
    expect(png).toEqual([200, "image/png"]);
    await p.goto(`${editorUrl}/print`);
    await p.waitForSelector("::-p-text(should measure 40 mm across)", { visible: true });
    await p.close();
  });

  it("try in AR: the creator gets the viewer with their draft; another creator gets not found", async () => {
    const p = await browser.newPage();
    await p.goto(`${editorUrl}/try`);
    await p.waitForSelector("::-p-text(This frame holds a memory)", { visible: true });
    await p.close();

    const stranger = await browser.createBrowserContext();
    const q = await stranger.newPage();
    await q.goto(`${BASE}/signup`, { waitUntil: "networkidle0" }); // the form works once its script has loaded
    await q.type("input[name=name]", "Stranger");
    await q.type("input[name=email]", `stranger-${Date.now()}@example.com`);
    await q.type("input[name=password]", "correct horse battery");
    await Promise.all([q.waitForNavigation(), q.click("button")]);
    await q.goto(`${editorUrl}/try`);
    await q.waitForSelector("::-p-text(could not be found)", { visible: true });
    await q.goto(editorUrl);
    await q.waitForSelector("::-p-text(could not be found)", { visible: true });
    expect((await q.goto(`${editorUrl}/qr`))!.status()).toBe(404);
    await stranger.close();
  });
});
