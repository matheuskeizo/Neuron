"use client";

import {
  OrbitControls,
  PerformanceMonitor,
  RoundedBox,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  memo,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { cronometro, type Estado, type Mesa } from "./simulacao";

type Ponto = [x: number, z: number];

const NOITE = "#020a17";
const GLACIAL = "#aad6fa";
const PORCELANA = "#fefdfb";
const OCEANO = "#174f83";
const MADEIRA = "#c9a27a";

const TAMPO: Record<Estado, string> = {
  livre: PORCELANA,
  espera: GLACIAL,
  atendimento: OCEANO,
  limpar: PORCELANA,
};

const COLUNAS = [-4.5, -1.5, 1.5, 4.5];
const FILEIRAS = [-3.7, 0, 3.7];
const CORREDOR = 1.85;
const BASE_Y = -0.7;
const PORTA: Ponto = [-6.4, FILEIRAS[2] + CORREDOR];

const lugar = (i: number): Ponto => [
  COLUNAS[i % 4],
  FILEIRAS[Math.floor(i / 4)],
];

/** Caminho pelos corredores: o garçom nunca atravessa uma mesa. */
function rota([x, z]: Ponto, [ax, az]: Ponto): Ponto[] {
  if (Math.abs(z - az) < 0.05) return [[ax, az]];
  const vao = Math.max(-6, Math.min(6, Math.round((x + ax) / 6) * 3));
  return [
    [vao, z],
    [vao, az],
    [ax, az],
  ];
}

function anda(g: THREE.Group, destino: Ponto, passo: number) {
  const dx = destino[0] - g.position.x;
  const dz = destino[1] - g.position.z;
  const falta = Math.hypot(dx, dz);
  if (falta <= passo) {
    g.position.set(destino[0], 0, destino[1]);
    return true;
  }
  g.position.x += (dx / falta) * passo;
  g.position.z += (dz / falta) * passo;
  g.rotation.y = Math.atan2(dx, dz);
  return false;
}

function Corpo({ cor, avental }: { cor: string; avental?: boolean }) {
  return (
    <>
      <mesh position={[0, 0.62, 0]} castShadow>
        <capsuleGeometry args={[0.21, 0.55, 6, 16]} />
        <meshStandardMaterial color={cor} roughness={0.85} />
      </mesh>
      {avental && (
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.225, 0.26, 0.5, 20]} />
          <meshStandardMaterial color={NOITE} roughness={0.9} />
        </mesh>
      )}
      <mesh position={[0, 1.27, 0]} castShadow>
        <sphereGeometry args={[0.18, 20, 16]} />
        <meshStandardMaterial color={cor} roughness={0.85} />
      </mesh>
    </>
  );
}

const CORES_CLIENTES = ["#5d7f9f", "#e8e2d6", "#31455c", "#93abc2"];

function Cliente(props: {
  mesa: number;
  lado: 1 | -1;
  presente: boolean;
  parado: boolean;
}) {
  const { mesa, lado, presente, parado } = props;
  const grupo = useRef<THREE.Group>(null);
  const [x, z] = lugar(mesa);
  const caminho = useMemo<Ponto[]>(
    () => [
      PORTA,
      [-6, PORTA[1]],
      [-6, z + CORREDOR],
      [x - 1.4, z + CORREDOR],
      [x - 1.4, z + lado * 0.95],
      [x + lado * 0.38, z + lado * 0.95],
    ],
    [x, z, lado],
  );
  const fim = caminho.length - 1;
  const trecho = useRef(presente ? fim : 0);

  useEffect(() => {
    const p = caminho[presente ? fim : 0];
    if (!parado || !grupo.current) return;
    trecho.current = presente ? fim : 0;
    grupo.current.position.set(p[0], 0, p[1]);
    grupo.current.visible = presente;
  }, [parado, presente, caminho, fim]);

  useFrame((_, dt) => {
    const g = grupo.current;
    if (!g || parado) return;
    const alvo = presente ? fim : 0;
    if (anda(g, caminho[trecho.current], Math.min(dt, 0.05) * 4.2)) {
      if (trecho.current !== alvo)
        trecho.current += Math.sign(alvo - trecho.current);
      else if (presente) g.rotation.y = lado === 1 ? Math.PI : 0;
    }
    g.visible = presente || trecho.current > 0;
  });

  const inicio = caminho[presente ? fim : 0];
  return (
    <group ref={grupo} position={[inicio[0], 0, inicio[1]]} visible={presente}>
      <Corpo cor={CORES_CLIENTES[(mesa * 3 + (lado + 1)) % 4]} />
    </group>
  );
}

