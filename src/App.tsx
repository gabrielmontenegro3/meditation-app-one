import { useState, useEffect, useRef } from 'react'

type MovementType = 'inspirar' | 'expirar' | 'segurar'

interface Movement {
  type: MovementType
  duration: number
}

function App() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentMovement, setCurrentMovement] = useState<Movement | null>(null)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [timeRemainingMs, setTimeRemainingMs] = useState(0)
  const [round, setRound] = useState(0)
  const [progress, setProgress] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerRef = useRef<number | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const lastMovementRef = useRef<MovementType | null>(null)
  const historyRef = useRef<Movement[]>([]) // Histórico dos últimos movimentos

  const movements: MovementType[] = ['inspirar', 'expirar', 'segurar']

  // Verifica se há padrão repetitivo nos últimos movimentos
  const hasRepetitivePattern = (newMovement: Movement): boolean => {
    const history = historyRef.current
    if (history.length < 2) return false

    // Verifica se os últimos 2 movimentos formam um padrão que seria repetido
    const lastTwo = history.slice(-2)
    const wouldBePattern = [...lastTwo, newMovement]
    
    // Se os últimos 2 movimentos são iguais ao novo e ao anterior, é repetitivo
    if (wouldBePattern.length >= 4) {
      const pattern1 = [wouldBePattern[0].type, wouldBePattern[0].duration]
      const pattern2 = [wouldBePattern[1].type, wouldBePattern[1].duration]
      const pattern3 = [wouldBePattern[2].type, wouldBePattern[2].duration]
      const pattern4 = [wouldBePattern[3].type, wouldBePattern[3].duration]
      
      // Verifica se há repetição exata (ex: expirar4, segurar2, expirar4, segurar2)
      if (
        pattern1[0] === pattern3[0] && pattern1[1] === pattern3[1] &&
        pattern2[0] === pattern4[0] && pattern2[1] === pattern4[1]
      ) {
        return true
      }
    }

    return false
  }

  // Evita repetição do mesmo movimento e cria balanceamento inteligente
  const getBalancedMovement = (lastType: MovementType | null, lastDuration: number): Movement => {
    // Remove o último movimento das opções
    const availableMovements = movements.filter(m => m !== lastType)
    
    let selectedType: MovementType
    let duration: number
    let attempts = 0
    const maxAttempts = 20
    
    do {
      // Lógica de balanceamento respiratório
      if (lastType === null) {
        // Primeiro movimento - começa com inspirar ou expirar, não segurar
        const firstOptions: MovementType[] = ['inspirar', 'expirar']
        selectedType = firstOptions[Math.floor(Math.random() * firstOptions.length)]
        duration = Math.floor(Math.random() * 2) + 3 // 3-4 segundos para começar suave
      } else {
        // Escolhe um movimento diferente do anterior
        selectedType = availableMovements[Math.floor(Math.random() * availableMovements.length)]
        
        // Define duração padrão primeiro (2-5 segundos)
        duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos padrão
        
        if (lastType === 'expirar') {
          // Após expirar, precisa de tempo para recuperar
          if (selectedType === 'inspirar') {
            // Se expirou muito (4-5s), precisa inspirar tempo suficiente
            if (lastDuration >= 4) {
              duration = Math.floor(Math.random() * 2) + 2 // 2-3 segundos (mais seguro)
            } else {
              duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos (variação completa)
            }
          } else if (selectedType === 'segurar') {
            // Se expirou muito, não pode segurar pouco (precisa de fôlego)
            if (lastDuration >= 4) {
              duration = Math.floor(Math.random() * 2) + 3 // 3-4 segundos mínimo
            } else if (lastDuration === 5) {
              duration = Math.floor(Math.random() * 2) + 3 // 3-4 segundos se expirou 5s
            } else {
              duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos
            }
          }
        } else if (lastType === 'inspirar') {
          // Após inspirar, pode expirar ou segurar
          if (selectedType === 'expirar') {
            // Se inspirou muito, pode expirar proporcionalmente
            if (lastDuration >= 4) {
              duration = Math.floor(Math.random() * 2) + 2 // 2-3 segundos (mais seguro)
            } else {
              duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos (variação completa)
            }
          } else if (selectedType === 'segurar') {
            // Segurar após inspirar pode variar
            duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos
          }
        } else if (lastType === 'segurar') {
          // Após segurar, geralmente expira ou inspira
          if (selectedType === 'expirar') {
            // Se segurou muito, precisa expirar tempo suficiente
            if (lastDuration >= 4) {
              duration = Math.floor(Math.random() * 2) + 2 // 2-3 segundos (mais seguro)
            } else {
              duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos (variação completa)
            }
          } else if (selectedType === 'inspirar') {
            // Se segurou muito, precisa inspirar tempo suficiente
            if (lastDuration >= 4) {
              duration = Math.floor(Math.random() * 2) + 2 // 2-3 segundos (mais seguro)
            } else {
              duration = Math.floor(Math.random() * 4) + 2 // 2-5 segundos (variação completa)
            }
          }
        }
      }
      
      // Garantir que não seja muito difícil - regras de segurança
      if (lastType === 'expirar' && lastDuration >= 4) {
        // Se expirou muito (4-5s), o próximo não pode ser muito curto
        if (selectedType === 'segurar') {
          duration = Math.max(3, duration) // Mínimo 3s
        } else if (selectedType === 'inspirar') {
          duration = Math.max(2, duration) // Mínimo 2s
        }
      }
      
      if (lastType === 'inspirar' && lastDuration >= 4) {
        // Se inspirou muito (4-5s), o próximo expirar não pode ser muito curto
        if (selectedType === 'expirar') {
          duration = Math.max(2, duration) // Mínimo 2s
        }
      }
      
      // Garantir que a duração esteja sempre entre 2 e 5 segundos
      duration = Math.max(2, Math.min(5, duration))
      
      attempts++
    } while (hasRepetitivePattern({ type: selectedType, duration }) && attempts < maxAttempts)
    
    // Se ainda está repetitivo após tentativas, força uma mudança
    if (hasRepetitivePattern({ type: selectedType, duration })) {
      // Muda a duração para quebrar o padrão (mantendo entre 2-5)
      if (duration <= 3) {
        duration = Math.min(5, duration + 2)
      } else {
        duration = Math.max(2, duration - 2)
      }
    }
    
    return { type: selectedType, duration }
  }

  const startNextMovement = () => {
    const lastMovement = lastMovementRef.current
    const lastDuration = currentMovement?.duration || 0
    
    const movement = getBalancedMovement(lastMovement, lastDuration)
    
    // Atualiza o histórico (mantém apenas os últimos 4 movimentos)
    if (currentMovement) {
      historyRef.current = [...historyRef.current, currentMovement].slice(-4)
    }
    
    setCurrentMovement(movement)
    setTimeRemaining(movement.duration)
    setTimeRemainingMs(0)
    setProgress(0)
    setRound(prev => prev + 1)
    lastMovementRef.current = movement.type
    startTimeRef.current = Date.now()

    // Limpar timers anteriores
    if (intervalRef.current) {
      clearTimeout(intervalRef.current)
    }
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current)
    }

    // Timer preciso usando requestAnimationFrame para contagem suave
    const updateTimer = () => {
      if (startTimeRef.current) {
        const elapsed = (Date.now() - startTimeRef.current) / 1000
        const remaining = Math.max(0, movement.duration - elapsed)
        const progressValue = Math.min(100, (elapsed / movement.duration) * 100)
        
        const seconds = Math.floor(remaining)
        const milliseconds = Math.floor((remaining - seconds) * 1000)
        
        setTimeRemaining(seconds)
        setTimeRemainingMs(milliseconds)
        setProgress(progressValue)

        if (remaining > 0) {
          timerRef.current = requestAnimationFrame(updateTimer)
        } else {
          setTimeRemaining(0)
          setTimeRemainingMs(0)
          setProgress(100)
          startNextMovement()
        }
      }
    }

    timerRef.current = requestAnimationFrame(updateTimer)

    // Timer de segurança para passar para o próximo movimento
    intervalRef.current = setTimeout(() => {
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current)
      }
      startNextMovement()
    }, movement.duration * 1000)
  }

  const handleStart = () => {
    setIsPlaying(true)
    setRound(0)
    lastMovementRef.current = null
    historyRef.current = []
    startNextMovement()
  }

  const handleStop = () => {
    setIsPlaying(false)
    setCurrentMovement(null)
    setTimeRemaining(0)
    setTimeRemainingMs(0)
    setProgress(0)
    setRound(0)
    lastMovementRef.current = null
    historyRef.current = []
    
    if (intervalRef.current) {
      clearTimeout(intervalRef.current)
    }
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current)
    }
  }

  const handleCircleClick = () => {
    if (!isPlaying || !currentMovement) return
    
    // Limpar timers atuais
    if (intervalRef.current) {
      clearTimeout(intervalRef.current)
    }
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current)
    }
    
    // Finalizar rodada atual e passar para a próxima
    startNextMovement()
  }

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearTimeout(intervalRef.current)
      }
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current)
      }
    }
  }, [])

  const getMovementColor = (type: MovementType) => {
    switch (type) {
      case 'inspirar':
        return 'border-white/40'
      case 'expirar':
        return 'border-white/40'
      case 'segurar':
        return 'border-white/40'
    }
  }

  const getMovementIcon = (type: MovementType) => {
    switch (type) {
      case 'inspirar':
        return '↑'
      case 'expirar':
        return '↓'
      case 'segurar':
        return '—'
    }
  }

  const getMovementText = (type: MovementType) => {
    switch (type) {
      case 'inspirar':
        return 'Para dentro'
      case 'expirar':
        return 'Para fora'
      case 'segurar':
        return 'Segure'
    }
  }

  const getCircleSize = () => {
    if (!currentMovement) return 'w-32 h-32'
    
    switch (currentMovement.type) {
      case 'inspirar':
        return 'w-64 h-64'
      case 'expirar':
        return 'w-24 h-24'
      case 'segurar':
        return 'w-40 h-40'
    }
  }

  const getProgressRingSize = () => {
    if (!currentMovement) return 200
    
    switch (currentMovement.type) {
      case 'inspirar':
        return 280 // w-64 (256px) + espaço para o anel externo
      case 'expirar':
        return 140 // w-24 (96px) + espaço para o anel externo
      case 'segurar':
        return 200 // w-40 (160px) + espaço para o anel externo
    }
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* Efeitos de fundo cinematográficos */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white via-transparent to-transparent"></div>
        <div className="absolute bottom-0 right-0 w-full h-full bg-gradient-to-tl from-white via-transparent to-transparent"></div>
      </div>
      
      {/* Linhas de grade sutis */}
      <div className="absolute inset-0 opacity-[0.02]">
        <div className="w-full h-full" style={{
          backgroundImage: `
            linear-gradient(to right, white 1px, transparent 1px),
            linear-gradient(to bottom, white 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }}></div>
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 border-b border-white/10 pb-8">
          <h1 className="text-6xl font-light text-white mb-3 tracking-wider uppercase">
            Respiração
          </h1>
          <div className="w-24 h-px bg-white/30 mx-auto"></div>
          <p className="text-white/40 text-sm mt-4 tracking-widest uppercase font-light">
            Exercício Guiado
          </p>
          <p className="text-white/20 text-xs mt-2 tracking-widest font-light">
            Aplicativo de Meditação do Gabriel
          </p>
        </div>

        {!isPlaying ? (
          <div className="text-center">
            <div className="mb-12">
              <div className="w-64 h-64 mx-auto rounded-full border border-white/20 flex items-center justify-center relative">
                <div className="absolute inset-0 rounded-full border border-white/10 animate-pulse"></div>
                <div className="text-white/30 text-8xl font-light">—</div>
              </div>
            </div>
            <button
              onClick={handleStart}
              className="group relative px-12 py-4 border border-white/30 text-white font-light tracking-widest uppercase text-sm hover:border-white/60 transition-all duration-500 overflow-hidden"
            >
              <span className="relative z-10">Iniciar</span>
              <div className="absolute inset-0 bg-white/5 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left"></div>
            </button>
            <p className="text-white/30 mt-8 text-xs tracking-widest uppercase font-light">
              Pressione para começar
            </p>
          </div>
        ) : (
          <div className="text-center">
            <div className="mb-12 flex flex-col items-center justify-center">
              {/* Container com círculo de progresso externo e círculo principal */}
              <div className="relative mb-8 flex items-center justify-center">
                {/* SVG do círculo de progresso externo (loader circular) */}
                {currentMovement && (
                  <svg 
                    className="absolute" 
                    viewBox="0 0 100 100"
                    style={{
                      width: `${getProgressRingSize()}px`,
                      height: `${getProgressRingSize()}px`
                    }}
                  >
                    {/* Círculo de fundo (track completo) */}
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="0.8"
                    />
                    {/* Círculo de progresso - começa no topo e avança em sentido horário */}
                    {(() => {
                      const radius = 48
                      const circumference = 2 * Math.PI * radius
                      // progress vai de 0 a 100, convertemos para 0 a 1
                      const progressValue = Math.max(0, Math.min(1, progress / 100))
                      // Calcula o offset: quando progress = 0, offset = circumference (vazio)
                      // quando progress = 1, offset = 0 (completo)
                      const offset = circumference * (1 - progressValue)
                      
                      return (
                        <circle
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="none"
                          stroke="rgba(255,255,255,0.7)"
                          strokeWidth="1.2"
                          strokeDasharray={circumference}
                          strokeDashoffset={offset}
                          strokeLinecap="round"
                          transform="rotate(-90 50 50)"
                          style={{
                            filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.4))',
                            transition: 'stroke-dashoffset 0.1s linear'
                          }}
                        />
                      )
                    })()}
                  </svg>
                )}
                
                {/* Círculo principal com borda */}
                <div
                  onClick={handleCircleClick}
                  className={`${getCircleSize()} rounded-full border-2 ${getMovementColor(
                    currentMovement?.type || 'inspirar'
                  )} flex items-center justify-center transition-all duration-700 ease-in-out relative bg-black/20 backdrop-blur-sm cursor-pointer hover:border-white/60 active:scale-95`}
                  style={{
                    animation: currentMovement?.type === 'inspirar' 
                      ? 'breatheIn 2s ease-in-out infinite' 
                      : currentMovement?.type === 'expirar'
                      ? 'breatheOut 2s ease-in-out infinite'
                      : 'none'
                  }}
                  title="Clique para finalizar esta rodada e passar para a próxima"
                >
                  <span className="text-white/60 text-6xl font-light z-10">
                    {currentMovement ? getMovementIcon(currentMovement.type) : '—'}
                  </span>
                </div>
              </div>
              
              {/* Texto do movimento */}
              <div className="mb-8">
                <h2 className="text-5xl font-light text-white mb-3 tracking-wider uppercase">
                  {currentMovement ? getMovementText(currentMovement.type) : ''}
                </h2>
                <div className="w-32 h-px bg-white/20 mx-auto mb-4"></div>
                <p className="text-white/40 text-sm tracking-widest uppercase font-light">
                  {currentMovement?.type === 'inspirar' && 'Encha os pulmões de ar'}
                  {currentMovement?.type === 'expirar' && 'Solte o ar lentamente'}
                  {currentMovement?.type === 'segurar' && 'Mantenha a respiração'}
                </p>
              </div>

              {/* Contador de tempo */}
              <div className="mb-12">
                <div className="relative inline-block mb-4">
                  <div className="text-8xl font-light text-white tracking-tight" style={{
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '-0.05em'
                  }}>
                    {timeRemaining}.<span className="text-6xl text-white/60">{String(timeRemainingMs).padStart(3, '0')}</span>
                  </div>
                  <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-white/20 text-xs font-light tracking-widest uppercase">
                    {currentMovement?.duration}s total
                  </div>
                </div>
                
                {/* Bola visual que diminui com o tempo */}
                <div className="mt-12 flex items-center justify-center h-80">
                  {currentMovement && (timeRemaining > 0 || timeRemainingMs > 0) && (
                    <div
                      className="rounded-full border-2 border-white/40 bg-white/5 backdrop-blur-sm flex items-center justify-center w-80 h-80"
                      style={{
                        transform: `scale(${Math.max(0, (timeRemaining + timeRemainingMs / 1000) / currentMovement.duration)})`,
                        opacity: Math.max(0, (timeRemaining + timeRemainingMs / 1000) / currentMovement.duration),
                        transition: 'transform 0.016s linear, opacity 0.016s linear, border-color 0.016s linear',
                        borderColor: `rgba(255, 255, 255, ${0.4 * Math.max(0, (timeRemaining + timeRemainingMs / 1000) / currentMovement.duration)})`
                      }}
                    >
                      <div className="text-white font-light text-5xl tracking-tight text-center" style={{
                        fontVariantNumeric: 'tabular-nums',
                        opacity: Math.max(0, (timeRemaining + timeRemainingMs / 1000) / currentMovement.duration)
                      }}>
                        {timeRemaining}.<span className="text-4xl text-white/60">{String(timeRemainingMs).padStart(3, '0')}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Rodada */}
              <div className="mt-8 border-t border-white/10 pt-6">
                <p className="text-white/20 text-xs tracking-widest uppercase font-light">
                  Rodada {round}
                </p>
              </div>
            </div>

            {/* Botão parar */}
            <button
              onClick={handleStop}
              className="group relative px-10 py-3 border border-white/20 text-white/60 font-light tracking-widest uppercase text-xs hover:border-white/40 hover:text-white/80 transition-all duration-500 overflow-hidden mt-8"
            >
              <span className="relative z-10">Parar</span>
              <div className="absolute inset-0 bg-white/5 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left"></div>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
