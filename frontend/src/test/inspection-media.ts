import { readFileSync } from 'node:fs'

export const pngInspecao = Uint8Array.from(readFileSync('../src/test/resources/media/inspection.png')).buffer
export const mp4Inspecao = Uint8Array.from(readFileSync('../src/test/resources/media/inspection-h264.mp4')).buffer