function frente(i: number): Ponto {
  const [x, z] = lugar(i);
  return [x + 0.5, z + CORREDOR - 0.35];
}

function Garcom({
  destino,
  inicio,
  parado,
}: {
  destino: number;
  inicio: number;
  parado: boolean;
}) {
  const grupo = useRef<THREE.Group>(null);
  const passos = useRef<Ponto[]>([]);
  const [ix, iz] = useMemo(() => frente(inicio), [inicio]);

  useEffect(() => {
    const g = grupo.current;
    if (!g) return;
    const alvo = frente(destino);
    passos.current = rota([g.position.x, g.position.z], alvo);
    if (parado) g.position.set(alvo[0], 0, alvo[1]);
  }, [destino, parado]);

  useFrame((_, dt) => {
    const g = grupo.current;
    if (!g || parado) return;
    if (!passos.current.length) {
      g.rotation.y = Math.PI;
      return;
    }
    if (anda(g, passos.current[0], Math.min(dt, 0.05) * 3.6))
      passos.current.shift();
  });

  return (
    <group ref={grupo} position={[ix, 0, iz]}>
      <Corpo cor={PORCELANA} avental />
    </group>
  );
}

// Assento, encosto e quatro pés, relativos à cadeira: [x, y, z, largura, altura, fundo].
const PARTES_CADEIRA = [
  [0, 0.42, 0, 0.5, 0.07, 0.46],
  [0, 0.72, 0.23, 0.5, 0.3, 0.05],
  [-0.2, 0.2, -0.18, 0.05, 0.4, 0.05],
  [-0.2, 0.2, 0.18, 0.05, 0.4, 0.05],
  [0.2, 0.2, -0.18, 0.05, 0.4, 0.05],
  [0.2, 0.2, 0.18, 0.05, 0.4, 0.05],
];

/** As 48 cadeiras em um único desenho: uma a uma, eram quase 300 por quadro. */
const Cadeiras = memo(function Cadeiras() {
  const malha = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = malha.current;
    if (!m) return;
    const peca = new THREE.Object3D();
    let n = 0;
    for (let mesa = 0; mesa < 12; mesa++)
      for (const lado of [-1, 1])
        for (const dx of [-0.38, 0.38])
          for (const [x, y, z, l, a, f] of PARTES_CADEIRA) {
            const [mx, mz] = lugar(mesa);
            peca.position.set(mx + dx + x, y, mz + lado * (0.92 + z));
            peca.scale.set(l, a, f);
            peca.updateMatrix();
            m.setMatrixAt(n++, peca.matrix);
          }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, []);
  return (
    <instancedMesh
      ref={malha}
      args={[undefined, undefined, 12 * 4 * PARTES_CADEIRA.length]}
      castShadow
      receiveShadow
    >
      <boxGeometry />
      <meshStandardMaterial color={MADEIRA} roughness={0.7} />
    </instancedMesh>
  );
});

