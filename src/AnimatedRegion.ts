import {Animated} from 'react-native';
import type {Region} from './sharedTypes';

const AnimatedWithChildren = Object.getPrototypeOf(Animated.ValueXY);
if (__DEV__) {
  if (AnimatedWithChildren.name !== 'AnimatedWithChildren') {
    console.error(
      'AnimatedRegion could not obtain AnimatedWithChildren base class',
    );
  }
}

const configTypes: (keyof Region)[] = [
  'latitude',
  'longitude',
  'latitudeDelta',
  'longitudeDelta',
];

const defaultValues = {
  // probably want to come up with better defaults
  latitude: 0,
  longitude: 0,
  latitudeDelta: 0,
  longitudeDelta: 0,
};

let _uniqueId = 1;

type TValueIn = number | Animated.Value | undefined;

type Props = Partial<Region> | undefined;

type FrameHandle = {
  kind: 'raf' | 'timeout';
  id: number;
};

type RegionListener = {
  latitude: string;
  longitude: string;
  latitudeDelta: string;
  longitudeDelta: string;
  callback: (region: Region) => void;
  frame: FrameHandle | null;
};

const scheduleFrame = (callback: () => void): FrameHandle => {
  if (typeof requestAnimationFrame === 'function') {
    return {kind: 'raf', id: requestAnimationFrame(callback)};
  }
  return {kind: 'timeout', id: setTimeout(callback, 0) as unknown as number};
};

const cancelFrame = (frame: FrameHandle) => {
  if (frame.kind === 'raf' && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(frame.id);
  } else {
    clearTimeout(frame.id);
  }
};

const getAnimatedValue = (valueIn: TValueIn, fallback: number) => {
  if (valueIn instanceof Animated.Value) {
    return valueIn;
  } else if (typeof valueIn === 'number') {
    return new Animated.Value(valueIn);
  }
  return new Animated.Value(fallback);
};

export default class AnimatedMapRegion extends AnimatedWithChildren {
  constructor(valueIn: Props = {}) {
    super();
    this.latitude = getAnimatedValue(valueIn.latitude, defaultValues.latitude);
    this.longitude = getAnimatedValue(
      valueIn.longitude,
      defaultValues.longitude,
    );
    this.latitudeDelta = getAnimatedValue(
      valueIn.latitudeDelta,
      defaultValues.latitudeDelta,
    );
    this.longitudeDelta = getAnimatedValue(
      valueIn.longitudeDelta,
      defaultValues.longitudeDelta,
    );
    this._regionListeners = {};
  }

  setValue(value: Region) {
    this.latitude._value = value.latitude;
    this.longitude._value = value.longitude;
    this.latitudeDelta._value = value.latitudeDelta;
    this.longitudeDelta._value = value.longitudeDelta;
  }

  setOffset(offset: Region) {
    this.latitude.setOffset(offset.latitude);
    this.longitude.setOffset(offset.longitude);
    this.latitudeDelta.setOffset(offset.latitudeDelta);
    this.longitudeDelta.setOffset(offset.longitudeDelta);
  }

  flattenOffset() {
    this.latitude.flattenOffset();
    this.longitude.flattenOffset();
    this.latitudeDelta.flattenOffset();
    this.longitudeDelta.flattenOffset();
  }

  private __getValue() {
    return {
      latitude: this.latitude.__getValue(),
      longitude: this.longitude.__getValue(),
      latitudeDelta: this.latitudeDelta.__getValue(),
      longitudeDelta: this.longitudeDelta.__getValue(),
    };
  }

  // @ts-ignore
  private __attach() {
    this.latitude.__addChild(this);
    this.longitude.__addChild(this);
    this.latitudeDelta.__addChild(this);
    this.longitudeDelta.__addChild(this);
  }

  // @ts-ignore
  private __detach() {
    this.latitude.__removeChild(this);
    this.longitude.__removeChild(this);
    this.latitudeDelta.__removeChild(this);
    this.longitudeDelta.__removeChild(this);
  }

  stopAnimation(callback?: (region: Region) => void) {
    this.latitude.stopAnimation();
    this.longitude.stopAnimation();
    this.latitudeDelta.stopAnimation();
    this.longitudeDelta.stopAnimation();

    const region = this.__getValue();
    callback?.(region);
    this.notifyListeners(region);
  }

  addListener(callback: (region: Region) => void) {
    const id = String(_uniqueId++);
    const listener = {
      callback,
      frame: null,
    } as RegionListener;
    const jointCallback = () => {
      if (listener.frame) {
        return;
      }
      const frame: FrameHandle = scheduleFrame(() => {
        if (listener.frame !== frame) {
          return;
        }
        listener.frame = null;
        if (this._regionListeners[id]) {
          listener.callback(this.__getValue());
        }
      });
      listener.frame = frame;
    };

    listener.latitude = this.latitude.addListener(jointCallback);
    listener.longitude = this.longitude.addListener(jointCallback);
    listener.latitudeDelta = this.latitudeDelta.addListener(jointCallback);
    listener.longitudeDelta = this.longitudeDelta.addListener(jointCallback);
    this._regionListeners[id] = listener;
    return id;
  }

  removeListener(id: string) {
    const listener = this._regionListeners[id];
    if (!listener) {
      return;
    }
    if (listener.frame) {
      cancelFrame(listener.frame);
    }
    this.latitude.removeListener(listener.latitude);
    this.longitude.removeListener(listener.longitude);
    this.latitudeDelta.removeListener(listener.latitudeDelta);
    this.longitudeDelta.removeListener(listener.longitudeDelta);
    delete this._regionListeners[id];
  }

  private notifyListeners(region: Region) {
    for (const id of Object.keys(this._regionListeners)) {
      const listener = this._regionListeners[id];
      if (!listener) {
        continue;
      }
      if (listener.frame) {
        cancelFrame(listener.frame);
        listener.frame = null;
      }
      listener.callback(region);
    }
  }

  spring(config: Animated.SpringAnimationConfig & Region) {
    const animations = [];
    for (const type of configTypes) {
      if (config.hasOwnProperty(type)) {
        animations.push(
          Animated.spring(this[type], {
            ...config,
            toValue: config[type],
            // may help to eliminate some dev warnings and perf issues
            useNativeDriver: !!config?.useNativeDriver,
          }),
        );
      }
    }
    return Animated.parallel(animations);
  }

  timing(config: Animated.TimingAnimationConfig & Region) {
    const animations = [];
    for (const type of configTypes) {
      if (config.hasOwnProperty(type)) {
        animations.push(
          Animated.timing(this[type], {
            ...config,
            toValue: config[type],
            // may help to eliminate some dev warnings and perf issues
            useNativeDriver: !!config?.useNativeDriver,
          }),
        );
      }
    }
    return Animated.parallel(animations);
  }
}
