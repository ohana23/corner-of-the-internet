import { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import styles from "../styles.module.css";
import artifactStyles from "../artifacts.module.css";
import { reviews } from "../data/reviews";
import { writing } from "../data/writing";
import { isViewerMediaReady, preloadViewerMedia } from "../utils/viewerMedia";
import { useViewerZoom } from "../utils/useViewerZoom";
import SubstackIcon, { isSubstackUrl } from "../components/SubstackIcon";
import Chevron from "../components/Chevron";
import Tooltip from "../components/Tooltip";

const LiquidMetal = dynamic(
  () => import("@paper-design/shaders-react").then((mod) => mod.LiquidMetal),
  { ssr: false },
);

const writingByYear = writing.reduce((groups, article) => {
  const year = article.publishedAt.slice(0, 4);
  const currentGroup = groups[groups.length - 1];

  if (!currentGroup || currentGroup.year !== year) {
    groups.push({ year, articles: [] });
  }

  groups[groups.length - 1].articles.push(article);
  return groups;
}, []);

const hometownTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
});

const workByCompany = [
  {
    company: "Procore",
    dates: "Aug 2022 to Today",
    description:
      "At Procore, I lead design for the Media team, turning the needs of construction workers in the field into better camera and photo management tools.",
    images: [
      {
        src: "/artifacts/viewer-concept.webp",
        alt: "Procore media viewer concept identifying equipment in a construction photo",
      },
      {
        src: "/artifacts/camera-redesign-ipad.webp",
        alt: "Procore camera redesign shown on an iPad at a construction site",
      },
      {
        type: "video",
        src: "/artifacts/procore-camera-metadata.mp4",
        poster: "/artifacts/procore-camera-metadata-poster.jpg",
        alt: "Procore camera metadata concepts demonstrated on a rotating iPhone",
      },
      {
        type: "video",
        src: "/artifacts/procore-safety-observation.mp4",
        poster: "/artifacts/procore-safety-observation-poster.jpg",
        alt: "Procore safety observation flow from scanning a QR code to translating a report",
      },
      {
        src: "/artifacts/procore-ai-go.webp",
        alt: "Procore AI Go mobile screens showing project questions, voice chat, document answers, and chat history",
      },
      {
        src: "/artifacts/camera-redesign.webp",
        alt: "Procore camera redesign shown on an iPhone",
      },
      {
        src: "/artifacts/insta360-pairing.webp",
        alt: "Procore concept for pairing an Insta360 camera to capture a jobsite",
      },
      {
        type: "video",
        src: "/artifacts/timeline-scrubber-video.mp4",
        preload: "auto",
        alt: "Procore timeline scrubber concept for navigating jobsite photos by date",
      },
      {
        src: "/artifacts/timeline-scrubber.webp",
        alt: "Procore timeline scrubber concept for navigating jobsite photos by date",
      },
      {
        src: "/artifacts/groundbreak-24.webp",
        alt: "Procore Photos feature presentation from Groundbreak 2024",
      },
      {
        src: "/artifacts/liquid-glass-icon.webp",
        alt: "Liquid glass design explorations for the Procore app icon",
      },
      {
        src: "/artifacts/procore-main-app.webp",
        alt: "Procore mobile app screens showcasing BIM, camera, maps, drawings, voice capture, RFIs, daily logs, and open items",
      },
      {
        src: "/artifacts/procore-icons.webp",
        alt: "Icons designed for Procore's camera tools",
      },
      {
        src: "/artifacts/crop-layers.webp",
        alt: "Crop layers interaction design for Procore",
      },
      {
        src: "/artifacts/workforce-crisis-data.webp",
        alt: "The coming workforce crisis in construction data display",
      },
    ],
  },
  {
    company: "Snippets",
    dates: "2022",
    description:
      "Snippets was my side project: a group journal for creating shared “Memories” from “Snippets,” following friends, and exploring public stories.",
    images: [
      {
        src: "/artifacts/snippets-icon.webp",
        alt: "Snippets app icon and splash screen mockup",
      },
      {
        src: "/artifacts/snippets-start-screen-new.webp",
        alt: "Snippets onboarding start screen",
      },
      {
        src: "/artifacts/snippets-profile-new.webp",
        alt: "Snippets profile and shared memory screen",
      },
      {
        src: "/artifacts/snippet-prototype.gif",
        alt: "Snippets app feed prototype",
      },
      {
        src: "/artifacts/snippets-timer.gif",
        alt: "Auto-scrolling posts in Snippets",
      },
      {
        src: "/artifacts/snippets-montage.webp",
        alt: "Animated Snippets memory montage",
      },
    ],
  },
  {
    company: "SportAI",
    dates: "Jul 2021 to Aug 2022",
    description:
      "At SportAI, I worked across product strategy, design, and engineering. The work below was designed in Figma and built mainly with SwiftUI and UIKit.",
    images: [
      {
        src: "/artifacts/sportai-start-winning.webp",
        alt: "Start winning campaign for SportAI",
      },
      {
        src: "/artifacts/sportai-three-designs.webp",
        alt: "Three product design directions for SportAI",
      },
      {
        src: "/artifacts/sportai-3d-phones.webp",
        alt: "SportAI player analytics shown on two iPhones",
      },
      {
        src: "/artifacts/sportai-appstore.webp",
        alt: "SportAI App Store feature screens",
      },
      {
        src: "/artifacts/sportai-optimize.webp",
        alt: "SportAI lineup optimization start screen",
      },
      {
        src: "/artifacts/sportai-results.webp",
        alt: "SportAI recommended fantasy basketball lineup",
      },
      {
        src: "/artifacts/sportai-total-results.webp",
        alt: "SportAI lineup comparison results",
      },
      {
        src: "/artifacts/sportai-weeks.webp",
        alt: "SportAI weekly fantasy football statistics",
      },
    ],
  },
];

