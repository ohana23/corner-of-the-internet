import { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import stackStyles from "../stack.module.css";
import ProfileHomeButton from "../components/ProfileHomeButton";
import { stack } from "../data/stack";

function DeviceIcon({ device }) {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" fill="currentColor">
      {device === "airpods" &&
        [false, true].map((mirror) => (
          <g
            key={String(mirror)}
            transform={mirror ? "translate(28 0) scale(-1 1)" : undefined}
          >
            <path d="M2 8a5 5 0 0 1 5-5q3 0 4 3h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2q-1 2-2.8 2L6 23a1.8 1.8 0 0 1-3.6-.5l1.3-10.7A5 5 0 0 1 2 8Z" />
            <rect
              x="4"
              y="6"
              width="2"
              height="4"
              rx="1"
              fill="var(--background-color)"
            />
          </g>
        ))}
      {device === "watch" && (
        <>
          <path d="M9 1h10l1 5H8zm-1 21h12l-1 5H9z" />
          <rect x="5" y="4.5" width="18" height="19" rx="5" />
          <rect x="23" y="9" width="1.6" height="4" rx=".8" />
          <path
            d="M14 8v6l4 2"
            fill="none"
            stroke="var(--background-color)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {device === "phone" && (
        <path
          fillRule="evenodd"
          d="M10 1h8q4 0 4 4v18q0 4-4 4h-8q-4 0-4-4V5q0-4 4-4Zm2 2a1 1 0 0 0 0 2h4a1 1 0 0 0 0-2Zm-1 20a.7.7 0 0 0 0 1.4h6a.7.7 0 0 0 0-1.4Z"
        />
      )}
      {device === "blender" && (
        <path
          fillRule="evenodd"
          d="M7 2q7-2 14 0v2H7zm0 3h14l-2 11H9zm2 12h10l2 7q0 2-2 2H9q-2 0-2-2zm5 3a1.6 1.6 0 1 0 .01 0Z"
        />
      )}
    </svg>
  );
}

function StackPage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [platformFilter, setPlatformFilter] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);
  const sortedStack = useMemo(
    () => [...stack].sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );
  const filteredStack = useMemo(
    () =>
      platformFilter
        ? sortedStack.filter((item) =>
            item.platforms
              .split(", ")
              .some((p) => p.toLowerCase() === platformFilter),
          )
        : sortedStack,
    [sortedStack, platformFilter],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.classList.add("loaded");
    document.body.classList.add("stack-page");
    setIsLoaded(true);

    return () => document.body.classList.remove("stack-page");
  }, []);

  useEffect(() => {
    if (!filterOpen) return;
    const handleClick = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [filterOpen]);

  return (
    <>
      <Head>
        <title>Tools I Use — Danny Ohana</title>
        <meta
          name="description"
          content="The software, hardware, and services Danny Ohana uses."
        />
      </Head>
      <main
        className={`${stackStyles.page} ${isLoaded ? stackStyles.loaded : ""}`}
      >
        <header className={stackStyles.pageHeader}>
          <div className={stackStyles.profileHomeButton}>
            <ProfileHomeButton />
          </div>
          <h1 className={stackStyles.pageTitle}>Tools I Use</h1>
        </header>

        <div className={stackStyles.tableWrap}>
          <table className={stackStyles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>
                  <div
                    ref={filterRef}
                    className={stackStyles.platformFilterWrap}
                  >
                    <button
                      type="button"
                      className={stackStyles.platformFilterButton}
                      onClick={() => setFilterOpen((prev) => !prev)}
                      aria-expanded={filterOpen}
                      aria-haspopup="menu"
                    >
                      {platformFilter === "macos"
                        ? "macOS"
                        : platformFilter === "ios"
                          ? "iOS"
                          : platformFilter === "physical"
                            ? "Physical"
                            : "Platforms"}
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{
                          transform: filterOpen ? "rotate(180deg)" : "none",
                          transition: "transform 0.15s ease",
                        }}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                    {filterOpen && (
                      <div className={stackStyles.platformDropdown} role="menu">
                        {[
                          {
                            label: "macOS",
                            key: "macos",
                          },
                          {
                            label: "iOS",
                            key: "ios",
                          },
                          {
                            label: "Physical",
                            key: "physical",
                          },
                        ].map((opt) => (
                          <button
                            type="button"
                            key={opt.key}
                            role="menuitemradio"
                            aria-checked={platformFilter === opt.key}
                            className={`${stackStyles.platformPill} ${
                              platformFilter === opt.key
                                ? stackStyles.platformPillActive
                                : ""
                            }`}
                            onClick={() => {
                              setPlatformFilter((prev) =>
                                prev === opt.key ? null : opt.key,
                              );
                              setFilterOpen(false);
                            }}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredStack.map((item, index) => (
                <tr key={`${item.name}-${index}`}>
                  <td>
                    <span className={stackStyles.nameCell}>
                      <span
                        className={stackStyles.logoSquare}
                        aria-hidden="true"
                      >
                        {item.device ? (
                          <DeviceIcon device={item.device} />
                        ) : (
                          <>
                            <img
                              src={item.appIcon || item.logo}
                              alt=""
                              className={stackStyles.logoImage}
                              loading="lazy"
                              onError={(e) => {
                                const img = e.currentTarget;
                                const currentSrc = img.getAttribute("src");
                                const fallbackChain = [
                                  item.appIcon,
                                  item.logo,
                                  item.logoFallback,
                                ].filter(Boolean);
                                const currentIndex =
                                  fallbackChain.indexOf(currentSrc);
                                const nextSrc = fallbackChain[currentIndex + 1];

                                if (nextSrc) {
                                  img.src = nextSrc;
                                  return;
                                }
                                img.style.display = "none";
                                const fallback = img.nextElementSibling;
                                if (fallback)
                                  fallback.style.display = "inline-flex";
                              }}
                            />
                            <span className={stackStyles.logoFallback}>
                              {item.name.charAt(0).toUpperCase()}
                            </span>
                          </>
                        )}
                      </span>
                      <span>{item.name}</span>
                    </span>
                  </td>
                  <td>{item.description}</td>
                  <td>
                    <span className={stackStyles.platformPills}>
                      {item.platforms.split(", ").map((platform) => (
                        <span
                          key={platform}
                          className={stackStyles.platformPill}
                        >
                          {platform}
                        </span>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}

export default StackPage;
