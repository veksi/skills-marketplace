// GitHub sync copy and limits shared by the skill page and the settings board
// (brief sections 6 and 7.7, AC-SYNC-5, AC-SYNC-7).

export const SYNC = {
  limit: 5, // Sync now per skill per UTC day, shared by the owner and admins
  usedToday: 1, // mock: one Sync now already used today
  // Callout copy per status. {sha} and {reason} are filled in by syncCallout.
  status: {
    blocked: { title: 'Sync blocked', text: 'The upstream change {sha} was not published: {reason}.', after: 'The daily sync tries again after the folder changes upstream. Sync now tries again right away.' },
    source_missing: { title: 'Source missing', text: 'The skill folder or its repository is no longer on GitHub.', after: 'Syncing resumes if the folder comes back.' },
    license_changed: { title: 'License changed', text: 'The upstream license is no longer one of the allowed licenses, so new versions are not published.', after: 'Once the license is allowed again, the next upstream change or Sync now resumes syncing.' },
    owner_inactive: { title: 'Sync paused', text: 'The owner’s account is disabled, so new upstream versions are not published.', after: 'Syncing resumes when the owner is active again or an admin transfers ownership.' },
  },
};

// Logic snippet for artboard scripts that show sync state.
export const SYNC_LOGIC = `const SYNC = ${JSON.stringify(SYNC)};
const syncLeftLabel = (n) => n + ' of ' + SYNC.limit + ' left today';
const syncCheckingText = (repo, name) => 'Checking ' + repo + ' for changes to ' + name;
// Callout copy for a sync object; empty strings when the status needs no callout.
const syncCallout = (sync, version) => {
  const c = sync && SYNC.status[sync.status];
  if (!c) return { title: '', text: '', lastGood: '' };
  return {
    title: c.title,
    text: c.text.replace('{sha}', sync.blockedSha || '').replace('{reason}', sync.reason || ''),
    lastGood: 'v' + version + ' is the last good version and is still installable. ' + c.after,
  };
};`;
