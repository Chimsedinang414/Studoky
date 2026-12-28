/**
 * PostProcessing — Crisp Stylized Low-Poly post-processing stack.
 *
 * Uses selective high-threshold Bloom so only portals, braziers, runes, and crystals
 * glow softly while keeping low-poly facets sharp, vibrant, and clean like Godot/Dorfromantik.
 */

import {
  EffectComposer,
  Bloom,
  Vignette,
  ToneMapping,
} from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'

export default function PostProcessing() {
  return (
    <EffectComposer multisampling={0}>
      {/* Selective Bloom — crisp glow strictly on bright emissive runes, portals & flames */}
      <Bloom
        intensity={0.48}
        luminanceThreshold={0.9}
        luminanceSmoothing={0.28}
        mipmapBlur
      />

      {/* ACES Filmic Tone Mapping for vibrant stylized low-poly color balance */}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />

      {/* Subtle edge framing without darkening the floating island */}
      <Vignette
        offset={0.38}
        darkness={0.32}
        blendFunction={BlendFunction.NORMAL}
      />
    </EffectComposer>
  )
}
