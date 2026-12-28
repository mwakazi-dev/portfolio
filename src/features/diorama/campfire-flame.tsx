import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BoxGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type Vector3,
} from "three/webgpu";
import { FLAME_PARTICLE_COUNT, flameParticleAt } from "./flame-particles";
import { createFlameMaterial } from "./materials";
import { VOXEL_SIZE_METERS } from "./voxel";

type CampfireFlameProps = {
  /** The base of the flame, in world space */
  center: Vector3;
};

const instanceMatrix = new Matrix4();
const instanceColor = new Color();

/**
 * fire_center sits inside the jiko (y 1.15, z 0.775). The kettle's underside is y 1.30
 * and the jiko's camera-facing lip is z 1.05, x -0.25. This shift puts the short flame
 * on that lip, under the kettle, where the camera can see it.
 */
const FLAME_SHIFT_METERS = { x: 0.1, y: 0.08, z: 0.27 };

const createFlameMesh = () => {
  const mesh = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    createFlameMaterial(),
    FLAME_PARTICLE_COUNT,
  );
  mesh.instanceColor = new InstancedBufferAttribute(
    new Float32Array(FLAME_PARTICLE_COUNT * 3).fill(1),
    3,
  );
  mesh.frustumCulled = false;
  return mesh;
};

const writeFlameFrame = (flame: InstancedMesh, center: Vector3, timeSeconds: number) => {
  for (let index = 0; index < FLAME_PARTICLE_COUNT; index += 1) {
    const particle = flameParticleAt(index, timeSeconds);
    const size = particle.sizeVoxels * VOXEL_SIZE_METERS;
    instanceMatrix.makeScale(size, size, size);
    instanceMatrix.setPosition(
      center.x + particle.x * VOXEL_SIZE_METERS + FLAME_SHIFT_METERS.x,
      center.y + particle.y * VOXEL_SIZE_METERS + FLAME_SHIFT_METERS.y,
      center.z + particle.z * VOXEL_SIZE_METERS + FLAME_SHIFT_METERS.z,
    );
    flame.setMatrixAt(index, instanceMatrix);
    flame.setColorAt(
      index,
      instanceColor.setRGB(particle.color.r, particle.color.g, particle.color.b),
    );
  }
  flame.instanceMatrix.needsUpdate = true;
  if (flame.instanceColor) {
    flame.instanceColor.needsUpdate = true;
  }
};

/** The campfire's flame: glowing cubes that are born at its base, rise, cool and shrink. */
export function CampfireFlame({ center }: CampfireFlameProps) {
  const flame = useMemo(() => createFlameMesh(), []);

  useFrame(({ clock }) => {
    writeFlameFrame(flame, center, clock.getElapsedTime());
  });

  return <primitive object={flame} />;
}
