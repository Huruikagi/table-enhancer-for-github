import { type DisplaySettings, displayForNavigation } from "./display-settings";
import { startTableEnhancer } from "./page-runtime";

async function start(): Promise<void> {
  let display: (() => DisplaySettings) | undefined;
  try {
    display = await displayForNavigation();
  } catch {
    // Preserve the default preview even when local preferences are unavailable.
  }
  startTableEnhancer(display);
}

void start();
