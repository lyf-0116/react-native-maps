import {
  DISPATCH_ECHO_WINDOW_MS,
  RegionChangeLedger,
} from '../src/RegionChangeLedger';

const REGION_A = {
  latitude: 1,
  longitude: 2,
  latitudeDelta: 3,
  longitudeDelta: 4,
};

const REGION_B = {
  latitude: 5,
  longitude: 6,
  latitudeDelta: 7,
  longitudeDelta: 8,
};

describe('RegionChangeLedger', () => {
  it('keeps isGesture when the native event provides it', () => {
    const ledger = new RegionChangeLedger();

    expect(ledger.resolve('start', REGION_A, true).isGesture).toBe(true);
    expect(ledger.resolve('change', REGION_B, false).isGesture).toBe(false);
    expect(ledger.resolve('complete', REGION_B, true).isGesture).toBe(true);
  });

  it('treats an unmarked start as a gesture when nothing was dispatched', () => {
    const ledger = new RegionChangeLedger();

    expect(ledger.resolve('start', REGION_A, undefined).isGesture).toBe(true);
    expect(ledger.resolve('change', REGION_B, undefined).isGesture).toBe(true);
    expect(ledger.resolve('complete', REGION_B, undefined).isGesture).toBe(
      true,
    );
  });

  it('matches a local dispatch with only the immediately following echo', () => {
    const ledger = new RegionChangeLedger();

    ledger.recordDispatch(REGION_A, 1000);
    expect(ledger.resolve('start', REGION_A, undefined, 1001).isGesture).toBe(
      false,
    );

    // The dispatch was already consumed, so a later identical region is a real
    // native change, not another echo.
    expect(ledger.resolve('start', REGION_A, undefined, 1002).isGesture).toBe(
      true,
    );
  });

  it('does not match a stale dispatch', () => {
    const ledger = new RegionChangeLedger();

    ledger.recordDispatch(REGION_A, 1000);
    expect(
      ledger.resolve(
        'start',
        REGION_A,
        undefined,
        1000 + DISPATCH_ECHO_WINDOW_MS + 1,
      ).isGesture,
    ).toBe(true);
  });

  it('matches a dispatched target when start reports the previous region', () => {
    const ledger = new RegionChangeLedger();

    ledger.recordDispatch(REGION_B, 1000);
    expect(ledger.resolve('start', REGION_A, undefined, 1001).isGesture).toBe(
      false,
    );
    expect(ledger.resolve('change', REGION_B, undefined, 1002).isGesture).toBe(
      false,
    );
    expect(
      ledger.resolve('complete', REGION_B, undefined, 1003).isGesture,
    ).toBe(false);
  });

  it('keeps the session gesture for change and complete', () => {
    const ledger = new RegionChangeLedger();

    expect(ledger.resolve('start', REGION_A, undefined).isGesture).toBe(true);
    expect(ledger.resolve('change', REGION_B, undefined).isGesture).toBe(true);
    expect(ledger.resolve('complete', REGION_B, undefined).isGesture).toBe(
      true,
    );
    expect(ledger.hasActiveSession).toBe(false);
  });

  it('turns an active session programmatic when a local action takes over', () => {
    const ledger = new RegionChangeLedger();

    expect(ledger.resolve('start', REGION_A, undefined).isGesture).toBe(true);
    ledger.recordDispatch(REGION_B);
    expect(ledger.resolve('change', REGION_B, undefined).isGesture).toBe(false);
    expect(ledger.resolve('complete', REGION_B, undefined).isGesture).toBe(
      false,
    );
  });

  it('allows camera dispatches without a concrete region', () => {
    const ledger = new RegionChangeLedger();

    ledger.recordDispatch(null);
    expect(ledger.resolve('start', REGION_A, undefined).isGesture).toBe(false);
  });
});
