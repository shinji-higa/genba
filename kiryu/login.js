/* 気流の見える化（自社のサイト） — ログイン
 * Copyright (c) 2026 エクスケアダクト. All rights reserved. 社外秘。
 * 現場管理ポータルと同じアカウントで入る。入れるのは、マスターと、ポータルの「人の管理」で「気流の見える化」（users の canKiryu）が付いた人だけ。
 * 計算の部品（app.js など）は、入れると分かってから読み込む。条件と記録は、この端末の中だけに人ごとに分けて残す。
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const PROJECT = 'genba-portal-9077b', auth = getAuth(initializeApp({ apiKey: 'AIzaSyDVR4p4DO4s9h70uPlXUVlhNcMP9-YkQ5Q', authDomain: PROJECT + '.firebaseapp.com', projectId: PROJECT }));
const $ = id => document.getElementById(id), LS = window.localStorage, V = window.APP_VER.slice(-11);
let haitta = '';   // 入れた人

const msg = t => { $('lgMsg').textContent = t || ''; };
const busy = on => { $('lgBtn').disabled = on; $('lgBtn').textContent = on ? 'ログイン中…' : 'ログイン'; };
function nyuryoku(t) { document.body.className = 'mada'; $('lgIn').hidden = false; $('lgNg').hidden = true; $('lg').hidden = false; busy(false); msg(t); }
// ログインはできているが入れないとき。ポータルまで出てしまうので、勝手にログアウトはしない
function hairenai(who, t) { nyuryoku(t); $('lgIn').hidden = true; $('lgNg').hidden = false; $('lgWho').textContent = 'ログイン中：' + who; }

// 権限は ポータルの users/{自分} を読んで確かめる（読めるのは本人だけ）。電波がないときは、前に確かめた結果で入る
async function kengen(u) {
  const key = 'kiryu_me:' + u.uid;
  let r;
  try { const t = await u.getIdToken(); r = await fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/users/' + encodeURIComponent(u.uid), { headers: { Authorization: 'Bearer ' + t } }); if (r.status >= 500) throw 0; }
  catch (e) { let c = null; try { c = JSON.parse(LS.getItem(key)); } catch (x) { } if (c && c.ok) return c; throw new Error('サーバーにつながりませんでした。ネットにつながっているか確認してください。'); }
  if (!r.ok && r.status !== 404) throw new Error('権限を確かめられませんでした（' + r.status + '）。管理者に連絡してください。');
  const f = r.ok ? (await r.json()).fields || {} : {}, b = k => !!(f[k] && f[k].booleanValue === true), x = { name: (f.name && f.name.stringValue) || '', ok: b('isMaster') || b('canKiryu') };
  if (x.ok) LS.setItem(key, JSON.stringify(x)); else LS.removeItem(key);
  return x;
}
const yomu = f => new Promise((r, j) => { const s = document.createElement('script'); s.src = f + '?v=' + V; s.onload = r; s.onerror = () => j(new Error('画面の部品を読み込めませんでした。開き直してください。')); document.body.append(s); });
async function hajimeru(u, x) {
  window.KIRYU_U = 'kiryu:' + u.uid + ':';   // 端末に残す物を人ごとに分ける（app.js の store）
  $('lg').hidden = true; document.body.className = ''; $('hito').textContent = x.name; $('hitoW').hidden = false;
  for (const f of window.KIRYU_FILES) await yomu(f);
}

$('lgF').onsubmit = async e => {
  e.preventDefault();
  const id = $('lgId').value.trim(), pw = $('lgPw').value;
  if (!id || !pw) return msg('メールアドレスとパスワードを入れてください。');
  msg(''); busy(true);
  try { await signInWithEmailAndPassword(auth, id, pw); $('lgPw').value = ''; }
  catch (e) { busy(false); msg(e && e.code === 'auth/network-request-failed' ? 'サーバーにつながりませんでした。ネットにつながっているか確認してください。' : 'ログインできませんでした。メールアドレスとパスワードを確かめてください。'); }
};
$('lgOther').onclick = () => signOut(auth);
$('deru').onclick = () => { if (confirm('ログアウトしますか？\nこの端末の現場管理ポータルなども、いっしょにログアウトになります（同じアカウントのため）。')) signOut(auth); };

onAuthStateChanged(auth, async u => {
  if (!u) { if (haitta) return location.reload(); return nyuryoku(); }
  if (haitta) { if (haitta !== u.uid) location.reload(); return; }   // 人が替わったら開き直す
  haitta = u.uid;
  try {
    const x = await kengen(u);
    if (!x.ok) return hairenai(u.email || u.uid, '「気流の見える化」の権限がありません。使うときは管理者に連絡してください。');
    await hajimeru(u, x);
  } catch (e) { hairenai(u.email || u.uid, e.message); }
});

// 電波がなくても開くための控えと、新しい版の知らせ（表に出たとき）
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  try { const t = await (await fetch('./?check=' + Date.now(), { cache: 'no-store' })).text(), v = (t.match(/APP_VER = '([^']+)'/) || [])[1]; if (v && v !== window.APP_VER) $('atarashii').hidden = false; } catch (e) { }
});
$('atarashii').onclick = () => location.reload();
