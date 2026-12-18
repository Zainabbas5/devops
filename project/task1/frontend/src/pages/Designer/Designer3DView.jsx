import { Suspense, useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import * as THREE from 'three';

// ─── Plants ───────────────────────────────────────────────────────

function Tree3D() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.22, 1.0, 8]} />
        <meshLambertMaterial color="#5D3A1A" />
      </mesh>
      <mesh position={[0, 1.7, 0]} castShadow>
        <sphereGeometry args={[0.78, 14, 10]} />
        <meshLambertMaterial color="#2D5A1E" />
      </mesh>
      <mesh position={[-0.14, 2.15, -0.14]} castShadow>
        <sphereGeometry args={[0.48, 10, 8]} />
        <meshLambertMaterial color="#3d7a28" />
      </mesh>
    </group>
  );
}

function Palm3D() {
  return (
    <group>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.16, 1.8, 8]} />
        <meshLambertMaterial color="#8B6914" />
      </mesh>
      {[0, 72, 144, 216, 288].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <mesh key={i} position={[Math.sin(rad) * 0.35, 1.92, Math.cos(rad) * 0.35]}
            rotation={[Math.PI / 5, rad, 0]} castShadow>
            <coneGeometry args={[0.1, 0.9, 4]} />
            <meshLambertMaterial color="#1A6B2F" />
          </mesh>
        );
      })}
    </group>
  );
}

function Shrub3D() {
  return (
    <group>
      <mesh position={[0, 0.38, 0]} castShadow>
        <sphereGeometry args={[0.52, 10, 8]} />
        <meshLambertMaterial color="#3B8C34" />
      </mesh>
      <mesh position={[-0.1, 0.54, -0.1]} castShadow>
        <sphereGeometry args={[0.28, 8, 6]} />
        <meshLambertMaterial color="#5DBB4A" />
      </mesh>
    </group>
  );
}

function Rose3D() {
  return (
    <group>
      <mesh position={[0, 0.3, 0]} castShadow>
        <sphereGeometry args={[0.4, 8, 8]} />
        <meshLambertMaterial color="#8B1A1A" />
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <sphereGeometry args={[0.26, 8, 8]} />
        <meshLambertMaterial color="#C0392B" />
      </mesh>
      {[0, 120, 240].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <mesh key={i} position={[Math.sin(rad) * 0.24, 0.57, Math.cos(rad) * 0.24]}>
            <sphereGeometry args={[0.11, 6, 6]} />
            <meshLambertMaterial color="#E57373" />
          </mesh>
        );
      })}
    </group>
  );
}

function Flower3D() {
  const colors = ['#E91E8C', '#FF5722', '#9C27B0', '#2196F3'];
  return (
    <group>
      {[0, 90, 180, 270].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <group key={i}>
            <mesh position={[Math.sin(rad) * 0.2, 0.2, Math.cos(rad) * 0.2]}>
              <cylinderGeometry args={[0.02, 0.02, 0.4, 4]} />
              <meshLambertMaterial color="#27AE60" />
            </mesh>
            <mesh position={[Math.sin(rad) * 0.2, 0.44, Math.cos(rad) * 0.2]}>
              <sphereGeometry args={[0.13, 6, 6]} />
              <meshLambertMaterial color={colors[i]} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.46, 0]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshLambertMaterial color="#FDD835" />
      </mesh>
    </group>
  );
}

function GrassPatch3D() {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[0.9, 0.08, 0.7]} />
        <meshLambertMaterial color="#5D9E48" />
      </mesh>
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[Math.sin(i * 0.7) * 0.32, 0.23, Math.cos(i * 0.7) * 0.27]}>
          <boxGeometry args={[0.035, 0.28, 0.035]} />
          <meshLambertMaterial color="#6abf4e" />
        </mesh>
      ))}
    </group>
  );
}

// ─── Features ─────────────────────────────────────────────────────

function Pathway3D() {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[2.0, 0.06, 0.65]} />
        <meshLambertMaterial color="#9E8B6E" />
      </mesh>
      {[-0.6, 0, 0.6].map((px, i) => (
        <mesh key={i} position={[px, 0.065, 0]}>
          <boxGeometry args={[0.52, 0.04, 0.52]} />
          <meshLambertMaterial color="#8B7355" />
        </mesh>
      ))}
    </group>
  );
}

