import type { ReactNode } from "react";
import type { SceneEvent, SceneProps } from "./types";
import "./scene.css";

type Point = readonly [number, number];
type Route = { id: string; points: readonly Point[]; result?: boolean };

function pointOnRoute(points: readonly Point[], progress: number): Point {
  const lengths = points
    .slice(1)
    .map((point, index) =>
      Math.hypot(point[0] - points[index][0], point[1] - points[index][1]),
    );
  let remaining = lengths.reduce((sum, length) => sum + length, 0) * progress;
  for (let index = 0; index < lengths.length; index += 1) {
    if (remaining <= lengths[index]) {
      const fraction = lengths[index] ? remaining / lengths[index] : 1;
      return [
        points[index][0] + (points[index + 1][0] - points[index][0]) * fraction,
        points[index][1] + (points[index + 1][1] - points[index][1]) * fraction,
      ];
    }
    remaining -= lengths[index];
  }
  return points[points.length - 1];
}

function Wires({
  routes,
  playback,
  reducedMotion,
  scope,
  children,
}: {
  routes: Route[];
  playback: number;
  reducedMotion: boolean;
  scope: string;
  children?: ReactNode;
}) {
  const progress = reducedMotion ? 1 : Math.max(0, Math.min(1, playback));
  return (
    <svg
      className="scene-wires"
      viewBox="0 0 760 500"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <marker
          id={`${scope}-arrow`}
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path
            d="M1 1 7 4 1 7"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.4"
          />
        </marker>
      </defs>
      {children}
      {routes.map((route, index) => {
        const local = Math.max(
          0,
          Math.min(1, progress * routes.length - index),
        );
        const point = pointOnRoute(route.points, local);
        return (
          <g key={route.id} data-route={route.id}>
            <polyline
              className="scene-route"
              points={route.points.map((pair) => pair.join(",")).join(" ")}
              markerEnd={`url(#${scope}-arrow)`}
            />
            {(progress === 1 || progress * routes.length >= index) && (
              <circle
                className={`scene-packet${route.result ? " is-result" : ""}`}
                cx={point[0]}
                cy={point[1]}
                r="5.5"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function ObjectArt({
  kind,
}: {
  kind: "model" | "tray" | "profile" | "harness" | "calendar" | "user";
}) {
  return (
    <svg
      className={`scene-object scene-object-${kind}`}
      viewBox="0 0 160 112"
      aria-hidden="true"
    >
      <ellipse className="scene-ground" cx="80" cy="97" rx="65" ry="10" />
      <g className="scene-slab">
        <path
          className="scene-slab-side"
          d="M16 53 80 82 144 53V70L80 100 16 70Z"
        />
        <path className="scene-slab-shade" d="M80 82 144 53V70L80 100Z" />
        <path className="scene-slab-top" d="M16 53 80 23 144 53 80 83Z" />
      </g>
      {kind === "model" && (
        <g className="scene-model-matrix">
          <path
            className="scene-icon-paper"
            d="M42 22Q42 17 47 17H113Q118 17 118 22V61Q118 66 113 66H47Q42 66 42 61Z"
          />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((column) => (
              <rect
                key={`${row}-${column}`}
                x={50 + column * 12}
                y={25 + row * 9}
                width="5"
                height="4"
                rx="1"
                className={
                  (row + column) % 3 === 0
                    ? "scene-weight-strong"
                    : "scene-weight"
                }
              />
            )),
          )}
          <path
            className="scene-lock"
            d="M105 63V58a6 6 0 0 1 12 0v5m-15 0h18v13h-18Z"
          />
        </g>
      )}
      {kind === "tray" && (
        <g>
          <path className="scene-icon-paper" d="M42 31 88 12 120 27 75 47Z" />
          <path className="scene-icon-line" d="M56 31 86 19M66 36 97 24" />
          <path
            className="scene-tray-rim"
            d="M30 50 80 73 130 50V64L80 88 30 64Z"
          />
        </g>
      )}
      {kind === "profile" && (
        <g className="scene-icon-paper">
          <path d="M47 29V61c0 15 66 15 66 0V29" />
          <ellipse cx="80" cy="29" rx="33" ry="12" />
          <path className="scene-icon-line" d="M47 44c0 15 66 15 66 0" />
        </g>
      )}
      {kind === "harness" && (
        <g className="scene-icon-paper">
          <rect x="46" y="17" width="68" height="23" rx="5" />
          <rect x="46" y="46" width="68" height="23" rx="5" />
          <path
            className="scene-icon-line"
            d="M57 28h5m8 0h5m12 0h15M57 57h5m8 0h5m12 0h15"
          />
        </g>
      )}
      {kind === "calendar" && (
        <g className="scene-icon-paper">
          <rect x="48" y="13" width="64" height="60" rx="6" />
          <path
            className="scene-icon-line"
            d="M49 32h62M62 7v14M98 7v14M60 44h8m10 0h8m10 0h5M60 57h8m10 0h8"
          />
        </g>
      )}
      {kind === "user" && (
        <g className="scene-icon-paper">
          <rect x="43" y="12" width="74" height="50" rx="5" />
          <path d="m43 63-14 11h102l-14-11Z" />
          <path className="scene-icon-line" d="M58 28h44M58 39h30" />
        </g>
      )}
    </svg>
  );
}

function Actor({
  id,
  className = "",
  kind,
  title,
  eyebrow,
  children,
}: {
  id: string;
  className?: string;
  kind: Parameters<typeof ObjectArt>[0]["kind"];
  title: string;
  eyebrow: string;
  children?: ReactNode;
}) {
  return (
    <div data-actor={id} className={`scene-actor scene-${id} ${className}`}>
      <ObjectArt kind={kind} />
      <div className="scene-label">
        <span className="scene-eyebrow">{eyebrow}</span>
        <strong>{title}</strong>
        {children}
      </div>
    </div>
  );
}

function eventsThroughStep(props: SceneProps): SceneEvent[] {
  return (
    props.lesson.variants
      .find((variant) => variant.id === props.variant)
      ?.steps.slice(0, props.stepIndex + 1) ?? [props.step]
  ).flatMap((step) => step.events);
}

function L01Scene(props: SceneProps) {
  const { step, variant } = props;
  const events = eventsThroughStep(props);
  const predict = step.key === "predict";
  const hasA = !predict;
  const hasB = !predict && step.key !== "request-a";
  const profileStage = ["profile", "compare", "check"].includes(step.key);
  const saved = variant === "saved" && profileStage;
  const inputA =
    events.find(
      (event) => event.actor === "User" && event.target === "Request A",
    )?.payload ?? "";
  const inputB =
    events.find(
      (event) => event.actor === "User" && event.target === "Request B",
    )?.payload ?? "";
  const profile =
    events.find(
      (event) => event.target === "App profile" && event.verb === "saves",
    )?.payload ?? "";
  const routes: Route[] = [];
  if (step.key === "request-a")
    routes.push({
      id: "request-a-to-model",
      points: [
        [212, 298],
        [274, 298],
      ],
    });
  if (step.key === "request-b")
    routes.push({
      id: "request-b-to-model",
      points: [
        [548, 298],
        [486, 298],
      ],
    });
  if (saved && step.key === "profile") {
    routes.push({
      id: "profile-to-request-b",
      points: [
        [486, 86],
        [650, 86],
        [650, 212],
      ],
      result: true,
    });
    routes.push({
      id: "request-b-to-model",
      points: [
        [548, 298],
        [486, 298],
      ],
    });
  }
  return (
    <div className="scene-board scene-board-weights">
      <Wires
        routes={routes}
        playback={props.playback}
        reducedMotion={props.reducedMotion}
        scope="l01"
      >
        {hasA && <path className="scene-idle-route" d="M212 298H274" />}
        {hasB && <path className="scene-idle-route" d="M548 298H486" />}
        {saved && (
          <path
            className="scene-idle-route scene-saved-route"
            d="M486 86H650V212"
          />
        )}
      </Wires>
      <Actor
        id="request-a"
        kind="tray"
        title="Request A"
        eyebrow="Separate input"
      >
        <p className={hasA ? "scene-message" : "scene-empty"}>
          {hasA ? inputA : "Empty tray"}
        </p>
        {hasA && (
          <span className="scene-mobile-flow">A → model · inference</span>
        )}
      </Actor>
      <Actor
        id="weights"
        kind="model"
        title="Frozen model"
        eyebrow="Learned weights"
      >
        <span className="scene-state">Fixed during inference</span>
        <small>Abstract weight matrix</small>
      </Actor>
      <Actor
        id="request-b"
        kind="tray"
        title="Request B"
        eyebrow="Separate input"
      >
        <p className={hasB ? "scene-message" : "scene-empty"}>
          {hasB ? inputB : "Empty tray"}
        </p>
        {hasB && (
          <p className={`scene-evidence ${saved ? "is-saved" : "is-unknown"}`}>
            {saved ? profile : "No nickname in this input"}
          </p>
        )}
        {hasB && (
          <span className="scene-mobile-flow">B → model · inference</span>
        )}
      </Actor>
      {profileStage && (
        <Actor
          id="profile"
          kind="profile"
          title="App-owned profile"
          eyebrow="Separate storage"
          className={saved ? "is-saved" : "is-unused"}
        >
          <p className={saved ? "scene-evidence is-saved" : "scene-empty"}>
            {saved ? profile : "Not supplied to B"}
          </p>
          {saved && (
            <span className="scene-mobile-flow">
              Profile → B · copied input
            </span>
          )}
        </Actor>
      )}
      {hasA && (
        <span className="scene-wire-label scene-inference-a" aria-hidden="true">
          inference →
        </span>
      )}
      {hasB && (
        <span className="scene-wire-label scene-inference-b" aria-hidden="true">
          ← inference
        </span>
      )}
      {saved && (
        <span
          className="scene-wire-label scene-profile-copy"
          aria-hidden="true"
        >
          copy into B ↓
        </span>
      )}
      <div className="scene-board-note">
        {predict
          ? "Two empty inputs. One model."
          : "Inputs are separate. Connections show inference, not shared history."}
      </div>
    </div>
  );
}

const userHarness: readonly Point[] = [
  [124, 219],
  [124, 287],
  [278, 287],
];
const harnessModel: readonly Point[] = [
  [482, 263],
  [638, 263],
  [638, 225],
];
const harnessCalendar: readonly Point[] = [
  [482, 310],
  [530, 310],
  [530, 378],
  [548, 378],
];
const reverse = (points: readonly Point[]): readonly Point[] =>
  [...points].reverse();

function toolRoute(
  event: SceneEvent,
  index: number,
  denied: boolean,
): Route | null {
  const source = event.actor.toLowerCase();
  const target = event.target.toLowerCase();
  let points: readonly Point[] | undefined;
  if (source === "user" && target === "harness") points = userHarness;
  if (source === "harness" && target === "user") points = reverse(userHarness);
  if (source === "harness" && target === "model") points = harnessModel;
  if (source === "model" && target === "harness")
    points = reverse(harnessModel);
  if (!denied && source === "harness" && target === "calendar")
    points = harnessCalendar;
  if (!denied && source === "calendar" && target === "harness")
    points = reverse(harnessCalendar);
  return points
    ? {
        id: `${source}-to-${target}-${index}`,
        points,
        result: /returns|replies|observation/.test(event.verb) && !denied,
      }
    : null;
}

function C04Scene(props: SceneProps) {
  const { step } = props;
  const events = eventsThroughStep(props);
  const denied = props.variant === "deny";
  const checked = ["check", "execute", "return", "answer"].includes(step.key);
  const proposed = step.key !== "ask";
  const reads =
    step.metrics.find((metric) => metric.name === "Calendar reads")?.value ?? 0;
  const turns =
    step.metrics.find((metric) => metric.name === "Completed model turns")
      ?.value ?? 0;
  const question =
    events.find((event) => event.actor === "User")?.payload ?? "";
  const proposal = events.find(
    (event) => event.actor === "Model" && event.verb === "returns proposal to",
  )?.payload;
  const policy = events.find((event) => event.target === "policy")?.payload;
  const observation = events.find(
    (event) => event.actor === "Calendar" && event.target === "harness",
  )?.payload;
  const callId = proposal?.split(",")[0] ?? "";
  const routes = step.events
    .map((event, index) => toolRoute(event, index, denied))
    .filter((route): route is Route => route !== null);
  return (
    <div className="scene-board scene-board-tools">
      <Wires
        routes={routes}
        playback={props.playback}
        reducedMotion={props.reducedMotion}
        scope="c04"
      >
        <polyline
          className="scene-idle-route"
          points={userHarness.map((point) => point.join(",")).join(" ")}
        />
        {proposed && (
          <polyline
            className="scene-idle-route"
            points={harnessModel.map((point) => point.join(",")).join(" ")}
          />
        )}
        {checked && !denied && (
          <polyline
            className="scene-idle-route"
            points={harnessCalendar.map((point) => point.join(",")).join(" ")}
          />
        )}
        {checked && denied && (
          <g className="scene-denial-mark">
            <path d="M482 310H511" />
            <path d="m505 302 13 16m0-16-13 16" />
          </g>
        )}
      </Wires>
      <Actor id="user" kind="user" title="You" eyebrow="Question">
        <p>{question}</p>
      </Actor>
      <Actor id="model" kind="model" title="Model" eyebrow="Inference">
        <p>
          {turns} completed {turns === 1 ? "turn" : "turns"}
        </p>
        <small>Proposes; does not execute</small>
      </Actor>
      <Actor id="harness" kind="harness" title="Harness" eyebrow="Trusted code">
        {proposed && <span className="scene-call-id">{callId}</span>}
        <div
          className={`scene-policy ${checked ? (denied ? "is-denied" : "is-saved") : ""}`}
          data-actor="policy"
        >
          <strong>
            {checked
              ? denied
                ? "× Read denied"
                : "✓ Read allowed"
              : "Policy boundary"}
          </strong>
          <small>{checked ? policy : "Identity + calendar scope"}</small>
        </div>
        {step.key === "execute" && denied && (
          <small className="scene-denial-copy">Denial recorded here</small>
        )}
      </Actor>
      <Actor
        id="calendar"
        kind="calendar"
        title="Calendar"
        eyebrow="External tool"
        className={denied && checked ? "is-unreached" : ""}
      >
        <p>
          {reads === 0
            ? "Not contacted"
            : observation
              ? `Observed: ${observation}`
              : "Read requested"}
        </p>
        <span
          className={`scene-evidence ${observation ? "is-saved" : "is-unknown"}`}
        >
          {observation ? "Availability evidence" : "Availability unknown"}
        </span>
      </Actor>
      <div className="scene-mobile-events" aria-hidden="true">
        <span className="scene-eyebrow">Current event order</span>
        {step.events.map((event, index) => (
          <p key={`${event.actor}-${index}`}>
            <b>{index + 1}.</b> {event.actor} → {event.target}
            <small>{event.payload}</small>
          </p>
        ))}
      </div>
      <div className="scene-board-note">
        {checked && denied
          ? "Stopped at the harness · no calendar execution"
          : "The model proposes. Trusted code controls the tool."}
      </div>
    </div>
  );
}

export function Scene(props: SceneProps) {
  const titleId = `${props.lesson.id}-scene-title`;
  const descriptionId = `${props.lesson.id}-scene-description`;
  return (
    <figure
      className="lesson-scene"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <figcaption className="scene-accessible-caption">
        <strong id={titleId}>
          {props.lesson.title}: {props.step.heading}
        </strong>
        <span id={descriptionId}>{props.step.transcript}</span>
      </figcaption>
      {props.lesson.id === "C04" ? (
        <C04Scene {...props} />
      ) : (
        <L01Scene {...props} />
      )}
    </figure>
  );
}
