import sharp from "sharp";

export function getStaticPaths() {
  return ["light", "dark"].map(theme => ({ params: { theme } }));
}

// Keep the full-resolution installation icons. Generate compact navigation
// and tab icons from the same masters at build time.
export async function GET({ params }: { params: { theme: string } }) {
  const png = await sharp(`public/cellscript-logo-${params.theme}.png`)
    .resize(96, 96)
    .png({ compressionLevel: 9 })
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}
