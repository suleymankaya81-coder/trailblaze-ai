import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { validViatorHeight } from "@/lib/affiliates/viatorDisplay";
import { ListingSkeleton } from "@/components/destination/ListingSkeleton";

/** Reserved first-paint height (the frame's previous fixed start height), shown with a skeleton until it reports. */
export const CORRIDOR_FRAME_RESERVED_PX = 650;

export function CorridorTourFrame({ slug, title }: { slug: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(CORRIDOR_FRAME_RESERVED_PX);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const body = frame.current?.contentDocument?.body;
      // Only a frame with content counts as loaded (an empty document keeps the skeleton).
      if (body && body.childElementCount > 0) { setHeight(Math.max(100, Math.ceil(body.getBoundingClientRect().height))); setReady(true); }
    }, 1000);
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== "viator-corridor" || event.data.slug !== slug) return;
      const next = validViatorHeight(event.data.height);
      if (next !== null) { setHeight(next); setReady(true); }
    };
    window.addEventListener("message", receive);
    return () => { window.clearInterval(timer); window.removeEventListener("message", receive); };
  }, [slug]);
  return <div>
    <div className="relative w-full" style={{ height }}>
      {!ready && <ListingSkeleton count={3} />}
      <iframe ref={frame} src={`/experiences/${slug}`} title={`Viator experiences along the ${title}`} loading="lazy"
        className={`absolute inset-0 h-full w-full border-0 bg-background transition-opacity ${ready ? "opacity-100" : "opacity-0"}`} />
    </div>
    <Button asChild variant="outline" className="mt-3 min-h-12"><a href={`/experiences/${slug}`} target="_blank" rel="nofollow noopener noreferrer">Open tour listings separately</a></Button>
  </div>;
}
