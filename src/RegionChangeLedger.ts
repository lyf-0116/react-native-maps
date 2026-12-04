import type {Details} from './MapView.types';
import type {Region} from './sharedTypes';

export type RegionChangePhase = 'start' | 'change' | 'complete';

export const REGION_EQUALITY_EPSILON = 1e-6;
export const DISPATCH_ECHO_WINDOW_MS = 1000;

type PendingDispatch = {
  region: Region | null;
  timestamp: number;
};

type RegionSession = {
  isGesture: boolean;
  region: Region;
  startedAt: number;
};

const cloneRegion = (region: Region): Region => ({
  latitude: region.latitude,
  longitude: region.longitude,
  latitudeDelta: region.latitudeDelta,
  longitudeDelta: region.longitudeDelta,
});

export const regionsEqual = (a: Region, b: Region): boolean =>
  Math.abs(a.latitude - b.latitude) <= REGION_EQUALITY_EPSILON &&
  Math.abs(a.longitude - b.longitude) <= REGION_EQUALITY_EPSILON &&
  Math.abs(a.latitudeDelta - b.latitudeDelta) <= REGION_EQUALITY_EPSILON &&
  Math.abs(a.longitudeDelta - b.longitudeDelta) <= REGION_EQUALITY_EPSILON;

/**
 * Reconciles the three sources of a visible region change:
 * - regions sent by the controlled `region` prop
 * - regions sent by imperative camera/region commands
 * - events reported back by the native map
 *
 * A native start opens a session and complete closes it. A local region change
 * records one expected echo; only the next native callback can consume it. This
 * keeps programmatic changes from being reported as gestures, without turning
 * every later native event into a programmatic one.
 */
export class RegionChangeLedger {
  private session: RegionSession | null = null;
  private pendingDispatch: PendingDispatch | null = null;
  private nativeRegion: Region | null = null;

  get lastNativeRegion(): Region | null {
    return this.nativeRegion;
  }

  get hasActiveSession(): boolean {
    return this.session !== null;
  }

  get hasPendingDispatch(): boolean {
    const dispatch = this.pendingDispatch;
    return (
      dispatch !== null &&
      Date.now() - dispatch.timestamp <= DISPATCH_ECHO_WINDOW_MS
    );
  }

  recordDispatch(region: Region | null, timestamp: number = Date.now()) {
    this.pendingDispatch = {
      region: region ? cloneRegion(region) : null,
      timestamp,
    };

    // A local action takes over an in-flight session, for example when
    // animateToRegion interrupts a fling.
    if (this.session) {
      this.session.isGesture = false;
    }
  }

  resolve(
    phase: RegionChangePhase,
    region: Region,
    isGesture: boolean | undefined,
    timestamp: number = Date.now(),
  ): Details {
    const fromDispatch = this.consumeDispatch(phase, region, timestamp);

    let resolvedGesture: boolean;
    if (typeof isGesture === 'boolean') {
      resolvedGesture = isGesture;
    } else if (phase === 'start') {
      resolvedGesture = fromDispatch ? false : true;
    } else if (this.session) {
      resolvedGesture = this.session.isGesture;
    } else if (phase === 'change') {
      resolvedGesture = fromDispatch ? false : true;
    } else {
      // A complete without a start is normally the initial map render or the
      // tail of a programmatic change. Never report it as a gesture by default.
      resolvedGesture = false;
    }

    this.nativeRegion = cloneRegion(region);

    if (phase === 'start') {
      this.session = {
        isGesture: resolvedGesture,
        region: cloneRegion(region),
        startedAt: timestamp,
      };
    } else if (phase === 'change') {
      if (this.session) {
        this.session.region = cloneRegion(region);
        if (typeof isGesture === 'boolean') {
          this.session.isGesture = isGesture;
        }
      } else {
        this.session = {
          isGesture: resolvedGesture,
          region: cloneRegion(region),
          startedAt: timestamp,
        };
      }
    } else {
      this.session = null;
    }

    return {isGesture: resolvedGesture};
  }

  private consumeDispatch(
    phase: RegionChangePhase,
    region: Region,
    timestamp: number,
  ): boolean {
    const dispatch = this.pendingDispatch;
    this.pendingDispatch = null;

    const elapsed = dispatch ? timestamp - dispatch.timestamp : 0;
    if (!dispatch || elapsed < 0 || elapsed > DISPATCH_ECHO_WINDOW_MS) {
      return false;
    }

    // A start reports the region from before the move, so it will not match
    // the dispatched target. It is still the immediate echo of that dispatch.
    return (
      !dispatch.region ||
      phase === 'start' ||
      regionsEqual(dispatch.region, region)
    );
  }
}
