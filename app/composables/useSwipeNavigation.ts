import { useEventListener, useTimeoutFn } from "@vueuse/core";

export type SwipeDirection = "back" | "forward";
/** `pull`: follows the fingers. `go`: let go far enough, the page changes. `cancel`: let go too early. */
export type SwipePhase = "idle" | "pull" | "go" | "cancel";

/** Way to go until letting go changes the page, in CSS pixels. */
const WHEEL_DISTANCE = 400;
/** The same way for the fingers: Firefox on Linux reports 1.6 times the pixels of the desktop app's webview. */
const WHEEL_DISTANCE_FIREFOX_LINUX = 640;
const TOUCH_DISTANCE = 96;
/** Movement before it is decided whether this is a sideways swipe or scrolling. */
const SLOP = 10;
/** This long without an event, and what comes next is a new movement. */
const PAUSE_MS = 110;
/** Where nothing tells when the fingers leave the touchpad: resting this long is taken for it. */
const REST_MS = 500;
/** The last movements can arrive after the news that the fingers have left (GTK bundles them per frame). */
const STRAY_MS = 50;
/** Where momentum looks like fingers: this many events in a row, each slower than the last, are taken for it. */
const FALLING_EVENTS = 8;
/** How long the arrow takes to leave (see NavigationSwipeArrow). */
const LEAVE_MS = 260;
/** iOS keeps its own swipe at the screen edge, which a website can't turn off. */
const IOS_EDGE = 32;

/** `spent`: the page has changed, or this is not our swipe; the rest of it (momentum, too) is ignored. */
type Wheel = { x: number; y: number; speed: number; falling: number; time: number; mode: "undecided" | "pull" | "spent" };

const OPEN_LAYER = '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]';
const OWN_TOUCH = 'input, textarea, select, [contenteditable="true"], [role="slider"], [draggable="true"]';

/**
 * Back and forward by swiping sideways: two fingers on a touchpad, one on a touchscreen. The browser's own swipe is
 * turned off for it (`overscroll-behavior-x` in tailwind.css; Safari on the Mac needs its wheel events cancelled), and
 * the desktop app's webviews have none. Use it once per layout, through NavigationSwipeArrow.
 *
 * The page only changes when the fingers let go. Touchpads don't report that to a page directly, see `onLift`.
 */
