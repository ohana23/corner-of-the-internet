function paragraphs(body) {
  return body
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean);
}

function slug(title) {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}

// Count non-Latin and emoji conservatively. Never break a URL or grapheme.
function weight(text) {
  return (text.normalize().match(/https?:\/\/\S+|[\s\S]/gu) || []).reduce(
    (n, c) => {
      const k = c.codePointAt(0);
      return (
        n +
        (c.startsWith("http")
          ? 23
          : k <= 4351 ||
            (k >= 8192 && k <= 8205) ||
            (k >= 8208 && k <= 8223) ||
            (k >= 8242 && k <= 8247)
          ? 1
          : 2)
      );
    },
    0
  );
}

function thread(body) {
  const posts = [];
  let part = "";
  function add(s) {
    if (weight(part + s) > 280) {
      if (part.trim()) posts.push(part.trim());
      part = "";
    }
    part += part ? s : s.trimStart();
  }
  for (const p of paragraphs(body)) {
    if (weight(p) <= 280) add("\n\n" + p);
    else {
      if (part.trim()) posts.push(part.trim());
      part = "";
      for (const sentence of p.match(/.*?[.!?](?:\s+|$)|.+$/gs) || []) {
        if (weight(sentence) <= 280) add(sentence);
        else
          for (const word of sentence.match(/\S+|\s+/g) || []) {
            if (weight(word) <= 280) add(word);
            else
              for (const { segment } of new Intl.Segmenter().segment(word))
                add(segment);
          }
      }
    }
  }
  if (part.trim()) posts.push(part.trim());
  return posts;
}

module.exports = { paragraphs, slug, thread, weight };
