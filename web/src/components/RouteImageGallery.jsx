import { useState } from "react";

import Thumbnail from "./Thumbnail.jsx";

export default function RouteImageGallery({ images, altFallback }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) return null;

  const selected = images[selectedIndex];

  function showPrev() {
    setSelectedIndex((i) => (i - 1 + images.length) % images.length);
  }

  function showNext() {
    setSelectedIndex((i) => (i + 1) % images.length);
  }

  return (
    <div className="mt-6">
      <div className="relative">
        <Thumbnail
          src={selected.image_url}
          alt={selected.caption || altFallback}
          aspect="aspect-video"
          rounded="rounded-lg"
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={showPrev}
              aria-label="Prejšnja slika"
              className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-xl leading-none text-white transition hover:bg-black/70"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Naslednja slika"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-xl leading-none text-white transition hover:bg-black/70"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">
              {selectedIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {selected.caption && <p className="mt-2 text-sm text-alpine-500">{selected.caption}</p>}

      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <button
              type="button"
              key={image.id}
              onClick={() => setSelectedIndex(index)}
              aria-label={`Prikaži sliko ${index + 1}`}
              aria-pressed={index === selectedIndex}
              className={`overflow-hidden rounded-md ring-2 transition ${
                index === selectedIndex
                  ? "ring-alpine-600"
                  : "ring-transparent hover:ring-alpine-200"
              }`}
            >
              <Thumbnail src={image.image_url} alt={image.caption || altFallback} aspect="aspect-video" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
