// "Repair app": unregister service workers and delete Cache Storage. IndexedDB (your progress) is NOT touched.
export async function repairApp(): Promise<{ workers: number; caches: number }> {
  let workers = 0;
  let cacheCount = 0;
  if ('serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) if (await r.unregister()) workers++;
  }
  if ('caches' in window) {
    const keys = await caches.keys();
    for (const k of keys) if (await caches.delete(k)) cacheCount++;
  }
  return { workers, caches: cacheCount };
}
