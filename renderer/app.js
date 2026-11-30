const $ = (id) => document.getElementById(id);
const views = ['connect', 'ready', 'scanning', 'results'];
const fmt = (n) => n.toLocaleString('en-US');

function show(view) {
  for (const v of views) $(`view-${v}`).hidden = v !== view;
}

function setAccount(account) {
  $('account').hidden = !account;
  if (account) $('handle').textContent = `@${account.username}`;
}

function showError(err) {
  const el = $('error');
  el.hidden = !err;
  // Electron prefixes rejected IPC errors with "Error invoking remote method '…': Error: "
  if (err) el.textContent = String(err.message || err).replace(/^.*?Error: /, '');
}

async function guard(fn, fallbackView) {
  showError(null);
  try {
    await fn();
  } catch (err) {
    showError(err);
    if (fallbackView) show(fallbackView);
  }
}

window.api.onProgress(({ kind, done, total }) => {
  const step = kind === 'following' ? 'Reading following' : 'Reading followers';
  $('progress-text').textContent = `${step} · ${fmt(done)} of ${fmt(total)}`;
  const share = total ? Math.min(done / total, 1) : 0;
  const overall = kind === 'following' ? share / 2 : 0.5 + share / 2;
  $('progress-fill').style.transform = `scaleX(${overall})`;
});

function render({ followers, following, list }) {
  $('n-followers').textContent = fmt(followers);
  $('n-following').textContent = fmt(following);
  $('n-missing').textContent = fmt(list.length);
  $('empty').hidden = list.length > 0;
  $('list').replaceChildren(...list.map((u, i) => {
    const li = document.createElement('li');
    li.innerHTML = '<span class="idx"></span><span class="who"><span class="user"></span><span class="name"></span></span><button class="secondary">Open</button>';
    li.querySelector('.idx').textContent = i + 1;
    li.querySelector('.user').textContent = u.username;
    li.querySelector('.name').textContent = u.fullName || '';
    li.querySelector('button').addEventListener('click', () => window.api.openProfile(u.username));
    return li;
  }));
  show('results');
}

async function scan() {
  $('progress-text').textContent = 'Starting';
  $('progress-fill').style.transform = 'scaleX(0)';
  show('scanning');
  await guard(async () => render(await window.api.scan()), 'ready');
}

$('connect').addEventListener('click', () => guard(async () => {
  $('connect').disabled = true;
  try {
    const account = await window.api.connect();
    if (!account) return;
    setAccount(account);
    await scan();
  } finally {
    $('connect').disabled = false;
  }
}));
$('scan').addEventListener('click', scan);
$('rescan').addEventListener('click', scan);
$('sign-out').addEventListener('click', () => guard(async () => {
  await window.api.signOut();
  setAccount(null);
  show('connect');
}));

guard(async () => {
  const account = await window.api.me();
  setAccount(account);
  show(account ? 'ready' : 'connect');
}, 'connect');
