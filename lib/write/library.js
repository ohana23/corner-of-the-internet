// Use existing publication records so previously saved entries need no migration.
function isPublished(row) {
  return Boolean(row.url || row.sent.length);
}

function hasContent(row) {
  return Boolean(
    row.image || row.title.trim() || row.subtitle.trim() || row.body.trim()
  );
}

// Older entries only recorded the last save. Preserve that value on their next edit.
function creationTime(row) {
  return row.createdAt ?? row.time ?? 0;
}

function entries(rows, tab) {
  return rows
    .filter((row) =>
      tab === "published"
        ? isPublished(row)
        : !isPublished(row) && hasContent(row)
    )
    .sort(
      (a, b) => creationTime(b) - creationTime(a) || a.id.localeCompare(b.id)
    );
}

function resume(rows, fresh) {
  // The editor resumes the most recently saved draft independently of the list order.
  const draft =
    rows.find((row) => !isPublished(row) && hasContent(row)) || fresh();
  return [
    draft,
    ...rows.filter(
      (row) => row.id !== draft.id && (isPublished(row) || hasContent(row))
    ),
  ];
}

function destinations(row) {
  const labels = [];
  if (row.url) labels.push("Website");
  if (row.sent.length) {
    labels.push(
      row.sent.length < row.posts?.length
        ? "X paused · " + row.sent.length + "/" + row.posts.length
        : "X"
    );
  }
  return labels.join(" · ");
}

module.exports = { creationTime, isPublished, entries, resume, destinations };

// Keep a separate X record when an article returns to editable drafts.
function afterRemoval(row, restore, fresh) {
  const rows = [];
  if (row.sent.length)
    rows.push({ ...row, url: null, publicationId: null });
  if (restore) {
    const draft = fresh();
    rows.unshift({
      ...row,
      id: row.sent.length ? draft.id : row.id,
      createdAt: creationTime(row),
      ...(row.publishedAt && { firstPublished: null, publishedAt: null, updated: null }),
      time: draft.time,
      sent: [],
      url: null,
      publicationId: null,
    });
  }
  return rows;
}
module.exports.afterRemoval = afterRemoval;
