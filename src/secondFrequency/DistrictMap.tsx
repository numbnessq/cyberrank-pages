import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  bounds,
  distance,
  locations,
  nearRadius,
  pathTo,
  walkable,
  walkingSpeed,
  type Place,
  type Point,
} from "./district";
import { paintDistrict, paintMovement } from "./paint";
import { displayedIssue, type Chapter } from "./story";

type Props = {
  chapter: Chapter;
  active: boolean;
  onStop: (point: Point, place?: Place) => Promise<void>;
};
const entries = Object.entries(locations) as [
  Place,
  (typeof locations)[Place],
][];
const directions: Record<string, Point> = {
  arrowup: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  ц: { x: 0, y: -1 },
  arrowdown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
  ы: { x: 0, y: 1 },
  arrowleft: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  ф: { x: -1, y: 0 },
  arrowright: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
  в: { x: 1, y: 0 },
};
type Destination = { points: Point[]; place?: Place };
export function DistrictMap({ chapter, active, onStop }: Props) {
  const view = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(chapter.position);
  const destination = useRef<Destination | undefined>(undefined);
  const keys = useRef(new Set<string>());
  const pending = useRef(false);
  const live = useRef({ chapter, active, onStop });
  const [target, setTarget] = useState<Place>();
  const [near, setNear] = useState<Place>();
  useEffect(() => {
    live.current = { chapter, active, onStop };
  }, [chapter, active, onStop]);
  useEffect(() => {
    if (!active) {
      keys.current.clear();
      destination.current = undefined;
      setTarget(undefined);
    } else {
      view.current?.focus({ preventScroll: true });
    }
  }, [active]);

  function go(point: Point, place?: Place) {
    if (!active || pending.current) return;
    keys.current.clear();
    const points = pathTo(current.current, point);
    destination.current = points.length ? { points, place } : undefined;
    setTarget(points.length ? place : undefined);
  }

  useEffect(() => {
    const graphic = canvas.current?.getContext("2d");
    const viewport = view.current;
    const world = scene.current;
    if (!graphic || !viewport || !world) return;
    const background = document.createElement("canvas");
    background.width = bounds.width;
    background.height = bounds.height;
    const context = background.getContext("2d");
    if (context) paintDistrict(context);
    const held = keys.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = 0,
      lastPaint = 0;
    let size = { width: viewport.clientWidth, height: viewport.clientHeight };
    const resize = new ResizeObserver(() => {
      size = { width: viewport.clientWidth, height: viewport.clientHeight };
    });
    resize.observe(viewport);

    function closest() {
      const match = entries
        .filter(([id]) => id !== "guest" || !live.current.chapter.route)
        .reduce<[Place, number] | undefined>((best, [id, point]) => {
          const gap = distance(current.current, point);
          return gap < (best?.[1] ?? nearRadius) ? [id, gap] : best;
        }, undefined);
      return match?.[0];
    }
    function stop(place?: Place) {
      if (pending.current) return;
      pending.current = true;
      void live.current.onStop(current.current, place).finally(() => {
        pending.current = false;
      });
    }
    function down(e: KeyboardEvent) {
      if (
        !live.current.active ||
        pending.current ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !(
          e.target === document.body ||
          (e.target instanceof HTMLElement &&
            viewport?.contains(e.target) &&
            e.target.tagName !== "BUTTON")
        )
      )
        return;
      const key = e.key.toLowerCase();
      if (Object.hasOwn(directions, key)) {
        e.preventDefault();
        held.add(key);
        destination.current = undefined;
        setTarget(undefined);
      } else if (["e", "у", "enter"].includes(key)) {
        const place = closest();
        if (place) {
          e.preventDefault();
          held.clear();
          destination.current = undefined;
          setTarget(undefined);
          stop(place);
        }
      }
    }
    function up(e: KeyboardEvent) {
      if (held.delete(e.key.toLowerCase()) && !held.size) stop();
    }
    function blur() {
      if (held.size) {
        held.clear();
        stop();
      }
    }
    function animate(time: number) {
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      const p = current.current;
      const dest = destination.current;
      const to = dest?.points[0];
      const vector = to
        ? { x: to.x - p.x, y: to.y - p.y }
        : [...held].reduce(
            (sum, key) => ({
              x: sum.x + directions[key].x,
              y: sum.y + directions[key].y,
            }),
            { x: 0, y: 0 },
          );
      const length = Math.hypot(vector.x, vector.y);
      if (to && length <= walkingSpeed * dt) {
        current.current = to;
        dest.points.shift();
        if (!dest.points.length) {
          destination.current = undefined;
          setTarget(undefined);
          stop(dest.place);
        }
      } else if (length) {
        const next = {
          x: p.x + (vector.x / length) * walkingSpeed * dt,
          y: p.y + (vector.y / length) * walkingSpeed * dt,
        };
        const horizontal = { x: next.x, y: p.y };
        const vertical = { x: p.x, y: next.y };
        if (walkable(next)) current.current = next;
        else if (walkable(horizontal)) current.current = horizontal;
        else if (walkable(vertical)) current.current = vertical;
      }
      if (time - lastPaint > 28) {
        lastPaint = time;
        const { width, height } = size;
        const scale = Math.max(
          0.61,
          width / bounds.width,
          height / bounds.height,
        );
        const cameraX = Math.max(
          0,
          Math.min(
            bounds.width * scale - width,
            current.current.x * scale - width / 2,
          ),
        );
        const cameraY = Math.max(
          0,
          Math.min(
            bounds.height * scale - height,
            current.current.y * scale - height * 0.63,
          ),
        );
        if (world)
          world.style.transform = `translate(${-cameraX}px, ${-cameraY}px) scale(${scale})`;
        const s = live.current.chapter;
        if (graphic) {
          graphic.drawImage(background, 0, 0);
          paintMovement(
            graphic,
            reduced.matches ? 0 : time,
            current.current,
            !!length && !reduced.matches,
            displayedIssue(s, "north")?.number,
            !s.route,
            s.fixed,
            s.route === "escort" && !s.patient,
          );
        }
        setNear(closest());
      }
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      resize.disconnect();
    };
  }, []);

  function clickGround(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go({
      x: ((e.clientX - rect.left) * bounds.width) / rect.width,
      y: ((e.clientY - rect.top) * bounds.height) / rect.height,
    });
    view.current?.focus({ preventScroll: true });
  }
  const visible = entries.filter(([id]) => id !== "guest" || !chapter.route);
  return (
    <>
      <div
        className="sf-map"
        ref={view}
        tabIndex={0}
        role="region"
        aria-label="Карта Восьмого кольца"
        aria-describedby="sf-controls"
      >
        <div ref={scene} className="sf-map-world">
          <canvas
            ref={canvas}
            width={bounds.width}
            height={bounds.height}
            onPointerDown={clickGround}
            aria-hidden="true"
          />
          {visible.map(([id, place]) => (
            <button
              type="button"
              className={"sf-pin" + (near === id ? " nearby" : "")}
              key={id}
              tabIndex={-1}
              aria-hidden="true"
              disabled={!active}
              style={{ left: place.x, top: place.y }}
              onClick={() => go(place, id)}
            >
              <i />
              {place.name}
            </button>
          ))}
        </div>
      </div>
      <p className="sf-controls" id="sf-controls">
        {target ? (
          <span>{`Иду: ${locations[target].name}`}</span>
        ) : (
          <>
            <span className="sf-keyboard-controls">
              Стрелки / WASD · ходить · E · говорить и осматривать
            </span>
            <span className="sf-touch-controls">
              Коснись карты или выбери место в списке.
            </span>
          </>
        )}
      </p>
      <nav className="sf-places" aria-label="Места квартала">
        {visible.map(([id, place]) => (
          <button
            type="button"
            key={id}
            disabled={!active}
            onClick={() => go(place, id)}
            aria-current={target === id ? "location" : undefined}
          >
            {place.name}
          </button>
        ))}
      </nav>
    </>
  );
}
