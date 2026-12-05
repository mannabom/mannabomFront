import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';

export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type LocationPermission = 'precise' | 'approximate' | 'denied';

export type CurrentLocationResult =
  | { status: 'ok'; location: Coordinate }
  | { status: 'denied' }
  | { status: 'approximate' }
  | { status: 'unavailable' };

Geolocation.setRNConfiguration({
  skipPermissionRequests: false,
  authorizationLevel: 'whenInUse',
  locationProvider: 'auto',
});

// Android 12 이상은 정확한 위치를 요청할 때 대략적 위치도 함께 요청해야 하고,
// 사용자가 '대략적 위치'만 허용할 수 있다. 만남 인증은 100m 기준이라 정확한 위치가 필요하다.
export const requestLocationPermission = async (): Promise<LocationPermission> => {
  if (Platform.OS !== 'android') return 'precise';

  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  ]);
  const granted = PermissionsAndroid.RESULTS.GRANTED;
  if (result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === granted) return 'precise';
  if (result[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === granted) return 'approximate';
  return 'denied';
};

const isValidCoordinate = (latitude: number, longitude: number) =>
  Number.isFinite(latitude) &&
  Number.isFinite(longitude) &&
  Math.abs(latitude) <= 90 &&
  Math.abs(longitude) <= 180;

const PERMISSION_DENIED = 1;

export const getCurrentLocation = async (): Promise<CurrentLocationResult> => {
  const permission = await requestLocationPermission();
  if (permission === 'denied') return { status: 'denied' };
  if (permission === 'approximate') return { status: 'approximate' };

  return new Promise(resolve => {
    Geolocation.getCurrentPosition(
      position => {
        const latitude = Number(position?.coords?.latitude);
        const longitude = Number(position?.coords?.longitude);
        resolve(
          isValidCoordinate(latitude, longitude)
            ? { status: 'ok', location: { latitude, longitude } }
            : { status: 'unavailable' },
        );
      },
      error => {
        if (__DEV__) console.warn('Failed to get current location', error);
        resolve({ status: error?.code === PERMISSION_DENIED ? 'denied' : 'unavailable' });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
};
