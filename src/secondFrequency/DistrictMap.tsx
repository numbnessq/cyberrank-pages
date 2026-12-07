import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  distance,
  interiorExits,
  lineClear,
  locations,
  nearRadius,
  pathTo,
  project,
  roomBounds,
  startPoint,
  unproject,
  walkable,
  walkingSpeed,
  type Place,
  type Point,
  type Room,
} from "./district";
import { loadAtlas, paint, type Actor } from "./paint";
import { displayedIssue, type Chapter } from "./story";

type Walk = { points: Point[]; place?: Place };
type Props = {
  chapter?: Chapter;
  active?: boolean;
  overview: boolean;
  reduced: boolean;
  sound: boolean;
  onStop?: (point: Point, place?: Place) => Promise<void>;
  checkpoint?: RefObject<(() => Promise<void>) | null>;
};
const entries = Object.entries(locations) as [
  Place,
  (typeof locations)[Place],
][];
const screenKeys: Record<string, Point> = {};
for (const [keys, dir] of [
  [["arrowup", "w", "ц"], { x: 0, y: -1 }],
  [["arrowdown", "s", "ы"], { x: 0, y: 1 }],
  [["arrowleft", "a", "ф"], { x: -1, y: 0 }],
  [["arrowright", "d", "в"], { x: 1, y: 0 }],
] as const)
  for (const key of keys) screenKeys[key] = dir;

