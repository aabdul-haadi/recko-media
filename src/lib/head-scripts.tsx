/**
 * `<head>` only accepts metadata-content elements (script, noscript, meta, link, style, title) —
 * a wrapping <div> would make the browser's parser auto-close <head> and relocate it into <body>.
 * Pull the individual <script>/<noscript> tags out of an admin-pasted snippet (GTM/GA/Pixel-style)
 * so each can be rendered as its own valid head element instead.
 */
const TAG_PATTERN = /<(script|noscript)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi;
const ATTR_PATTERN = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*"([^"]*)"|\s*=\s*'([^']*)')?/g;

export type HeadFragment = { tag: "script" | "noscript"; attrs: Record<string, string>; content: string };

export function parseHeadFragments(html: string): HeadFragment[] {
  const fragments: HeadFragment[] = [];
  for (const match of html.matchAll(TAG_PATTERN)) {
    const [, tagName, attrSource, content] = match;
    const attrs: Record<string, string> = {};
    for (const attrMatch of (attrSource ?? "").matchAll(ATTR_PATTERN)) {
      const [, name, dq, sq] = attrMatch;
      if (!name) continue;
      attrs[name] = dq ?? sq ?? "";
    }
    fragments.push({ tag: tagName!.toLowerCase() as "script" | "noscript", attrs, content: content ?? "" });
  }
  return fragments;
}

export function HeadFragments({ html }: { html: string }) {
  if (!html) return null;
  return (
    <>
      {parseHeadFragments(html).map((fragment, index) =>
        fragment.tag === "script" ? (
          <script key={index} {...fragment.attrs} dangerouslySetInnerHTML={{ __html: fragment.content }} />
        ) : (
          <noscript key={index} dangerouslySetInnerHTML={{ __html: fragment.content }} />
        ),
      )}
    </>
  );
}
