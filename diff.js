// Accounts in `following` whose id is not in `followers`, in the original order.
function notFollowingBack(followers, following) {
  const ids = new Set(followers.map((u) => String(u.pk)));
  return following.filter((u) => !ids.has(String(u.pk)));
}

module.exports = { notFollowingBack };
