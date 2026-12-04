import {Animated} from 'react-native';
import AnimatedRegion from '../src/AnimatedRegion';

const VALUES = {
  latitude: 5,
  longitude: 5,
  latitudeDelta: 0,
  longitudeDelta: 0,
};

describe('AnimatedRegion', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('converts numbers to instances of Animated.Value', () => {
    const animatedRegion = new AnimatedRegion(VALUES);

    expect(animatedRegion.latitude instanceof Animated.Value).toBe(true);
    expect(animatedRegion.longitude instanceof Animated.Value).toBe(true);
    expect(animatedRegion.latitudeDelta instanceof Animated.Value).toBe(true);
    expect(animatedRegion.longitudeDelta instanceof Animated.Value).toBe(true);

    const values = animatedRegion.__getValue();

    expect(values.latitude).toEqual(VALUES.latitude);
    expect(values.longitude).toEqual(VALUES.longitude);
    expect(values.longitudeDelta).toEqual(VALUES.longitudeDelta);
    expect(values.latitudeDelta).toEqual(VALUES.latitudeDelta);
  });

  it('uses Animated.Value instances', () => {
    const animatedRegion = new AnimatedRegion({
      latitude: new Animated.Value(VALUES.latitude),
      longitude: new Animated.Value(VALUES.longitude),
    });

    expect(animatedRegion.latitude instanceof Animated.Value).toBe(true);
    expect(animatedRegion.longitude instanceof Animated.Value).toBe(true);
    expect(animatedRegion.latitudeDelta instanceof Animated.Value).toBe(true);
    expect(animatedRegion.longitudeDelta instanceof Animated.Value).toBe(true);

    const values = animatedRegion.__getValue();

    expect(values.latitude).toEqual(VALUES.latitude);
    expect(values.longitude).toEqual(VALUES.longitude);
    expect(values.longitudeDelta).toEqual(VALUES.longitudeDelta);
    expect(values.latitudeDelta).toEqual(VALUES.latitudeDelta);
  });

  it('uses defaults converted to Animated.Value instances when none are supplied', () => {
    const animatedRegion = new AnimatedRegion({});

    expect(animatedRegion.latitude instanceof Animated.Value).toBe(true);
    expect(animatedRegion.longitude instanceof Animated.Value).toBe(true);
    expect(animatedRegion.latitudeDelta instanceof Animated.Value).toBe(true);
    expect(animatedRegion.longitudeDelta instanceof Animated.Value).toBe(true);

    const values = animatedRegion.__getValue();

    expect(values.latitude).toEqual(0);
    expect(values.longitude).toEqual(0);
    expect(values.longitudeDelta).toEqual(VALUES.longitudeDelta);
    expect(values.latitudeDelta).toEqual(VALUES.latitudeDelta);
  });

  it('coalesces four value updates into one listener callback per frame', () => {
    const animatedRegion = new AnimatedRegion(VALUES);
    const listener = jest.fn();

    animatedRegion.addListener(listener);
    animatedRegion.latitude.setValue(10);
    animatedRegion.longitude.setValue(20);
    animatedRegion.latitudeDelta.setValue(30);
    animatedRegion.longitudeDelta.setValue(40);

    expect(listener).not.toHaveBeenCalled();
    jest.runOnlyPendingTimers();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      latitude: 10,
      longitude: 20,
      latitudeDelta: 30,
      longitudeDelta: 40,
    });
  });

  it('adds one final listener value when the animation is stopped', () => {
    const animatedRegion = new AnimatedRegion(VALUES);
    const listener = jest.fn();
    const stopCallback = jest.fn();

    animatedRegion.addListener(listener);
    animatedRegion.latitude.setValue(10);
    animatedRegion.longitude.setValue(20);
    animatedRegion.latitudeDelta.setValue(30);
    animatedRegion.longitudeDelta.setValue(40);

    animatedRegion.stopAnimation(stopCallback);

    expect(stopCallback).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith({
      latitude: 10,
      longitude: 20,
      latitudeDelta: 30,
      longitudeDelta: 40,
    });

    jest.runOnlyPendingTimers();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not call a listener after it is removed', () => {
    const animatedRegion = new AnimatedRegion(VALUES);
    const listener = jest.fn();
    const id = animatedRegion.addListener(listener);

    animatedRegion.latitude.setValue(10);
    animatedRegion.removeListener(id);
    jest.runOnlyPendingTimers();

    expect(listener).not.toHaveBeenCalled();
  });
});
