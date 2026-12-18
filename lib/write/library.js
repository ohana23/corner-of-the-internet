// Use existing publication records so previously saved entries need no migration.
function isPublished(row) {
  return Boolean(row.url || row.sent.length);
}

function hasContent(row) {
  return Boolean(
    row.image || row.title.trim() || row.subtitle.trim() || row.body.trim()
  );
}

function entries(rows, tab) {
  return rows.filter((row) =>
    tab === "published"
      ? isPublished(row)
      : !isPublished(row) && hasContent(row)
  );
}

function resume(rows, fresh) {
  const draft = entries(rows, "drafts")[0] || fresh();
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

module.exports = { isPublished, entries, resume, destinations };
