/** The app's sign for its drive in Connect's bar, which draws whatever picture the drive has. */

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" id="time-tracking-app-icon"><title>Time Tracking</title><defs><linearGradient id="tt-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d95fc9"/><stop offset="1" stop-color="#6d2a80"/></linearGradient></defs><rect width="512" height="512" rx="68" fill="url(#tt-tile)"/><g transform="translate(100 92) scale(13)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M10 2h4"/><circle cx="12" cy="14" r="8"/><path d="m12 14 3-3" stroke="#ffd9f7"/></g></svg>`;

export const APP_ICON = `data:image/svg+xml,${encodeURIComponent(SVG)}`;

/** Whether a drive should get it: one without a picture, or with an older one of ours. */
export const isIconDue = (icon: string | null | undefined): boolean =>
  !icon?.trim() ||
  (icon !== APP_ICON &&
    icon.includes(encodeURIComponent('id="time-tracking-app-icon"')));
