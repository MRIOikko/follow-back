// Runs inside an instagram.com page in the phone app (injected by api.js), so requests are
// same-origin and carry the user's own session. Mirrors igGet/me/fetchList in ../main.js.
const IG_APP_ID = '936619743392459'; // public app id the Instagram website sends
const PAGE_SIZE = 50;

const pause = () => new Promise((r) => setTimeout(r, 1000 + Math.random() * 1000));

async function igGet(pathAndQuery, fetchFn = fetch) {
  const res = await fetchFn(pathAndQuery, {
    credentials: 'include',
    headers: { 'X-IG-App-ID': IG_APP_ID, 'X-Requested-With': 'XMLHttpRequest' },
  });
  if (res.status === 401 || res.status === 403) throw new Error('Instagram signed you out. Connect again');
  if (res.status === 429) throw new Error('Instagram is rate limiting requests. Wait an hour and scan again');
  if (!res.ok) throw new Error(`Instagram returned an error (${res.status}). Try again later`);
  const json = await res.json().catch(() => null);
  if (!json || json.status !== 'ok') throw new Error('Instagram asked for a security check. Open Instagram, confirm it was you, then scan again');
  return json;
}

async function username(fetchFn = fetch) {
  // /users/{id}/info/ is rate limited for web sessions (429), so read the username from the profile edit form.
  const { form_data: form } = await igGet('/api/v1/accounts/edit/web_form_data/', fetchFn);
  return form.username;
}

async function fetchList(id, kind, onProgress, fetchFn = fetch, wait = pause) {
  const users = [];
  let maxId = '';
  do {
    const q = `?count=${PAGE_SIZE}${maxId ? `&max_id=${encodeURIComponent(maxId)}` : ''}`;
    const page = await igGet(`/api/v1/friendships/${id}/${kind}/${q}`, fetchFn);
    users.push(...page.users.map((u) => ({ pk: String(u.pk), username: u.username, fullName: u.full_name })));
    onProgress({ kind, done: users.length });
    maxId = page.next_max_id;
    if (maxId) await wait();
  } while (maxId);
  return users;
}

// task: { type: 'username' } | { type: 'scan', id }. send(msg) posts back to the app.
async function runTask(task, send) {
  try {
    let result;
    if (task.type === 'username') {
      result = await username();
    } else {
      const progress = (p) => send({ type: 'progress', ...p });
      const following = await fetchList(task.id, 'following', progress);
      const followers = await fetchList(task.id, 'followers', progress);
      result = { followers, following };
    }
    send({ type: 'result', result });
  } catch (err) {
    send({ type: 'error', message: String(err.message || err) });
  }
}

if (typeof module !== 'undefined') module.exports = { igGet, username, fetchList, runTask };
