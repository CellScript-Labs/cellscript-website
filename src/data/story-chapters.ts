import { links } from "./site";

// Pin the public examples together so later branch changes cannot retarget the illustrations.
const examples = `${links.source}/blob/1fa187210bfbf84f3fd559cad11b5bdc9a1d02dc/examples`;
export const finance = (name: string, label: string) =>
  ({ href: `${examples}/finance/${name}/src/main.cell`, label });
export const fiber = (name: string, label: string) =>
  ({ href: `${examples}/fiber/${name}.cell`, label });

export type InlineText = string | (string | { href: string; label: string })[];
export type Pair = [en: string, zh: string];
export type Topic = [key: number | string, title: string, titleZh: string, text: InlineText, textZh: InlineText];

export interface Chapter {
  id: string;
  label: Pair;
  title: Pair;
  image: Pair;
  topics: Topic[];
}
