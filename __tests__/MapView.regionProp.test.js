jest.mock('../src/specs/NativeAirMapsModule', () => ({
  __esModule: true,
  default: {},
}));

import MapView from '../src/MapView';

const REGION = {
  latitude: 1,
  longitude: 2,
  latitudeDelta: 3,
  longitudeDelta: 4,
};

describe('MapView controlled region', () => {
  it('reuses the native region object when the value does not change', () => {
    const map = new MapView({region: {...REGION}});
    const first = map.getControlledRegionProp();
    const second = map.getControlledRegionProp();

    expect(second).toBe(first);
  });

  it('does not send the native echo back through props', () => {
    const map = new MapView({region: {...REGION}});
    const first = map.getControlledRegionProp();

    map.handleRegionChangeStarted({nativeEvent: {region: REGION}});
    expect(map.getControlledRegionProp()).toBe(first);

    map.handleRegionChangeComplete({nativeEvent: {region: REGION}});
    expect(map.getControlledRegionProp()).toBe(first);
  });

  it('sends the same prop again after native moved somewhere else', () => {
    const map = new MapView({region: {...REGION}});
    const first = map.getControlledRegionProp();
    const elsewhere = {...REGION, latitude: 10};

    map.handleRegionChangeStarted({nativeEvent: {region: elsewhere}});
    map.handleRegionChangeComplete({nativeEvent: {region: elsewhere}});

    map.props = {region: {...REGION}};
    expect(map.getControlledRegionProp()).not.toBe(first);
  });

  it('fills a missing isGesture from the local dispatch', () => {
    const onRegionChangeStart = jest.fn();
    const map = new MapView({
      region: {...REGION},
      onRegionChangeStart,
    });

    map.getControlledRegionProp();
    map.handleRegionChangeStarted({nativeEvent: {region: REGION}});

    expect(onRegionChangeStart).toHaveBeenCalledWith(REGION, {
      isGesture: false,
    });
  });

  it('reports an unmarked native start as a gesture', () => {
    const onRegionChangeStart = jest.fn();
    const map = new MapView({onRegionChangeStart});

    map.handleRegionChangeStarted({nativeEvent: {region: REGION}});

    expect(onRegionChangeStart).toHaveBeenCalledWith(REGION, {
      isGesture: true,
    });
  });
});
