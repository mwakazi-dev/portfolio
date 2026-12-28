import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type Camera, type Mesh } from "three/webgpu";
import { placeLabel, type ScreenRect } from "./label-placement";
import type { CampfireTarget } from "./prepare-campfire-scene";

const worldPoint = new Vector3();
const projected = new Vector3();

type Viewport = { width: number; height: number };

const projectPoint = (point: Vector3, camera: Camera, viewport: Viewport) => {
  projected.copy(point).project(camera);
  return {
    x: ((projected.x + 1) / 2) * viewport.width,
    y: ((1 - projected.y) / 2) * viewport.height,
  };
};

/** Screen bounds of the object's own vertices, tighter than a projected 3D box. */
const screenRectOfMeshes = (
  meshes: ReadonlyArray<Mesh>,
  camera: Camera,
  viewport: Viewport,
): ScreenRect | null => {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const mesh of meshes) {
    const position = mesh.geometry.getAttribute("position");
    if (!position) {
      continue;
    }
    mesh.updateWorldMatrix(true, false);
    for (let index = 0; index < position.count; index += 1) {
      worldPoint.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
      const pixel = projectPoint(worldPoint, camera, viewport);
      left = Math.min(left, pixel.x);
      top = Math.min(top, pixel.y);
      right = Math.max(right, pixel.x);
      bottom = Math.max(bottom, pixel.y);
    }
  }
  if (!Number.isFinite(left)) {
    return null;
  }
  return { left, top, right, bottom };
};

type LabelTrackerProps = {
  targets: ReadonlyArray<CampfireTarget>;
  /** Each object's label element, by link id */
  labels: ReadonlyMap<string, HTMLElement>;
};

/** Keeps every object's label beside it as the camera moves. */
export function LabelTracker({ targets, labels }: LabelTrackerProps) {
  const viewport = useThree((state) => state.size);

  useFrame(({ camera }) => {
    camera.updateMatrixWorld();
    const targetRects = targets.flatMap((target) => {
      const rect = screenRectOfMeshes(target.meshes, camera, viewport);
      return rect ? [{ id: target.link.id, rect }] : [];
    });
    for (const target of targets) {
      const label = labels.get(target.link.id);
      if (!label || label.offsetWidth === 0) {
        continue;
      }
      const own = targetRects.find((entry) => entry.id === target.link.id)?.rect;
      if (!own) {
        continue;
      }
      const { x, y } = placeLabel({
        own,
        obstacles: targetRects
          .filter((entry) => entry.id !== target.link.id)
          .map((entry) => entry.rect),
        labelWidth: label.offsetWidth,
        labelHeight: label.offsetHeight,
        viewport,
      });
      label.style.transform = `translate(${x}px, ${y}px)`;
    }
  });

  return null;
}
