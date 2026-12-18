import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import catalogue from "./catalogue.json";
import { lessons, stepLabels } from "./lessons";
import { Scene } from "./Scene";
import {
  STORAGE_KEY,
  decodeProgress,
  emptyProgress,
  recordView,
  recordAnswer,
  progressStatus,
} from "./progress";
import type { Lesson, LessonStep } from "./types";
import "./styles.css";

const records = catalogue.flatMap((section) => section.records);
type RecordItem = (typeof records)[number];
function loadProgress() {
  try {
    return {
      value: decodeProgress(localStorage.getItem(STORAGE_KEY)),
      blocked: false,
    };
  } catch {
    return { value: emptyProgress(), blocked: true };
  }
}
const initial = loadProgress();
function resolveRoute(hash: string) {
  const match = hash.match(/^#\/learn\/([LCAREP]\d{2})\/([a-z-]+)(?:\?(.*))?$/);
  const record = records.find((r) => r.id === match?.[1]);
  if (!record || !match) return null;
  const lesson = lessons[record.id];
  if (!lesson)
    return match[2] === "brief"
      ? { record, lesson: undefined, index: 0, variant: "" }
      : null;
  const index = lesson.variants[0].steps.findIndex((s) => s.key === match[2]);
  const params = new URLSearchParams(match[3]);
  const variant = params.get("variant") ?? lesson.variants[0].id;
  if (
    index < 0 ||
    !lesson.variants.some((v) => v.id === variant) ||
    [...params.keys()].some((k) => k !== "variant")
  )
    return null;
  return { record, lesson, index, variant };
}
if (!location.hash)
  history.replaceState(
    null,
    "",
    resolveRoute(initial.value.lastRoute)
      ? initial.value.lastRoute
      : "#/learn/L01/predict",
  );

function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector("input")?.focus();
    return () => {
      dialog?.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={close}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <header className="dialog-header">
        <h2 id="dialog-title">{title}</h2>
        <button onClick={close} aria-label="Close dialog">
          Close ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <path
        d="M3 8 13 3 23 8 13 13Z"
        fill="var(--lilac)"
        stroke="currentColor"
      />
      <path
        d="M3 13 13 18 23 13M3 18 13 23 23 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function App() {
  const [hash, setHash] = useState(location.hash);
  const [progress, setProgress] = useState(initial.value);
  const [blocked, setBlocked] = useState(initial.blocked);
  const [modal, setModal] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const [clock, setClock] = useState(1);
  const elapsed = useRef(0);
  const [systemReduced, setSystemReduced] = useState(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const route = resolveRoute(hash);
  const lesson = route?.lesson;
  const index = route?.index ?? 0;
  const variant = route?.variant ?? "";
  const steps = lesson?.variants.find((v) => v.id === variant)?.steps;
  const step = steps?.[index];
  const isCheck = !!step && index === (steps?.length ?? 0) - 1;
  const isPredict = lesson?.id === "L01" && index === 0;
  const reduced = systemReduced || progress.motion === "reduced";
  const sceneKey = `${hash}:${replay}`;
  function go(id: string, key: string, nextVariant?: string) {
    location.hash = `/learn/${id}/${key}${nextVariant ? `?variant=${nextVariant}` : ""}`;
    setDrawer(false);
  }
  function move(delta: number) {
    if (lesson && steps)
      go(
        lesson.id,
        steps[Math.max(0, Math.min(steps.length - 1, index + delta))].key,
        variant,
      );
  }
  function restart() {
    setReplay((r) => r + 1);
    setPaused(false);
  }
  useEffect(() => {
    const change = () => setHash(location.hash);
    window.addEventListener("hashchange", change);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const motionChange = () => setSystemReduced(media.matches);
    media.addEventListener("change", motionChange);
    const visibility = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("hashchange", change);
      media.removeEventListener("change", motionChange);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (lesson && step)
      setProgress((p) => recordView(p, lesson.id, step.key, hash));
    setAnswer(null);
    setRevealed(false);
    setPrediction(null);
    setPaused(false);
    document.title = `AI Systems · ${route?.record.title ?? "Lesson not found"}`;
  }, [hash]);
  useEffect(() => {
    document.documentElement.dataset.theme = progress.theme;
    document.documentElement.dataset.largeText = String(progress.largeText);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setBlocked(true);
    }
  }, [progress]);
  useEffect(() => {
    elapsed.current = 0;
    setClock(reduced ? 1 : 0);
  }, [sceneKey, reduced]);
  useEffect(() => {
    if (paused || reduced) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current = Math.min(1, elapsed.current + (now - last) / 1800);
      last = now;
      setClock(elapsed.current);
      if (elapsed.current < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [sceneKey, paused, reduced]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setModal("Search");
        return;
      }
      if (modal || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape" && drawer) {
        setDrawer(false);
        document.getElementById("course-toggle")?.focus();
        return;
      }
      const target = event.target as HTMLElement;
      if (
        target.closest(
          "input,textarea,select,button,a,summary,[contenteditable=true],[role=dialog]",
        )
      )
        return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }
      if (
        target.id === "stage" &&
        (event.key.toLowerCase() === "r" || event.key === " ")
      ) {
        event.preventDefault();
        event.key === " " ? setPaused((p) => !p) : restart();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [hash, modal, drawer]);
  const status =
    lesson && steps
      ? progressStatus(
          progress.lessons[lesson.id],
          steps.map((s) => s.key),
        )
      : null;
  const completeCount = Object.values(lessons).filter(
    (l) =>
      progressStatus(
        progress.lessons[l.id],
        l.variants[0].steps.map((s) => s.key),
      ).complete,
  ).length;
  const close = () => setModal(null);
  const searchResults = records.filter((r) =>
    `${r.id} ${r.title} ${r.outcome} ${r.id === "L06" ? "time to first token" : r.id === "A08" ? "idempotency" : r.id === "L01" ? "weights training inference memory profile nickname" : ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const openRecord = (record: RecordItem) => {
    location.hash = record.route;
    close();
    setDrawer(false);
  };
  const navigation = (
    <>
      <div className="course-caption">
        <strong>Course</strong>
        <span>48 units</span>
      </div>
      {catalogue.map((section) => (
        <details
          className={`folder folder-${section.id}`}
          key={`${section.id}-${route?.record.section}`}
          open={section.id === route?.record.section}
        >
          <summary>
            <span className="folder-icon" aria-hidden="true" />
            {section.id}. {section.title}
            <small>
              {
                section.records.filter(
                  (r) =>
                    lessons[r.id] &&
                    progressStatus(
                      progress.lessons[r.id],
                      lessons[r.id].variants[0].steps.map((s) => s.key),
                    ).complete,
                ).length
              }
              /{section.records.length}
            </small>
          </summary>
          <div className="tree">
            {section.records.map((record) => (
              <a
                key={record.id}
                href={record.route}
                onClick={() => setDrawer(false)}
                aria-current={
                  record.id === route?.record.id ? "page" : undefined
                }
              >
                <span className="unit-id">{record.id}</span>
                {record.title}
                {!lessons[record.id] && (
                  <span className="brief-tag">brief</span>
                )}
              </a>
            ))}
          </div>
        </details>
      ))}
      <div className="sidebar-bottom">
        <p>
          L01 + C04 are interactive.
          <br />
          Other units are source briefs.
        </p>
        <button
          className="progress-button"
          onClick={() => setModal("Progress")}
        >
          Local progress <strong>{completeCount} / 46</strong>
        </button>
      </div>
    </>
  );
  return (
    <>
      <a
        className="skip-link"
        href="#lesson-main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("lesson-main")?.focus();
        }}
      >
        Skip to lesson
      </a>
      <header className="topbar">
        <a className="brand" href="#/learn/L01/predict">
          <Mark />
          <strong>AI Systems</strong>
        </a>
        <nav aria-label="Workspace">
          <button
            className="selected"
            onClick={() => {
              location.hash = progress.lastRoute;
            }}
          >
            Learn
          </button>
          {["Practice", "Blueprints", "Cheatsheets"].map((name) => (
            <button key={name} onClick={() => setModal(name)}>
              {name}
            </button>
          ))}
        </nav>
        <div className="header-tools">
          <button
            id="course-toggle"
            className="course-toggle"
            onClick={() => setDrawer((d) => !d)}
            aria-expanded={drawer}
            aria-controls="course-nav"
          >
            Course
          </button>
          <button
            className="search-button"
            onClick={() => {
              setQuery("");
              setModal("Search");
            }}
          >
            Search <kbd>⌘ K</kbd>
          </button>
          <button
            onClick={() =>
              setProgress((p) => ({
                ...p,
                theme: p.theme === "light" ? "dark" : "light",
              }))
            }
            aria-label={`Switch to ${progress.theme === "light" ? "dark" : "light"} theme`}
          >
            {progress.theme === "light" ? "◐" : "◑"}
          </button>
          <button
            onClick={() => setModal("Preferences")}
            aria-label="Reading and motion preferences"
          >
            Aa
          </button>
        </div>
      </header>
      {blocked && (
        <p className="storage-warning" role="status">
          Browser storage is unavailable. Progress lasts for this session only.
        </p>
      )}
      <div className="workspace">
        <aside
          id="course-nav"
          aria-label="Course navigation"
          className={`sidebar ${drawer ? "open" : ""}`}
        >
          {navigation}
        </aside>
        {!route ? (
          <main id="lesson-main" tabIndex={-1} className="sheet missing">
            <h1>That lesson link is not valid.</h1>
            <p>
              The lesson, step or variant was not recognised. Your saved
              progress has not changed.
            </p>
            <a href="#/learn/L01/predict">Start L01</a>
          </main>
        ) : !lesson || !step || !steps ? (
          <main id="lesson-main" tabIndex={-1} className="sheet missing">
            <p className="eyebrow">{route.record.id} · Source brief</p>
            <h1>{route.record.title}</h1>
            <p>{route.record.outcome}</p>
            <div className="callout">
              This unit’s interactive lesson is not implemented in the Lesson 01
              milestone. It is not marked complete by visiting this page.
            </div>
            <p>
              <a
                href={`/${route.record.source}`}
                target="_blank"
                rel="noreferrer"
              >
                Read the authored source brief ↗
              </a>
            </p>
            <p>
              <a href="#/learn/L01/predict">Return to L01</a>
            </p>
          </main>
        ) : (
          <>
            <main id="lesson-main" className="sheet" tabIndex={-1}>
              <div className="lesson-heading">
                <p className="eyebrow">
                  {route.record.section}. {lesson.section} <span>/</span> Lesson{" "}
                  {route.record.order} of{" "}
                  {
                    catalogue.find((s) => s.id === route.record.section)
                      ?.records.length
                  }
                </p>
                <div className="heading-row">
                  <h1>{lesson.title}</h1>
                  <span className="pill">
                    {lesson.id === "L01" ? "Entry" : "Core"}
                  </span>
                  <span className="pill lilac">{steps.length} steps</span>
                </div>
                <p className="purpose">
                  {lesson.id === "L01"
                    ? "Two requests. One model. What carries a name between them?"
                    : "Follow one calendar lookup from a question to a verified answer."}
                </p>
              </div>
              <section
                id="stage"
                className="stage"
                tabIndex={0}
                aria-label="Interactive lesson diagram"
                aria-keyshortcuts="ArrowLeft ArrowRight R Space"
              >
                <div className="stage-toolbar">
                  <div className="metrics">
                    {step.metrics.map((metric) => (
                      <div className="metric" key={metric.name}>
                        <span>{metric.name}</span>
                        <strong>
                          {metric.value} <small>{metric.unit}</small>
                        </strong>
                      </div>
                    ))}
                  </div>
                  <div className="playback-controls">
                    <button onClick={restart}>↻ Replay</button>
                    <button onClick={() => setPaused((p) => !p)}>
                      {paused ? "Resume" : "Pause"}
                    </button>
                  </div>
                </div>
                {isCheck && !revealed && answer === null ? (
                  <div className="question-scene">
                    <span className="question-symbol" aria-hidden="true">
                      ?
                    </span>
                    <p className="eyebrow">YOUR TURN · NO DIAGRAM HINTS</p>
                    <h2>{lesson.check.question}</h2>
                    <p>
                      Choose an answer in the guide, or reveal the reasoning
                      when you’re ready.
                    </p>
                  </div>
                ) : (
                  <Scene
                    lesson={lesson}
                    step={step}
                    stepIndex={index}
                    variant={variant}
                    playback={reduced ? 1 : clock}
                    reducedMotion={reduced}
                  />
                )}
                <div className="stage-footer">
                  <span>
                    <i className="legend-dot lilac" />{" "}
                    {lesson.id === "L01" ? "Model" : "Proposal"}{" "}
                    <i className="legend-dot blue" />{" "}
                    {lesson.id === "L01" ? "Request input" : "Harness"}{" "}
                    <i className="legend-dot green" />{" "}
                    {lesson.id === "L01" ? "Application record" : "Observation"}
                  </span>
                  <span>
                    {reduced
                      ? "Reduced motion · ordered static view"
                      : paused
                        ? "Playback paused"
                        : "Local simulation"}
                  </span>
                </div>
              </section>
              <nav className="timeline" aria-label="Lesson steps">
                <div className="timeline-caption">
                  <strong>IN THIS LESSON</strong>
                  <span>
                    Step {index + 1} of {steps.length}
                  </span>
                </div>
                <ol>
                  {steps.map((s, i) => (
                    <li key={s.key}>
                      <button
                        onClick={() => go(lesson.id, s.key, variant)}
                        aria-current={i === index ? "step" : undefined}
                        aria-label={`Step ${i + 1} ${stepLabels[lesson.id][i]}`}
                      >
                        <span className="step-circle">{i + 1}</span>
                        <span>{stepLabels[lesson.id][i]}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
              <details className="transcript">
                <summary>
                  Step transcript · same evidence as the diagram
                </summary>
                <p>{step.transcript}</p>
                <ol>
                  {step.events.map((event, i) => (
                    <li key={i}>
                      <strong>{event.actor}</strong> {event.verb}{" "}
                      <strong>{event.target}</strong>: {event.payload}
                    </li>
                  ))}
                </ol>
                <p>
                  Settled state; replay changes only the visual playback, not
                  these counts.
                </p>
              </details>
            </main>
            <aside className="reading-rail" aria-label="Step guide">
              <section className="guide">
                <div className="guide-caption">
                  <span>
                    STEP {index + 1} / {steps.length}
                  </span>
                  <span className="pill blue">
                    {isPredict ? "PREDICT" : isCheck ? "CHECK" : step.status}
                  </span>
                </div>
                <h2>{step.heading}</h2>
                <p>{step.explanation}</p>
                {isPredict ? (
                  <div className="prediction">
                    <h3>Will a separate request know the nickname?</h3>
                    {[
                      "Yes, the model learned it",
                      "Not without more information",
                      "I’m not sure yet",
                    ].map((choice) => (
                      <button
                        key={choice}
                        aria-pressed={prediction === choice}
                        onClick={() => setPrediction(choice)}
                      >
                        {choice}
                      </button>
                    ))}
                    {prediction && (
                      <p className="callout" role="status">
                        Prediction recorded for this visit. Run request A, then
                        inspect exactly what reaches B.
                      </p>
                    )}
                    <button className="text-button" onClick={() => move(1)}>
                      Explore without a prediction →
                    </button>
                  </div>
                ) : isCheck ? (
                  <div className="quiz">
                    <h3>{lesson.check.question}</h3>
                    {lesson.check.answers.map((option, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setAnswer(i);
                          setProgress((p) =>
                            recordAnswer(p, lesson.id, i, option.correct),
                          );
                        }}
                        aria-pressed={answer === i}
                      >
                        {option.label}
                      </button>
                    ))}
                    {answer !== null && (
                      <div
                        className={`callout ${lesson.check.answers[answer].correct ? "success" : "constraint"}`}
                        role="status"
                      >
                        <strong>
                          {lesson.check.answers[answer].correct
                            ? "Correct."
                            : "Not quite."}
                        </strong>{" "}
                        {lesson.check.answers[answer].feedback}
                        {!lesson.check.answers[answer].correct && (
                          <button
                            className="text-button"
                            onClick={() =>
                              go(
                                lesson.id,
                                lesson.id === "L01" ? "profile" : "check",
                                variant,
                              )
                            }
                          >
                            Revisit the relevant input →
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      className="text-button"
                      onClick={() => setRevealed((r) => !r)}
                    >
                      {revealed
                        ? "Hide reasoning"
                        : "Reveal reasoning (not an attempt)"}
                    </button>
                    {revealed && (
                      <div className="callout">
                        {lesson.check.answers.find((a) => a.correct)?.feedback}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="callout">
                    <span className="eyebrow">OBSERVE</span>
                    <p>
                      <strong>{step.events.at(-1)?.actor}</strong>{" "}
                      {step.events.at(-1)?.verb} {step.events.at(-1)?.target}:{" "}
                      {step.events.at(-1)?.payload}
                    </p>
                  </div>
                )}
                {((lesson.id === "L01" && index >= 2 && !isCheck) ||
                  (lesson.id === "C04" && !isCheck)) && (
                  <fieldset className="variant-controls">
                    <legend>
                      {lesson.id === "L01"
                        ? "Saved profile supplied to B"
                        : "Calendar permission"}
                    </legend>
                    {lesson.variants.map((v) => (
                      <button
                        key={v.id}
                        aria-pressed={variant === v.id}
                        onClick={() =>
                          go(
                            lesson.id,
                            lesson.id === "L01" ? "profile" : "check",
                            v.id,
                          )
                        }
                      >
                        {v.label}
                      </button>
                    ))}
                  </fieldset>
                )}
                {isCheck && (answer !== null || revealed) && (
                  <details className="interview">
                    <summary>Interview follow-up</summary>
                    <p>{lesson.interview.prompt}</p>
                    <p>
                      Before opening the guide, explain a failure case, an
                      observable signal and when you would change your design.
                    </p>
                    <details>
                      <summary>Reasoning guide and self-check</summary>
                      <p>{lesson.interview.expected}</p>
                      <p>
                        2 · Correct mechanism and justified ownership.
                        <br />3 · Also defends an alternative, failure boundary
                        and observable evidence.
                      </p>
                    </details>
                    <p>
                      {lesson.id === "L01"
                        ? "Next, see how words become the input units a model can process."
                        : "Next, decide which information to load in advance."}
                    </p>
                    <a
                      href={
                        lesson.id === "L01"
                          ? "#/learn/L02/brief"
                          : "#/learn/C05/brief"
                      }
                    >
                      Continue to{" "}
                      {lesson.id === "L01"
                        ? "L02 · Words, tokens and IDs"
                        : "C05 · Preload or retrieve?"}{" "}
                      (source brief) →
                    </a>
                  </details>
                )}
                <div className="guide-bottom">
                  <div className="step-controls">
                    <button onClick={() => move(-1)} disabled={index === 0}>
                      ← Back
                    </button>
                    <button
                      className="primary"
                      onClick={() =>
                        isCheck ? go(lesson.id, steps[0].key, variant) : move(1)
                      }
                    >
                      {isCheck
                        ? "Back to start"
                        : `Next · ${stepLabels[lesson.id][index + 1]}`}{" "}
                      →
                    </button>
                  </div>
                  <p className="shortcuts">
                    ← → step · R replay · Space pause
                    <br />
                    Shortcuts work with diagram focused.
                  </p>
                </div>
              </section>
              <section className="objectives">
                <h3>YOU’LL LEARN</h3>
                {lesson.id === "L01" ? (
                  <ul>
                    <li>What training changes</li>
                    <li>What an inference request uses</li>
                    <li>Where a saved preference belongs</li>
                  </ul>
                ) : (
                  <ul>
                    <li>Who proposes a call</li>
                    <li>Where access is checked</li>
                    <li>Which evidence supports an answer</li>
                  </ul>
                )}
                <button
                  className="text-button"
                  onClick={() => setModal("Progress")}
                >
                  {status?.viewed}/{steps.length} viewed ·{" "}
                  {status?.attempted
                    ? "check attempted"
                    : "check not attempted"}
                  {status?.demonstrated ? " · understanding demonstrated" : ""}
                </button>
              </section>
              {!isPredict && !isCheck && (
                <details className="depth">
                  <summary>Definitions, assumptions & sources</summary>
                  {lesson.id === "L01" && (
                    <>
                      <p>
                        <strong>Weights:</strong> learned numbers in the model.{" "}
                        <strong>Training:</strong> adjusts those numbers using
                        examples. <strong>Inference:</strong> uses the current
                        weights to score possible continuations.
                      </p>
                      <p>
                        <strong>Profile:</strong> a separate application record.
                        This example explicitly supplies it in a later input,
                        not through a model update.
                      </p>
                    </>
                  )}
                  <ul>
                    {lesson.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                  {lesson.sources.map((id) => (
                    <a
                      className="source-link"
                      key={id}
                      href={sourceLinks[id] ?? "/SOURCES.md"}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {id} · primary source ↗
                    </a>
                  ))}
                </details>
              )}
            </aside>
            <div className="sr-only" aria-live="polite" aria-atomic="true">
              {lesson.title}. Step {index + 1}: {step.heading}.{" "}
              {step.transcript}
            </div>
          </>
        )}
      </div>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === "Search" && (
            <>
              <label htmlFor="course-search">
                Titles, concepts and learning outcomes
              </label>
              <input
                id="course-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try weights, MCP or idempotency"
              />
              <div className="search-results">
                {searchResults.length ? (
                  searchResults.map((r) => (
                    <button key={r.id} onClick={() => openRecord(r)}>
                      <strong>
                        {r.id} · {r.title}
                      </strong>
                      <span>
                        {lessons[r.id] ? "Interactive lesson" : "Source brief"}{" "}
                        · {r.outcome}
                      </span>
                    </button>
                  ))
                ) : (
                  <p>
                    No matching units. Try “model”, “context window” or “RAG”.
                  </p>
                )}
              </div>
            </>
          )}
          {modal === "Preferences" && (
            <div className="preferences">
              <label>
                <input
                  type="checkbox"
                  checked={progress.largeText}
                  onChange={(e) =>
                    setProgress((p) => ({ ...p, largeText: e.target.checked }))
                  }
                />{" "}
                Larger reading text
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={progress.motion === "reduced"}
                  onChange={(e) =>
                    setProgress((p) => ({
                      ...p,
                      motion: e.target.checked ? "reduced" : "system",
                    }))
                  }
                />{" "}
                Always reduce motion
              </label>
              <p>
                System reduced-motion preferences are always respected. Every
                outcome is available without movement.
              </p>
              <p>
                Only preferences, visited steps and check outcomes are saved
                locally. No prompts, private reasoning or personal answers are
                collected.
              </p>
            </div>
          )}
          {modal === "Progress" && (
            <>
              <p>
                Viewed steps, attempted checks and demonstrated understanding
                are separate. A lesson is complete only after every step is
                viewed and its check attempted.
              </p>
              {Object.values(lessons).map((l) => {
                const p = progressStatus(
                  progress.lessons[l.id],
                  l.variants[0].steps.map((s) => s.key),
                );
                return (
                  <section className="progress-record" key={l.id}>
                    <h3>
                      {l.id} · {l.title}
                    </h3>
                    <p>
                      {p.viewed}/{l.variants[0].steps.length} steps viewed ·{" "}
                      {progress.lessons[l.id]?.attempts ?? 0} answer attempts
                    </p>
                    <p>
                      {p.complete ? "Lesson complete" : "Lesson in progress"} ·{" "}
                      {p.demonstrated
                        ? "Understanding demonstrated by a correct check"
                        : "Understanding not yet demonstrated"}
                    </p>
                    <button
                      onClick={() => {
                        location.hash = p.complete
                          ? l.id === "L01"
                            ? "#/learn/L01/check"
                            : "#/learn/C04/answer"
                          : progress.lastRoute.startsWith(`#/learn/${l.id}/`)
                            ? progress.lastRoute
                            : `#/learn/${l.id}/${l.variants[0].steps[0].key}`;
                        close();
                      }}
                    >
                      Return to {l.id}
                    </button>
                    {p.attempted && !p.demonstrated && (
                      <p>
                        Revisit{" "}
                        {l.id === "L01"
                          ? "the input supplied to request B"
                          : "the permission decision"}
                        : the check has not yet been answered correctly.
                      </p>
                    )}
                  </section>
                );
              })}
              <button
                className="danger-button"
                onClick={() => setModal("Reset progress?")}
              >
                Reset local progress…
              </button>
            </>
          )}
          {modal === "Reset progress?" && (
            <>
              <p>
                Delete this browser’s viewed steps and check results? Reading
                preferences will stay. Nothing changes until you confirm.
              </p>
              <div className="dialog-actions">
                <button onClick={close}>Cancel</button>
                <button
                  className="danger-button"
                  onClick={() => {
                    setProgress((p) => ({
                      ...emptyProgress(),
                      theme: p.theme,
                      motion: p.motion,
                      largeText: p.largeText,
                    }));
                    go("L01", "predict");
                    setAnswer(null);
                    setRevealed(false);
                    close();
                  }}
                >
                  Confirm reset
                </button>
              </div>
            </>
          )}
          {(modal === "Practice" || modal === "Blueprints") && (
            <>
              <p>
                The Lesson 01 milestone includes the independent lesson check.
                The two full interview workspaces are not yet implemented; these
                cards open their authored case briefs.
              </p>
              {modal === "Practice" && (
                <button
                  className="primary"
                  onClick={() => {
                    go("L01", "check", "isolated");
                    close();
                  }}
                >
                  Try the L01 check →
                </button>
              )}
              <div className="case-grid">
                {records
                  .filter((r) => r.id.startsWith("P"))
                  .map((r) => (
                    <button key={r.id} onClick={() => openRecord(r)}>
                      <h3>{r.title}</h3>
                      <p>{r.outcome}</p>
                      <span>Case source brief →</span>
                    </button>
                  ))}
              </div>
            </>
          )}
          {modal === "Cheatsheets" && (
            <>
              <h3>L01 · Three different kinds of change</h3>
              <dl>
                <dt>Training</dt>
                <dd>Adjusts learned model weights using examples.</dd>
                <dt>Inference</dt>
                <dd>
                  Uses current weights and supplied input to score
                  continuations.
                </dd>
                <dt>Profile update</dt>
                <dd>
                  Changes a separate application record. The app must supply it
                  in a later request.
                </dd>
              </dl>
              <p>
                A correct nickname alone is not proof of training. Inspect the
                input, profile and model version.
              </p>
              <button
                onClick={() => {
                  go("L01", "compare", "saved");
                  close();
                }}
              >
                Inspect the worked example →
              </button>
              <p>
                <a href="/GLOSSARY.md" target="_blank" rel="noreferrer">
                  Read the full course glossary source ↗
                </a>
              </p>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
const sourceLinks: Record<string, string> = {
  LM: "https://developers.google.com/machine-learning/crash-course/llm/transformers",
  GEN: "https://huggingface.co/docs/transformers/v5.27.0/llm_tutorial",
  CALL: "https://developers.openai.com/api/docs/guides/function-calling",
  TOOL: "https://www.anthropic.com/engineering/writing-tools-for-agents",
  AUTH: "https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html",
};

createRoot(document.getElementById("root")!).render(<App />);