function Pond3D() {
  return (
    <group>
      {/* Stone rim */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 1, 1]}>
        <ringGeometry args={[0.7, 0.92, 24]} />
        <meshLambertMaterial color="#795548" />
      </mesh>
      {/* Water surface */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 1, 1]}>
        <circleGeometry args={[0.7, 24]} />
        <meshStandardMaterial color="#1565C0" transparent opacity={0.9} metalness={0.2} roughness={0.0} />
      </mesh>
      <mesh position={[-0.2, 0.04, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 12]} />
        <meshStandardMaterial color="#64B5F6" transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

function Fountain3D() {
  return (
    <group>
      <mesh position={[0, 0.14, 0]}>
        <torusGeometry args={[0.48, 0.11, 8, 20]} />
        <meshLambertMaterial color="#1A5276" />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.46, 20]} />
        <meshStandardMaterial color="#2980B9" transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.06, 0.1, 0.6, 8]} />
        <meshLambertMaterial color="#2471A3" />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <sphereGeometry args={[0.09, 8, 8]} />
        <meshStandardMaterial color="#AED6F1" emissive="#AED6F1" emissiveIntensity={0.35} />
      </mesh>
    </group>
  );
}

function Bench3D() {
  return (
    <group>
      {/* Seat */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[1.0, 0.07, 0.35]} />
        <meshLambertMaterial color="#8B6B45" />
      </mesh>
      {/* Back rest */}
      <mesh position={[0, 0.66, -0.14]} castShadow>
        <boxGeometry args={[1.0, 0.34, 0.06]} />
        <meshLambertMaterial color="#8B6B45" />
      </mesh>
      {/* Legs */}
      {[-0.42, 0.42].map((lx, i) => (
        <mesh key={i} position={[lx, 0.21, 0]} castShadow>
          <boxGeometry args={[0.06, 0.42, 0.3]} />
          <meshLambertMaterial color="#6B4F2A" />
        </mesh>
      ))}
    </group>
  );
}

function GardenLight3D({ isNight }) {
  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 1.2, 6]} />
        <meshLambertMaterial color="#546E7A" />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#F1C40F" emissive="#F9E547" emissiveIntensity={isNight ? 3.0 : 1.5} />
      </mesh>
      {isNight && <pointLight position={[0, 1.22, 0]} color="#FFF9C4" intensity={2.5} distance={4} />}
    </group>
  );
}

function Fence3D() {
  return (
    <group>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[2.0, 0.06, 0.06]} />
        <meshLambertMaterial color="#A0522D" />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[2.0, 0.06, 0.06]} />
        <meshLambertMaterial color="#A0522D" />
      </mesh>
      {[-0.78, -0.26, 0.26, 0.78].map((px, i) => (
        <mesh key={i} position={[px, 0.43, 0]} castShadow>
          <boxGeometry args={[0.08, 0.88, 0.06]} />
          <meshLambertMaterial color="#8B4513" />
        </mesh>
      ))}
    </group>
  );
}

// ─── Extras ───────────────────────────────────────────────────────

function Shed3D() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.0, 1.0, 0.82]} />
        <meshLambertMaterial color="#795548" />
      </mesh>
      <mesh position={[0, 1.28, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.78, 0.48, 4]} />
        <meshLambertMaterial color="#5D4037" />
      </mesh>
      <mesh position={[0, 0.34, 0.42]}>
        <boxGeometry args={[0.3, 0.68, 0.02]} />
        <meshLambertMaterial color="#3E2723" />
      </mesh>
    </group>
  );
}

function Patio3D() {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[1.6, 0.07, 1.1]} />
        <meshLambertMaterial color="#CFD8DC" />
      </mesh>
      {[[-0.38, -0.27], [0.38, -0.27], [-0.38, 0.27], [0.38, 0.27]].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.08, pz]}>
          <boxGeometry args={[0.64, 0.04, 0.44]} />
          <meshLambertMaterial color="#B0BEC5" />
        </mesh>
      ))}
    </group>
  );
}

function Compost3D() {
  return (
    <group>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.6, 0.7, 0.6]} />
        <meshLambertMaterial color="#5D4037" />
      </mesh>
      <mesh position={[0, 0.71, 0]}>
        <boxGeometry args={[0.62, 0.04, 0.62]} />
        <meshLambertMaterial color="#4E342E" />
      </mesh>
    </group>
  );
}

function Gazebo3D() {
  return (
    <group>
      {[0, 60, 120, 180, 240, 300].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <mesh key={i} position={[Math.sin(rad) * 0.65, 0.6, Math.cos(rad) * 0.65]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 1.2, 6]} />
            <meshLambertMaterial color="#D7CCC8" />
          </mesh>
        );
      })}
      <mesh position={[0, 1.44, 0]} castShadow>
        <coneGeometry args={[0.86, 0.55, 6]} />
        <meshLambertMaterial color="#8D6E63" />
      </mesh>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.73, 0.73, 0.08, 6]} />
        <meshLambertMaterial color="#BCAAA4" />
      </mesh>
    </group>
  );
}