export function useSwipeNavigation() {
  const router = useRouter();
  const desktop = useDesktop();

  const phase = ref<SwipePhase>("idle");
  const direction = ref<SwipeDirection>("back");
  /** 0 at rest, 1 when letting go changes the page; may go beyond. */
  const progress = ref(0);
  const armed = computed(() => progress.value >= 1);
  /** Height of the finger on a touchscreen; null (touchpad) is the middle. */
  const touchY = ref<number | null>(null);

  const { start: leave, stop: stay } = useTimeoutFn(() => (phase.value = "idle"), LEAVE_MS, { immediate: false });

  function canGo(to: SwipeDirection) {
    // vue-router keeps its neighbours and the entry's place in the tab's history here.
    const state = window.history.state as { back?: string | null; forward?: string | null; position?: number } | null;
    if (to === "forward") return Boolean(state?.forward) || window.history.length - 1 > (state?.position ?? Infinity);
    // The app shows its own start page before the website: never go back to that.
    return desktop.inApp.value ? Boolean(state?.back) : (state?.position ?? 0) > 0;
  }

  /** Starts the pull if a sideways swipe from `target` is meant for the page history. */
  function begin(to: SwipeDirection, target: EventTarget | null, y: number | null) {
    if ((window.visualViewport?.scale ?? 1) > 1.01 || document.querySelector(OPEN_LAYER) || scrollsSideways(target, to) || !canGo(to)) return false;
    stay();
    direction.value = to;
    touchY.value = y;
    progress.value = 0;
    phase.value = "pull";
    return true;
  }

  function pull(distance: number, full: number) {
    progress.value = Math.max(0, (direction.value === "back" ? distance : -distance) / full);
  }

  function finish(go: boolean) {
    if (phase.value !== "pull") return;
    phase.value = go ? "go" : "cancel";
    leave();
    if (!go) return;
    if (direction.value === "back") router.back();
    else router.forward();
  }

  //#region Touchpad
  let wheel: Wheel | null = null;
  const fullWheel = isFirefox() && isLinux() ? WHEEL_DISTANCE_FIREFOX_LINUX : WHEEL_DISTANCE;
  /** Whether something calls `onLift` here. The desktop app does on Linux, from its first event on. */
  let liftIsTold = isFirefox() && isLinux();
  let liftedAt = -Infinity;

  const { start: awaitPause, stop: stopPause } = useTimeoutFn(endWheel, () => (wheel?.mode === "pull" ? REST_MS : PAUSE_MS), { immediate: false });

  /**
   * The fingers have left the touchpad. Firefox fires `scrollend` then, or lets the page roll on; Chromium marks
   * momentum; the desktop app on Linux passes on what GTK reports. A moving pointer means it everywhere, and so does,
   * where nothing else tells, a longer rest.
   */
  function onLift() {
    liftedAt = performance.now();
    endWheel();
  }

  function endWheel() {
    stopPause();
    if (wheel?.mode === "pull") finish(armed.value);
    wheel = null;
  }

  function onWheel(event: WheelEvent) {
    // Pinching, and mice: sideways by Shift, by lines, or by whole notches of a tilting wheel.
    if (event.ctrlKey || event.shiftKey || event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || (wheel?.mode !== "pull" && isWheelNotch(event))) return;
    if (event.timeStamp < liftedAt + STRAY_MS) return;
    wheel ??= { x: 0, y: 0, speed: 0, falling: 0, time: 0, mode: "undecided" };
    wheel.time = event.timeStamp;
    follow(event, wheel);
    if (wheel.mode === "pull" && liftIsTold) stopPause();
    else awaitPause();
  }

  function follow(event: WheelEvent, wheel: Wheel) {
    if (wheel.mode === "spent") return;
    if ((event as WheelEvent & { momentum?: boolean }).momentum) {
      if (wheel.mode === "pull") finish(armed.value);
      wheel.mode = "spent";
      return;
    }

    // Scrolling left moves the page to the right, like the fingers do.
    wheel.x -= event.deltaX;
    wheel.y -= event.deltaY;
    if (wheel.mode === "undecided") {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && !scrollsSideways(event.target, event.deltaX < 0 ? "back" : "forward")) cancelNativeSwipe(event);
      if (Math.abs(wheel.x) + Math.abs(wheel.y) < SLOP) return;
      const sideways = Math.abs(wheel.x) > 1.5 * Math.abs(wheel.y);
      wheel.mode = sideways && begin(wheel.x > 0 ? "back" : "forward", event.target, null) ? "pull" : "spent";
    }
    if (wheel.mode !== "pull") return;
    cancelNativeSwipe(event);

    // Not further than the arrow gives, so moving back a little takes the swipe back.
    wheel.x = Math.max(-1.25 * fullWheel, Math.min(1.25 * fullWheel, wheel.x));
    pull(wheel.x, fullWheel);

    if (!momentumLooksLikeFingers()) return;
    const speed = Math.abs(event.deltaX);
    if (speed !== wheel.speed) wheel.falling = speed < wheel.speed ? wheel.falling + 1 : 0;
    wheel.speed = speed;
    if (armed.value && wheel.falling >= FALLING_EVENTS) {
      wheel.mode = "spent";
      finish(true);
    }
  }

  /** From the desktop app: "down" with the first movement, "up" when the fingers lift. */
  function onAppTouchpad(event: Event) {
    liftIsTold = true;
    if ((event as CustomEvent<"down" | "up">).detail === "up") onLift();
  }

  /** Firefox: the page rolls on by itself, and `scrollend` only follows when it has stopped. */
  function onScroll(event: Event) {
    if (wheel?.mode === "pull" && event.timeStamp - wheel.time > PAUSE_MS) onLift();
  }

  function onPointerMove(event: PointerEvent) {
    if (wheel?.mode === "pull" && (event.movementX || event.movementY)) onLift();
  }

  function onBlur() {
    if (wheel?.mode === "pull") finish(false);
    wheel = null;
  }
  //#endregion

  //#region Touchscreen
  let touch: { x: number; y: number; target: EventTarget | null; mode: "undecided" | "pull" } | null = null;

  function onTouchStart(event: TouchEvent) {
    const finger = event.touches[0];
    if (event.touches.length !== 1 || !finger) return onTouchCancel();
    const atEdge = finger.clientX < IOS_EDGE || finger.clientX > window.innerWidth - IOS_EDGE;
    if ((isIos() && atEdge) || (event.target instanceof Element && event.target.closest(OWN_TOUCH))) return;
    touch = { x: finger.clientX, y: finger.clientY, target: event.target, mode: "undecided" };
  }

  function onTouchMove(event: TouchEvent) {
    const finger = event.touches[0];
    if (!touch || !finger) return;
    const x = finger.clientX - touch.x;
    const y = finger.clientY - touch.y;
    if (touch.mode === "undecided") {
      if (Math.abs(x) + Math.abs(y) < SLOP) return;
      const selecting = window.getSelection()?.type === "Range";
      if (selecting || Math.abs(x) < 1.5 * Math.abs(y) || !begin(x > 0 ? "back" : "forward", touch.target, touch.y)) {
        touch = null;
        return;
      }
      touch.mode = "pull";
    }
    pull(x, TOUCH_DISTANCE);
  }

  function onTouchEnd() {
    if (touch?.mode === "pull") finish(armed.value);
    touch = null;
  }

  function onTouchCancel() {
    if (touch?.mode === "pull") finish(false);
    touch = null;
  }
  //#endregion

  if (import.meta.client) {
    useEventListener(window, "wheel", onWheel, { passive: !swipesDespiteCss() });
    useEventListener(window, "rst:touchpad", onAppTouchpad);
    useEventListener(window, "pointermove", onPointerMove, { passive: true });
    useEventListener(window, "blur", onBlur);
    if (isFirefox()) {
      useEventListener(window, "scrollend", onLift, { capture: true, passive: true });
      useEventListener(window, "scroll", onScroll, { capture: true, passive: true });
    }
    useEventListener(window, "touchstart", onTouchStart, { passive: true });
    useEventListener(window, "touchmove", onTouchMove, { passive: true });
    useEventListener(window, "touchend", onTouchEnd, { passive: true });
    useEventListener(window, "touchcancel", onTouchCancel, { passive: true });
  }

  return { phase: readonly(phase), direction: readonly(direction), progress: readonly(progress), armed, touchY: readonly(touchY) };
}

