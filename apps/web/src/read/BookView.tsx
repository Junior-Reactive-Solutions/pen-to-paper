import {
  ArrowsIn,
  ArrowsOut,
  CaretLeft,
  CaretRight,
  LockSimple,
  TextAa,
  X,
} from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { PillTabs, useReducedMotion } from "@ptp/ui/motion";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, animate, motion, useMotionValue, type MotionValue } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { RichText } from "../features/RichText";
import { usePageMeta } from "../hooks/usePageMeta";
import { ApiError } from "../lib/http";
import {
  publicChapterQuery,
  usePublicBook,
  usePublicChapter,
  type PublicChapter,
} from "../lib/public";
import { chapterName } from "./ReadBook";
import { CARD_AWAY, CARD_REST_MS, CARD_SLIDE_S, TitleCard, type ChapterChange } from "./TitleCard";
import { clipPath, dragCompletes, dragProgress, foldGradient, peelAt } from "./peel";
import {
  clampPage,
  flipPlan,
  pageCount,
  swipeDirection,
  tapDirection,
  type FlipPlan,
  type Turn,
} from "./pages";
import {
  loadPrefs,
  readProgress,
  SIZES,
  savePrefs,
  saveProgress,
  scopeOf,
  type ReaderPrefs,
  type ReaderSize,
  type ReaderTheme,
} from "./reader";

const THEMES = [
  { id: "paper", label: "Paper" },
  { id: "sepia", label: "Sepia" },
  { id: "night", label: "Night" },
] as const;

/** Space between columns of the flow; never seen, as each page shows one column. */
const GAP = 64;
/** Wide enough for two pages side by side. */
const SPREAD_AT = 900;
/** Seconds for a whole page turn; a turn let go part way takes its share of it. */
const TURN_S = 0.9;
/** The bare back of a phone's single page. */
const BLANK = -1;
/** How long the controls stay up after the reader last touched anything. */
const CHROME_IDLE_MS = 3500;

interface Geometry {
  perView: 1 | 2;
  /** One page, outside its margins. */
  pageW: number;
  pageH: number;
  /** The text block inside a page. */
  textW: number;
  textH: number;
  padX: number;
  padY: number;
}

function geometry(w: number, h: number): Geometry {
  const perView = w >= SPREAD_AT ? 2 : 1;
  // A spread sits in the middle with room around it; a phone page fills the screen.
  const pageW = perView === 2 ? Math.min((w - 96) / 2, 620) : w;
  const pageH = perView === 2 ? Math.min(h - 150, pageW * 1.42) : h;
  const padX = perView === 2 ? 56 : Math.max(22, Math.min(40, w * 0.07));
  const padY = perView === 2 ? 56 : 76;
  return {
    perView,
    pageW,
    pageH,
    textW: Math.max(1, pageW - padX * 2),
    textH: Math.max(1, pageH - padY * 2 - 24),
    padX,
    padY,
  };
}

/**
 * The book view: the chapter laid out as real pages that fill the screen and turn like paper.
 * Swipe or tap the edge of a page on a phone, use the arrow keys on a laptop, and leave with the
 * X or Escape. A finger can also drag the corner and let it fall back. Between
 * chapters the pages slide away to a title card, which rests and then slides away too. With reduced
 * motion pages and chapters change at once.
 */
