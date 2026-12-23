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
import {
  type Celula,
  caminhoCliente,
  caminhoGarcom,
  centro,
  corredorZ,
  FUNDO,
  frente,
  LARGURA,
  MARGEM,
  organizar,
  type Ponto,
  porta,
  type Sala,
  salaPadrao,
} from "./planta";
import { cronometro, type Estado, type MesaNoSalao } from "./simulacao";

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

const BASE_Y = -0.7;
const SALA_PADRAO = salaPadrao(12);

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
  sala: Sala;
  celula: Celula;
  cor: string;
  lado: 1 | -1;
  presente: boolean;
  parado: boolean;
}) {
  const { sala, celula, cor, lado, presente, parado } = props;
  const grupo = useRef<THREE.Group>(null);
  const caminho = useMemo(
    () => caminhoCliente(sala, celula, lado),
    [sala, celula, lado],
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
    if (
      anda(g, caminho[trecho.current], Math.min(dt, 0.05) * (3.4 + lado * 0.4))
    ) {
      if (trecho.current !== alvo)
        trecho.current += Math.sign(alvo - trecho.current);
      else if (presente) g.rotation.y = lado === 1 ? Math.PI : 0;
    }
    g.visible = presente || trecho.current > 0;
  });

  // Só vale ao montar: se acompanhasse "presente", a pessoa pularia para a cadeira.
  const [inicio] = useState(() => ({
    onde: caminho[presente ? fim : 0],
    visivel: presente,
  }));
  return (
    <group
      ref={grupo}
      position={[inicio.onde[0], 0, inicio.onde[1]]}
      visible={inicio.visivel}
    >
      <Corpo cor={cor} />
    </group>
  );
}

function Garcom({
  sala,
  celula,
  parado,
}: {
  sala: Sala;
  celula: Celula;
  parado: boolean;
}) {
  const grupo = useRef<THREE.Group>(null);
  const passos = useRef<Ponto[]>([]);
  const [ax, az] = frente(sala, celula);
  const [inicio] = useState<Ponto>([ax, az]);

  useEffect(() => {
    const g = grupo.current;
    if (!g) return;
    passos.current = caminhoGarcom(
      sala,
      [g.position.x, g.position.z],
      [ax, az],
    );
    if (parado) g.position.set(ax, 0, az);
  }, [sala, ax, az, parado]);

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
    <group ref={grupo} position={[inicio[0], 0, inicio[1]]}>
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

/** Todas as cadeiras em um único desenho: uma a uma, eram quase 300 por quadro. */
const Cadeiras = memo(function Cadeiras({
  sala,
  celulas,
}: {
  sala: Sala;
  celulas: Celula[];
}) {
  const malha = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = malha.current;
    if (!m) return;
    const peca = new THREE.Object3D();
    let n = 0;
    for (const celula of celulas)
      for (const lado of [-1, 1])
        for (const dx of [-0.38, 0.38])
          for (const [x, y, z, l, a, f] of PARTES_CADEIRA) {
            const [mx, mz] = centro(sala, celula);
            peca.position.set(mx + dx + x, y, mz + lado * (0.92 + z));
            peca.scale.set(l, a, f);
            peca.updateMatrix();
            m.setMatrixAt(n++, peca.matrix);
          }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [sala, celulas]);
  return (
    <instancedMesh
      ref={malha}
      args={[
        undefined,
        undefined,
        sala.colunas * sala.linhas * 4 * PARTES_CADEIRA.length,
      ]}
      castShadow
      receiveShadow
    >
      <boxGeometry />
      <meshStandardMaterial color={MADEIRA} roughness={0.7} />
    </instancedMesh>
  );
});

