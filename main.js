const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const path = require('node:path');
const { notFollowingBack } = require('./diff');

const IG = 'https://www.instagram.com';
const IG_APP_ID = '936619743392459'; // public app id the Instagram website sends
const PAGE_SIZE = 50;

let win;
const ig = () => session.fromPartition('persist:instagram');

async function cookie(name) {
  const [c] = await ig().cookies.get({ url: IG, name });
  return c?.value;
}

async function igGet(pathAndQuery) {
  const res = await ig().fetch(IG + pathAndQuery, {
    credentials: 'include',
    headers: { 'X-IG-App-ID': IG_APP_ID, 'X-Requested-With': 'XMLHttpRequest', Referer: IG + '/' },
  });
  if (res.status === 401 || res.status === 403) throw new Error('Instagram signed you out. Connect again');
  if (res.status === 429) throw new Error('Instagram is rate limiting requests. Wait an hour and scan again');
  if (!res.ok) throw new Error(`Instagram returned an error (${res.status}). Try again later`);
  const json = await res.json().catch(() => null);
  if (!json || json.status !== 'ok') throw new Error('Instagram asked for a security check. Open Instagram, confirm it was you, then scan again');
  return json;
}

async function me() {
  const id = await cookie('ds_user_id');
  if (!id || !(await cookie('sessionid'))) return null;
  // /users/{id}/info/ is rate limited for web sessions (429), so read the username from the profile edit form.
  const { form_data: form } = await igGet('/api/v1/accounts/edit/web_form_data/');
  return { id, username: form.username };
}

const pause = () => new Promise((r) => setTimeout(r, 1000 + Math.random() * 1000));

async function fetchList(id, kind, onProgress) {
  const users = [];
  let maxId = '';
  do {
    const q = `?count=${PAGE_SIZE}${maxId ? `&max_id=${encodeURIComponent(maxId)}` : ''}`;
    const page = await igGet(`/api/v1/friendships/${id}/${kind}/${q}`);
    users.push(...page.users.map((u) => ({ pk: String(u.pk), username: u.username, fullName: u.full_name })));
    onProgress({ kind, done: users.length });
    maxId = page.next_max_id;
    if (maxId) await pause();
  } while (maxId);
  return users;
}

function connect() {
  return new Promise((resolve) => {
    const login = new BrowserWindow({
      width: 460, height: 720, parent: win, modal: true, title: 'Sign in to Instagram',
      webPreferences: { partition: 'persist:instagram' },
    });
    let done = false;
    const onCookie = (_e, c, _cause, removed) => {
      if (c.name === 'sessionid' && !removed && c.value) finish(true);
    };
    const finish = (ok) => {
      if (done) return;
      done = true;
      ig().cookies.removeListener('changed', onCookie);
      if (!login.isDestroyed()) login.close();
      resolve(ok);
    };
    ig().cookies.on('changed', onCookie);
    login.removeMenu();
    login.on('closed', () => finish(false));
    login.loadURL(`${IG}/accounts/login/`);
  });
}

ipcMain.handle('me', () => me());
ipcMain.handle('connect', async () => ((await connect()) ? me() : null));
ipcMain.handle('sign-out', () => ig().clearStorageData());
ipcMain.handle('scan', async (e) => {
  const account = await me();
  if (!account) throw new Error('Not connected');
  const progress = (p) => e.sender.send('progress', p);
  const following = await fetchList(account.id, 'following', progress);
  const followers = await fetchList(account.id, 'followers', progress);
  return { followers: followers.length, following: following.length, list: notFollowingBack(followers, following) };
});
ipcMain.handle('open-profile', (_e, username) => {
  if (/^[A-Za-z0-9._]{1,30}$/.test(username)) shell.openExternal(`${IG}/${username}/`);
});

app.whenReady().then(() => {
  // Present as plain Chrome so Instagram's login page treats the window like a normal browser.
  ig().setUserAgent(app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/\(KHTML, like Gecko\) .*?Chrome\//, '(KHTML, like Gecko) Chrome/'));
  win = new BrowserWindow({
    width: 560, height: 760, minWidth: 420, minHeight: 560, title: 'Follow Back',
    backgroundColor: '#141415',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
});

app.on('window-all-closed', () => app.quit());
