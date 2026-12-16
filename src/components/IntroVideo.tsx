"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import face from "../../public/video/intro-face.webp";
import poster from "../../public/video/intro-poster.webp";
import { Close, Play } from "./Icons";
import { announceOverlay } from "./overlay";

/**
 * The intro video (3:23, portrait 9:16, in English) is hosted on Cloudinary
 * and plays in Cloudinary's own player, styled in the site's colours and
 * without its logo.
 *
 * Nothing of it loads with the page. The player is put in place when the
 * popup opens and removed when it closes, which also stops the video. It
 * starts with sound: the click that opens the popup counts as permission.
 *
 * The thumbnail and poster are stills from the video's opening seconds,
 * kept with the site. The player is handed the same poster, so the picture
 * does not change between the popup opening and the video starting.
 * (Cloudinary's own derived stills cannot be used: this account serves its
 * ".jpg" frame addresses as video.)
 */
function playerAddress(posterAddress: string) {
  return `https://player.cloudinary.com/embed/?${new URLSearchParams({
    cloud_name: "uyz19emc",
    public_id: "website_intro_optimized",
    "player[autoplay]": "true",
    "player[show_logo]": "false",
    "player[colors][base]": "#0d0d0e",
    "player[colors][accent]": "#ffe500",
    "player[colors][text]": "#ffffff",
    "source[poster]": posterAddress,
  })}`;
}

/** Opens the connections to Cloudinary early, once, when the button is approached. */
let warmed = false;
function warmUp() {
  if (warmed) return;
  warmed = true;
  for (const href of ["https://player.cloudinary.com", "https://res.cloudinary.com"]) {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    document.head.append(link);
  }
}

export default function IntroVideo({ t }: { t: Dictionary["hero"]["video"] }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
    announceOverlay(open);
  }, [open]);

  const close = () => {
    setOpen(false);
    setLoaded(false);
  };

  return (
    <>
      <button
        type="button"
        className="intro-trigger"
        aria-haspopup="dialog"
        onClick={() => {
          warmUp();
          setOpen(true);
        }}
        onPointerEnter={warmUp}
        onFocus={warmUp}
      >
        <span className="intro-trigger-thumb">
          <Image src={face} alt="" sizes="54px" />
          <span className="intro-trigger-play">
            <Play size={11} />
          </span>
        </span>
        <span className="intro-trigger-text">
          <span className="intro-trigger-label">{t.watch}</span>
          <span className="intro-trigger-detail">{t.detail}</span>
        </span>
      </button>

      <dialog
        ref={dialog}
        className="intro-modal"
        aria-label={t.title}
        onClose={close}
        // a click beside the video lands on the dialog itself
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {open && (
          <>
            <button type="button" className="intro-modal-close" aria-label={t.close} onClick={close}>
              <Close size={22} />
            </button>
            <div className="intro-modal-frame" data-loaded={loaded || undefined}>
              <Image src={poster} alt="" fill sizes="(max-width: 640px) 92vw, 500px" />
              <span className="intro-modal-spinner" aria-hidden />
              <iframe
                src={playerAddress(new URL(poster.src, window.location.href).href)}
                title={t.title}
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                allowFullScreen
                onLoad={() => setLoaded(true)}
              />
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
