import { favicon } from "../lib/favicon";

// Browsers that request /favicon.ico directly get the same PNG in an ICO container.
export async function GET() {
  const png = await favicon;
  const bytes = new Uint8Array(22 + png.length);
  bytes.set([0, 0, 1, 0, 1, 0, 64, 64, 0, 0, 1, 0, 32, 0]);
  const view = new DataView(bytes.buffer);
  view.setUint32(14, png.length, true);
  view.setUint32(18, 22, true);
  bytes.set(png, 22);
  return new Response(bytes, { headers: { "Content-Type": "image/x-icon" } });
}