const Mesa3D = memo(function Mesa3D(props: {
  indice: number;
  estado: Estado;
  ativa: boolean;
  listras: THREE.Texture;
  aoEscolher: (numero: number) => void;
}) {
  const { indice, estado, ativa, listras, aoEscolher } = props;
  const [x, z] = lugar(indice);
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const alvo = useMemo(() => new THREE.Color(TAMPO[estado]), [estado]);
  const comPratos = estado !== "espera";
  const suja = estado === "limpar";

  useFrame((_, dt) => {
    material.current?.color.lerp(alvo, 1 - Math.exp(-7 * dt));
  });

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: malha 3D; o botão acessível é a etiqueta
    <group
      position={[x, 0, z]}
      onClick={(e) => {
        e.stopPropagation();
        aoEscolher(indice + 1);
      }}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {ativa && (
        <RoundedBox
          args={[2.7, 0.04, 2.75]}
          radius={0.02}
          position={[0, 0.03, 0]}
        >
          <meshBasicMaterial color="#3b73a9" />
        </RoundedBox>
      )}
      <RoundedBox
        args={[1.75, 0.1, 1.05]}
        radius={0.045}
        position={[0, 0.8, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          ref={material}
          color={TAMPO.livre}
          roughness={0.55}
        />
      </RoundedBox>
      {suja && (
        <mesh position={[0, 0.853, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.66, 0.96]} />
          <meshStandardMaterial map={listras} roughness={0.6} />
        </mesh>
      )}
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.75, 12]} />
        <meshStandardMaterial color="#31455c" />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.36, 0.4, 0.05, 24]} />
        <meshStandardMaterial color="#31455c" />
      </mesh>
      {/* Luminária, como na foto da abertura */}
      <mesh position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 0.2, 12]} />
        <meshStandardMaterial color="#f2e2c4" />
      </mesh>
      <mesh position={[0, 1.07, 0]}>
        <sphereGeometry args={[0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#ffe9c2"
          emissive="#ffc46b"
          emissiveIntensity={estado === "livre" ? 0.15 : 0.75}
          side={THREE.DoubleSide}
        />
      </mesh>
      {comPratos &&
        ([-1, 1] as const).map((lado) => (
          <group
            key={lado}
            position={[
              lado * 0.42 + (suja ? 0.1 : 0),
              0.862,
              lado * 0.27 - (suja ? 0.06 : 0),
            ]}
            rotation={[0, suja ? lado * 0.9 : 0, 0]}
          >
            <mesh castShadow>
              <cylinderGeometry args={[0.19, 0.14, 0.03, 28]} />
              <meshStandardMaterial color="#ffffff" roughness={0.35} />
            </mesh>
            {estado !== "livre" && (
              <mesh
                position={[0.02, 0.03, 0]}
                scale={suja ? [1.3, 0.35, 0.6] : [1, 0.6, 1]}
              >
                <sphereGeometry args={[0.085, 14, 10]} />
                <meshStandardMaterial color={suja ? "#8a6a4c" : "#d58f55"} />
              </mesh>
            )}
          </group>
        ))}
    </group>
  );
});

function Planta({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.22, 0.5, 20]} />
        <meshStandardMaterial color={PORCELANA} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          position={[
            Math.cos(i * 1.05) * 0.2,
            0.95 + (i % 2) * 0.2,
            Math.sin(i * 1.05) * 0.2,
          ]}
          rotation={[Math.sin(i * 1.05) * 0.55, 0, -Math.cos(i * 1.05) * 0.55]}
          scale={[0.13, 0.6, 0.13]}
          castShadow
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#42685c" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

const Ambiente = memo(function Ambiente() {
  return (
    <>
      {[
        [FILEIRAS[0], "#dbe9f5"],
        [FILEIRAS[1], "#e6f0f9"],
        [FILEIRAS[2], "#dcc7ac"],
      ].map(([z, cor]) => (
        <mesh key={z} position={[0, -0.1, Number(z)]} receiveShadow>
          <boxGeometry args={[14, 0.2, z === FILEIRAS[2] ? 4.5 : 3.66]} />
          <meshStandardMaterial color={cor} roughness={0.95} />
        </mesh>
      ))}
      {/* Fachada de vidro do setor da janela */}
      {[-5.25, -1.75, 1.75, 5.25].map((x) => (
        <group key={x} position={[x, 0, FILEIRAS[0] - 1.8]}>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.5, 0.6, 0.14]} />
            <meshStandardMaterial color="#12294a" />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[3.36, 1.5, 0.04]} />
            <meshStandardMaterial
              color={GLACIAL}
              transparent
              opacity={0.32}
              roughness={0.1}
            />
          </mesh>
          <mesh position={[1.72, 1.35, 0]}>
            <boxGeometry args={[0.08, 1.6, 0.14]} />
            <meshStandardMaterial color="#12294a" />
          </mesh>
          <mesh position={[0, 2.14, 0]}>
            <boxGeometry args={[3.5, 0.08, 0.14]} />
            <meshStandardMaterial color="#12294a" />
          </mesh>
        </group>
      ))}
      <Planta x={6.5} z={2.3} />
      <Planta x={6.5} z={5.3} s={1.2} />
      <Planta x={-6.5} z={2.3} s={0.9} />
    </>
  );
});

function Enquadrar() {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    camera.zoom = Math.min(size.width / 18.6, size.height / 12.4);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);
  return null;
}