const carouselMedia = workByCompany.flatMap(({ company, images }) =>
  images.map((image) => ({
    ...image,
    id: `${company}-${image.src}`,
    caption: image.alt,
    image: image.src,
  })),
);

function WorkCarousel({ company, dates, description, images, onImageSelect }) {
  const carouselRef = useRef(null);

  const handleMediaKeyDown = (event, image) => {
    if (event.key !== "Enter" && event.key !== " ") return;

    event.preventDefault();
    onImageSelect({
      ...image,
      id: `${company}-${image.src}`,
      caption: image.alt,
      image: image.src,
    });
  };

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const carouselItems = Array.from(carousel.querySelectorAll("img, video"));
    const lastItem = carouselItems[carouselItems.length - 1];
    if (!lastItem) return;

    const resetCarousel = () => {
      carousel.scrollLeft = 0;
      carousel.scrollTop = 0;
    };

    const updateEdgeSpacing = () => {
      const carouselWidth = carousel.clientWidth;
      const trailingSpace = Math.max(
        0,
        (carouselWidth - lastItem.getBoundingClientRect().width) / 2,
      );

      carousel.style.setProperty(
        "--carousel-trailing-space",
        `${trailingSpace}px`,
      );
    };

    const resizeObserver = new ResizeObserver(updateEdgeSpacing);
    resizeObserver.observe(carousel);
    resizeObserver.observe(lastItem);

    lastItem.addEventListener("load", updateEdgeSpacing);
    lastItem.addEventListener("loadedmetadata", updateEdgeSpacing);

    updateEdgeSpacing();
    resetCarousel();

    const resetFrame = window.requestAnimationFrame(resetCarousel);
    window.addEventListener("load", resetCarousel);
    window.addEventListener("pageshow", resetCarousel);

    return () => {
      window.cancelAnimationFrame(resetFrame);
      window.removeEventListener("load", resetCarousel);
      window.removeEventListener("pageshow", resetCarousel);
      resizeObserver.disconnect();
      lastItem.removeEventListener("load", updateEdgeSpacing);
      lastItem.removeEventListener("loadedmetadata", updateEdgeSpacing);
    };
  }, [images]);

  const scrollCarousel = (direction) => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const items = Array.from(carousel.querySelectorAll("img, video"));
    if (!items.length) return;

    const carouselRect = carousel.getBoundingClientRect();
    const maxScrollLeft = carousel.scrollWidth - carousel.clientWidth;
    const itemPositions = items.map((item, index) =>
      index === 0
        ? 0
        : Math.min(
            maxScrollLeft,
            Math.max(
              0,
              carousel.scrollLeft +
                item.getBoundingClientRect().left -
                carouselRect.left +
                item.getBoundingClientRect().width / 2 -
                carousel.clientWidth / 2,
            ),
          ),
    );
    const closestIndex = itemPositions.reduce(
      (closest, position, index) =>
        Math.abs(position - carousel.scrollLeft) <
        Math.abs(itemPositions[closest] - carousel.scrollLeft)
          ? index
          : closest,
      0,
    );
    const targetIndex = Math.min(
      items.length - 1,
      Math.max(0, closestIndex + direction),
    );

    carousel.scrollTo({
      left: itemPositions[targetIndex],
      behavior: "smooth",
    });
  };

  return (
    <section className={styles.workCompany} aria-labelledby={`work-${company}`}>
      <h2
        id={`work-${company}`}
        className={`${styles.writingHeading} ${styles.workHeading}`}
      >
        <span className={styles.workHeadingCopy}>
          <span>
            {company === "SportAI" ? (
              <Link href="/sportai">
                <a className={styles.workHeadingLink}>{company}</a>
              </Link>
            ) : (
              company
            )}
          </span>
          <span className={styles.workHeadingDates}>{dates}</span>
        </span>
      </h2>
      <p className={styles.workDescription}>{description}</p>
      {images.length > 1 && (
        <div
          className={styles.carouselControls}
          aria-label={`${company} carousel controls`}
        >
          <button
            className={styles.carouselButton}
            type="button"
            onClick={() => scrollCarousel(-1)}
            aria-label={`Show previous ${company} work`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            className={styles.carouselButton}
            type="button"
            onClick={() => scrollCarousel(1)}
            aria-label={`Show more ${company} work`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      )}
      <div
        ref={carouselRef}
        className={styles.workCarousel}
        aria-label={`${company} work`}
        tabIndex={images.length > 1 ? 0 : undefined}
      >
        {images.map((image) =>
          image.type === "video" ? (
            <video
              src={image.src}
              poster={image.poster}
              aria-label={image.alt}
              autoPlay
              muted
              loop
              playsInline
              preload={image.preload || "metadata"}
              key={image.src}
              role="button"
              tabIndex={0}
              aria-haspopup="dialog"
              onKeyDown={(event) => handleMediaKeyDown(event, image)}
              onClick={() => onImageSelect({
                ...image,
                id: `${company}-${image.src}`,
                caption: image.alt,
                image: image.src,
              })}
            />
          ) : (
            <img
              src={image.src}
              alt={image.alt}
              loading="lazy"
              key={image.src}
              role="button"
              tabIndex={0}
              aria-haspopup="dialog"
              onKeyDown={(event) => handleMediaKeyDown(event, image)}
              onClick={() => onImageSelect({
                ...image,
                id: `${company}-${image.src}`,
                caption: image.alt,
                image: image.src,
              })}
            />
          ),
        )}
      </div>
    </section>
  );
}

function RecognitionMessage({ review, index, reduceMotion }) {
  return (
    <motion.div
      className={styles.chatBubble}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.92, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 26,
        delay: reduceMotion ? 0 : 0.52 + index * 0.1,
      }}
    >
      <p className={styles.chatBubbleText}>{review.text}</p>
      <p className={styles.chatBubbleSubtitle}>— {review.by}</p>
    </motion.div>
  );
}

