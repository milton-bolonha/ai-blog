import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { storyHash, storyPosition } from "../lib/story-position.cjs";
import StoryStrip from "./StoryStrip";
import SocialButton from "./SocialButton";

const StoryDialog = dynamic(() => import("./StoryDialog"), { ssr: false });
const eventName = "blog-story-change";
const serverValue = () => "";
const currentHash = () => window.location.hash;

function subscribe(update) {
  const events = ["hashchange", "popstate", "pageshow", eventName];
  for (const event of events) window.addEventListener(event, update);
  return () => events.forEach(event => window.removeEventListener(event, update));
}

function useStoryReader(stories, { showStoryCount = false } = {}) {
  const hash = useSyncExternalStore(subscribe, currentHash, serverValue);
  const active = storyPosition(stories, hash);

  function move(index, slide = 0) {
    const target = storyHash(stories[index].slug, slide);
    // One history entry per visit, regardless of the number of slides.
    if (active) window.history.replaceState(window.history.state, "", target);
    else window.history.pushState({ blogStory: true, fromTutorial: hash === "#tutorial" }, "", target);
    window.dispatchEvent(new Event(eventName));
  }

  function close() {
    if (window.history.state?.blogStory) window.history.back();
    else {
      window.history.replaceState(window.history.state, "", location.pathname + location.search);
      window.dispatchEvent(new Event(eventName));
    }
  }

  return {
    move,
    dialog: active && <StoryDialog stories={stories} {...active} move={move} close={close}
      showStoryCount={showStoryCount} />,
  };
}

export function StoryShelf({ stories, category }) {
  const { move, dialog } = useStoryReader(stories);
  return <>
    <StoryStrip stories={stories} onOpen={move} category={category} />
    {dialog}
  </>;
}

export function ArticleStory({ slug, related, title }) {
  const stories = [{ slug, title }, ...related.filter(item => item.slug !== slug)];
  const { move, dialog } = useStoryReader(stories, { showStoryCount: true });
  return <>
    <a className="story-link" href={`/blog/amp/${encodeURIComponent(slug)}.stories.amp.html`}
      onClick={event => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        move(0);
      }}>
      <svg width="15" height="17" viewBox="0 0 15 17" fill="none" aria-hidden="true">
        <rect x="2.5" y="1" width="10" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 5.5v6l4-3z" fill="currentColor" />
      </svg>
      Ver Web Story
    </a>
    <SocialButton key={slug} slug={slug} />
    {dialog}
  </>;
}
