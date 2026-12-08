"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { whatsappShareUrl, xShareUrl } from "@/lib/share";
import { buttonStyles } from "@/components/ui/button";

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden fill="currentColor">
      <path d="M17.8 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
    </svg>
  );
}

/** WhatsApp first (most used in Lagos), then X, then copy / native share. */
export function ShareButtons({ text, url }: { text: string; url: string }) {
  const [copied, setCopied] = useState(false);

  const shareOrCopy = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: text, url });
        return;
      } catch {
        // Closed the share sheet; fall through to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={whatsappShareUrl(text, url)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles({ variant: "ghost", size: "sm", className: "bg-[#E7F8EE] text-[#0B6B3A]" })}
      >
        <WhatsAppIcon />
        WhatsApp
      </a>
      <a
        href={xShareUrl(text, url)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles({ variant: "ghost", size: "sm" })}
        aria-label="Share on X"
      >
        <XIcon />
        Post
      </a>
      <button type="button" onClick={shareOrCopy} className={buttonStyles({ variant: "ghost", size: "sm" })}>
        {copied ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </button>
    </div>
  );
}
