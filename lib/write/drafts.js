let db;
export function openDrafts(testing) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      testing ? "danny-write-test" : "danny-write",
      1
    );
    request.onupgradeneeded = () =>
      request.result.createObjectStore("drafts", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      const read = db.transaction("drafts").objectStore("drafts").getAll();
      read.onsuccess = () =>
        resolve(read.result.sort((a, b) => b.time - a.time));
      read.onerror = () => reject(read.error);
    };
  });
}

export function save(draft) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drafts", "readwrite");
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
    tx.objectStore("drafts").put(draft);
  });
}

export function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 3145728
    )
      return reject(
        Error(
          "Choose a JPEG, PNG or WebP up to 3 MB. Larger originals won’t be compressed."
        )
      );
    const reader = new FileReader();
    const img = new Image();
    img.onload = () =>
      resolve({
        src: img.src,
        width: img.naturalWidth,
        height: img.naturalHeight,
        position: 0,
        alt: "",
        caption: "",
      });
    img.onerror = reader.onerror = () =>
      reject(Error("Couldn’t open this photo."));
    reader.onload = () => {
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function replaceLocal(id, replacements) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drafts", "readwrite");
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore("drafts");
    store.delete(id);
    for (const row of replacements) store.put(row);
  });
}
