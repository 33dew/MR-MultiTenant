import type { Page } from "@playwright/test";

export async function pngImage(page: Page, width: number, height: number, color: string) {
  const dataUrl = await page.evaluate(
    ({ width, height, color }) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");

      if (context !== null) {
        context.fillStyle = color;
        context.fillRect(0, 0, width, height);
        context.fillStyle = "#ffffff";
        context.fillRect(width / 4, height / 4, width / 2, height / 2);
      }

      return canvas.toDataURL("image/png");
    },
    { width, height, color },
  );

  return Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
}