const Mesa3D = memo(function Mesa3D(props: {
  x: number;
  z: number;
  numero: number;
  estado: Estado;
  ativa: boolean;
  listras: THREE.Texture;
  aoEscolher: (numero: number) => void;
}) {
  const { x, z, numero, estado, ativa, listras, aoEscolher } = props;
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
        aoEscolher(numero);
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

const CAIXILHO = "#12294a";
const VAO = 1.5;

function Porta({ sala }: { sala: Sala }) {
  const { fora } = porta(sala);
  const lateral = sala.portaLado === "esquerda" || sala.portaLado === "direita";
  return (
    <group
      position={[fora[0], 0, fora[1]]}
      rotation={[0, lateral ? Math.PI / 2 : 0, 0]}
    >
      {[-VAO / 2, VAO / 2].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} castShadow>
          <boxGeometry args={[0.12, 2.2, 0.16]} />
          <meshStandardMaterial color={CAIXILHO} />
        </mesh>
      ))}
      <mesh position={[0, 2.24, 0]} castShadow>
        <boxGeometry args={[VAO + 0.12, 0.12, 0.16]} />
        <meshStandardMaterial color={CAIXILHO} />
      </mesh>
      {/* Capacho para dentro do salão */}
      <mesh
        position={[
          0,
          0.015,
          sala.portaLado === "fundo" || sala.portaLado === "esquerda"
            ? 0.5
            : -0.5,
        ]}
        receiveShadow
      >
        <boxGeometry args={[1.2, 0.03, 0.7]} />
        <meshStandardMaterial color={OCEANO} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** Trechos de vidro da parede do fundo, com o vão da porta quando ela fica ali. */
function vidros(sala: Sala, largura: number) {
  const px = porta(sala).fora[0];
  const paredes =
    sala.portaLado === "fundo"
      ? [
          [-largura / 2, px - VAO / 2],
          [px + VAO / 2, largura / 2],
        ]
      : [[-largura / 2, largura / 2]];
  return paredes.flatMap(([de, ate]) => {
    const n = Math.max(1, Math.round((ate - de) / 3.5));
    const l = (ate - de) / n;
    return l < 0.1
      ? []
      : Array.from({ length: n }, (_, i) => ({ x: de + (i + 0.5) * l, l }));
  });
}

const Ambiente = memo(function Ambiente({
  sala,
  faixas,
}: {
  sala: Sala;
  faixas: boolean;
}) {
  const largura = sala.colunas * LARGURA + 2 * MARGEM;
  const fundo = sala.linhas * FUNDO + 2 * MARGEM;
  const lateral = largura / 2 - MARGEM / 2;
  const ultima = sala.linhas - 1;
  return (
    <>
      {faixas ? (
        // Um piso por setor, como na demonstração da página inicial.
        ["#dbe9f5", "#e6f0f9", "#dcc7ac"].map((cor, l) => {
          const de = l === 0 ? -fundo / 2 : corredorZ(sala, l);
          const ate = l === 2 ? fundo / 2 : corredorZ(sala, l + 1) - 0.04;
          return (
            <mesh key={cor} position={[0, -0.1, (de + ate) / 2]} receiveShadow>
              <boxGeometry args={[largura, 0.2, ate - de]} />
              <meshStandardMaterial color={cor} roughness={0.95} />
            </mesh>
          );
        })
      ) : (
        <mesh position={[0, -0.1, 0]} receiveShadow>
          <boxGeometry args={[largura, 0.2, fundo]} />
          <meshStandardMaterial color="#dcc7ac" roughness={0.95} />
        </mesh>
      )}
      {vidros(sala, largura).map(({ x, l }) => (
        <group key={x} position={[x, 0, -fundo / 2]}>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[l, 0.6, 0.14]} />
            <meshStandardMaterial color={CAIXILHO} />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[l - 0.14, 1.5, 0.04]} />
            <meshStandardMaterial
              color={GLACIAL}
              transparent
              opacity={0.32}
              roughness={0.1}
            />
          </mesh>
          <mesh position={[l / 2 - 0.04, 1.35, 0]}>
            <boxGeometry args={[0.08, 1.6, 0.14]} />
            <meshStandardMaterial color={CAIXILHO} />
          </mesh>
          <mesh position={[0, 2.14, 0]}>
            <boxGeometry args={[l, 0.08, 0.14]} />
            <meshStandardMaterial color={CAIXILHO} />
          </mesh>
        </group>
      ))}
      <Porta sala={sala} />
      {/* No meio das linhas, onde nunca há porta nem passagem */}
      <Planta x={lateral} z={centro(sala, [0, ultima])[1]} s={1.2} />
      <Planta x={-lateral} z={centro(sala, [0, 0])[1]} s={0.9} />
    </>
  );
});

