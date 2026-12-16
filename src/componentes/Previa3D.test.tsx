import { render } from '@testing-library/react'
import { StrictMode } from 'react'
import * as THREE from 'three'
import { expect, test, vi } from 'vitest'
import { Previa3D } from './Previa3D.tsx'

const cameras: THREE.Camera[] = []
vi.mock('three', async (original) => {
  const real = await original<typeof THREE>()
  class RendererFalso {
    domElement = document.createElement('canvas')
    setPixelRatio() {}
    setSize() {}
    dispose() {}
    render(_cena: THREE.Scene, camera: THREE.Camera) {
      cameras.push(camera)
    }
  }
  return { ...real, WebGLRenderer: RendererFalso }
})
globalThis.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
} as never

test('a câmera aponta para a peça mesmo com o StrictMode montando duas vezes', () => {
  const malha = { vertices: new Float32Array([0, 0, 0, 50, 0, 0, 0, 30, 0, 0, 0, 3]), triangulos: new Uint32Array([0, 1, 2, 0, 1, 3]) }
  render(
    <StrictMode>
      <Previa3D partes={[{ malha, cor: '#ffffff' }]} />
    </StrictMode>,
  )
  const ultima = cameras.at(-1)!
  expect(ultima.position.length()).toBeGreaterThan(10)
})