function HometownTime() {
  const [hometownTime, setHometownTime] = useState(null);

  useEffect(() => {
    let timeoutId;

    const updateTime = () => {
      const now = new Date();
      setHometownTime(now);
      const msUntilNextMinute = 60_000 - (now.getTime() % 60_000);
      timeoutId = window.setTimeout(updateTime, msUntilNextMinute);
    };

    updateTime();

    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!hometownTime) return null;

  return (
    <span>
      <time dateTime={hometownTime.toISOString()}>
        {hometownTimeFormatter.format(hometownTime)}
      </time>{" "}
      in Ft. Lauderdale, Florida
    </span>
  );
}

function HomePage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isAvatarHovered, setIsAvatarHovered] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const reduceMotion = useReducedMotion();
  const [selectedArtifact, setSelectedArtifact] = useState(null);
  const [isClosing, setIsClosing] = useState(false);
  const [closingDirection, setClosingDirection] = useState(null);
  const [procoreTooltipShakeKey, setProcoreTooltipShakeKey] = useState(0);
  const recognitionRef = useRef(null);
  const recognitionStartRef = useRef(null);
  const [floating, setFloating] = useState(false);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCurrentRef = useRef(null);
  const closeTimerRef = useRef(null);
  const isClosingRef = useRef(false);
  const navigationArtifactRef = useRef(null);
  const navigationRequestRef = useRef(0);
  const {
    imageRef,
    imageStyle,
    isPanning,
    isZoomAnimating,
    isZoomed,
    onImageClick,
    onImagePointerCancel,
    onImagePointerDown,
    onImagePointerMove,
    onImagePointerUp,
    panBy,
  } = useViewerZoom(selectedArtifact?.id);
  const minSwipeDistance = 50;
  const minVerticalDismissDistance = 12;
  const isLightboxOpen = selectedArtifact !== null;

  const closeLightbox = useCallback((direction = null) => {
    if (isClosingRef.current) return;

    isClosingRef.current = true;
    navigationRequestRef.current += 1;
    navigationArtifactRef.current = null;
    setClosingDirection(direction);
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setSelectedArtifact(null);
      setIsClosing(false);
      setClosingDirection(null);
      isClosingRef.current = false;
    }, direction ? 240 : 300);
  }, []);

  const showArtifact = useCallback((artifact) => {
    navigationArtifactRef.current = artifact;
    const request = navigationRequestRef.current + 1;
    navigationRequestRef.current = request;

    if (isViewerMediaReady(artifact)) {
      setSelectedArtifact(artifact);
      return;
    }

    preloadViewerMedia(artifact).then((isReady) => {
      if (!isReady || navigationRequestRef.current !== request || isClosingRef.current) return;
      setSelectedArtifact(artifact);
    });
  }, []);

  const navigateToPrevious = useCallback(() => {
    if (selectedArtifact === null) return;
    const navigationArtifact = navigationArtifactRef.current || selectedArtifact;
    const currentIndex = carouselMedia.findIndex(
      (artifact) => artifact.id === navigationArtifact.id,
    );
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : carouselMedia.length - 1;
    showArtifact(carouselMedia[prevIndex]);
  }, [selectedArtifact, showArtifact]);

  const navigateToNext = useCallback(() => {
    if (selectedArtifact === null) return;
    const navigationArtifact = navigationArtifactRef.current || selectedArtifact;
    const currentIndex = carouselMedia.findIndex(
      (artifact) => artifact.id === navigationArtifact.id,
    );
    const nextIndex = currentIndex < carouselMedia.length - 1 ? currentIndex + 1 : 0;
    showArtifact(carouselMedia[nextIndex]);
  }, [selectedArtifact, showArtifact]);

  useEffect(() => {
    if (selectedArtifact === null) return;

    navigationArtifactRef.current = selectedArtifact;
    const currentIndex = carouselMedia.findIndex(
      (artifact) => artifact.id === selectedArtifact.id,
    );
    const previousIndex = currentIndex > 0 ? currentIndex - 1 : carouselMedia.length - 1;
    const nextIndex = currentIndex < carouselMedia.length - 1 ? currentIndex + 1 : 0;

    preloadViewerMedia(carouselMedia[previousIndex]);
    preloadViewerMedia(carouselMedia[nextIndex]);
  }, [selectedArtifact]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (selectedArtifact === null) return;

      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigateToPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        navigateToNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedArtifact, navigateToPrevious, navigateToNext, closeLightbox]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
  }, []);

  useEffect(() => {
    if (!isLightboxOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousOverscrollBehavior =
      document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overscrollBehavior =
        previousOverscrollBehavior;
      previousFocusRef.current?.focus?.();
    };
  }, [isLightboxOpen]);

  const handleArtifactClick = (artifact) => {
    previousFocusRef.current = document.activeElement;
    isClosingRef.current = false;
    setIsClosing(false);
    setClosingDirection(null);
    navigationRequestRef.current += 1;
    navigationArtifactRef.current = artifact;
    setSelectedArtifact(artifact);
  };

  const onTouchStart = (event) => {
    if (isZoomed) {
      touchStartRef.current = null;
      touchCurrentRef.current = null;
      return;
    }
    const touch = event.targetTouches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    touchCurrentRef.current = null;
  };

  const onTouchMove = (event) => {
    if (isZoomed) return;
    const touch = event.targetTouches[0];
    touchCurrentRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = () => {
    if (isZoomed) return;
    const start = touchStartRef.current;
    const end = touchCurrentRef.current;
    touchStartRef.current = null;
    touchCurrentRef.current = null;

    if (start === null || end === null) return;

    const distanceX = start.x - end.x;
    const distanceY = start.y - end.y;

    if (
      Math.abs(distanceY) > minVerticalDismissDistance &&
      Math.abs(distanceY) > Math.abs(distanceX)
    ) {
      closeLightbox(distanceY > 0 ? "up" : "down");
    } else if (distanceX > minSwipeDistance) {
      navigateToNext();
    } else if (distanceX < -minSwipeDistance) {
      navigateToPrevious();
    }
  };

  const onViewerWheel = (event) => {
    if (isZoomed) {
      event.preventDefault();
      panBy(-event.deltaX, -event.deltaY);
      return;
    }

    const verticalDelta = Math.abs(event.deltaY);
    const horizontalDelta = Math.abs(event.deltaX);

    if (
      verticalDelta < 2 ||
      verticalDelta <= horizontalDelta ||
      isClosingRef.current
    ) return;

    event.preventDefault();
    closeLightbox(event.deltaY > 0 ? "up" : "down");
  };
  const toggleReviews = () => {
    if (showReviews && floating) {
      // Return to the original heading before removing the messages below it.
      recognitionRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
    setFloating(false);
    setShowReviews(!showReviews);
  };

  const handleWritingClick = (event) => {
    event.preventDefault();

    const writingSection = document.getElementById("writing");
    if (!writingSection) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.history.pushState(null, "", "#writing");
    writingSection.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  useEffect(() => {
    if (!showReviews) return;
    const section = recognitionRef.current;
    const heading = section.querySelector("h2");
    section.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "auto" : "smooth",
    });

    // Observe the original position, since the heading itself stays in view.
    const inset = parseFloat(getComputedStyle(heading).top) || 12;
    const observer = new IntersectionObserver(([entry]) => {
      setFloating(!entry.isIntersecting && entry.boundingClientRect.top < inset);
    }, { rootMargin: `-${inset}px 0px 0px` });
    observer.observe(recognitionStartRef.current);
    return () => observer.disconnect();
  }, [showReviews, reduceMotion]);

  useEffect(() => {
    // Trigger animation after component mounts
    setIsLoaded(true);

    // Allow normal page scrolling.
    document.body.classList.add("loaded");
  }, []);

  return (
    <div className={`${styles.container} ${isLoaded ? styles.loaded : ""}`}>
      <div className={styles.linkOrnaments} aria-hidden="true">
        <div
          className={`${styles.linkOrnament} ${styles.jewelBallsOrnament}`}
        >
          <div className={styles.ornamentFloat}>
            <img
              className={styles.ornamentImage}
              src="/balls-jewels.png"
              alt=""
            />
            <img
              className={styles.ornamentShimmer}
              src="/balls-jewels.png"
              alt=""
            />
          </div>
        </div>
        <div className={`${styles.linkOrnament} ${styles.hammerOrnament}`}>
          <div className={styles.ornamentFloat}>
            <img
              className={styles.ornamentImage}
              src="/hammer-jewel.png"
              alt=""
            />
            <img
              className={styles.ornamentShimmer}
              src="/hammer-jewel.png"
              alt=""
            />
          </div>
        </div>
        <div className={`${styles.linkOrnament} ${styles.geicoOrnament}`}>
          <div className={styles.ornamentFloat}>
            <img
              className={styles.ornamentImage}
              src="/geico-jewel.png"
              alt=""
            />
            <img
              className={styles.ornamentShimmer}
              src="/geico-jewel.png"
              alt=""
            />
          </div>
        </div>
      </div>
      <div className={styles.textContainer}>
        <div className={styles.avatarContainer}>
          <button
            type="button"
            className={styles.avatar}
            aria-label="Refresh home page"
            onClick={() => window.location.reload()}
            onMouseEnter={() => setIsAvatarHovered(true)}
            onMouseLeave={() => setIsAvatarHovered(false)}
          >
            <Image
              src="/avatar.webp"
              alt="Danny Ohana"
              width={60}
              height={60}
              priority
            />
            <div
              className={`${styles.avatarShader} ${isAvatarHovered ? styles.avatarShaderVisible : ""}`}
            >
              <LiquidMetal
                style={{ width: "100%", height: "100%", borderRadius: "50%" }}
                image="/safari-pinned-tab.svg"
                colorBack="#E1E1E1"
                colorTint="#00C2FF"
                repetition={4}
                softness={2}
                shiftRed={0}
                shiftBlue={0}
                distortion={2}
                contour={0.3}
                angle={120}
                speed={0.6}
                scale={0.9}
                fit="contain"
              />
            </div>
          </button>
        </div>
        <h1 className={styles.name}>Danny Ohana</h1>
        <p className={styles.subtitle}>
          Design Engineer at{" "}
          <a
            href="https://www.procore.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Procore
          </a>
        </p>
        <div className={styles.description}>
          <div className={styles.descriptionText}>
            <p>
              I design and build software for people working in the real&nbsp;world.
              At{" "}
              <span className={styles.company}>
                <Tooltip
                  content="Work coming soon"
                  id="procore-tooltip"
                  shake
                  tooltipKey={procoreTooltipShakeKey}
                >
                  <span
                    className={`${styles.linkButton} ${styles.procoreLink}`}
                    aria-disabled="true"
                    role="link"
                    tabIndex={0}
                    onClick={() => {
                      setProcoreTooltipShakeKey((key) => key + 1);
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;

                      event.preventDefault();
                      setProcoreTooltipShakeKey((key) => key + 1);
                    }}
                  >
                    Procore
                  </span>
                </Tooltip>,
              </span>{" "}
              I lead design for the Media team, building camera and photo
              tools for construction crews. I’m also exploring new ways for people
              to interact with construction software through Procore&nbsp;AI&nbsp;Go.
            </p>
            <p>
              Previously, I was the founding design engineer at{" "}
              <span className={styles.company}>
                <Tooltip content="See the work" id="sportai-tooltip">
                  <Link href="/sportai">
                    <a
                      aria-describedby="sportai-tooltip"
                      className={`${styles.linkButton} ${styles.sportAiLink}`}
                    >
                      SportAI
                    </a>
                  </Link>
                </Tooltip>,
              </span>{" "}
              a sports analytics startup, and before that I was a full‑stack
              engineer at{" "}
              <span className={styles.company}>
                <Tooltip content="See the work" id="geico-tooltip">
                  <Link href="/geico">
                    <a
                      aria-describedby="geico-tooltip"
                      className={`${styles.linkButton} ${styles.geicoLink}`}
                    >
                      GEICO
                    </a>
                  </Link>
                </Tooltip>.
              </span>
            </p>
            <p>
              You’ll usually find me on my laptop in a coffee shop near
              Fort&nbsp;Lauderdale, building something (or sometimes{" "}
              <span className={styles.company}>
                <Tooltip content="Read my writing" id="writing-tooltip">
                  <a
                    href="#writing"
                    className={styles.linkButton}
                    onClick={handleWritingClick}
                  >
                    writing
                  </a>
                </Tooltip>).
              </span>{" "}
              I’m a self‑teacher and a comedian at&nbsp;heart.
              Where others search for truth, I search for&nbsp;laughs. There’s more
              truth in the laughs&nbsp;anyway.
            </p>
          </div>
          <p className={styles.updatedAt}>Updated Nov 2026</p>
          {/* <div className={styles.lineheight15}>
            <a
              target="_blank"
              href="mailto: danny.ohana@gmail.com"
              className={styles.linkButton}
            >
              <p>Email me</p>
            </a>
          </div> */}
          <nav className={styles.navButtons} aria-label="Explore">
            <Link href="/stack">
              <a className={styles.navButton}>
                Tools I Use <Chevron direction="right" />
              </a>
            </Link>
            <Link href="/design-index">
              <a className={styles.navButton}>
                Design Index <Chevron direction="right" />
              </a>
            </Link>
            <Link href="/hn">
              <a className={styles.navButton}>
                Hacker News Reader <Chevron direction="right" />
              </a>
            </Link>
          </nav>
          <section
            ref={recognitionRef}
            className={styles.recognitionSection}
            aria-label="Recognition"
          >
            <span ref={recognitionStartRef} className={styles.recognitionStart} aria-hidden="true" />
            <h2
              className={styles.reviewsButtonWrapper}
              data-open={showReviews}
              data-floating={floating}
            >
              <button
                onClick={toggleReviews}
                type="button"
                aria-expanded={showReviews}
                className={styles.reviewsButton}
              >
                <span>Recognition</span>
                <span className={styles.reviewsCaret}>
                  <Chevron direction="down" />
                </span>
              </button>
            </h2>
            {showReviews && (
              <div className={styles.reviewsSection}>
                <div className={styles.typing} aria-hidden="true">
                  <span /><span /><span />
                </div>
                {reviews.map((review, index) => (
                  <RecognitionMessage
                    key={review.by}
                    review={review}
                    index={index}
                    reduceMotion={reduceMotion}
                  />
                ))}
                <motion.div
                  className={styles.receipt}
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: reduceMotion ? 0 : 0.7 + reviews.length * 0.1 }}
                >
                  Read
                </motion.div>
              </div>
            )}
          </section>
          <section className={styles.workSection} aria-label="Selected work">
            {workByCompany.map((company) => (
              <WorkCarousel
                key={company.company}
                {...company}
                onImageSelect={handleArtifactClick}
              />
            ))}
          </section>
          <section
            id="writing"
            className={styles.writingSection}
            aria-labelledby="writing-heading"
          >
            <h2 id="writing-heading" className={styles.writingHeading}>
              Writing
            </h2>
            <div className={styles.writingGroups}>
              {writingByYear.map(({ year, articles }) => (
                <div className={styles.writingGroup} key={year}>
                  <h3 className={styles.writingYear}>{year}</h3>
                  <ul className={styles.writingList}>
                    {articles.map((article) => {
                      const isInternal = article.external === false;
                      const content = (
                        <>
                          <span className={styles.writingCopy}>
                            <span className={styles.writingTitle}>
                              {article.title}
                              {isSubstackUrl(article.url) && (
                                <SubstackIcon
                                  className={styles.substackIcon}
                                />
                              )}
                            </span>
                            {article.subtitle && (
                              <span className={styles.writingSubtitle}>
                                {article.subtitle}
                              </span>
                            )}
                          </span>
                          {article.image && (<span
                            className={styles.writingPreview}
                            aria-hidden="true"
                          >
                            <Image
                              className={styles.writingPreviewImage}
                              src={article.image.src}
                              alt=""
                              width={article.image.width}
                              height={article.image.height}
                              layout="responsive"
                              sizes="144px"
                            />
                          </span>)}
                        </>
                      );

                      return (
                        <li className={styles.writingItem} key={article.url}>
                          {isInternal ? (
                            <Link href={article.url}>
                              <a className={styles.writingLink}>{content}</a>
                            </Link>
                          ) : (
                            <a
                              className={styles.writingLink}
                              href={article.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {content}
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
          <footer className={styles.hometownTime} aria-label="Local time">
            <HometownTime />
            <a href="mailto:danny.ohana@gmail.com">Send a message</a>
            <nav className={styles.onlineLinks} aria-label="Social profiles">
              <a
                href="https://x.com/ohanaspeaking"
                target="_blank"
                rel="noopener noreferrer"
              >
                X (Twitter)
              </a>
              <a
                href="https://github.com/ohana23"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/danielohana/"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
            </nav>
          </footer>
        </div>
      </div>
      {selectedArtifact && (
        <div
          className={`${artifactStyles.lightbox} ${isClosing ? artifactStyles.lightboxClosing : ""} ${closingDirection === "up" ? artifactStyles.lightboxScrollClosingUp : closingDirection === "down" ? artifactStyles.lightboxScrollClosingDown : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Media viewer"
          onClick={() => closeLightbox()}
          onWheel={onViewerWheel}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <div className={artifactStyles.lightboxBackdrop} aria-hidden="true" />
          <div className={artifactStyles.counter} aria-live="polite">
            {carouselMedia.findIndex((artifact) => artifact.id === selectedArtifact.id) + 1}/{carouselMedia.length}
          </div>
          <button ref={closeButtonRef} className={artifactStyles.closeButton} onClick={(event) => { event.stopPropagation(); closeLightbox(); }} aria-label="Close media viewer">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <button className={`${artifactStyles.navButton} ${artifactStyles.navPrevious}`} onClick={(event) => { event.stopPropagation(); navigateToPrevious(); }} aria-label="Previous media item">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button className={`${artifactStyles.navButton} ${artifactStyles.navNext}`} onClick={(event) => { event.stopPropagation(); navigateToNext(); }} aria-label="Next media item">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <div className={`${artifactStyles.lightboxContent} ${isClosing ? artifactStyles.lightboxContentClosing : ""}`}>
            <div className={artifactStyles.lightboxImageWrapper}>
              <div className={artifactStyles.lightboxImageContainer}>
                {selectedArtifact.type === "video" ? (
                  <video
                    key={selectedArtifact.id}
                    src={selectedArtifact.image}
                    poster={selectedArtifact.poster}
                    aria-label={selectedArtifact.caption}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload={selectedArtifact.preload || "metadata"}
                    className={artifactStyles.lightboxImage}
                    style={{ objectFit: "contain" }}
                    onClick={(event) => event.stopPropagation()}
                  />
                ) : (
                  <img
                    ref={imageRef}
                    src={selectedArtifact.image}
                    alt={selectedArtifact.caption}
                    className={`${artifactStyles.lightboxImage} ${isZoomed ? artifactStyles.lightboxImageZoomed : ""} ${isZoomAnimating ? artifactStyles.lightboxImageZoomAnimating : ""} ${isPanning ? artifactStyles.lightboxImagePanning : ""}`}
                    decoding="sync"
                    draggable="false"
                    style={imageStyle}
                    onClick={onImageClick}
                    onPointerDown={onImagePointerDown}
                    onPointerMove={onImagePointerMove}
                    onPointerUp={onImagePointerUp}
                    onPointerCancel={onImagePointerCancel}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HomePage;