/** Leva cada etiqueta HTML para cima da sua mesa, conforme a câmera gira. */
function Etiquetas({ lista }: { lista: RefObject<HTMLUListElement | null> }) {
  const ponto = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const itens = lista.current?.children ?? [];
    for (let i = 0; i < itens.length; i++) {
      const [x, z] = lugar(i);
      ponto.set(x, 1.75 + BASE_Y, z).project(camera);
      const px = ((ponto.x + 1) / 2) * size.width;
      const py = ((1 - ponto.y) / 2) * size.height;
      (itens[i] as HTMLElement).style.transform =
        `translate(${px}px, ${py}px) translate(-50%, -50%)`;
    }
  });
  return null;
}

function fazerListras() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#eaf4fe";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "#5f9bd0";
    g.lineWidth = 9;
    for (const d of [-32, 0, 32, 64, 96]) {
      g.beginPath();
      g.moveTo(d - 40, 72);
      g.lineTo(d + 40, -8);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 3);
  return t;
}

export default function Salao3D(props: {
  mesas: Mesa[];
  agora: number;
  selecionada: number;
  alertas: number[];
  /** Mesa para onde o garçom vai. */
  destino: number;
  ativo: boolean;
  movimentoReduzido: boolean;
  aoEscolher: (numero: number) => void;
  aoFicarLento: () => void;
}) {
  const {
    mesas,
    agora,
    selecionada,
    alertas,
    destino,
    ativo,
    movimentoReduzido,
    aoEscolher,
    aoFicarLento,
  } = props;
  const listras = useMemo(fazerListras, []);
  const [nitidez, setNitidez] = useState(() =>
    Math.min(devicePixelRatio, 1.75),
  );
  const etiquetas = useRef<HTMLUListElement>(null);
  const mouse = useMemo(() => matchMedia("(pointer: fine)").matches, []);

  return (
    <div className="relative h-full">
      <Canvas
        orthographic
        flat
        shadows="percentage"
        dpr={nitidez}
        frameloop={ativo ? "always" : "never"}
        camera={{ position: [7, 12.5, 14], near: 0.1, far: 60 }}
        style={{ touchAction: "pan-y" }}
      >
        <Enquadrar />
        {/* Máquina lenta: primeiro reduz a nitidez; se não bastar, volta à planta. */}
        <PerformanceMonitor
          // O monitor conta um quadro a mais por janela: 34 equivale a 30 fps reais.
          bounds={() => [34, 58]}
          onDecline={() => (nitidez > 1 ? setNitidez(1) : aoFicarLento())}
        />
        <Etiquetas lista={etiquetas} />
        <hemisphereLight args={["#ffffff", "#c3d6e8", 1.75]} />
        <directionalLight
          position={[-7, 13, 5]}
          intensity={1.75}
          color="#fff4e2"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
        />
        {mouse && (
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={0.35}
            maxPolarAngle={1.1}
            minAzimuthAngle={-0.35}
            maxAzimuthAngle={1.1}
          />
        )}
        <group position={[0, BASE_Y, 0]}>
          <Ambiente />
          <Cadeiras />
          {mesas.map((m, i) => (
            <Mesa3D
              key={m.numero}
              indice={i}
              estado={m.estado}
              ativa={m.numero === selecionada}
              listras={listras}
              aoEscolher={aoEscolher}
            />
          ))}
          {mesas.map((m, i) =>
            ([-1, 1] as const).map((lado) => (
              <Cliente
                key={`${m.numero}${lado}`}
                mesa={i}
                lado={lado}
                presente={m.estado === "espera" || m.estado === "atendimento"}
                parado={movimentoReduzido}
              />
            )),
          )}
          <Garcom destino={destino - 1} inicio={6} parado={movimentoReduzido} />
        </group>
      </Canvas>
      <ul
        ref={etiquetas}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {mesas.map((m) => {
          const pendente = m.estado === "espera" || m.estado === "limpar";
          const cor = alertas.includes(m.numero)
            ? "bg-noite text-glacial"
            : pendente
              ? "bg-porcelana text-noite"
              : "bg-porcelana/75 text-noite";
          return (
            <li key={m.numero} className="absolute left-0 top-0">
              <button
                type="button"
                onClick={() => aoEscolher(m.numero)}
                aria-pressed={m.numero === selecionada}
                className={`pointer-events-auto relative flex gap-1.5 whitespace-nowrap rounded-[5px] px-1.5 py-0.5 text-xs font-semibold tabular-nums ${cor}`}
              >
                <span className="sr-only">Mesa </span>
                {String(m.numero).padStart(2, "0")}
                {pendente && (
                  <span className="font-medium">
                    {cronometro(agora - m.desde)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
