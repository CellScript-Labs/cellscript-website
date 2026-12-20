import sharp from "sharp";
import { createHash } from "node:crypto";

// A tab's background can differ from the OS color scheme. Keep the dark
// glyph on a light inset, with transparent corners outside the original mark.
const inset = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 96 96">' +
  '<rect x="10" y="13" width="76" height="70" rx="19" fill="white"/></svg>',
);
const icon = sharp(inset)
  .composite([{ input: "public/cellscript-logo-light.png" }])
  .png().toBuffer();

export const favicon = icon.then(image => sharp(image).resize(64, 64).png({ compressionLevel: 9 }).toBuffer());
export async function faviconUrl() {
  const hash = createHash("sha256").update(await favicon).digest("hex").slice(0, 12);
  return `${import.meta.env.BASE_URL}favicon.png?v=${hash}`;
}
