import { useEffect, useEffectEvent, useRef, useState } from 'react'

type DetectorQr = new (opcoes: { formats: string[] }) => {
  detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]>
}

export function LeitorQrEquipamento({ aoLer }: { aoLer: (codigo: string) => void }) {
  const [aberto, definirAberto] = useState(false)
  const [erro, definirErro] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const ler = useEffectEvent((codigo: string) => {
    definirAberto(false)
    aoLer(codigo)
  })

  useEffect(() => {
    const video = videoRef.current
    if (!aberto || !video) return
    const Detector = (globalThis as typeof globalThis & { BarcodeDetector?: DetectorQr })
      .BarcodeDetector
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      definirAberto(false)
      definirErro(
        'A leitura pela câmera não está disponível. Informe o código ou selecione o equipamento.',
      )
      return
    }

    let encerrado = false
    let fluxo: MediaStream | undefined
    let proximaLeitura: ReturnType<typeof setTimeout>
    const parar = () => {
      encerrado = true
      clearTimeout(proximaLeitura)
      fluxo?.getTracks().forEach((trilha) => trilha.stop())
      video.srcObject = null
    }

    const abrir = async () => {
      const detector = new Detector({ formats: ['qr_code'] })
      const camera = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      if (encerrado) {
        camera.getTracks().forEach((trilha) => trilha.stop())
        return
      }
      fluxo = camera
      video.srcObject = camera
      await video.play()

      const detectar = async () => {
        if (encerrado) return
        const resultados = await detector.detect(video)
        if (encerrado) return
        const codigo = resultados[0]?.rawValue.trim()
        if (codigo) {
          ler(codigo)
          return
        }
        proximaLeitura = setTimeout(() => void detectar().catch(falhou), 200)
      }

      await detectar()
    }

    function falhou() {
      if (encerrado) return
      definirAberto(false)
      definirErro('Não foi possível ler pela câmera. Informe o código ou selecione o equipamento.')
    }

    void abrir().catch(falhou)
    return parar
  }, [aberto])

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          definirErro('')
          definirAberto(!aberto)
        }}
      >
        {aberto ? 'Fechar câmera' : 'Ler QR com câmera'}
      </button>
      {aberto && (
        <video
          className="campo-leitor-qr"
          ref={videoRef}
          aria-label="Prévia da câmera para leitura de QR"
          muted
          playsInline
          width={320}
        />
      )}
      {erro && <p role="alert">{erro}</p>}
    </div>
  )
}