function Pool3D() {
  return (
    <group>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[1.9, 0.38, 1.3]} />
        <meshLambertMaterial color="#ECEFF1" />
      </mesh>
      <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.68, 1.08]} />
        <meshStandardMaterial color="#1E88E5" transparent opacity={0.9} metalness={0.15} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <boxGeometry args={[2.0, 0.04, 1.4]} />
        <meshLambertMaterial color="#F5F5F5" />
      </mesh>
    </group>
  );
}

function Pergola3D() {
  return (
    <group>
      {[[-0.62, -0.42], [0.62, -0.42], [-0.62, 0.42], [0.62, 0.42]].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.65, pz]} castShadow>
          <boxGeometry args={[0.08, 1.3, 0.08]} />
          <meshLambertMaterial color="#8D6E63" />
        </mesh>
      ))}
      {[-0.42, 0.42].map((pz, i) => (
        <mesh key={i} position={[0, 1.32, pz]} castShadow>
          <boxGeometry args={[1.3, 0.07, 0.07]} />
          <meshLambertMaterial color="#A1887F" />
        </mesh>
      ))}
      {[-0.32, 0, 0.32].map((px, i) => (
        <mesh key={i} position={[px, 1.37, 0]} castShadow>
          <boxGeometry args={[0.06, 0.05, 0.9]} />
          <meshLambertMaterial color="#A1887F" />
        </mesh>
      ))}
    </group>
  );
}

function BirdBath3D() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 1.0, 8]} />
        <meshLambertMaterial color="#B0BEC5" />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <torusGeometry args={[0.24, 0.08, 6, 16]} />
        <meshLambertMaterial color="#90A4AE" />
      </mesh>
      <mesh position={[0, 1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.21, 16]} />
        <meshStandardMaterial color="#64B5F6" transparent opacity={0.88} />
      </mesh>
    </group>
  );
}

function FirePit3D({ isNight }) {
  return (
    <group>
      <mesh position={[0, 0.13, 0]}>
        <torusGeometry args={[0.36, 0.11, 6, 16]} />
        <meshLambertMaterial color="#78909C" />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.33, 16]} />
        <meshLambertMaterial color="#37474F" />
      </mesh>
      {[0, 120, 240].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <mesh key={i} position={[Math.sin(rad) * 0.1, 0.3, Math.cos(rad) * 0.1]}>
            <coneGeometry args={[0.07, 0.32, 5]} />
            <meshStandardMaterial
              color={i === 0 ? '#FF5722' : i === 1 ? '#FF9800' : '#FFEB3B'}
              emissive={i === 0 ? '#FF5722' : '#FF9800'}
              emissiveIntensity={isNight ? 1.5 : 0.8}
              transparent opacity={0.88}
            />
          </mesh>
        );
      })}
      {isNight && <pointLight position={[0, 0.5, 0]} color="#FF6D00" intensity={3} distance={5} />}
    </group>
  );
}

function VeggiePatch3D() {
  return (
    <group>
      <mesh position={[0, 0.07, 0]} receiveShadow>
        <boxGeometry args={[0.8, 0.14, 0.52]} />
        <meshLambertMaterial color="#4E342E" />
      </mesh>
      {[[-0.22, -0.1], [0.22, -0.1], [-0.22, 0.1], [0.22, 0.1], [0, 0]].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.26, pz]}>
          <sphereGeometry args={[0.08, 6, 6]} />
          <meshLambertMaterial color={i % 2 === 0 ? '#388E3C' : '#558B2F'} />
        </mesh>
      ))}
    </group>
  );
}

// ─── Dispatcher ───────────────────────────────────────────────────

function Element3D({ el, lawnW, lawnH, isNight }) {
  if (el.hidden) return null;
  const xm = Math.max(0.4, Math.min(el.x, lawnW - 0.4));
  const zm = Math.max(0.4, Math.min(el.y, lawnH - 0.4));
  const s = el.scale || 1;

  const COMPONENTS = {
    tree: <Tree3D />, palm: <Palm3D />, shrub: <Shrub3D />, rose: <Rose3D />,
    flower: <Flower3D />, grass: <GrassPatch3D />, pathway: <Pathway3D />,
    pond: <Pond3D />, fountain: <Fountain3D />, bench: <Bench3D />,
    light: <GardenLight3D isNight={isNight} />, fence: <Fence3D />,
    shed: <Shed3D />, patio: <Patio3D />, compost: <Compost3D />,
    gazebo: <Gazebo3D />, pool: <Pool3D />, pergola: <Pergola3D />,
    birdbath: <BirdBath3D />, firepit: <FirePit3D isNight={isNight} />, veggie: <VeggiePatch3D />,
  };

  const Component = COMPONENTS[el.kind];
  if (!Component) return null;

  const rotY = el.rotation ? -(el.rotation * Math.PI) / 180 : 0;

  return (
    <group position={[xm, 0, zm]} rotation={[0, rotY, 0]} scale={[s, s, s]}>
      {Component}
    </group>
  );
}

