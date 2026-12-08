/**
 * Lưu dữ liệu mô phỏng trên trình duyệt để tải lại trang không mất thao tác.
 * Dữ liệu (~4 MB) lưu bằng IndexedDB; phiên đăng nhập lưu ở sessionStorage.
 * Mọi lỗi (chế độ ẩn danh, bị chặn lưu trữ…) đều bỏ qua: ứng dụng vẫn chạy với dữ liệu mẫu.
 */
const DB_NAME = "so-dau-bai-khuong-mai";
const STORE = "kv";
const PHIEN = "sdb-phien";

function mo(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function docKho<T>(key: string): Promise<T | null> {
  const db = await mo();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function ghiKho(key: string, value: unknown): Promise<void> {
  const db = await mo();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      if (value === null) tx.objectStore(STORE).delete(key);
      else tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function docPhien(): string | null {
  try {
    return sessionStorage.getItem(PHIEN);
  } catch {
    return null;
  }
}

export function ghiPhien(meId: string | null) {
  try {
    if (meId) sessionStorage.setItem(PHIEN, meId);
    else sessionStorage.removeItem(PHIEN);
  } catch {
    /* bỏ qua */
  }
}
