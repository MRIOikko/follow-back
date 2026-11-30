// Phone version of the `window.api` bridge that ../preload.js gives the desktop renderer.
// Instagram requests run inside a hidden in-app webview on instagram.com (see ig.js).
/* global capacitorInAppBrowser, notFollowingBack */
(() => {
  const { InAppBrowser } = capacitorInAppBrowser;
  const IG = 'https://www.instagram.com';
  const NAME_KEY = 'username';
  let igSource;
  let progressFn = () => {};

  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
    clear: () => { try { localStorage.clear(); } catch { /* ignore */ } },
  };

  // The signed-in user id, or null.
  async function userId() {
    const c = await InAppBrowser.getCookies({ url: IG });
    return c.sessionid && c.ds_user_id ? c.ds_user_id : null;
  }

  // Load instagram.com in a hidden webview, run an ig.js task there, resolve with its result.
  async function runInInstagram(task) {
    igSource ??= await (await fetch('ig.js')).text();
    const code = `(() => { ${igSource}\nrunTask(${JSON.stringify(task)}, (m) => window.mobileApp.postMessage({ detail: m })); })();`;
    const handles = [];
    let webviewId;
    let started = false;
    try {
      return await new Promise((resolve, reject) => {
        const on = (event, fn) => handles.push(InAppBrowser.addListener(event, fn));
        on('browserPageLoaded', (e) => {
          if (started) return;
          started = true;
          InAppBrowser.executeScript({ id: e?.id ?? webviewId, code }).catch(reject);
        });
        on('pageLoadError', () => reject(new Error("Couldn't reach Instagram. Check your connection and try again")));
        on('messageFromWebview', ({ detail: m }) => {
          if (m?.type === 'progress') progressFn({ kind: m.kind, done: m.done });
          else if (m?.type === 'result') resolve(m.result);
          else if (m?.type === 'error') reject(new Error(m.message));
        });
        InAppBrowser.openWebView({ url: `${IG}/`, hidden: true })
          .then((r) => { webviewId = r?.id; })
          .catch(reject);
      });
    } finally {
      for (const h of handles) (await h).remove();
      InAppBrowser.close(webviewId ? { id: webviewId } : undefined).catch(() => {});
    }
  }

  async function me() {
    const id = await userId();
    if (!id) return null;
    let name = store.get(`${NAME_KEY}:${id}`);
    if (!name) {
      name = await runInInstagram({ type: 'username' });
      store.set(`${NAME_KEY}:${id}`, name);
    }
    return { id, username: name };
  }

  // Show Instagram's login page and resolve once a session cookie appears, or null if closed.
  async function connect() {
    const handles = [];
    let timer;
    const signedIn = await new Promise((resolve) => {
      handles.push(InAppBrowser.addListener('closeEvent', () => resolve(false)));
      timer = setInterval(async () => { if (await userId().catch(() => null)) resolve(true); }, 1000);
      InAppBrowser.openWebView({ url: `${IG}/accounts/login/`, title: 'Sign in to Instagram' }).catch(() => resolve(false));
    });
    clearInterval(timer);
    for (const h of handles) (await h).remove();
    if (signedIn) await InAppBrowser.close().catch(() => {});
    return signedIn ? me() : null;
  }

  async function scan() {
    const id = await userId();
    if (!id) throw new Error('Not connected');
    const { followers, following } = await runInInstagram({ type: 'scan', id });
    return { followers: followers.length, following: following.length, list: notFollowingBack(followers, following) };
  }

  window.api = {
    me,
    connect,
    signOut: async () => { await InAppBrowser.clearAllCookies(); store.clear(); },
    scan,
    openProfile: async (username) => {
      if (/^[A-Za-z0-9._]{1,30}$/.test(username)) await InAppBrowser.open({ url: `${IG}/${username}/` });
    },
    onProgress: (fn) => { progressFn = fn; },
  };
})();
