// Uniformes partagés par tous les shaders, pilotés par le cycle jour/nuit.
import { Color, Vector3 } from 'three';
export const env = { uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color() }, uZenith: { value: new Color() }, uHorizon: { value: new Color() } };
