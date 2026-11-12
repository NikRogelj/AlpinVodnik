export default function Thumbnail({ src, alt, aspect = "aspect-video", rounded = "" }) {
  return (
    <div className={`${aspect} w-full shrink-0 overflow-hidden bg-alpine-100 ${rounded}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover transition group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-alpine-400">
          Ni slike
        </div>
      )}
    </div>
  );
}
