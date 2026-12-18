import { Wallpaper } from './catalog';

/** The list the full-screen viewer swipes through. Set right before navigating. */
let session: { items: Wallpaper[]; index: number } = { items: [], index: 0 };

export function openViewer(items: Wallpaper[], index: number) {
  session = { items, index };
}

export function getViewerSession() {
  return session;
}
