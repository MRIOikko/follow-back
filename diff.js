// Accounts in `following` whose id is not in `followers`, in the original order.
function notFollowingBack(followers, following) {
  const ids = new Set(followers.map((u) => String(u.pk)));
  return following.filter((u) => !ids.has(String(u.pk)));
}

if (typeof module !== 'undefined') module.exports = { notFollowingBack }; // also loaded as a plain script on phones
