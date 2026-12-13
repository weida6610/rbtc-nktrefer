import { MathUtils, Quaternion, Vector3 } from '../lib/three.js';
import { chainLandmarks } from './lower-chain.js';

export const ankleCenter = new Vector3(...chainLandmarks.ankle);
export const hipCenter = new Vector3(...chainLandmarks.hip);
const leftHip = new Vector3(2 * chainLandmarks.pelvisMidline - hipCenter.x, hipCenter.y, hipCenter.z);
const pelvisCenter = hipCenter.clone().lerp(leftHip, 0.5);
const stanceWidth = 2 * (chainLandmarks.pelvisMidline - ankleCenter.x);

// Reflection is its own inverse, so this also maps a world point into the authored limb coordinates.
export function reflectPoint(point) {
  return new Vector3(2 * chainLandmarks.pelvisMidline - point.x, point.y, point.z);
}

export function reflectRotation(rotation) {
  return new Quaternion(rotation.x, -rotation.y, -rotation.z, rotation.w);
}

export function fitSharedPelvis(leftDrives, driverHip, desiredRotation, supportReach, supportAnkle = ankleCenter, driverSocketLift = 0) {
  const driverSocket = (leftDrives ? leftHip : hipCenter).clone();
  driverSocket.y += driverSocketLift;
  const supportSocket = leftDrives ? hipCenter : leftHip;
  const worldDriverHip = leftDrives ? reflectPoint(driverHip) : driverHip;
  const worldSupportAnkle = leftDrives ? supportAnkle : reflectPoint(supportAnkle);
  const rotation = leftDrives ? reflectRotation(desiredRotation) : desiredRotation.clone();
  const across = supportSocket.clone().sub(driverSocket).applyQuaternion(rotation);
  const hipWidth = across.length();
  const ankleFromHip = worldSupportAnkle.clone().sub(worldDriverHip);

  if (across.distanceToSquared(ankleFromHip) > supportReach ** 2 + 1e-9) {
    // Keep the pelvis rigid. Project the desired socket direction onto the limit of the other leg's reach.
    const distance = ankleFromHip.length();
    const towardAnkle = ankleFromHip.divideScalar(distance);
    const desired = across.normalize();
    const requiredCosine = MathUtils.clamp(
      (hipWidth ** 2 + distance ** 2 - supportReach ** 2) / (2 * hipWidth * distance), -1, 1,
    );
    const tangent = desired.clone().addScaledVector(towardAnkle, -desired.dot(towardAnkle)).normalize();
    const direction = tangent.multiplyScalar(Math.sqrt(1 - requiredCosine ** 2))
      .addScaledVector(towardAnkle, requiredCosine);
    rotation.premultiply(new Quaternion().setFromUnitVectors(desired, direction));
  }

  const position = worldDriverHip.clone().sub(driverSocket.clone().applyQuaternion(rotation));
  const supportHip = supportSocket.clone().applyQuaternion(rotation).add(position);
  const acrossPelvis = leftHip.clone().sub(hipCenter).applyQuaternion(rotation).normalize();
  const forward = new Vector3(0, 0, 1).applyQuaternion(rotation);
  const displacement = pelvisCenter.clone().applyQuaternion(rotation).add(position).sub(pelvisCenter);
  return {
    position,
    rotation,
    supportHip: leftDrives ? supportHip : reflectPoint(supportHip),
    lateralShift: 100 * displacement.x / stanceWidth,
    posteriorShift: -100 * displacement.z / stanceWidth,
    drop: MathUtils.radToDeg(-Math.asin(MathUtils.clamp(acrossPelvis.y, -1, 1))),
    turn: MathUtils.radToDeg(Math.atan2(-acrossPelvis.z, acrossPelvis.x)),
    pitch: MathUtils.radToDeg(Math.atan2(-forward.y, Math.hypot(forward.x, forward.z))),
  };
}

export function supportKneeAt(hip, referenceKnee, referenceHip, ankle = ankleCenter, preserveBend = false) {
  const shin = referenceKnee.clone().sub(ankle);
  const shinLength = shin.length();
  const thighLength = referenceHip.distanceTo(referenceKnee);
  const reach = hip.clone().sub(ankle);
  const distance = reach.length();
  reach.divideScalar(distance);
  const bend = new Vector3(0, 0, 1);
  if (preserveBend) {
    const originalAxis = referenceHip.clone().sub(ankle).normalize();
    const originalBend = shin.clone().addScaledVector(originalAxis, -shin.dot(originalAxis));
    if (originalBend.lengthSq() > 1e-8) bend.copy(originalBend).normalize();
  }
  // Use the forward direction when the reference leg is straight.
  bend.addScaledVector(reach, -bend.dot(reach)).normalize();
  const along = (shinLength ** 2 - thighLength ** 2 + distance ** 2) / (2 * distance);
  const height = Math.sqrt(Math.max(0, shinLength ** 2 - along ** 2));
  return ankle.clone().addScaledVector(reach, along).addScaledVector(bend, height);
}
