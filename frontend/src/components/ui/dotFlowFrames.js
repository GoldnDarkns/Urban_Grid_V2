/**
 * Frame data for DotFlow animations. Each array is a "frame"; each frame is an array of dot indices (0–48) that are active in the 7×7 grid.
 */

export const importing = [
  [0, 2, 4, 6, 20, 34, 48, 46, 44, 42, 28, 14, 8, 22, 36, 38, 40, 26, 12, 10, 16, 30, 24, 18, 32],
  [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47],
  [8, 22, 36, 38, 40, 26, 12, 10, 16, 30, 24, 18, 32],
  [9, 11, 15, 17, 19, 23, 25, 29, 31, 33, 37, 39],
  [16, 30, 24, 18, 32],
  [17, 23, 31, 25],
  [24],
  [17, 23, 31, 25],
  [16, 30, 24, 18, 32],
  [9, 11, 15, 17, 19, 23, 25, 29, 31, 33, 37, 39],
  [8, 22, 36, 38, 40, 26, 12, 10, 16, 30, 24, 18, 32],
  [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47],
  [0, 2, 4, 6, 20, 34, 48, 46, 44, 42, 28, 14, 8, 22, 36, 38, 40, 26, 12, 10, 16, 30, 24, 18, 32],
];

export const syncing = [
  [45, 38, 31, 24, 17, 23, 25],
  [38, 31, 24, 17, 10, 16, 18],
  [31, 24, 17, 10, 3, 9, 11],
  [24, 17, 10, 3, 2, 4],
  [17, 10, 3],
  [10, 3],
  [3],
  [],
  [45],
  [45, 38, 44, 46],
  [45, 38, 31, 37, 39],
  [45, 38, 31, 24, 30, 32],
];

export const calculating = [
  [9, 16, 17, 15, 23],
  [10, 17, 18, 16, 24],
  [11, 18, 19, 17, 25],
  [18, 25, 26, 24, 32],
  [25, 32, 33, 31, 39],
  [32, 39, 40, 38, 46],
  [31, 38, 39, 37, 45],
  [30, 37, 38, 36, 44],
  [23, 30, 31, 29, 37],
  [31, 29, 37, 22, 24, 23, 38, 36],
  [16, 23, 24, 22, 30],
];

/** Items for city processing: cycling messages while processing */
export function getProcessingItems() {
  return [
    { title: "Selecting city…", frames: importing, duration: 200 },
    { title: "Calculating zones…", frames: syncing, repeatCount: 2, duration: 100 },
    { title: "Processing data…", frames: calculating, repeatCount: 2, duration: 150 },
    { title: "Running ML models…", frames: importing, duration: 180 },
    { title: "Almost there…", frames: syncing, repeatCount: 2, duration: 120 },
  ];
}

/** Items for generic page loading / calculating */
export function getLoadingItems(message = "Loading…") {
  return [
    { title: message, frames: calculating, repeatCount: -1, duration: 150 },
  ];
}

/** Items for "Calculating…" when switching pages */
export function getCalculatingItems() {
  return [
    { title: "Calculating…", frames: calculating, repeatCount: -1, duration: 150 },
  ];
}

/** Multiple messages for variety when loading */
export function getFetchingItems() {
  return [
    { title: "Loading…", frames: importing, duration: 200 },
    { title: "Fetching data…", frames: syncing, repeatCount: 2, duration: 100 },
    { title: "Calculating…", frames: calculating, repeatCount: 2, duration: 150 },
  ];
}
