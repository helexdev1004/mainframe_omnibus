/**
 * Announces that something now covers the page (the intro video popup), or
 * no longer does. The hero globe listens and stops drawing meanwhile, so it
 * does not compete with the video for the machine's time.
 */
export const OVERLAY_EVENT = "omnibus:overlay";

export function announceOverlay(covered: boolean) {
  window.dispatchEvent(new CustomEvent<boolean>(OVERLAY_EVENT, { detail: covered }));
}