export function BookView() {
  const { slug = "", chapterId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const book = usePublicBook(slug);
  const chapter = usePublicChapter(slug, chapterId);
  const reduced = useReducedMotion();
  const [prefs, setPrefs] = useState<ReaderPrefs>(loadPrefs);
  const [settings, setSettings] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [full, setFull] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  // Held in state, not a ref, so the pages are counted as soon as the text is first laid out.
  const [measure, setMeasure] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);
  const [flip, setFlip] = useState<FlipPlan | null>(null);
  // How far the sheet has been peeled, 0 to 1. A turn back runs from 1 to 0.
  const peel = useMotionValue(0);
  const settling = useRef<{ stop: () => void } | null>(null);
  useEffect(() => () => settling.current?.stop(), []);
  const client = useQueryClient();
  const [change, setChange] = useState<ChapterChange | null>(null);
  // Where the pages and the title card stand, sideways, while one slides over the other.
  const pagesX = useMotionValue("0%");
  const cardX = useMotionValue("0%");
  const placedFor = useRef<string | null>(null);
  const at = useRef(0);
  // The pages are only known once the text has been laid out; until then the place is not saved.
  const [measuredFor, setMeasuredFor] = useState<string | null>(null);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const exitTo = `/read/n/${slug}/${chapterId}`;

  usePageMeta({
    title: `${chapter.data?.title || "Chapter"} | ${book.data?.title ?? "Pen to Paper"}`,
  });

  const g = geometry(size.w, size.h);
  const fromEnd = (location.state as { at?: string } | null)?.at === "end";

  // Follow the size of the screen.
  useLayoutEffect(() => {
    const read = () => {
      const el = stage.current;
      setSize({
        w: el?.clientWidth || window.innerWidth,
        h: el?.clientHeight || window.innerHeight,
      });
    };
    const frame = requestAnimationFrame(read);
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", read);
    };
  }, []);

  // Count the pages whenever the text, its size or the screen changes, keeping the reader's place.
  useLayoutEffect(() => {
    const el = measure;
    if (!el || !chapter.data) return;
    const count = () => {
      const n = pageCount(el.scrollWidth, g.textW, GAP);
      // A new chapter opens where the reader stopped, or at its end when they turned back into it.
      if (placedFor.current !== chapterId) {
        placedFor.current = chapterId;
        const saved = readProgress(slug);
        at.current = fromEnd ? 1 : saved?.chapterId === chapterId ? saved.at : 0;
      }
      setPages(n);
      setPage(clampPage(Math.round(at.current * (n - 1)), n, g.perView));
      setMeasuredFor(chapterId);
    };
    const frame = requestAnimationFrame(count);
    void document.fonts?.ready.then(count);
    return () => cancelAnimationFrame(frame);
  }, [measure, chapter.data, chapterId, slug, fromEnd, g.textW, g.textH, g.perView, prefs.size]);

  // Remember the place, as a fraction so it survives a change of text size or screen. Only the
  // reader's own turns move it: re-counting the pages (fonts arriving, a resize) must not, or
  // rounding would creep the place towards the start or the end.
  const moved = useRef(false);
  const goTo = useCallback(
    (p: number) => {
      moved.current = true;
      setPage(clampPage(p, pages, g.perView));
    },
    [pages, g.perView],
  );
  useEffect(() => {
    if (!chapter.data || measuredFor !== chapterId) return;
    if (moved.current) {
      moved.current = false;
      at.current = pages > 1 ? page / (pages - 1) : 0;
    }
    saveProgress(slug, { chapterId, at: at.current });
  }, [slug, chapterId, page, pages, chapter.data, measuredFor]);

  // Controls fade away while reading and come back at a touch.
  const wake = useCallback(() => {
    setChrome(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setChrome(false), CHROME_IDLE_MS);
  }, []);
  useEffect(() => {
    idle.current = setTimeout(() => setChrome(false), CHROME_IDLE_MS);
    return () => clearTimeout(idle.current);
  }, []);

  useEffect(() => {
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFull);
    return () => document.removeEventListener("fullscreenchange", onFull);
  }, []);

  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
    navigate(exitTo);
  }, [navigate, exitTo]);

  /** Carry the sheet the rest of the way, then either keep the new page or leave the old one. */
  const settle = useCallback(
    (plan: FlipPlan, t: Turn, finish: boolean, flick = false) => {
      const end = (t === "next") === finish ? 1 : 0;
      const left = Math.abs(end - peel.get());
      settling.current = animate(peel, end, {
        duration: Math.max(0.18, TURN_S * left),
        ease: flick ? "easeOut" : "easeInOut",
        onComplete: () => {
          if (finish) goTo(plan.to);
          setFlip(null);
        },
      });
    },
    [peel, goTo],
  );

  const openChapter = useCallback(
    (t: Turn, id: string) => {
      const go = () =>
        navigate(
          `/read/n/${slug}/${id}/pages`,
          t === "prev" ? { state: { at: "end" } } : undefined,
        );
      const row = book.data?.chapters.find((r) => r.id === id);
      // A chapter that must be bought opens on a note, not on pages, so it gets no card.
      if (reduced || !row || row.locked) return go();
      void client.prefetchQuery(publicChapterQuery(slug, id));
      setChange({ turn: t, id, name: chapterName(row), title: row.title || null, phase: "in" });
      const onward = t === "next";
      pagesX.set("0%");
      cardX.set(onward ? "0%" : CARD_AWAY);
      settling.current = animate(onward ? pagesX : cardX, onward ? CARD_AWAY : "0%", {
        duration: CARD_SLIDE_S,
        ease: "easeInOut",
        onComplete: () => {
          // The new pages wait under the card, or off to the left when turning back.
          pagesX.set(onward ? "16%" : CARD_AWAY);
          setChange((was) => was && { ...was, phase: "rest" });
          go();
        },
      });
    },
    [navigate, slug, book.data, reduced, client, pagesX, cardX],
  );

  // The card rests long enough to read, then leaves once the new chapter is laid out beneath it.
  const phase = change?.phase;
  useEffect(() => {
    if (phase !== "rest") return;
    const timer = setTimeout(
      () => setChange((was) => was && { ...was, phase: "out" }),
      CARD_REST_MS,
    );
    return () => clearTimeout(timer);
  }, [phase]);
  const leaving = change?.phase === "out" && change.id === chapterId ? change.turn : null;
  const ready = measuredFor === chapterId || chapter.isError;
  useEffect(() => {
    if (!leaving || !ready) return;
    const options = { duration: CARD_SLIDE_S, ease: "easeInOut" as const };
    const under = animate(pagesX, "0%", { ...options, onComplete: () => setChange(null) });
    const card = leaving === "next" ? animate(cardX, CARD_AWAY, options) : null;
    return () => {
      under.stop();
      card?.stop();
    };
  }, [leaving, ready, pagesX, cardX]);

  const turn = useCallback(
    (t: Turn) => {
      if (change) {
        // An eager reader can cut the card's rest short.
        if (change.phase === "rest") setChange({ ...change, phase: "out" });
        return;
      }
      if (flip || !chapter.data) return;
      const c = chapter.data;
      if (t === "next" && page + g.perView >= pages) {
        if (c.nextId) openChapter("next", c.nextId);
        return;
      }
      if (t === "prev" && page === 0) {
        if (c.previousId) openChapter("prev", c.previousId);
        return;
      }
      const plan = flipPlan(page, t, g.perView);
      if (reduced) goTo(plan.to);
      else {
        peel.set(t === "next" ? 0 : 1);
        setFlip(plan);
        settle(plan, t, true);
      }
    },
    [change, openChapter, flip, chapter.data, page, g.perView, pages, reduced, goTo, peel, settle],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const next = ["ArrowRight", "PageDown", " "].includes(e.key);
      const prev = ["ArrowLeft", "PageUp"].includes(e.key);
      if (next || prev) {
        e.preventDefault();
        turn(next ? "next" : "prev");
      } else if (change && e.key !== "Escape") return;
      else if (e.key === "Home") goTo(0);
      else if (e.key === "End") goTo(pages - 1);
      else if (e.key === "Escape") {
        if (settings) setSettings(false);
        else exit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn, exit, settings, pages, goTo, change]);

  // A finger (or a mouse) drags the page and it follows; a short swipe or a tap near the edge turns
  // it. At the ends of a chapter there is no sheet to drag, so the swipe alone changes chapter.
  const down = useRef<{ x: number; y: number; type: string } | null>(null);
  const drag = useRef<{ plan: FlipPlan; turn: Turn; x: number; t: number; v: number } | null>(null);
  const onPointerDown = (e: ReactPointerEvent) => {
    if (drag.current) return;
    down.current = { x: e.clientX, y: e.clientY, type: e.pointerType };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const from = down.current;
    if (!from || reduced || !c) return;
    const dx = e.clientX - from.x;
    const held = drag.current;
    if (held) {
      held.v = (e.clientX - held.x) / Math.max(1, e.timeStamp - held.t);
      held.x = e.clientX;
      held.t = e.timeStamp;
      const done = dragProgress(dx, held.turn, g.pageW, g.perView);
      peel.set(held.turn === "next" ? done : 1 - done);
      return;
    }
    if (flip || change || Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - from.y) * 1.5)
      return;
    const t: Turn = dx < 0 ? "next" : "prev";
    if (t === "next" ? page + g.perView >= pages : page === 0) return;
    const plan = flipPlan(page, t, g.perView);
    drag.current = { plan, turn: t, x: e.clientX, t: e.timeStamp, v: 0 };
    peel.set(t === "next" ? 0 : 1);
    setFlip(plan);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerCancel = () => {
    const held = drag.current;
    drag.current = null;
    down.current = null;
    if (held) settle(held.plan, held.turn, false, true);
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = down.current;
    const held = drag.current;
    down.current = null;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (held) {
      const done = dragProgress(dx, held.turn, g.pageW, g.perView);
      return settle(held.plan, held.turn, dragCompletes(done, dx, held.turn, held.v), true);
    }
    const swipe = d.type === "mouse" ? null : swipeDirection(dx, dy);
    if (swipe) return turn(swipe);
    if (Math.hypot(dx, dy) > 10) return;
    const box = stage.current?.getBoundingClientRect();
    const tap = box ? tapDirection(e.clientX - box.left, box.width) : null;
    if (tap) turn(tap);
    else if (chrome) setChrome(false);
    else wake();
  };

  const update = (next: ReaderPrefs) => {
    setPrefs(next);
    savePrefs(next);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const sepia = prefs.theme === "sepia";
  const desk = sepia ? "bg-paper" : "bg-sepia-wash";
  const paper = sepia ? "bg-sepia-wash" : "bg-page";
  const c = chapter.data;

  let body: ReactNode;
  if (chapter.isPending || book.isPending) {
    // Between chapters the title card covers the wait.
    body = change ? null : <Notice>Opening the book…</Notice>;
  } else if (!c) {
    const status = chapter.error instanceof ApiError ? chapter.error.status : 0;
    body =
      status === 402 ? (
        <Notice>
          <Icon icon={LockSimple} size="lg" weight="duotone" />
          <p className="mt-3 font-heading text-title italic">
            This chapter is part of the full book
          </p>
          <Link
            to={exitTo}
            className="mt-5 inline-flex rounded-control bg-ink px-5 py-2.5 text-paper"
          >
            See how to unlock it
          </Link>
        </Notice>
      ) : (
        <Notice>
          This chapter is not available.{" "}
          <Link to={`/read/n/${slug}`} className="underline">
            Back to the book
          </Link>
        </Notice>
      );
  } else {
    const flow = <Flow chapter={c} g={g} prefs={prefs} />;
    const nextRow = book.data?.chapters.find((r) => r.id === c.nextId);
    const endNote = (
      <div className="grid h-full place-items-center text-center">
        <div>
          <span aria-hidden="true" className="font-heading text-title text-sepia-muted">
            ~
          </span>
          <p className="mt-2 text-small text-sepia">
            {nextRow
              ? `Turn the page for ${chapterName(nextRow)}${nextRow.title ? `: ${nextRow.title}` : ""}`
              : "The end"}
          </p>
        </div>
      </div>
    );
    const face = (i: number) => (
      <PageFace i={i} pages={pages} g={g} paper={paper} flow={flow} endNote={endNote} />
    );
    // Onward, the old pages slide off the card. Back, the earlier pages slide in over it.
    const pagesOnTop = change && (change.turn === "next") === (change.phase === "in");
    const shown = flip ? flip.under : g.perView === 2 ? [page, page + 1] : [page];
    body = (
      <>
        {/* An unseen copy of the text, laid out in columns, tells us how many pages there are. */}
        <div aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0">
          <div ref={setMeasure} style={flowStyle(g, prefs)} className={FLOW_CLASS}>
            <FlowContent chapter={c} />
          </div>
        </div>

        <div
          className={`[grid-area:1/1] ${change ? "relative overflow-hidden" : ""} ${pagesOnTop ? "z-[3]" : ""}`}
        >
          <motion.div style={{ x: pagesX }}>
            <motion.div
              key={chapterId}
              initial={reduced || change ? false : { opacity: 0, x: fromEnd ? -24 : 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="relative flex"
              style={{ width: g.pageW * g.perView, height: g.pageH }}
            >
              {shown.map((i, n) => (
                <div
                  key={`${n}-${i}`}
                  className="relative"
                  style={{ width: g.pageW, height: g.pageH }}
                >
                  {face(i)}
                </div>
              ))}
              {flip && (
                <PeelingPage
                  key={flip.leaf.front}
                  leaf={flip.leaf}
                  progress={peel}
                  g={g}
                  face={face}
                  night={prefs.theme === "night"}
                />
              )}
            </motion.div>
          </motion.div>
        </div>

        {/* Plain text for screen readers: the whole chapter, not the clipped pages. */}
        <div className="sr-only">
          <h1>{c.title || chapterName(c)}</h1>
          <p>{c.contentText}</p>
        </div>
      </>
    );
  }

  const last = c ? page + g.perView >= pages : true;
  const pageLabel =
    g.perView === 2 && page + 1 < pages
      ? `Pages ${page + 1} and ${page + 2} of ${pages}`
      : `Page ${page + 1} of ${pages}`;

  return (
    <div
      data-scope={scopeOf(prefs.theme)}
      data-reader={prefs.theme}
      className={`fixed inset-0 z-40 overflow-hidden text-ink ${desk}`}
      onMouseMove={wake}
    >
      <main
        ref={stage}
        aria-label="Book view"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        className="absolute inset-0 grid touch-pinch-zoom select-none place-items-center"
      >
        {body}
        {change && !chapter.isError && (
          <TitleCard
            change={change}
            x={cardX}
            width={g.pageW * g.perView}
            height={g.pageH}
            colour={desk}
          />
        )}
      </main>

      <AnimatePresence>
        {(chrome || settings || !c) && (
          <motion.div
            key="chrome"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
            className="pointer-events-none absolute inset-x-0 top-0 z-10 p-3 sm:p-4"
          >
            <div className="pointer-events-auto mx-auto flex max-w-5xl items-center gap-2 rounded-full border border-sepia-line bg-page/90 px-3 py-1.5 shadow-card backdrop-blur">
              <p className="min-w-0 flex-1 truncate px-2 text-small text-sepia">
                {book.data?.title}
                {c && <span className="max-sm:hidden"> · {c.title || chapterName(c)}</span>}
              </p>
              <ChromeButton
                label="Reading settings"
                pressed={settings}
                onClick={() => setSettings((s) => !s)}
              >
                <Icon icon={TextAa} />
              </ChromeButton>
              {typeof document !== "undefined" && document.fullscreenEnabled && (
                <ChromeButton
                  label={full ? "Leave full screen" : "Full screen"}
                  onClick={toggleFull}
                >
                  <Icon icon={full ? ArrowsIn : ArrowsOut} />
                </ChromeButton>
              )}
              <ChromeButton label="Exit book view" onClick={exit}>
                <Icon icon={X} />
              </ChromeButton>
            </div>
            {settings && (
              <div className="pointer-events-auto mx-auto mt-2 max-w-sm space-y-3 rounded-card border border-sepia-line bg-page p-4 shadow-card">
                <div>
                  <p className="mb-1 text-small text-sepia">Page colour</p>
                  <PillTabs
                    ariaLabel="Page colour"
                    tabs={THEMES}
                    value={prefs.theme}
                    onChange={(v) => update({ ...prefs, theme: v as ReaderTheme })}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-small text-sepia">Text size</p>
                  <button
                    type="button"
                    className={SMALL_BTN}
                    disabled={prefs.size === 0}
                    onClick={() => update({ ...prefs, size: (prefs.size - 1) as ReaderSize })}
                  >
                    Smaller
                  </button>
                  <button
                    type="button"
                    className={SMALL_BTN}
                    disabled={prefs.size === 3}
                    onClick={() => update({ ...prefs, size: (prefs.size + 1) as ReaderSize })}
                  >
                    Larger
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {c && (
        <AnimatePresence>
          {chrome && (
            <motion.div
              key="foot"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4"
            >
              <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2 rounded-full border border-sepia-line bg-page/90 px-2 py-1.5 shadow-card backdrop-blur">
                <ChromeButton
                  label={page === 0 && c.previousId ? "Previous chapter" : "Previous page"}
                  disabled={page === 0 && !c.previousId}
                  onClick={() => turn("prev")}
                >
                  <Icon icon={CaretLeft} />
                </ChromeButton>
                <div className="min-w-0 flex-1 text-center">
                  <p aria-live="polite" className="text-caption text-sepia">
                    {pageLabel}
                  </p>
                  <div className="mx-auto mt-1 h-0.5 w-full max-w-40 overflow-hidden rounded-full bg-sepia-line">
                    <div
                      className="h-full bg-ink transition-[width] duration-300"
                      style={{ width: `${(Math.min(page + g.perView, pages) / pages) * 100}%` }}
                    />
                  </div>
                </div>
                <ChromeButton
                  label={last && c.nextId ? "Next chapter" : "Next page"}
                  disabled={last && !c.nextId}
                  onClick={() => turn("next")}
                >
                  <Icon icon={CaretRight} />
                </ChromeButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

const SMALL_BTN =
  "rounded-control border border-sepia-line px-3 py-1.5 text-small text-ink hover:bg-sepia-wash disabled:opacity-40";
const FLOW_CLASS =
  "ptp-reader space-y-[1.1em] font-[family-name:var(--font-read)] leading-[1.8] text-ink";

function flowStyle(g: Geometry, prefs: ReaderPrefs) {
  return {
    width: g.textW,
    height: g.textH,
    columnWidth: g.textW,
    columnGap: GAP,
    columnFill: "auto" as const,
    fontSize: SIZES[prefs.size],
  };
}

function FlowContent({ chapter }: { chapter: PublicChapter }) {
  return (
    <>
      <header className="mb-8 pt-6 text-center">
        <p className="text-caption uppercase tracking-widest text-sepia">{chapterName(chapter)}</p>
        {chapter.title && (
          <p className="mt-1 font-heading text-title italic text-ink">{chapter.title}</p>
        )}
      </header>
      <RichText doc={chapter.content} fallback={chapter.contentText} />
    </>
  );
}

function Flow({ chapter, g, prefs }: { chapter: PublicChapter; g: Geometry; prefs: ReaderPrefs }) {
  return (
    <div style={flowStyle(g, prefs)} className={FLOW_CLASS}>
      <FlowContent chapter={chapter} />
    </div>
  );
}

/** One page: the chapter's flow, shifted so that column `i` shows through the text block. */
function PageFace({
  i,
  pages,
  g,
  paper,
  flow,
  endNote,
}: {
  i: number;
  pages: number;
  g: Geometry;
  paper: string;
  flow: ReactNode;
  /** Shown on the blank page that follows the chapter's last. */
  endNote: ReactNode;
}) {
  const real = i >= 0 && i < pages;
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden ${paper} ${g.perView === 2 ? "shadow-card" : ""}`}
      style={{ padding: `${g.padY}px ${g.padX}px` }}
    >
      {real && (
        <>
          <div className="overflow-hidden" style={{ width: g.textW, height: g.textH }}>
            <div style={{ transform: `translateX(${-i * (g.textW + GAP)}px)` }}>{flow}</div>
          </div>
          <p className="mt-3 text-center text-caption text-sepia-muted">{i + 1}</p>
        </>
      )}
      {i === pages && endNote}
      {/* The shade where the page meets the spine, on the paper so that it turns with it. */}
      {g.perView === 2 && (
        <div
          className={`pointer-events-none absolute inset-y-0 w-8 from-[rgb(var(--shadow-tint)/0.12)] to-transparent ${
            i % 2 === 0 ? "right-0 bg-linear-to-l" : "left-0 bg-linear-to-r"
          }`}
        />
      )}
    </div>
  );
}

/**
 * The sheet being turned: its front, cut away along the fold, and the flap folded over it showing
 * the page on the back. It is drawn straight to the DOM on every frame, as re-rendering whole
 * chapters of text would not keep up with a finger.
 */
function PeelingPage({
  leaf,
  progress,
  g,
  face,
  night,
}: {
  leaf: FlipPlan["leaf"];
  progress: MotionValue<number>;
  g: Geometry;
  face: (i: number) => ReactNode;
  night: boolean;
}) {
  const front = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLDivElement>(null);
  const near = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const bend = useRef<HTMLDivElement>(null);
  const cast = useRef<HTMLDivElement>(null);
  const { pageW: w, pageH: h } = g;

  useLayoutEffect(() => {
    // Shadows barely show on dark paper, so night deepens them.
    const shade = (a: number) =>
      `rgb(var(--shadow-tint) / ${Math.min(1, a * (night ? 1.9 : 1)).toFixed(3)})`;
    const draw = (p: number) => {
      if (
        !front.current ||
        !flap.current ||
        !near.current ||
        !shadow.current ||
        !bend.current ||
        !cast.current
      )
        return;
      const now = peelAt(p, w, h);
      const { at, towards } = now.fold;
      const k = now.lift;
      const reach = w * 0.3;
      front.current.style.clipPath = clipPath(now.front);
      near.current.style.clipPath = clipPath(now.near);
      flap.current.style.transform = `matrix(${now.matrix.map((n) => n.toFixed(5)).join(",")})`;
      shadow.current.style.opacity = k.toFixed(3);
      bend.current.style.background = foldGradient(
        [w - at[0], at[1]],
        [-towards[0], towards[1]],
        w,
        h,
        [
          [shade(0.3 * k), 0],
          [shade(0.02 * k), reach * 0.35],
          [shade(0.12 * k), reach * 0.7],
          ["transparent", reach * 1.6],
        ],
      );
      cast.current.style.background = foldGradient(at, towards, w, h, [
        ["transparent", 0],
        [shade(0.45 * k), 0],
        ["transparent", reach],
      ]);
    };
    draw(progress.get());
    return progress.on("change", draw);
  }, [progress, w, h, night]);

  return (
    <div
      aria-hidden="true"
      data-testid="peeling-page"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute top-0"
        style={{ left: g.perView === 2 ? w : 0, width: w, height: h }}
      >
        <div ref={cast} className="absolute inset-0" />
        <div ref={front} className="absolute inset-0">
          {face(leaf.front)}
        </div>
        {/* Cut at the fold. The shadow is drawn once and only moves, which a phone can keep up with. */}
        <div ref={near} className="absolute inset-0">
          <div ref={flap} className="absolute inset-0 origin-top-left will-change-transform">
            <div
              ref={shadow}
              className={`absolute inset-0 ${
                night
                  ? "shadow-[0_0_16px_rgb(var(--shadow-tint)/0.8)]"
                  : "shadow-[0_0_16px_rgb(var(--shadow-tint)/0.45)]"
              }`}
            />
            {face(leaf.back ?? BLANK)}
            <div ref={bend} className="absolute inset-0" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChromeButton({
  label,
  onClick,
  pressed,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={onClick}
      className="grid size-10 shrink-0 place-items-center rounded-full text-sepia hover:bg-sepia-wash hover:text-ink focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="grid max-w-sm justify-items-center px-6 text-center text-body text-sepia">
      {children}
    </div>
  );
}
