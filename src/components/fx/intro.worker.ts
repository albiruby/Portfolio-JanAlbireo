import { startIntro, type IntroMessage } from "./introGl";

let take: ((m: IntroMessage) => void) | undefined;

self.onmessage = (e: MessageEvent<OffscreenCanvas | IntroMessage>) => {
  if (e.data instanceof OffscreenCanvas) take = startIntro(e.data, () => self.postMessage("ready"));
  else take?.(e.data);
};