/** Whether something under the pointer can still scroll that way: then the swipe scrolls it. */
function scrollsSideways(target: EventTarget | null, to: SwipeDirection) {
  for (let element = target instanceof Element ? target : null; element && element !== document.documentElement; element = element.parentElement) {
    const room = element.scrollWidth - element.clientWidth;
    if (room <= 1 || !/auto|scroll/.test(getComputedStyle(element).overflowX)) continue;
    if (to === "back" ? element.scrollLeft > 1 : element.scrollLeft < room - 1) return true;
  }
  return false;
}

/**
 * A mouse wheel's notch is 120 of the old unit, which Chromium divides by the display scale, and scrolls far.
 * Touchpads report finer steps; WebKitGTK's can be whole notches too, but of only 2.5px each. Firefox's can as well,
 * but there a mouse scrolls by lines.
 */
function isWheelNotch(event: WheelEvent) {
  if (isFirefox()) return false;
  const moved = (event as WheelEvent & { wheelDeltaX?: number }).wheelDeltaX ?? 0;
  return [moved, Math.round(moved * window.devicePixelRatio)].some((units) => units !== 0 && units % 120 === 0 && Math.abs((event.deltaX * 120) / units) > 30);
}

/** Safari swipes through the history whatever `overscroll-behavior` says (webkit.org/b/240183). Only it has GestureEvent. */
function swipesDespiteCss() {
  return "GestureEvent" in window;
}

function cancelNativeSwipe(event: WheelEvent) {
  if (swipesDespiteCss() && event.cancelable) event.preventDefault();
}

/** Safari, and Firefox outside Linux, go on with ordinary wheel events. Elsewhere on Linux there are none. */
function momentumLooksLikeFingers() {
  return !("momentum" in WheelEvent.prototype) && !isLinux();
}

function isFirefox() {
  return CSS.supports("-moz-appearance", "none");
}

function isLinux() {
  return navigator.userAgent.includes("Linux");
}

function isIos() {
  return CSS.supports("-webkit-touch-callout", "none");
}
