// Store portable text in the existing body field. Never publish editor HTML.
function safeUrl(value) {
  const input = value?.trim();
  if (!input || /[\s\\\u0000-\u001f]/.test(input)) return "";
  try {
    const url = new URL(input);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
      return "";
    return url.href.replace(/\(/g, "%28").replace(/\)/g, "%29");
  } catch {
    return "";
  }
}

function runs(text, links = true) {
  const result = [];
  // Double and single asterisks toggle independently, including at shared edges.
  const tokens = text.split(/(\\[\\*[\]]|\[(?:\\.|[^\]\\])+\]\(https?:\/\/[^\s()]+\)|\*{1,3})/gi);
  let mask = 0;
  const markers = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (i % 2 && token[0] === "*") {
      mask ^= token.length;
      markers.push({ at: result.length, mask: token.length });
      result.push({ text: "", mask: 0 });
      continue;
    }
    if (links && i % 2 && token[0] === "[") {
      const split = token.lastIndexOf("](");
      const href = safeUrl(token.slice(split + 2, -1));
      if (href) {
        for (const run of runs(token.slice(1, split), false))
          result.push({ ...run, mask: run.mask | mask, href });
        continue;
      }
    }
    if (token) result.push({ text: i % 2 && token[0] === "\\" ? token.slice(1) : token, mask });
  }
  // Preserve unmatched markers in older, hand-typed drafts.
  for (const bit of [1, 2]) {
    if (!(mask & bit)) continue;
    const marker = markers.slice().reverse().find((m) => m.mask & bit);
    result[marker.at].text += "*".repeat(bit);
    for (let j = marker.at; j < result.length; j++) result[j].mask &= ~bit;
  }
  return result.filter((r) => r.text);
}

function forThread(body) {
  return body.replace(/^## /gm, "").split(/\n\n/).map((block) => {
    const parts = runs(block);
    return parts.map(({ text, href }, i) =>
      href && href !== parts[i + 1]?.href ? text + " " + href : text
    ).join("");
  }).join("\n\n");
}

function serialize(root) {
  const blocks = [];
  let text = "", mask = 0, href = "";
  function style(next, link) {
    if (href !== link) {
      text += "*".repeat(mask);
      if (href) text += "](" + href + ")";
      if (link) text += "[";
      href = link;
      mask = 0;
    }
    text += "*".repeat(mask ^ next);
    mask = next;
  }
  function finish() {
    style(0, "");
    blocks.push(text);
    text = "";
  }
  function visit(node, flags, link) {
    if (node.nodeType === 3) {
      if (!node.data) return;
      style(flags, link);
      text += node.data.replace(/\u00a0/g, " ").replace(/[\\*[\]]/g, "\\$&");
      return;
    }
    const tag = node.nodeName;
    if (tag === "BR") {
      if (node.nextSibling || node.previousSibling) text += "\n";
      return;
    }
    const block = /^(P|DIV|H2)$/.test(tag);
    if (block && text) finish();
    if (tag === "H2") text = "## ";
    if (tag === "A") link = safeUrl(node.getAttribute("href"));
    if (/^(B|STRONG)$/.test(tag)) flags |= 2;
    if (/^(I|EM)$/.test(tag)) flags |= 1;
    if (node.style?.fontWeight === "bold" || Number(node.style?.fontWeight) >= 600) flags |= 2;
    if (node.style?.fontStyle === "italic") flags |= 1;
    if (node.style?.fontWeight === "normal") flags &= ~2;
    if (node.style?.fontStyle === "normal") flags &= ~1;
    for (const child of Array.from(node.childNodes)) visit(child, flags, link);
    if (block) finish();
  }
  for (const node of Array.from(root.childNodes)) visit(node, 0, "");
  if (text) finish();
  return blocks.join("\n\n");
}

module.exports = { safeUrl, runs, forThread, serialize };
