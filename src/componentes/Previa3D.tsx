import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Malha } from '../geometria/placa.ts'

export type PartePrevia = { malha: Malha; cor: string }

type Cena = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controls: OrbitControls
  grupo: THREE.Group
  desenhar: () => void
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
    scene.background = new THREE.Color('#e2e8f0')
    scene.add(new THREE.AmbientLight('#ffffff', 1.2))
    const luz = new THREE.DirectionalLight('#ffffff', 2)
    luz.position.set(-1, -2, 3)
    scene.add(luz)

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000)
    camera.up.set(0, 0, 1)
    const controls = new OrbitControls(camera, renderer.domElement)
    const grupo = new THREE.Group()
    scene.add(grupo)

    const desenhar = () => renderer.render(scene, camera)
    controls.addEventListener('change', desenhar)

    const ajustar = () => {
      const largura = caixa.clientWidth
      renderer.setSize(largura, largura * 0.75)
      camera.aspect = 4 / 3
      camera.updateProjectionMatrix()
      desenhar()
    }
    const observador = new ResizeObserver(ajustar)
    observador.observe(caixa)

    cenaRef.current = { renderer, scene, camera, controls, grupo, desenhar }
    // Câmera nova: força o enquadramento (o StrictMode cria a cena duas vezes).
    ultimoTamanho.current = ''
    return () => {
      observador.disconnect()
      controls.dispose()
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
    for (const { malha, cor } of partes) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(malha.vertices, 3))
      geo.setIndex(new THREE.BufferAttribute(malha.triangulos, 1))
      const mat = new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 0.8 })
      cena.grupo.add(new THREE.Mesh(geo, mat))
    }

    // Reposiciona a câmera só quando o tamanho da peça muda, para não perder o giro do usuário.
    const caixa = new THREE.Box3().setFromObject(cena.grupo)
    const tamanho = caixa.getSize(new THREE.Vector3())
    const chave = `${tamanho.x.toFixed(2)}x${tamanho.y.toFixed(2)}`
    if (!caixa.isEmpty() && chave !== ultimoTamanho.current) {
      ultimoTamanho.current = chave
      const centro = caixa.getCenter(new THREE.Vector3())
      const distancia = Math.max(tamanho.x, tamanho.y) * 1.6
      cena.camera.position.set(centro.x, centro.y - distancia * 0.8, centro.z + distancia)
      cena.controls.target.copy(centro)
      cena.controls.update()
    }
    cena.desenhar()
  }, [partes])

  return <div ref={caixaRef} className="w-full overflow-hidden rounded-md" aria-label="Prévia 3D da peça" />
}

function limpar(grupo: THREE.Group) {
  for (const filho of [...grupo.children]) {
    const mesh = filho as THREE.Mesh
    mesh.geometry.dispose()
    ;(mesh.material as THREE.Material).dispose()
    grupo.remove(mesh)
  }
}
