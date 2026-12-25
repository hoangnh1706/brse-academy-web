"use client";

import { useEffect, useRef, useState } from "react";

export function Scene() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [title, setTitle] = useState("BrSEgo | Học tiếng Nhật mỗi ngày");

  useEffect(() => {
    const el = frame.current;
    const sync = () => {
      const doc = el?.contentDocument;
      if (!doc || !doc.title) return;
      setTitle(doc.title);
      if (document.title !== doc.title) document.title = doc.title;
      const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      const copy = doc.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (description && copy) description.content = copy.content;
    };
    el?.addEventListener("load", sync);
    el?.addEventListener("landing-language", sync);
    // Next may finish writing route metadata after the embedded page loads.
    const metadata = new MutationObserver(() => {
      if (location.pathname === "/" && el?.contentDocument?.title !== document.title) sync();
    });
    metadata.observe(document.head, { childList: true, subtree: true, characterData: true });
    sync();
    return () => {
      metadata.disconnect();
      el?.removeEventListener("load", sync);
      el?.removeEventListener("landing-language", sync);
    };
  }, []);

  return (
    <iframe
      ref={frame}
      title={title}
      src="/landing-pages/coast.html"
      className="block h-full w-full border-0"
      sandbox="allow-same-origin allow-scripts allow-top-navigation-by-user-activation"
    />
  );
}