/** Quanto o salão ocupa na tela, na inclinação inicial da câmera. */
function ocupa({ colunas, linhas }: Sala) {
  const l = colunas * LARGURA + 2 * MARGEM;
  const f = linhas * FUNDO + 2 * MARGEM;
  return [l * 0.894 + f * 0.447, (l * 0.447 + f * 0.894) * 0.624 + 2.6];
}

function Enquadrar({ sala }: { sala: Sala }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    const [l, a] = ocupa(sala);
    camera.zoom = Math.min(size.width / l, size.height / a) * 0.95;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate, sala]);
  return null;
}

/** Leva cada etiqueta HTML para cima da sua mesa, conforme a câmera gira. */
function Etiquetas({
  lista,
  sala,
  celulas,
}: {
  lista: RefObject<HTMLUListElement | null>;
  sala: Sala;
  celulas: Celula[];
}) {
  const ponto = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const itens = lista.current?.children ?? [];
    for (let i = 0; i < Math.min(itens.length, celulas.length); i++) {
      const [x, z] = centro(sala, celulas[i]);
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
  mesas: MesaNoSalao[];
  /** Sem planta, usa o salão da demonstração: 12 mesas em três setores. */
  planta?: { sala: Sala; celulas: Celula[] };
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
  const padrao = useMemo(
    () => ({
      sala: SALA_PADRAO,
      celulas: organizar(Array(12).fill({}), SALA_PADRAO),
    }),
    [],
  );
  const { sala, celulas } = props.planta ?? padrao;
  const sombra = Math.max(sala.colunas * LARGURA, sala.linhas * FUNDO) * 0.85;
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
        <Enquadrar sala={sala} />
        {/* Máquina lenta: primeiro reduz a nitidez; se não bastar, volta à planta. */}
        <PerformanceMonitor
          // O monitor conta um quadro a mais por janela: 34 equivale a 30 fps reais.
          bounds={() => [34, 58]}
          onDecline={() => (nitidez > 1 ? setNitidez(1) : aoFicarLento())}
        />
        <Etiquetas lista={etiquetas} sala={sala} celulas={celulas} />
        <hemisphereLight args={["#ffffff", "#c3d6e8", 1.75]} />
        <directionalLight
          position={[-7, 13, 5]}
          intensity={1.75}
          color="#fff4e2"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-sombra}
          shadow-camera-right={sombra}
          shadow-camera-top={sombra}
          shadow-camera-bottom={-sombra}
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
          <Ambiente sala={sala} faixas={!props.planta} />
          <Cadeiras sala={sala} celulas={celulas} />
          {mesas.map((m, i) => (
            <Mesa3D
              key={m.numero}
              x={centro(sala, celulas[i])[0]}
              z={centro(sala, celulas[i])[1]}
              numero={m.numero}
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
                sala={sala}
                celula={celulas[i]}
                cor={CORES_CLIENTES[(i * 3 + (lado + 1)) % 4]}
                lado={lado}
                presente={m.estado === "espera" || m.estado === "atendimento"}
                parado={movimentoReduzido}
              />
            )),
          )}
          <Garcom
            sala={sala}
            celula={
              celulas[
                Math.max(
                  0,
                  mesas.findIndex((m) => m.numero === destino),
                )
              ] ?? [0, 0]
            }
            parado={movimentoReduzido}
          />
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
