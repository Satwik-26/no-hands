// Optional sign-in with Google, and progress that follows the person between devices.
// The device always has its own full copy, so the app works the same signed out, offline, or if Firebase is down.
import { ACCOUNTS as A } from './config.js';
import { fresh, merge, valid } from './core.js';

const ME = 'nohands-user', TRIP = 'nohands-login', DELAY = 2500;
const box = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* private mode */ } } };
// ME is set after the first good sync, so a missing copy later means the account was deleted, not that it's new.
export const me = () => box.get(ME);
export const on = !!A && !window.claude;
export let note = ''; // what the account window says about syncing
let app, F, auth, db, user = null, busy = null, again = false, timer;
const say = n => { note = n; app.changed(); };
const canon = x => Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canon(x[k])])) : x;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const mine = st => ({ v: 1, skills: st.skills, days: st.days, wiped: st.wiped || 0 }); // all that ever leaves the device
const place = () => F.doc(db, 'users', user.uid);

// app: { get, set, reset, changed, tell }
export async function init(hooks) {
  app = hooks;
  if (!on) return;
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (user && (document.visibilityState === 'visible' || timer)) sync(); });
  const back = comeBack();
  if (back || me()) await open().then(() => {
    if (back) return arrive(back);
    if (!user && me()) { box.set(ME, null); app.changed(); app.tell('You’ve been signed out here, or the account was deleted. What’s on this device is still here.'); } // being offline doesn't end a session, so this is Google's answer
  }).catch(e => { console.warn(e); say('Sign-in didn’t load. Your progress is safe on this device.'); if (back) app.tell(note); });
}

let opening;
const open = () => opening ||= (async () => {
  F = await import('./vendor/firebase.js');
  const fb = F.initializeApp(A);
  auth = F.initializeAuth(fb, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] }); db = F.getFirestore(fb);
  if (A.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
  await new Promise(ready => F.onAuthStateChanged(auth, u => {
    const had = user; user = u; ready();
    if (had && !u) return location.reload(); // signed out in another tab
    if (u && !had && me()?.uid === u.uid) sync();
    app.changed();
  }));
})().catch(e => { opening = null; throw e; });

/* ---------- going to Google and back ---------- */
export async function signIn(act = 'in') {
  const raw = crypto.randomUUID() + crypto.randomUUID(), state = crypto.randomUUID();
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)))].map(b => b.toString(16).padStart(2, '0')).join('');
  box.set(TRIP, { raw, state, act, at: Date.now() });
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: A.clientId, redirect_uri: location.origin + '/', response_type: 'id_token', scope: 'openid email', nonce: hash, state, prompt: 'select_account' }));
}
function comeBack() {
  const q = new URLSearchParams(location.hash.slice(1)), trip = box.get(TRIP);
  if (!q.has('state')) return null;
  history.replaceState(null, '', location.pathname); box.set(TRIP, null);
  if (!trip || q.get('state') !== trip.state || Date.now() - trip.at > 9e5) return null; // not a sign-in this device started
  return q.get('id_token') ? { ...trip, token: q.get('id_token') } : null; // no token: they pressed cancel
}
async function arrive({ token, raw, act }) {
  const before = me(), cred = new F.OAuthProvider('google.com').credential({ idToken: token, rawNonce: raw });
  user = null; const u = (await F.signInWithCredential(auth, cred)).user;
  user = u;
  if (act === 'delete') {
    if (u.uid === before?.uid) return erase();
    app.tell('That’s a different Google account, so nothing was deleted.');
  }
  if (before && before.uid !== u.uid) app.reset(); // someone else's progress never mixes into this account
  await sync(); app.tell(note);
}

/* ---------- keeping both copies the same ---------- */
export function later() { if (!user) return; clearTimeout(timer); timer = setTimeout(sync, DELAY); }
export function sync() {
  if (!user) return Promise.resolve(false);
  clearTimeout(timer); timer = 0;
  if (busy) { again = true; return busy; }
  return busy = run().finally(() => { busy = null; if (again) { again = false; sync(); } });
}
async function run() {
  const uid = user.uid, known = me()?.uid === uid;
  try {
    const got = await F.runTransaction(db, async t => {
      const snap = await t.get(place());
      if (!snap.exists() && known) return 'gone';
      const there = snap.exists() ? snap.data() : null;
      if (there && !valid(there)) throw new Error('unknown format');
      const all = mine(merge(app.get(), there || fresh()));
      if (!there || !same(all, there)) t.set(place(), all);
      return all;
    });
    if (user?.uid !== uid) return false;
    if (got === 'gone') { await leave(); app.tell('This account was deleted on another device. What’s on this device is still here.'); return false; }
    box.set(ME, { uid, email: user.email });
    app.set(merge(app.get(), got)); // again, in case they answered something meanwhile
    say('Up to date on all your devices.'); return true;
  } catch (e) {
    console.warn('Not synced yet.', e);
    say(navigator.onLine === false || /unavailable|network|fetch/i.test(e.code + e.message) ? 'You’re offline. It will sync when you’re back.' : 'It couldn’t sync just now. Your progress is safe on this device.');
    return false;
  }
}

/* ---------- leaving ---------- */
async function leave() { box.set(ME, null); user = null; clearTimeout(timer); await F.signOut(auth); app.changed(); }
export async function signOut() {
  await open().catch(() => {});
  if (user && !await sync()) return false; // never drop rides that only exist here
  if (user) await leave(); else box.set(ME, null);
  app.reset(); return true;
}
// Deletes the online copy, then the sign-in itself. Google wants a recent sign-in first.
export async function erase() {
  await open();
  if (!user || Date.now() - new Date(user.metadata.lastSignInTime) > 24e4) return signIn('delete');
  const u = user;
  try {
    if (busy) await busy;
    clearTimeout(timer); await F.deleteDoc(place());
    user = null; await F.deleteUser(u); // user goes first, so this doesn't look like a sign-out in another tab
    await leave(); app.tell('Your account is deleted. What’s on this device is still here.');
  } catch (e) { user = auth.currentUser; console.warn(e); app.tell('It didn’t finish. Check your connection and press Delete account again.'); }
}
