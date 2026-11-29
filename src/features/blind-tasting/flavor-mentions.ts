import { FLAVORS, type Flavor } from "./model";

const aliases: Record<string, string[]> = {
  citrus: ["시트러스"],
  berries: ["베리"],
  "stone-fruit": ["핵과"],
  "pome-fruit": ["인과"],
  "dried-fruit": ["말린 과일", "말린과일"],
  "stewed-fruit": ["졸인 과일", "졸인과일"],
  smoke: ["스모키"],
  waxy: ["왁시"],
  salty: ["소금", "소금기"],
  spicy: ["spicy", "향신료"],
};
export function flavorNames(flavor: Flavor) {
  return [flavor.label, flavor.id, ...(aliases[flavor.id] ?? [])];
}
export function searchFlavors(query: string, limit = 6) {
  const normalized = query.toLowerCase().replace(/\s/g, "");
  return FLAVORS.filter((flavor) =>
    flavorNames(flavor).some((name) =>
      name.toLowerCase().replace(/\s/g, "").includes(normalized),
    ),
  ).slice(0, limit);
}
export function mentionAtCursor(text: string, position: number) {
  const match = /(?:^|[\s(（])@([^@\n]*)$/u.exec(text);
  if (!match || match[1].length > 24) return null;
  return {
    query: match[1],
    from: position - match[1].length - 1,
    to: position,
  };
}
const names = FLAVORS.flatMap((flavor) =>
  flavorNames(flavor).map((name) => ({ name, flavor })),
).sort((a, b) => b.name.length - a.name.length);
// Only complete known tokens are converted; email addresses and unknown names remain literal.
export function replaceFlavorMentions(
  text: string,
  render: (flavor: Flavor) => string,
) {
  const escaped = names.map(({ name }) =>
    name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const pattern = new RegExp(
    `(^|[\\s(（])@(${escaped.join("|")})(?=$|[\\s.,!?;:()，。！？、）])`,
    "giu",
  );
  return text.replace(pattern, (_whole, prefix: string, name: string) => {
    const found = names.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    )!;
    return prefix + render(found.flavor);
  });
}
