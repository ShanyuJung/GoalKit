const { expect } = require("@playwright/test");

// Composite the computed colors on solid surfaces, including translucent status badges.
// Canvas resolves CSS color-mix() and light-dark() output in sRGB.
async function textContrast(locator) {
  return locator.evaluate(el => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const luminance = () => {
      const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, channel => {
        const s = channel / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const paint = color => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    };
    const layers = [];
    for (let node = el; node; node = node.parentElement) layers.push(getComputedStyle(node).backgroundColor);
    layers.reverse().forEach(paint);
    const bg = luminance();
    paint(getComputedStyle(el).color);
    const fg = luminance();
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  });
}

async function checkThemes(page, width, samples = {}, inspect) {
  const theme = page.getByRole("radiogroup", { name: "Theme" });
  for (const name of ["Light", "Dark", "Auto"]) {
    if (width <= 808) await page.getByRole("banner").getByRole("button", { name: "Visual style" }).click();
    await theme.getByRole("radio", { name, exact: true }).check();
    if (width <= 808) await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (inspect) await inspect();
    if (name === "Auto") continue;
    for (const [label, target] of Object.entries(samples)) {
      await expect(target).toBeVisible();
      const ratio = await textContrast(target);
      expect(ratio, `${label} / ${name} / ${width}px`).toBeGreaterThanOrEqual(4.5);
    }
  }
}

module.exports = { checkThemes };
