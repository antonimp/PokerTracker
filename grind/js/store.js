/* Saves everything on the phone, in IndexedDB. Nothing is sent anywhere. */
const NAME = 'the-grind', VER = 1;
let db = null;
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(NAME, VER);
  r.onupgradeneeded = () => { r.result.createObjectStore('hands', { keyPath: 'id' }); r.result.createObjectStore('kv'); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const wrap = (rq) => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
const done = (tx) => new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); });
export async function start() { db = await open(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
export const loadHands = () => wrap(db.transaction('hands').objectStore('hands').getAll());
export const loadState = () => wrap(db.transaction('kv').objectStore('kv').get('state'));
export async function saveHands(list) { const tx = db.transaction('hands', 'readwrite'), s = tx.objectStore('hands'); list.forEach((h) => s.put(h)); await done(tx); }
export async function clearHands() { const tx = db.transaction('hands', 'readwrite'); tx.objectStore('hands').clear(); await done(tx); }
export async function saveState(v) { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(JSON.parse(JSON.stringify(v)), 'state'); await done(tx); }
/** The stored part of a hand, without what enrich() works out each time. */
export const KEEP = ['id', 'ms', 'sb', 'bb', 'ante', 'me', 'hole', 'seats', 'acts', 'show', 'board', 'board2', 'put', 'won', 'pot', 'rake', 'splash', 'net', 'dead', 'ev', 'eq', 'aiSt', 'ok'];
export const strip = (h) => Object.fromEntries(KEEP.filter((k) => h[k] !== undefined).map((k) => [k, h[k]]));
