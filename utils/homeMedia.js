import homeMedia from "../data/home-media.json";

export function stillMedia(file, alt) {
  const media = homeMedia.stills[file];
  return {
    src: media.src,
    displaySrc: media.displaySrc,
    srcSet: media.srcSet,
    width: media.width,
    height: media.height,
    alt,
  };
}

export function videoMedia(file, alt, extra = {}) {
  const media = homeMedia.videos[file] || homeMedia.animations[file];
  return {
    type: "video",
    src: media.src,
    webm: media.webm,
    poster: extra.poster || media.poster,
    width: media.width,
    height: media.height,
    alt,
    ...extra,
  };
}

export function carouselSizes(width, height) {
  const aspect = (width / height).toFixed(4);
  return `(max-width: 480px) calc((75vw - 42px) * ${aspect}), calc(clamp(240px, 34vw, 440px) * ${aspect})`;
}

export function preferredVideoSrc(media) {
  if (
    typeof document !== "undefined" &&
    media.webm &&
    document.createElement("video").canPlayType("video/webm")
  ) {
    return media.webm;
  }
  return media.src;
}
