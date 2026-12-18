import { Fragment, useRef, useState } from "react";
import BodyEditor from "./BodyEditor";
import { paragraphs } from "../../lib/write/text";
import { serialize } from "../../lib/write/inline";
import s from "../../write.module.css";

export function pictures(row) {
  return row.images || (row.image ? [row.image] : []);
}

function partition(row) {
  const blocks = paragraphs(row.body);
  let start = 0;
  const parts = pictures(row).map(image => {
    const end = Math.min(blocks.length, image.position || 0);
    const text = blocks.slice(start, end).join("\n\n");
    start = end;
    return { text, image };
  });
  return [...parts, { text: blocks.slice(start).join("\n\n") }];
}

function splitAt(root, range) {
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);
  const after = document.createRange();
  after.selectNodeContents(root);
  after.setStart(range.startContainer, range.startOffset);
  return [serialize(before.cloneContents()), serialize(after.cloneContents())];
}

export default function Story({ row, insert, replace, onChange }) {
  const [parts, setParts] = useState(() => partition(row));
  const [version, reset] = useState(0);
  const cursor = useRef(null);
  function commit(next, structural = false) {
    let count = 0;
    const images = [];
    for (const part of next) {
      count += paragraphs(part.text).length;
      if (part.image) images.push({ ...part.image, position: count });
    }
    const body = next.map(p => p.text).filter(t => t.trim()).join("\n\n");
    if (structural) {
      cursor.current = null;
      reset(v => v + 1);
    }
    setParts(next);
    onChange({ body, image: images[0] || null, images,
      ...(body !== row.body ? { posts: null, photoAt: 0 } : {}) });
  }

  insert.current = (files, point, replacement) => {
    if (replacement !== null) {
      const next = parts.slice();
      const { text, image } = next[replacement];
      next[replacement] = { text, image: { ...files[0], caption: image.caption } };
      return commit(next);
    }
    let target = cursor.current;
    if (point) {
      const pos = document.caretPositionFromPoint?.(...point);
      const range = pos ? document.createRange() : document.caretRangeFromPoint?.(...point);
      if (pos) range.setStart(pos.offsetNode, pos.offset);
      const el = range?.startContainer;
      const root = (el?.nodeType === 1 ? el : el?.parentElement)?.closest("[data-part]");
      if (root) target = { root, range, index: Number(root.dataset.part) };
    }
    const i = target?.index ?? parts.length - 1;
    const [left, right] = target ? splitAt(target.root, target.range) : [parts[i].text, ""];
    const next = parts.slice();
    next.splice(i, 1, ...files.map((image, n) => ({ text: n ? "" : left, image })),
      { ...parts[i], text: right });
    commit(next, true);
    requestAnimationFrame(() => document.querySelector('[data-part="' + (i + files.length) + '"]')?.focus());
  };

  return parts.map(({ text, image }, i) => {
    const patch = changes => commit(parts.map((p, j) => j === i ? { ...p, ...changes } : p));
    return (
      <Fragment key={version + "-" + i}>
        <BodyEditor value={text} index={i} last={i === parts.length - 1}
          remember={(root, range) => { cursor.current = { root, range, index: i }; }}
          onChange={text => patch({ text })} />
        {image && (
          <div className={s.photo}>
            <img src={image.src} alt={image.alt} />
            <input aria-label="Caption" placeholder="Caption" value={image.caption || ""}
              onChange={e => patch({ image: { ...image, caption: e.target.value } })} />
            <input aria-label="Alt text" placeholder="Alt text" value={image.alt || ""}
              onChange={e => patch({ image: { ...image, alt: e.target.value } })} />
            <button onClick={() => replace(i)}>Replace photo</button>
            <button onClick={() => {
              const next = parts.slice();
              next.splice(i, 2, { ...parts[i + 1],
                text: [text, parts[i + 1].text].filter(Boolean).join("\n\n") });
              commit(next, true);
            }}>Remove photo</button>
          </div>
        )}
      </Fragment>
    );
  });
}