function visible(room: Room, s?: Chapter) {
  return entries.filter(
    ([id, p]) =>
      p.room === room &&
      (s?.morning
        ? [
            "guard",
            "kiosk",
            "morningFriend",
            "postDoor",
            "postDesk",
            "postExit",
            "officeExit",
            "receptionExit",
          ].includes(id)
        : !["morningFriend", "postDoor", "postDesk", "postExit"].includes(
            id,
          )) &&
      (id !== "guest" || !s?.route) &&
      (id !== "swing" || (!!s?.askedDoor && !s.heldDoor)) &&
      (id !== "kitchen" ||
        (!!s?.fixed && !!s.seenStreet && (!!s.heldDoor || !!s.interview))),
  );
}
function nearby(p: Point, room: Room, s?: Chapter) {
  return visible(room, s).reduce<{ id: Place; gap: number } | undefined>(
    (best, [id, target]) => {
      const gap = distance(p, target);
      return gap < (best?.gap ?? nearRadius) && lineClear(p, target, room)
        ? { id, gap }
        : best;
    },
    undefined,
  )?.id;
}
function actors(
  room: Room,
  hero: Actor,
  time: number,
  s: Chapter | undefined,
  movement: boolean,
  doorProgress: number,
  approach: number,
): Actor[] {
  const make = (
    x: number,
    y: number,
    row: number,
    direction = 0,
    frame = 0,
  ): Actor => ({ point: { x, y }, row, direction, frame });
  const idle = movement ? Math.floor(time / 1600) % 3 : 0;
  if (room === "office" || room === "dispatch") return [hero];
  if (s?.morning && room === "street")
    return [
      hero,
      make(25.95, 10.15, 5, 1),
      make(13.45, 13.88, 7, 0),
      make(25.04, 21.48, 2, 1, idle),
    ];
  if (room === "reception") {
    const visitor =
      s?.route || s?.patient
        ? [{ ...make(3.2, 5.25, 1, 1, idle), seated: !!s.heldDoor }]
        : [];
    const friend = s?.heldDoor
      ? make(
          5.4 + doorProgress * 2.35,
          5.24 + doorProgress * 0.36,
          2,
          0,
          doorProgress < 1 ? Math.floor(time / 135) % 4 : 0,
        )
      : make(5.95 - approach * 0.55, 4.4 + approach * 0.84, 2, 1, 3);
    return [hero, friend, ...visitor];
  }
  const moving = movement ? (time / 1800) % 4 : 1;
  const passengers = s?.fixed
    ? [make(27.5 - moving * 0.35, 9.3 - moving * 0.55, 4, 2, idle)]
    : [
        make(7.05, 13.69, 4, 3),
        make(8.35, 13.8, 5, 3),
        make(10.15, 15.46, 6, 0, idle),
      ];
  const visitor = !s?.route
    ? [make(9.25, 14.95, 1, 1, idle)]
    : s.route === "escort" && !s.patient && s.heldDoor !== true
      ? [
          make(
            hero.point.x - 0.36,
            hero.point.y + 0.44,
            1,
            hero.direction,
            hero.frame,
          ),
        ]
      : [];
  return [
    hero,
    make(25.95, 10.15, 5, 1),
    make(13.45, 13.88, 7, 0),
    ...passengers,
    ...visitor,
  ];
}
function viewSize(canvas: HTMLCanvasElement, room: Room, overview: boolean) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const scale = overview
    ? room === "street"
      ? 0.86
      : 1.15
    : w < 600
      ? 1.55
      : 1.8;
  return {
    width: Math.max(1, Math.round(w / scale)),
    height: Math.max(1, Math.round(h / scale)),
  };
}
function anchor(p: Point, room: Room, width: number, height: number): Point {
  const b = roomBounds[room];
  const camera = project(p);
  const x1 = project({ x: b.x, y: b.y + b.d }).x,
    x2 = project({ x: b.x + b.w, y: b.y }).x;
  const y1 = project({ x: b.x, y: b.y }).y,
    y2 = project({ x: b.x + b.w, y: b.y + b.d }).y;
  const clamp = (n: number, min: number, max: number) =>
    min > max ? (min + max) / 2 : Math.min(Math.max(min, n), max);
  return {
    x: clamp(camera.x, x1 + width * 0.29, x2 - width * 0.29),
    y: clamp(camera.y, y1 + height * 0.18, y2 - height * 0.2),
  };
}
export function DistrictMap(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const streetLine = useRef<HTMLParagraphElement>(null);
  const target = useRef<Walk | undefined>(undefined);
  const camera = useRef<Point>(project(startPoint));
  const live = useRef(props);
  const current = useRef<Point>(props.chapter?.position ?? startPoint);
  const room = useRef<Room>(props.chapter?.room ?? "street");
  const held = useRef(new Set<string>());
  const [focus, setFocus] = useState<Place>();
  const [destination, setDestination] = useState<Place>();
  const [assetError, setAssetError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const audio = useRef<AudioContext | null>(null);
  const interacting = useRef(false);
  const lastSaved = useRef(current.current);
  const title = !props.chapter;
  useEffect(() => {
    live.current = props;
    if ((props.chapter?.room ?? "street") !== room.current) {
      room.current = props.chapter?.room ?? "street";
      current.current = props.chapter?.position ?? startPoint;
      camera.current = project(current.current);
      lastSaved.current = current.current;
      target.current = undefined;
      setDestination(undefined);
    }
    if (!props.active) {
      held.current.clear();
      target.current = undefined;
      setDestination(undefined);
    }
  }, [props]);

  useEffect(() => {
    if (props.active) canvas.current?.focus({ preventScroll: true });
  }, [props.active, props.overview]);
  useEffect(() => {
    const checkpoint = props.checkpoint;
    if (!checkpoint) return;
    checkpoint.current = () => savePoint();
    return () => {
      checkpoint.current = null;
    };
  });

  function savePoint(place?: Place) {
    const onStop = live.current.onStop;
    if (
      !onStop ||
      (!place && distance(lastSaved.current, current.current) < 0.015)
    )
      return queue.current;
    const point = current.current;
    lastSaved.current = point;
    queue.current = queue.current
      .catch(() => {})
      .then(() => onStop(point, place));
    return queue.current;
  }
  function interact(place?: Place) {
    if (!place || !live.current.active || interacting.current) return;
    target.current = undefined;
    setDestination(undefined);
    held.current.clear();
    interacting.current = true;
    void savePoint(place).finally(() => {
      interacting.current = false;
    });
  }
  function go(p: Point, place?: Place) {
    if (!live.current.active || interacting.current) return;
    if (
      place &&
      nearby(current.current, room.current, live.current.chapter) === place
    ) {
      interact(place);
      return;
    }
    const points = pathTo(current.current, p, room.current);
    if (!points.length) return;
    held.current.clear();
    target.current = { points, place };
    setDestination(place);
  }
  function activateSound() {
    if (
      !live.current.sound ||
      audio.current ||
      typeof AudioContext === "undefined"
    )
      return;
    audio.current = new AudioContext();
    void audio.current.resume().catch(() => {});
  }
  function stepSound() {
    const a = audio.current;
    if (!live.current.sound || !a || a.state !== "running") return;
    const outdoors = room.current === "street";
    const length = Math.ceil(a.sampleRate * (outdoors ? 0.15 : 0.095));
    const buffer = a.createBuffer(1, length, a.sampleRate);
    const samples = buffer.getChannelData(0);
    let impact = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const grain = Math.random() * 2 - 1;
      impact = impact * 0.84 + grain * 0.16;
      const heel = Math.min(t * 36, 1) * Math.exp(-t * 13);
      const scuff = Math.max(0, Math.sin(Math.PI * t)) * Math.exp(-t * 4);
      samples[i] = impact * heel + grain * scuff * (outdoors ? 0.30 : 0.10);
    }
    const source = a.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    const gain = a.createGain();
    gain.gain.value = outdoors ? 0.24 : 0.17;
    source.connect(gain).connect(a.destination);
    source.start();
  }
  useEffect(() => {
    const surface = canvas.current;
    const g = surface?.getContext("2d", { alpha: false });
    if (!surface || !g) return;
    let dispose = false,
      frame = 0,
      last = 0,
      stride = 0,
      face = 0,
      step = 0,
      lastSave = 0;
    let focusId: Place | undefined;
    let enteredAt: number | undefined;
    let lastRoom: Room | undefined,
      arrived = 0,
      passing = 0,
      lastHeld = false;
    const keys = held.current;
    const pressed = (e: KeyboardEvent) => {
      if (
        !live.current.active ||
        interacting.current ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (document.activeElement !== surface &&
          document.activeElement !== document.body)
      )
        return;
      const key = e.key.toLowerCase();
      if (Object.hasOwn(screenKeys, key)) {
        e.preventDefault();
        activateSound();
        target.current = undefined;
        setDestination(undefined);
        keys.add(key);
      } else if (["e", "у", "enter"].includes(key) && !e.repeat) {
        e.preventDefault();
        interact(nearby(current.current, room.current, live.current.chapter));
      }
    };
    const release = (e: KeyboardEvent) => {
      if (keys.delete(e.key.toLowerCase()) && !keys.size) void savePoint();
    };
    const blur = () => {
      if (keys.size) {
        keys.clear();
        void savePoint();
      }
    };
    document.addEventListener("keydown", pressed);
    document.addEventListener("keyup", release);
    window.addEventListener("blur", blur);
    void loadAtlas()
      .then((atlas) => {
        if (dispose) return;
        const draw = (time: number) => {
          const state = live.current;
          const where = room.current;
          enteredAt ??= time;
          const heldDoor = !!state.chapter?.heldDoor;
          if (where !== lastRoom) {
            lastRoom = where;
            arrived = time;
            lastHeld = heldDoor;
            passing = 0;
          }
          if (!lastHeld && heldDoor) passing = time;
          lastHeld = heldDoor;
          const doorProgress =
            state.reduced || !passing
              ? 1
              : Math.min(1, (time - passing) / 1400);
          const approach = state.reduced
            ? 1
            : Math.min(1, (time - arrived) / 830);
          const dt = last ? Math.min((time - last) / 1000, 0.065) : 0;
          last = time;
          const walk = target.current;
          const to = walk?.points[0];
          const from = current.current;
          const arrows = [...keys].reduce(
            (sum, key) => ({
              x: sum.x + screenKeys[key].x,
              y: sum.y + screenKeys[key].y,
            }),
            { x: 0, y: 0 },
          );
          const steer = to
            ? { x: to.x - from.x, y: to.y - from.y }
            : unproject(arrows);
          const length = Math.hypot(steer.x, steer.y);
          if (to && length <= walkingSpeed * dt && walk) {
            current.current = to;
            walk.points.shift();
            if (!walk.points.length) {
              target.current = undefined;
              setDestination(undefined);
              if (walk.place) interact(walk.place);
              else void savePoint();
            }
          } else if (length && dt) {
            const delta = {
              x: (steer.x * walkingSpeed * dt) / length,
              y: (steer.y * walkingSpeed * dt) / length,
            };
            const next = { x: from.x + delta.x, y: from.y + delta.y };
            const alongX = { x: next.x, y: from.y },
              alongY = { x: from.x, y: next.y };
            if (walkable(next, where)) current.current = next;
            else if (!to && walkable(alongX, where)) current.current = alongX;
            else if (!to && walkable(alongY, where)) current.current = alongY;
            else if (to) {
              target.current = undefined;
              setDestination(undefined);
              void savePoint();
            }
          }
          if (
            where === "reception" &&
            !state.chapter?.heldDoor &&
            !state.chapter?.interview &&
            ((from.x < 6.57 && current.current.x >= 6.57) ||
              (from.x > 6.88 && current.current.x <= 6.88))
          ) {
            current.current = from;
            target.current = undefined;
            setDestination(undefined);
          }
          const walked = distance(from, current.current);
          if (walked > 0.0005) {
            const d = project({
              x: current.current.x - from.x,
              y: current.current.y - from.y,
            });
            face = d.y >= 0 ? (d.x >= 0 ? 0 : 1) : d.x >= 0 ? 3 : 2;
            stride += walked;
            const index = Math.floor(stride / 0.25);
            if (index !== step && index % 2) {
              stepSound();
            }
            step = index;
            if (time - lastSave > 1100) {
              lastSave = time;
              void savePoint();
            }
          }
          const nextFocus = state.active
            ? nearby(current.current, where, state.chapter)
            : undefined;
          if (nextFocus !== focusId) {
            focusId = nextFocus;
            setFocus(nextFocus);
          }
          const { width, height } = viewSize(surface, where, state.overview);
          if (surface.width !== width || surface.height !== height) {
            surface.width = width;
            surface.height = height;
          }
          g.imageSmoothingEnabled = false;
          const aim = title
            ? project({ x: 8.1, y: 14.8 })
            : anchor(current.current, where, width, height);
          const k = state.reduced ? 1 : dt ? 1 - Math.exp(-dt * 7) : 1;
          camera.current = {
            x: camera.current.x + (aim.x - camera.current.x) * k,
            y: camera.current.y + (aim.y - camera.current.y) * k,
          };
          const t = state.reduced ? 5300 : time + 2900;
          const hero = {
            point: current.current,
            row: 0,
            direction: face,
            frame: walked ? step % 4 : 0,
          };
          paint(g, atlas, {
            room: where,
            camera: camera.current,
            width,
            height,
            time: t,
            edition: state.chapter
              ? displayedIssue(state.chapter, "north")?.number
              : 214,
            player: hero.point,
            actors: actors(
              where,
              hero,
              t,
              state.chapter,
              !state.reduced,
              doorProgress,
              approach,
            ),
            morning: !!state.chapter?.morning,
            gateHeld: !!state.chapter?.heldDoor,
            title,
            arrival:
              !title &&
              where === "street" &&
              !state.chapter?.route &&
              !state.reduced
                ? (time - enteredAt) / 1100
                : undefined,
          });
          const line = streetLine.current;
          if (line) {
            const guest = project(locations.guest);
            const nearGuest =
              state.active &&
              where === "street" &&
              !state.chapter?.route &&
              distance(current.current, locations.guest) < 3.2;
            line.hidden = !nearGuest;
            if (nearGuest) {
              const x = (guest.x - camera.current.x + width / 2) / width;
              const y =
                (guest.y - 42 - camera.current.y + height * 0.57) / height;
              line.style.left = `${Math.max(0.18, Math.min(0.82, x)) * 100}%`;
              line.style.top = `${Math.max(0.23, y) * 100}%`;
            }
          }
          if (!surface.hasAttribute("data-render-ready"))
            surface.setAttribute("data-render-ready", "true");
          frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
      })
      .catch(() => {
        if (!dispose) setAssetError(true);
      });
    return () => {
      dispose = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", pressed);
      document.removeEventListener("keyup", release);
      window.removeEventListener("blur", blur);
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
    // Input handlers read the current chapter and settings from the live ref.
  }, [attempt, title]);

  function pointer(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0 || !props.active) return;
    activateSound();
    e.currentTarget.focus({ preventScroll: true });
    const box = e.currentTarget.getBoundingClientRect();
    const local = {
      x: ((e.clientX - box.left) * e.currentTarget.width) / box.width,
      y: ((e.clientY - box.top) * e.currentTarget.height) / box.height,
    };
    const screen = {
      x: local.x - e.currentTarget.width / 2 + camera.current.x,
      y: local.y - e.currentTarget.height * 0.57 + camera.current.y,
    };
    const matches = visible(room.current, props.chapter)
      .map(([id, p]) => {
        const o = project(p);
        const tall =
          id === "boothDoor" ||
          id === "clinicDoor" ||
          id === "postDoor" ||
          id === "postExit" ||
          id === "officeExit" ||
          id === "receptionExit" ||
          id === "north" ||
          id === "east";
        const dx = Math.abs(screen.x - o.x),
          dy = o.y - screen.y;
        return {
          id,
          p,
          score: dx + Math.abs(dy - 18) * 0.5,
          hit: dx < (tall ? 27 : 16) && dy > -7 && dy < (tall ? 65 : 46),
        };
      })
      .filter((item) => item.hit)
      .sort((a, b) => a.score - b.score);
    if (matches[0]) go(matches[0].p, matches[0].id);
    else go(unproject(screen));
  }
  const activeRoom = props.chapter?.room ?? "street";
  const exit = activeRoom === "street" ? undefined : interiorExits[activeRoom];
  return (
    <div className={"sf-map-stage" + (title ? " sf-title-stage" : "")}>
      <canvas
        ref={canvas}
        tabIndex={title ? -1 : 0}
        role={title ? undefined : "region"}
        aria-label={title ? undefined : "Карта Восьмого кольца"}
        aria-hidden={title || undefined}
        data-room={activeRoom}
        onPointerDown={pointer}
      />
      {!title && !props.chapter?.route && (
        <p className="sf-street-line" ref={streetLine} hidden>
          <b>Женщина</b> Молодой человек, я правильно читаю? Тут же написано,
          что открыто.
        </p>
      )}
      {assetError && (
        <button
          className="sf-map-error"
          onClick={() => {
            setAssetError(false);
            setAttempt((n) => n + 1);
          }}
        >
          Загрузить карту снова
        </button>
      )}
      {props.active && focus && (
        <button className="sf-context" onClick={() => interact(focus)}>
          <kbd>E</kbd>
          {locations[focus].prompt}
        </button>
      )}
      {props.active && destination && (
        <output className="sf-destination">
          {locations[destination].name}
        </output>
      )}
      {props.active && (
        <div className="sf-map-actions">
          {exit && (
            <button
              className="sf-exit-control"
              type="button"
              onClick={() => go(locations[exit], exit)}
            >
              К выходу
            </button>
          )}
          <details className="sf-map-list">
            <summary>Места</summary>
            <nav aria-label="Места квартала">
              {visible(activeRoom, props.chapter).map(([id, p]) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => {
                    go(p, id);
                    canvas.current?.focus({ preventScroll: true });
                  }}
                >
                  {p.name}
                </button>
              ))}
            </nav>
          </details>
        </div>
      )}
    </div>
  );
}