// ─── Surfaces (garden bed / path / paving / gravel / water) ────────
// Colors match CanvasStage's SURFACE_META so 2D and 3D always agree.
const SURFACE_COLOR = { bed: '#6b4f2a', path: '#9e8b6e', paving: '#b0bec5', gravel: '#a1a1a1', water: '#2196f3' };

function Surface3D({ el }) {
  if (el.hidden) return null;
  const w = el.width || 1;
  const h = el.height || 1;
  const color = SURFACE_COLOR[el.kind] || SURFACE_COLOR.bed;
  return (
    <mesh position={[el.x + w / 2, 0.02, el.y + h / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, h]} />
      <meshLambertMaterial color={color} transparent opacity={el.kind === 'water' ? 0.85 : 1} />
    </mesh>
  );
}

// ─── Grid ─────────────────────────────────────────────────────────

function LawnGrid({ lawnW, lawnH }) {
  const geometry = useMemo(() => {
    const positions = [];
    for (let i = 0; i <= Math.ceil(lawnW); i++) {
      positions.push(i, 0, 0, i, 0, lawnH);
    }
    for (let j = 0; j <= Math.ceil(lawnH); j++) {
      positions.push(0, 0, j, lawnW, 0, j);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [lawnW, lawnH]);

  return (
    <lineSegments geometry={geometry} position={[0, 0.012, 0]}>
      <lineBasicMaterial color="#2d5a1e" transparent opacity={0.4} />
    </lineSegments>
  );
}

// ─── Camera reset helper ───────────────────────────────────────────

function CameraReset({ resetKey, orbitRef, cx, cy, cz, lawnW, lawnH }) {
  const { camera } = useThree();
  useEffect(() => {
    if (resetKey === 0) return;
    camera.position.set(cx, cy, cz);
    if (orbitRef.current) {
      orbitRef.current.target.set(lawnW / 2, 0, lawnH / 2);
      orbitRef.current.update();
    }
  }, [resetKey]);
  return null;
}

// ─── Scene ────────────────────────────────────────────────────────

function Scene({ elements, lawnW, lawnH, isNight, orbitRef, resetKey }) {
  const cx = lawnW / 2;
  const cy = Math.max(lawnW, lawnH) * 0.88;
  const cz = lawnH * 1.5;

  return (
    <>
      {/* Lighting — day vs night */}
      {isNight ? (
        <>
          <ambientLight intensity={0.12} color="#3B4F8C" />
          <hemisphereLight args={['#1a1a3a', '#0a1a05', 0.25]} />
          <directionalLight position={[lawnW * 1.5, lawnH * 1.5, lawnH]} intensity={0.15} color="#8888BB" />
          {/* Moon-like overhead light */}
          <pointLight position={[lawnW / 2, lawnH * 3, lawnH / 2]} color="#C8D8FF" intensity={1.2} distance={lawnW * 8} />
        </>
      ) : (
        <>
          <ambientLight intensity={0.55} color="#FFF8E7" />
          <directionalLight
            position={[lawnW * 1.5, lawnH * 2.2, lawnH * 1.5]}
            intensity={1.8} castShadow
            shadow-mapSize-width={2048} shadow-mapSize-height={2048}
            shadow-camera-near={0.5} shadow-camera-far={120}
            shadow-camera-left={-lawnW * 2} shadow-camera-right={lawnW * 2}
            shadow-camera-top={lawnH * 2} shadow-camera-bottom={-lawnH * 2}
            color="#FFFDE7"
          />
          <hemisphereLight args={['#87CEEB', '#3a6b2a', 0.4]} />
          <Sky sunPosition={[100, 80, 100]} turbidity={4} rayleigh={1} />
        </>
      )}

      {/* Outer ground — darker at night */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[lawnW / 2, -0.02, lawnH / 2]} receiveShadow>
        <planeGeometry args={[lawnW + 14, lawnH + 14]} />
        <meshLambertMaterial color={isNight ? '#0a1205' : '#2d5a20'} />
      </mesh>

      {/* Lawn surface — grass checkerboard pattern */}
      {Array.from({ length: Math.ceil(lawnW) }).map((_, ix) =>
        Array.from({ length: Math.ceil(lawnH) }).map((_, iz) => {
          const color = (ix + iz) % 2 === 0
            ? (isNight ? '#1a2e10' : '#4a7c38')
            : (isNight ? '#162808' : '#3e6830');
          return (
            <mesh key={`g${ix}-${iz}`} rotation={[-Math.PI / 2, 0, 0]}
              position={[ix + 0.5, 0, iz + 0.5]} receiveShadow>
              <planeGeometry args={[1, 1]} />
              <meshLambertMaterial color={color} />
            </mesh>
          );
        })
      )}

      {/* Lawn border edging */}
      {[
        [lawnW / 2, 0, [lawnW + 0.12, 0.07, 0.22]],
        [lawnW / 2, lawnH, [lawnW + 0.12, 0.07, 0.22]],
        [0, lawnH / 2, [0.22, 0.07, lawnH + 0.12]],
        [lawnW, lawnH / 2, [0.22, 0.07, lawnH + 0.12]],
      ].map(([x, z, dims], i) => (
        <mesh key={i} position={[x, 0.035, z]}>
          <boxGeometry args={dims} />
          <meshLambertMaterial color={isNight ? '#1a2e10' : '#2D5A1E'} />
        </mesh>
      ))}

      <LawnGrid lawnW={lawnW} lawnH={lawnH} />

      {elements.map((el) => (
        el.type === 'surface'
          ? <Surface3D key={el.id} el={el} />
          : <Element3D key={el.id} el={el} lawnW={lawnW} lawnH={lawnH} isNight={isNight} />
      ))}

      <OrbitControls
        ref={orbitRef}
        target={[lawnW / 2, 0, lawnH / 2]}
        minPolarAngle={0.1}
        maxPolarAngle={Math.PI / 2.05}
        minDistance={2}
        maxDistance={lawnW * 5}
        enablePan
      />

      <CameraReset resetKey={resetKey} orbitRef={orbitRef} cx={cx} cy={cy} cz={cz} lawnW={lawnW} lawnH={lawnH} />
    </>
  );
}

// ─── Export ───────────────────────────────────────────────────────

export default function Designer3DView({ elements, lawnW, lawnH }) {
  const [isNight, setIsNight] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const orbitRef = useRef();

  const cx = lawnW / 2;
  const cy = Math.max(lawnW, lawnH) * 0.88;
  const cz = lawnH * 1.5;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        shadows
        camera={{ position: [cx, cy, cz], fov: 45, near: 0.1, far: 600 }}
        gl={{ antialias: true }}
      >
        <Suspense fallback={null}>
          <Scene
            elements={elements}
            lawnW={lawnW} lawnH={lawnH}
            isNight={isNight}
            orbitRef={orbitRef}
            resetKey={resetKey}
          />
        </Suspense>
      </Canvas>

      {/* Controls overlay */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-gray-300 text-xs px-4 py-2 rounded-full backdrop-blur-sm pointer-events-none flex items-center gap-3">
        <span>Click + drag to rotate</span>
        <span className="text-gray-600">·</span>
        <span>Scroll to zoom</span>
        <span className="text-gray-600">·</span>
        <span>Right-click + drag to pan</span>
      </div>

      {/* Day / Night toggle */}
      <button
        onClick={() => setIsNight((n) => !n)}
        className="absolute top-4 right-4 flex items-center gap-2 bg-gray-900/80 hover:bg-gray-800 border border-gray-700 text-gray-200 text-xs font-semibold px-3 py-2 rounded-xl backdrop-blur-sm transition-colors"
        title="Toggle day / night"
      >
        {isNight ? '☀️ Day' : '🌙 Night'}
      </button>

      {/* Reset view */}
      <button
        onClick={() => setResetKey((k) => k + 1)}
        className="absolute top-4 right-28 flex items-center gap-2 bg-gray-900/80 hover:bg-gray-800 border border-gray-700 text-gray-200 text-xs font-semibold px-3 py-2 rounded-xl backdrop-blur-sm transition-colors"
        title="Reset camera to default view"
      >
        🎥 Reset View
      </button>

      {/* Night mode indicator */}
      {isNight && (
        <div className="absolute top-4 left-4 bg-indigo-900/70 border border-indigo-700 text-indigo-200 text-xs px-3 py-1.5 rounded-full backdrop-blur-sm pointer-events-none">
          🌙 Night mode — garden lights & fire pits glow
        </div>
      )}
    </div>
  );
}
