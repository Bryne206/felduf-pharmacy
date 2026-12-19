"use client";

import { useState } from "react";

// A plain <img> that removes itself if the file can't be loaded, so a missing
// photo never shows the browser's broken-image icon.
export default function SafeImg(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState(false);
  if (failed || !props.src) return null;
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...props} onError={() => setFailed(true)} />;
}
