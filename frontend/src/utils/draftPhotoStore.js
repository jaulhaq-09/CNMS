const DB_NAME = 'cnms_draft_photos_db'
const STORE_NAME = 'draft_photos'
const DB_VERSION = 1

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'))
  })
}

export async function saveDraftPhotos(draftKey, entries) {
  try {
    const payload = {}
    Object.entries(entries || {}).forEach(([cat, entry]) => {
      ;(entry?.items || []).forEach((it) => {
        if (Array.isArray(it.files) && it.files.length > 0 && it.uid) {
          payload[`${cat}:${it.uid}`] = it.files.map((f) => ({
            name: f.name || 'photo.jpg',
            type: f.type || 'image/jpeg',
            lastModified: f.lastModified || Date.now(),
            blob: f,
          }))
        }
      })
    })

    const db = await openDB()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      if (Object.keys(payload).length === 0) {
        store.delete(draftKey)
      } else {
        store.put(payload, draftKey)
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    return true
  } catch {
    return false
  }
}

export async function loadDraftPhotos(draftKey) {
  try {
    const db = await openDB()
    const raw = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(draftKey)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
    db.close()
    if (!raw || typeof raw !== 'object') return {}

    const out = {}
    Object.entries(raw).forEach(([k, list]) => {
      if (!Array.isArray(list)) return
      out[k] = list
        .filter((item) => item && item.blob)
        .map(
          (item) =>
            new File([item.blob], item.name || 'photo.jpg', {
              type: item.type || item.blob.type || 'image/jpeg',
              lastModified: item.lastModified || Date.now(),
            })
        )
    })
    return out
  } catch {
    return {}
  }
}

export async function clearDraftPhotos(draftKey) {
  try {
    const db = await openDB()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(draftKey)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // ignore
  }
}
