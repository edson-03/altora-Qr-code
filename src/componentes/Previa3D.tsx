import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Malha } from '../geometria/placa.ts'

/** `contorno`: parte que forma a base da peça e recebe o contorno. */
export type PartePrevia = { malha: Malha; cor: string; contorno?: boolean }

/** Lê uma cor do @theme (src/index.css). A reserva vale quando não há CSS, como nos testes. */
const corDoTema = (nome: string, reserva: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--color-${nome}`).trim() || reserva

type Cena = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controls: OrbitControls
  grupo: THREE.Group
  desenhar: () => void
  /** Põe a peça inteira na tela, só quando o tamanho dela ou a proporção do quadro muda. */
  enquadrar: () => void
}

/** Prévia 3D com girar (um dedo ou mouse) e aproximar (pinça ou roda). Z para cima. */
export function Previa3D({ partes }: { partes: PartePrevia[] }) {
  const caixaRef = useRef<HTMLDivElement>(null)
  const cenaRef = useRef<Cena | null>(null)
  const ultimoTamanho = useRef('')

  // Cria a cena uma vez.
  useEffect(() => {
    const caixa = caixaRef.current!
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    caixa.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const corMesa = corDoTema('mesa', '#cfe0e3')
    scene.background = new THREE.Color(corMesa)
    // Ao longe, a malha se dissolve na cor da mesa.
    scene.fog = new THREE.Fog(corMesa, 100, 400)
    const corMalha = corDoTema('mesa-malha', '#b2cbd0')
    const malhaMesa = new THREE.GridHelper(2000, 200, corMalha, corMalha) // um quadro a cada 10 mm
    malhaMesa.rotation.x = Math.PI / 2 // do plano XZ para o XY, onde fica a mesa
    malhaMesa.renderOrder = -2
    malhaMesa.material.depthWrite = false
    scene.add(malhaMesa)
    scene.add(new THREE.AmbientLight('#ffffff', 1.2))
    const luz = new THREE.DirectionalLight('#ffffff', 2)
    luz.position.set(-1, -2, 3)
    scene.add(luz)

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000)
    camera.up.set(0, 0, 1)
    const controls = new OrbitControls(camera, renderer.domElement)
    // Arrastar para cima ou para baixo com um dedo rola a página; para os lados, gira a peça.
    renderer.domElement.style.touchAction = 'pan-y'
    const grupo = new THREE.Group()
    scene.add(grupo)

    const desenhar = () => renderer.render(scene, camera)
    controls.addEventListener('change', desenhar)

    const ajustar = () => {
      const { clientWidth: largura, clientHeight: altura } = caixa
      if (!largura || !altura) return // escondida por outra vista
      renderer.setSize(largura, altura)
      camera.aspect = largura / altura
      camera.updateProjectionMatrix()
      cenaRef.current?.enquadrar()
      desenhar()
    }
    const enquadrar = () => {
      const caixaPeca = new THREE.Box3().setFromObject(grupo)
      if (caixaPeca.isEmpty()) return
      const tamanho = caixaPeca.getSize(new THREE.Vector3())
      const chave = `${tamanho.x.toFixed(1)}x${tamanho.y.toFixed(1)} ${camera.aspect.toFixed(1)}`
      if (chave === ultimoTamanho.current) return // não perde o giro do usuário
      ultimoTamanho.current = chave
      const distancia = Math.max(tamanho.x / camera.aspect, tamanho.y * 0.9) * 1.7
      const centro = caixaPeca.getCenter(new THREE.Vector3())
      camera.position.set(centro.x - distancia * 0.35, centro.y - distancia * 0.8, centro.z + distancia)
      controls.target.copy(centro)
      controls.update()
      scene.fog = new THREE.Fog(corMesa, distancia * 1.5, distancia * 5)
    }
    const observador = new ResizeObserver(ajustar)
    observador.observe(caixa)

    cenaRef.current = { renderer, scene, camera, controls, grupo, desenhar, enquadrar }
    // Câmera nova: força o enquadramento (o StrictMode cria a cena duas vezes).
    ultimoTamanho.current = ''
    return () => {
      observador.disconnect()
      controls.dispose()
      malhaMesa.dispose()
      limpar(grupo)
      renderer.dispose()
      renderer.domElement.remove()
      cenaRef.current = null
    }
  }, [])

  // Troca as malhas quando a peça ou as cores mudam.
  useEffect(() => {
    const cena = cenaRef.current
    if (!cena) return
    limpar(cena.grupo)
    const bases: THREE.BufferGeometry[] = []
    for (const { malha, cor, contorno } of partes) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(malha.vertices, 3))
      geo.setIndex(new THREE.BufferAttribute(malha.triangulos, 1))
      const mat = new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 0.8, fog: false })
      cena.grupo.add(new THREE.Mesh(geo, mat))
      if (contorno) bases.push(geo)
    }

    cena.enquadrar()

    // Contorno: cópia um pouco maior de cada base, desenhada antes das peças. Só a borda de fora aparece.
    const tamanho = new THREE.Box3().setFromObject(cena.grupo).getSize(new THREE.Vector3())
    const borda = Math.max(tamanho.x, tamanho.y) * 0.009
    for (const geo of bases) {
      const caixaBase = new THREE.Box3().setFromBufferAttribute(geo.getAttribute('position') as THREE.BufferAttribute)
      const t = caixaBase.getSize(new THREE.Vector3())
      const c = caixaBase.getCenter(new THREE.Vector3())
      const copia = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: corDoTema('realce', '#0f4454'), depthWrite: false, fog: false }))
      copia.scale.set(1 + (2 * borda) / t.x, 1 + (2 * borda) / t.y, 1 + (2 * borda) / t.z)
      copia.position.set(c.x * (1 - copia.scale.x), c.y * (1 - copia.scale.y), c.z * (1 - copia.scale.z))
      copia.renderOrder = -1
      cena.grupo.add(copia)
    }
    cena.desenhar()
  }, [partes])

  return <div ref={caixaRef} className="absolute inset-0 cursor-grab" role="img" aria-label="Prévia 3D da peça" />
}

function limpar(grupo: THREE.Group) {
  for (const filho of [...grupo.children]) {
    const mesh = filho as THREE.Mesh
    mesh.geometry.dispose()
    ;(mesh.material as THREE.Material).dispose()
    grupo.remove(mesh)
  }
}
