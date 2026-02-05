/**
 * Main loading component: replaces the old spinner/loading bar.
 * Use when processing a city, when switching pages (calculating), or any generic loading.
 * Theme-matched (Tron-style greens/cyans).
 */
import { DotFlow } from "./ui/DotFlow";
import {
  getProcessingItems,
  getLoadingItems,
  getCalculatingItems,
  getFetchingItems,
} from "./ui/dotFlowFrames";

/**
 * @param {Object} props
 * @param {'processing'|'loading'|'calculating'|'fetching'} [props.variant] - Preset: processing (city), loading, calculating, fetching
 * @param {string} [props.message] - Single message when variant is loading/calculating (e.g. "Loading cities…")
 * @param {Array<{title: string, frames: number[][], duration?: number, repeatCount?: number}>} [props.items] - Custom items (overrides variant/message)
 * @param {string} [props.className]
 */
export default function DotFlowLoader({
  variant = "loading",
  message,
  items: customItems,
  className,
}) {
  let items;

  if (Array.isArray(customItems) && customItems.length > 0) {
    items = customItems;
  } else if (variant === "processing") {
    items = getProcessingItems();
  } else if (variant === "calculating") {
    items = getCalculatingItems();
  } else if (variant === "fetching") {
    items = getFetchingItems();
  } else {
    items = getLoadingItems(message || "Loading…");
  }

  return <DotFlow items={items} className={className} />;
}
