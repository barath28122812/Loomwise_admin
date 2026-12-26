// Keeps uploaded files in IndexedDB. localStorage is too small for files of several MB.
export function createFileStore(dbName, storeName, idPrefix) {
  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
    });
  }

  async function run(mode, action) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const request = action(tx.objectStore(storeName));
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = () => reject(tx.error || new Error('File storage failed'));
        // A full disk aborts the transaction without an error event.
        tx.onabort = () => reject(tx.error || new Error('File storage is full'));
      });
    } finally {
      db.close();
    }
  }

  return {
    async put(file, name = file.name) {
      const id = `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const meta = { name, type: file.type || '', size: file.size || 0 };
      await run('readwrite', (store) => store.put({ ...meta, blob: file, savedAt: new Date().toISOString() }, id));
      return { id, ...meta };
    },
    async get(id) {
      if (!id) return null;
      return (await run('readonly', (store) => store.get(id))) || null;
    },
    async remove(id) {
      if (id) await run('readwrite', (store) => store.delete(id));
    },
  };
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'download';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
