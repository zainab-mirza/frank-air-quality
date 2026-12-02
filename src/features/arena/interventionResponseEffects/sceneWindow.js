// Pure helpers for placing a response effect inside the part of the City_Scene that is actually visible.
// The city svg uses viewBox 800 x 300 with preserveAspectRatio "xMidYMax slice", so a narrow stage crops
// the left and right of the scene. No React, no DOM, no intervention names.
export const SCENE_VIEW_WIDTH = 800
export const SCENE_VIEW_HEIGHT = 300

/** Visible horizontal window of the scene, in scene units, for a stage of the given pixel size. */
export function getVisibleSceneWindow(stageWidthPx, stageHeightPx) {
  if (!(stageWidthPx > 0) || !(stageHeightPx > 0)) return { x0: 0, x1: SCENE_VIEW_WIDTH }
  const scale = Math.max(stageWidthPx / SCENE_VIEW_WIDTH, stageHeightPx / SCENE_VIEW_HEIGHT)
  const visibleWidth = Math.min(SCENE_VIEW_WIDTH, stageWidthPx / scale)
  const x0 = (SCENE_VIEW_WIDTH - visibleWidth) / 2
  return { x0, x1: x0 + visibleWidth }
}

/**
 * Horizontal shift (scene units) that brings an anchor box into the visible window.
 * Zero when it already fits, so wide stages keep the anchor aligned to the persistent elements.
 * An anchor wider than the window is centred on it.
 */
export function getAnchorShiftX(anchor, window) {
  const visibleWidth = window.x1 - window.x0
  if (anchor.width >= visibleWidth) return window.x0 + visibleWidth / 2 - (anchor.x + anchor.width / 2)
  if (anchor.x < window.x0) return window.x0 - anchor.x
  if (anchor.x + anchor.width > window.x1) return window.x1 - (anchor.x + anchor.width)
  return 0
}
