import { favicon } from "../lib/favicon";

export async function GET() {
  return new Response(new Uint8Array(await favicon), { headers: { "Content-Type": "image/png" } });
}
