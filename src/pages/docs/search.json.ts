import { getDocsPages } from "../../lib/docs";

export function GET() {
  return Response.json(getDocsPages().map(({ href, sections }) => ({
    href, sections: sections.map(({ id, title, search }) => ({ id, title, search })),
  })));
}
