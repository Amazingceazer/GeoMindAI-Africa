import { useEffect, useRef, useState } from 'react'
import { ArrowUp, GripVertical, Mic, MicOff, X } from 'lucide-react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { askGeoMind, getAnalysisIntent, type AdditionalAnalysisModules, type AnalysisMode, type GeoMindContext } from '../services/aiService'
import type { WeatherAnalysis } from '../services/weatherService'
import type { PollutionAnalysis, PollutionCategory } from '../services/pollutionService'
import type { ChatMessage } from '../types'
import { translate, type Language } from '../i18n'

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
  onresult: ((event: { resultIndex?: number; results: ArrayLike<ArrayLike<{ transcript: string; isFinal?: boolean }>> }) => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

type AnalysisPrompt = {
  query: string
  language: Language
  location: string
  evidence: string
}

type ExplainLabels = {
  button: string
  loading: string
  title: string
  failed: string
}

const explainLabels: Record<Language, ExplainLabels> = {
  en: {
    button: 'Explain with AI',
    loading: 'Qwen is explaining…',
    title: 'AI explanation',
    failed: 'The local AI could not respond. Your original analysis is still available.',
  },
  ha: {
    button: 'Yi bayani da AI',
    loading: 'AI na yin bayani…',
    title: 'Bayanin AI',
    failed: 'AI na cikin gida bai iya amsawa ba. Binciken farko yana nan.',
  },
  ig: {
    button: 'Jiri AI kọwaa',
    loading: 'AI na-akọwa…',
    title: 'Nkọwa AI',
    failed: 'AI dị n’ime igwe anaghị aza. Nsonaazụ nyocha mbụ ka dị.',
  },
  yo: {
    button: 'Ṣàlàyé pẹ̀lú AI',
    loading: 'AI ń ṣàlàyé…',
    title: 'Àlàyé AI',
    failed: 'AI kò lè dáhùn. Àbájáde ìṣàyẹ̀wò àkọ́kọ́ ṣì wà.',
  },
  pcm: {
    button: 'Make AI explain am',
    loading: 'Qwen dey explain…',
    title: 'AI explanation',
    failed: 'The local AI no fit answer now. Your original analysis still dey.',
  },
}

export function AIChat({
  locationMessage,
  open,
  onToggle,
  language,
  place,
  radius,
  coordinates,
  onAnalysisRequest,
  weatherAnalysis,
  pollutionAnalysis,
  pollutionCategory,
}: {
  locationMessage?: string
  open: boolean
  onToggle: () => void
  language: Language
  place: string
  radius: number
  coordinates: [number, number]
  onAnalysisRequest: (
    modes: AnalysisMode[],
    location?: string,
    radius?: number,
    category?: PollutionCategory,
    additionalModules?: AdditionalAnalysisModules,
  ) => Promise<GeoMindContext>
  weatherAnalysis?: WeatherAnalysis
  pollutionAnalysis?: PollutionAnalysis
  pollutionCategory?: PollutionCategory
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: 1, sender: 'bot', text: translate('chatGreeting', language) },
  ])
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [useMapContext, setUseMapContext] = useState(true)
  const [isListening, setIsListening] = useState(false)
  const [voiceMessage, setVoiceMessage] = useState('')
  const speechRecognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const wakeWordArmedRef = useRef(false)
  const voiceCommandRef = useRef('')
  const voiceSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [usingDemo, setUsingDemo] = useState(false)
  const [analysisPrompts, setAnalysisPrompts] = useState<Record<number, AnalysisPrompt>>({})
  const [explanations, setExplanations] = useState<Record<number, string>>({})
  const [explanationErrors, setExplanationErrors] = useState<Record<number, string>>({})
  const [explainingMessageId, setExplainingMessageId] = useState<number | null>(null)
  const id = useRef(1)
  const weatherMessageId = useRef<number | undefined>(undefined)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const dragStart = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null)
  const dragMoved = useRef(false)
  const [launcherPosition, setLauncherPosition] = useState<{ x?: number; y: number }>({ y: 20 })
  const t = (key: Parameters<typeof translate>[0], values?: Record<string, string | number>) =>
    translate(key, language, values)

  // Keep the message composer readable as typed or transcribed text grows.
  useEffect(() => {
    const textarea = inputRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    const maxHeight = 180
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [input, open])

  const explainWithAI = async (messageId: number) => {
    const prompt = analysisPrompts[messageId]
    if (!prompt || explainingMessageId !== null) return

    // Show a useful evidence-based interpretation immediately.
    setExplanations(current => ({
      ...current,
      [messageId]: buildQuickVerdict(prompt),
    }))

    setExplanationErrors(current => {
      const next = { ...current }
      delete next[messageId]
      return next
    })

    setExplainingMessageId(messageId)

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 15000)

    try {
      const response = await fetch('http://127.0.0.1:8001/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prompt),
        signal: controller.signal,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Local AI request failed.',
        )
      }

      if (typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error('The local AI returned an empty explanation.')
      }

      // A successful Qwen response can enrich the instant interpretation.
      setExplanations(current => ({
        ...current,
        [messageId]: data.answer.trim(),
      }))
    } catch (error) {
      // Never remove the instant verdict if Qwen is unavailable.
      console.warn(
        'Qwen explanation unavailable; keeping local intelligence verdict:',
        error,
      )

      setExplanationErrors(current => ({
        ...current,
        [messageId]: explainLabels[prompt.language].failed,
      }))
    } finally {
      window.clearTimeout(timeoutId)
      setExplainingMessageId(null)
    }
  }

  const startVoiceInput = () => {
    const speechWindow = window as SpeechRecognitionWindow
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition

    if (!Recognition) {
      setVoiceMessage(t('voiceUnsupported'))
      return
    }

    try {
      const recognition = new Recognition()
      speechRecognitionRef.current = recognition

      const speechLanguages: Record<Language, string> = {
        en: 'en-NG',
        ha: 'ha-NG',
        ig: 'ig-NG',
        yo: 'yo-NG',
        pcm: 'en-NG',
      }

      recognition.lang = speechLanguages[language]
      recognition.continuous = true
      recognition.interimResults = true
      wakeWordArmedRef.current = false
      voiceCommandRef.current = ''
      if (voiceSubmitTimerRef.current) {
        clearTimeout(voiceSubmitTimerRef.current)
        voiceSubmitTimerRef.current = null
      }

      recognition.onstart = () => {
        setIsListening(true)
        setVoiceMessage(t('voiceListening'))
      }

      recognition.onresult = event => {
        const results = Array.from(event.results)
        const transcript = results
          .map(result => result[0]?.transcript ?? '')
          .join('')
          .trim()

        if (transcript) setInput(transcript)

        const firstNewResult = event.resultIndex ?? Math.max(0, results.length - 1)

        for (let index = firstNewResult; index < results.length; index += 1) {
          const result = results[index]
          if (!result?.[0]?.isFinal) continue

          const finalTranscript = result[0].transcript.trim()
          if (!finalTranscript) continue

          const wakeMatch = finalTranscript.match(/^(?:geo|jio)[\s-]*mind\b[\s,.:;-]*/i)

          if (wakeMatch) {
            wakeWordArmedRef.current = true
            const command = finalTranscript.slice(wakeMatch[0].length).trim()

            if (!command) {
              voiceCommandRef.current = ''
              if (voiceSubmitTimerRef.current) {
                clearTimeout(voiceSubmitTimerRef.current)
                voiceSubmitTimerRef.current = null
              }
              setInput('')
              setVoiceMessage('GeoMind activated. Now say your command.')
              continue
            }

            voiceCommandRef.current = command
          } else if (wakeWordArmedRef.current) {
            voiceCommandRef.current = [
              voiceCommandRef.current,
              finalTranscript,
            ].filter(Boolean).join(' ')
          } else {
            setInput(finalTranscript)
            setVoiceMessage('Say “GeoMind” before your command to activate voice execution.')
            continue
          }

          const pendingCommand = voiceCommandRef.current
          setInput(pendingCommand)
          setVoiceMessage('Listening… finish speaking to send your command.')

          if (voiceSubmitTimerRef.current) {
            clearTimeout(voiceSubmitTimerRef.current)
          }

          voiceSubmitTimerRef.current = setTimeout(() => {
            const commandToSend = voiceCommandRef.current.trim()

            voiceSubmitTimerRef.current = null
            voiceCommandRef.current = ''
            wakeWordArmedRef.current = false

            if (!commandToSend) return

            setVoiceMessage('GeoMind is processing your command…')
            setIsListening(false)
            recognition.stop()
            void send(commandToSend)
          }, 1500)
        }
      }

      recognition.onerror = event => {
        setIsListening(false)
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceMessage(t('voicePermissionDenied'))
        } else if (event.error === 'no-speech') {
          setVoiceMessage(t('voiceNoSpeech'))
        } else {
          setVoiceMessage(t('voiceError'))
        }
      }

      recognition.onend = () => setIsListening(false)
      recognition.start()
    } catch {
      setIsListening(false)
      setVoiceMessage(t('voiceError'))
    }
  }

  const stopVoiceInput = () => {
    wakeWordArmedRef.current = false
    voiceCommandRef.current = ''

    if (voiceSubmitTimerRef.current) {
      clearTimeout(voiceSubmitTimerRef.current)
      voiceSubmitTimerRef.current = null
    }

    speechRecognitionRef.current?.stop()
    setIsListening(false)
  }

  useEffect(() => {
    return () => {
      if (voiceSubmitTimerRef.current) {
        clearTimeout(voiceSubmitTimerRef.current)
      }
      speechRecognitionRef.current?.stop()
    }
  }, [])

  const clampLauncherPosition = (x: number, y: number) => {
    const parent = launcherRef.current?.parentElement
    const button = launcherRef.current
    if (!parent || !button) return { x, y }
    return {
      x: Math.max(8, Math.min(x, parent.clientWidth - button.offsetWidth - 8)),
      y: Math.max(8, Math.min(y, parent.clientHeight - button.offsetHeight - 8)),
    }
  }

  const startLauncherDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const parent = event.currentTarget.parentElement
    if (!parent) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const bounds = event.currentTarget.getBoundingClientRect()
    const parentBounds = parent.getBoundingClientRect()
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: bounds.left - parentBounds.left,
      y: bounds.top - parentBounds.top,
    }
    dragMoved.current = false
  }

  const moveLauncherDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragStart.current) return
    const deltaX = event.clientX - dragStart.current.pointerX
    const deltaY = event.clientY - dragStart.current.pointerY
    if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) dragMoved.current = true
    setLauncherPosition(
      clampLauncherPosition(
        dragStart.current.x + deltaX,
        dragStart.current.y + deltaY,
      ),
    )
  }

  const moveLauncherWithKeyboard = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 40 : 16
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const offset = offsets[event.key]
    if (!offset) return
    event.preventDefault()
    const parent = launcherRef.current?.parentElement
    const button = launcherRef.current
    const x = launcherPosition.x ?? (parent && button ? parent.clientWidth - button.offsetWidth - 20 : 20)
    setLauncherPosition(current =>
      clampLauncherPosition(x + offset[0], current.y + offset[1]),
    )
  }

  const send = async (value = input) => {
    const text = value.trim()
    if (!text) return
    const activePlace = useMapContext ? place : 'Nigeria'
    const activeRadius = useMapContext ? radius : 0
    setInput('')
    setMessages(current => [
      ...current.filter(message => !message.typing),
      { id: ++id.current, sender: 'user', text },
      { id: ++id.current, sender: 'bot', text: t('chatThinking'), typing: true },
    ])
    try {
      const intent = getAnalysisIntent(text)
      const needsEvidence =
        intent.analyses.length > 0 ||
        intent.includeAgriculture ||
        intent.includeCommunityReports ||
        intent.includeCommunityPreparedness

      const context: GeoMindContext = needsEvidence
        ? await onAnalysisRequest(
            intent.analyses,
            intent.location,
            intent.radius,
            intent.pollutionCategory,
            {
              agriculture: intent.includeAgriculture,
              communityReports: intent.includeCommunityReports,
              communityPreparedness: intent.includeCommunityPreparedness,
            },
          )
        : {
            location: activePlace,
            latitude: useMapContext ? coordinates[0] : null,
            longitude: useMapContext ? coordinates[1] : null,
            radiusKm: activeRadius,
            weatherAnalysis: useMapContext ? weatherAnalysis : undefined,
            pollutionAnalysis: useMapContext ? pollutionAnalysis : undefined,
            pollutionCategory: useMapContext ? pollutionCategory : undefined,
          }
      const response = await askGeoMind(text, language, context.location || activePlace, context.radiusKm ?? activeRadius, context)
      setUsingDemo(response.demoMode)

      const responseMessageId = ++id.current

      if (needsEvidence) {
        setAnalysisPrompts(current => ({
          ...current,
          [responseMessageId]: {
            query: text,
            language,
            location: context.location || place,
            evidence: response.text,
          },
        }))
      }

      setMessages(current => [
        ...current.filter(message => !message.typing),
        {
          id: responseMessageId,
          sender: 'bot',
          text: response.text,
          source: response.source,
        },
      ])
    } catch (error) {
      setMessages(current => [
        ...current.filter(message => !message.typing),
        {
          id: ++id.current,
          sender: 'bot',
          text: `${t('chatError')}${error instanceof Error ? ` (${error.message})` : ''}`,
        },
      ])
    }
  }

  useEffect(() => {
    if (locationMessage) void send(locationMessage)
  }, [locationMessage])

  useEffect(() => {
    setMessages(current =>
      current.length === 1 && current[0].id === 1
        ? [{ ...current[0], text: t('chatGreeting') }]
        : current,
    )
  }, [language])

  useEffect(() => {
    if (!weatherAnalysis) return
    const text = formatWeatherUpdate(weatherAnalysis, language)
    const messageId = weatherMessageId.current ?? ++id.current
    weatherMessageId.current = messageId
    setMessages(current => {
      const existing = current.findIndex(message => message.id === messageId)
      const message = {
        id: messageId,
        sender: 'bot' as const,
        text,
        source: t('weatherAssistantSource'),
      }
      if (existing < 0) return [...current.filter(item => !item.typing), message]
      return current.map(item => item.id === messageId ? message : item)
    })
  }, [weatherAnalysis, language])

  return (
    <div className="pointer-events-none absolute inset-0 z-[600]">
      {open && (
        <section
          aria-label={t('chatTitle')}
          className="geomind-chat-panel pointer-events-auto absolute right-4 top-4 flex flex-col overflow-hidden rounded-2xl border border-line shadow-float"
        >
          <div className="geomind-chat-header flex shrink-0 items-center gap-2.5 border-b border-line px-3 py-2.5">
            <img
              src="/images/hero-earth-africa.jpg"
              alt=""
              aria-hidden="true"
              className="geomind-chat-avatar"
            />
            <div>
              <div className="text-xs font-semibold text-primary-text">{t('chatTitle')}</div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-text">
                {t('chatSubtitle')}
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label={t('closeChat')}
              className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-muted-text transition hover:bg-raised hover:text-primary-text"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
          <div className="geomind-chat-context flex shrink-0 items-center justify-between gap-2 px-3 py-2">
            <div className="min-w-0">
              <div className="geomind-chat-context-label">GEOGRAPHIC CONTEXT</div>
              <div className="geomind-chat-context-location" title={place}>{place}</div>
              <div className="geomind-chat-context-meta">
                {useMapContext
                  ? `${radius} km radius · ${coordinates[0].toFixed(3)}, ${coordinates[1].toFixed(3)}`
                  : 'General Nigeria-wide conversation'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={useMapContext}
              aria-label="Use selected map location as chat context"
              onClick={() => setUseMapContext(current => !current)}
              className={`geomind-map-context-toggle ${useMapContext ? 'is-on' : ''}`}
            >
              <span className="geomind-map-context-knob" />
              <span>{useMapContext ? 'ON' : 'OFF'}</span>
            </button>
          </div>
          <div className="geomind-chat-messages flex flex-1 flex-col gap-2.5 overflow-y-auto p-3">
            {messages.map(message => (
              <Message
                key={message.id}
                message={message}
                onExplain={
                  analysisPrompts[message.id]
                    ? () => void explainWithAI(message.id)
                    : undefined
                }
                explanation={explanations[message.id]}
                explanationError={explanationErrors[message.id]}
                isExplaining={explainingMessageId === message.id}
                explainLabels={explainLabels[language]}
              />
            ))}
            <div className="geomind-chat-recommendations mt-1 flex flex-wrap gap-1.5">
              <span className="w-full text-[10px] text-muted-text">{t('recommendations')}</span>
              <button
                type="button"
                onClick={() => void send(t('recommendationFloodQuery', { place }))}
                className="rounded-full border border-line bg-panel px-2.5 py-1 text-[10px] text-primary-text hover:border-primary/40"
              >
                {t('recommendationFlood')}
              </button>
              <button
                type="button"
                onClick={() => void send(t('recommendationHealthcareQuery', { place }))}
                className="rounded-full border border-line bg-panel px-2.5 py-1 text-[10px] text-primary-text hover:border-primary/40"
              >
                {t('recommendationHealthcare')}
              </button>
              <button
                type="button"
                onClick={() => void send(t('recommendationWeatherQuery', { place }))}
                className="rounded-full border border-line bg-panel px-2.5 py-1 text-[10px] text-primary-text hover:border-primary/40"
              >
                {t('recommendationWeather')}
              </button>
              {usingDemo && <p className="w-full text-[10px] text-muted-text">{t('chatDemoNotice')}</p>}
            </div>
          </div>
          <form
            onSubmit={event => {
              event.preventDefault()
              if (isListening) stopVoiceInput()
              void send()
            }}
            className="geomind-chat-composer flex shrink-0 flex-col gap-1 border-t border-line p-3"
          >
            <div className="flex gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={event => setInput(event.target.value)}
                onKeyDown={event => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault()
                    if (isListening) stopVoiceInput()
                    void send()
                  }
                }}
                placeholder={t('chatPlaceholder')}
                aria-label={t('chatPlaceholder')}
                className="geomind-chat-input min-w-0 flex-1 rounded-lg border px-3 py-2.5 text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setVoiceMessage('')
                  if (isListening) stopVoiceInput()
                  else startVoiceInput()
                }}
                aria-label={t(isListening ? 'voiceStop' : 'voiceStart')}
                aria-pressed={isListening}
                title={t(isListening ? 'voiceStop' : 'voiceStart')}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line transition ${
                  isListening
                    ? 'bg-primary text-white'
                    : 'bg-panel text-primary-text hover:border-primary/40'
                }`}
              >
                {isListening
                  ? <MicOff className="h-4 w-4" strokeWidth={2} />
                  : <Mic className="h-4 w-4" strokeWidth={2} />}
              </button>
              <button
                type="submit"
                aria-label={t('sendMessage')}
                className="geomind-chat-send flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            {voiceMessage && (
              <p className="px-1 text-[10px] text-muted-text" role="status" aria-live="polite">
                {voiceMessage}
              </p>
            )}
          </form>
        </section>
      )}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => {
          if (dragMoved.current) {
            dragMoved.current = false
            return
          }
          onToggle()
        }}
        onPointerDown={startLauncherDrag}
        onPointerMove={moveLauncherDrag}
        onPointerUp={() => { dragStart.current = null }}
        onPointerCancel={() => { dragStart.current = null }}
        onKeyDown={moveLauncherWithKeyboard}
        aria-label={t(open ? 'closeChat' : 'openChat')}
        aria-description={t('chatLauncherDrag')}
        aria-expanded={open}
        title={t('openChat')}
        style={{
          left: launcherPosition.x,
          right: launcherPosition.x === undefined ? 20 : undefined,
          top: launcherPosition.y,
        }}
        className={`chat-launcher chat-launcher-float pointer-events-auto absolute flex flex-col items-center justify-center transition ${open ? 'hidden' : ''}`}
      >
        <img
          src="/images/hero-earth-africa.jpg"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="chat-launcher-earth"
        />
        <span className="chat-launcher-label">Ask GeoMindAI</span>
        <GripVertical className="chat-launcher-grip" aria-hidden="true" />
      </button>
    </div>
  )
}

function formatWeatherUpdate(analysis: WeatherAnalysis, language: Language) {
  const t = (key: Parameters<typeof translate>[0], values?: Record<string, string | number>) =>
    translate(key, language, values)
  const riskKeys: Record<string, Parameters<typeof translate>[0]> = {
    minimal: 'weatherRiskMinimal',
    low: 'riskLow',
    moderate: 'riskMedium',
    high: 'riskHigh',
    severe: 'weatherRiskSevere',
    extreme: 'weatherRiskExtreme',
  }
  const hazardKeys: Record<string, Parameters<typeof translate>[0]> = {
    heat: 'hazardHeat',
    heavy_rain: 'hazardHeavyRain',
    strong_wind: 'hazardStrongWind',
    high_uv: 'hazardHighUv',
    cold: 'hazardCold',
  }
  const recommendationKeys: Record<
    WeatherAnalysis['recommendations'][number]['code'],
    Parameters<typeof translate>[0]
  > = {
    carry_umbrella: 'weatherRecommendationRainUmbrella',
    rain_watch: 'weatherRecommendationRainWatch',
    heavy_rain_safety: 'weatherRecommendationHeavyRain',
    heat_precautions: 'weatherRecommendationHeat',
    extreme_heat_safety: 'weatherRecommendationExtremeHeat',
    uv_protection: 'weatherRecommendationUv',
    wind_safety: 'weatherRecommendationWind',
    cold_precautions: 'weatherRecommendationCold',
    check_children_facilities: 'weatherRecommendationChildrenFacilities',
    check_health_facilities: 'weatherRecommendationHealthFacilities',
    check_older_adult_facilities: 'weatherRecommendationOlderAdultFacilities',
    adapt_outdoor_activities: 'weatherRecommendationOutdoorFacilities',
    no_elevated_advisory: 'weatherRecommendationClear',
  }
  const groupKeys: Record<WeatherAnalysis['exposed_groups'][number], Parameters<typeof translate>[0]> = {
    older_adults: 'weatherGroupOlderAdults',
    patients: 'weatherGroupPatients',
    children: 'weatherGroupChildren',
    outdoor_workers: 'weatherGroupOutdoorWorkers',
    outdoor_travellers: 'weatherGroupOutdoorTravellers',
  }
  const basis = t(analysis.primary_risk.basis === 'forecast' ? 'weatherForecastBasis' : 'weatherCurrentBasis')
  const hazard = t(hazardKeys[analysis.primary_risk.hazard] ?? 'weatherPrimaryRisk')
  const risk = t(riskKeys[analysis.primary_risk.risk_level] ?? 'riskLow')
  const recommendationLines = analysis.recommendations.map(recommendation =>
    t(recommendationKeys[recommendation.code], {
      ...(recommendation.precipitation_probability_percent === undefined
        ? {}
        : { chance: recommendation.precipitation_probability_percent }),
      ...(recommendation.facility_count === undefined
        ? {}
        : { count: recommendation.facility_count }),
    }),
  )

  return [
    `${t('weatherAssistantResult')}: ${hazard} — ${risk} (${basis}).`,
    `${t('weatherActionTitle')}:`,
    ...recommendationLines,
    `${t('weatherPopulationInArea')}: ${analysis.population.status === 'available' && analysis.population.total_population !== null ? analysis.population.total_population.toLocaleString(language) : t('weatherPopulationUnavailable')}.`,
    ...(analysis.exposed_groups.length
      ? [`${t('weatherVulnerableGroups')}: ${analysis.exposed_groups.map(group => t(groupKeys[group])).join(', ')}.`]
      : []),
    t('weatherPopulationDisclaimer'),
  ].join('\n')
}

function buildQuickVerdict(prompt: AnalysisPrompt): string {
  const evidence = prompt.evidence.toLowerCase()

  const hasSampleData =
    /\b(sample|demo|fallback)\b/.test(evidence)

  const hasUnavailableData =
    /\b(unavailable|not available|not verified|timed out|no record)\b/.test(evidence)

  const hasModelledData =
    /\b(modelled|modeled|open-meteo|cams)\b/.test(evidence)

  const hasSelfReportedData =
    /\b(self.reported|checklist)\b/.test(evidence)

  const isPartial = /\bpartial\b/.test(evidence)

  const messages: Record<Language, {
    attention: string
    partial: string
    good: string
    sample: string
    unavailable: string
    modelled: string
    selfReported: string
    general: string
    next: string
    caution: string
  }> = {
    en: {
      attention: 'NEEDS ATTENTION',
      partial: 'OK / PARTIAL',
      good: 'GOOD',
      sample: 'Some modules contain sample, demonstration or fallback information. These records help demonstrate the system but must not be treated as verified local observations.',
      unavailable: 'Some evidence is unavailable or has not been verified. This limits how confidently those modules can describe local conditions.',
      modelled: 'Some environmental information comes from modelled datasets. These estimates provide useful regional context, but they are not equivalent to measurements from local monitoring stations.',
      selfReported: 'Community preparedness information is based on user-reported checklist responses, not an independently verified emergency-readiness inspection.',
      general: 'The available evidence provides an initial picture of the selected location. Each module should still be interpreted according to its provider, spatial coverage and limitations.',
      next: 'Recommended next step: improve missing data coverage, verify local facilities and consult reliable local sources before using the assessment for operational decisions.',
      caution: 'This is an evidence-completeness assessment, not a prediction of actual hazard severity or proof that an area is safe. No combined risk score has been calculated.',
    },
    ha: {
      attention: 'ANA BUKATAR ƘARIN HANKALI',
      partial: 'TO / BANGARE',
      good: 'MAI KYAU',
      sample: 'Wasu sassa suna amfani da bayanan misali ko na gwaji. Ba a tabbatar da waɗannan a matsayin bayanan gaskiya na yankin ba.',
      unavailable: 'Wasu bayanai ba su samuwa ko ba a tabbatar da su ba. Wannan yana rage ƙarfin tantance yanayin yankin.',
      modelled: 'Wasu bayanan muhalli ƙididdiga ne daga samfuran kwamfuta, ba ma’aunin tashoshin lura na kusa ba.',
      selfReported: 'Bayanan shirin al’umma sun dogara ne da amsoshin jerin tambayoyin da masu amfani suka bayar.',
      general: 'Bayanan da ake da su suna ba da farkon fahimtar yankin, amma dole ne a duba iyakokin kowanne sashe.',
      next: 'Mataki na gaba: inganta bayanan da suka ɓace, tabbatar da wuraren hidima da duba sahihan bayanan gida.',
      caution: 'Wannan tantancewar cikar bayanai ce, ba hasashen matakin haɗari ko tabbacin cewa yankin ba shi da haɗari ba. Ba a ƙididdige maki haɗari na gama-gari ba.',
    },
    ig: {
      attention: 'Ọ CHỌRỌ NLEBA',
      partial: 'Ọ DỊ MMA / EZUGHỊ EZU',
      good: 'Ọ DỊ MMA',
      sample: 'Ụfọdụ ngalaba na-eji data atụnyere ma ọ bụ data ngosi. Ekwesịghị iwere ha dịka data mpaghara akwadoro.',
      unavailable: 'Ụfọdụ data adịghị ma ọ bụ enyochabeghị ya. Nke a na-egbochi nghọta zuru oke banyere ọnọdụ mpaghara.',
      modelled: 'Ụfọdụ data gburugburu ebe obibi sitere na atụmatụ kọmputa, ọ bụghị nha sitere na ọdụ nyocha dị nso.',
      selfReported: 'Data nkwadebe obodo sitere na azịza ndị ọrụ nyere na ndepụta nyocha.',
      general: 'Data dị ugbu a na-enye nghọta mbụ banyere mpaghara ahụ. A ka kwesịrị ileba anya n’ókè na adịghị ike nke ngalaba ọ bụla.',
      next: 'Nzọụkwụ ọzọ: nweta data fọdụrụ, nyochaa ebe ọrụ dị na mpaghara, ma lelee isi mmalite a pụrụ ịtụkwasị obi.',
      caution: 'Nke a bụ nyocha izu oke data, ọ bụghị amụma ogo ihe egwu ma ọ bụ ihe akaebe na mpaghara ahụ enweghị ihe egwu. Emebeghị ngụkọta akara ihe egwu.',
    },
    yo: {
      attention: 'Ó NÍ ÀKÍYÈSÍ',
      partial: 'Ó DÁRA / KÌ Í ṢE PÍPÉ',
      good: 'Ó DÁRA',
      sample: 'Àwọn ẹ̀ka kan lo dátà àpẹẹrẹ tàbí dátà ìdánwò. A kò tíì fìdí wọn múlẹ̀ gẹ́gẹ́ bí ẹ̀rí gidi láti agbègbè náà.',
      unavailable: 'Àwọn ẹ̀rí kan kò sí tàbí a kò tíì fìdí wọn múlẹ̀. Èyí dín agbára ìṣàyẹ̀wò agbègbè náà kù.',
      modelled: 'Àwọn dátà àyíká kan jẹ́ àbájáde àwòṣe kọ̀ǹpútà, kì í ṣe ìwọ̀n láti àwọn ibùdó ìṣàyẹ̀wò agbègbè.',
      selfReported: 'Àlàyé ìmúrasílẹ̀ àwùjọ dá lórí ìdáhùn tí àwọn olùlò fún nínú àtòjọ ìbéèrè.',
      general: 'Àwọn ẹ̀rí tó wà fúnni ní ìmọ̀ àkọ́kọ́ nípa agbègbè náà. Ṣùgbọ́n a gbọ́dọ̀ ṣàyẹ̀wò ààlà ẹ̀ka kọ̀ọ̀kan.',
      next: 'Ìgbésẹ̀ tó kàn: mú àwọn dátà tó ṣaláìpé sunwọ̀n sí i, jẹ́rìí sí àwọn ibi iṣẹ́ agbègbè, kí o sì lo àwọn orísun ìgbẹ́kẹ̀lé.',
      caution: 'Èyí jẹ́ àyẹ̀wò bí ẹ̀rí ṣe pé tó, kì í ṣe àsọtẹ́lẹ̀ ìpele ewu tàbí ẹ̀rí pé agbègbè náà ní ààbò. A kò ṣe àpapọ̀ àmì ewu.',
    },
    pcm: {
      attention: 'NEEDS ATTENTION',
      partial: 'OK / PARTIAL',
      good: 'GOOD',
      sample: 'Some modules dey use sample, demo or fallback data. No treat these records like confirmed local information.',
      unavailable: 'Some evidence no dey available or nobody don verify am. This one limit how well we fit understand the area.',
      modelled: 'Some environmental information come from computer models. E fit give regional context, but e no be the same as measurement from local monitoring stations.',
      selfReported: 'Community preparedness information come from answers wey users give for the checklist. Nobody independently verify am.',
      general: 'The available evidence give us an early picture of the selected area. We still need to consider the limits of each module.',
      next: 'Next step: improve missing data, verify local facilities and check trusted local sources before using the result for important decisions.',
      caution: 'This verdict check how complete the evidence be; e no predict actual hazard level or prove say the area safe. No combined risk score dey here.',
    },
  }

  const words = messages[prompt.language]

  const verdict =
    hasSampleData || hasUnavailableData
      ? words.attention
      : isPartial
        ? words.partial
        : words.good

  const details: string[] = []

  if (hasSampleData) details.push(words.sample)
  if (hasUnavailableData) details.push(words.unavailable)
  if (hasModelledData) details.push(words.modelled)
  if (hasSelfReportedData) details.push(words.selfReported)

  if (details.length === 0) {
    details.push(words.general)
  }

  return [
    `GEO MIND AI — INTELLIGENCE INSIGHT`,
    ``,
    `ASSESSMENT VERDICT: ${verdict}`,
    ``,
    `WHAT THE EVIDENCE SAYS`,
    ...details,
    ``,
    `RECOMMENDED ACTION`,
    words.next,
    ``,
    `IMPORTANT LIMITATION`,
    words.caution,
  ].join('\n')
}

function Message({
  message,
  onExplain,
  explanation,
  explanationError,
  isExplaining = false,
  explainLabels,
}: {
  message: ChatMessage
  onExplain?: () => void
  explanation?: string
  explanationError?: string
  isExplaining?: boolean
  explainLabels?: ExplainLabels
}) {
  return (
    <div
      className={`geomind-chat-message max-w-[92%] animate-fadeIn rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
        message.sender === 'user'
          ? 'self-end border border-line bg-raised text-primary-text'
          : 'self-start border border-line bg-primary/[.07] text-primary-text'
      }`}
    >
      {message.typing ? (
        <span className="flex items-center gap-1.5 py-1" role="status" aria-label={message.text}>
          <span className="text-xs text-muted-text">{message.text}</span>
          <i className="h-2 w-2 animate-bounce rounded-full bg-muted" />
          <i className="h-2 w-2 animate-bounce rounded-full bg-muted [animation-delay:.2s]" />
          <i className="h-2 w-2 animate-bounce rounded-full bg-muted [animation-delay:.4s]" />
        </span>
      ) : (
        <span className="whitespace-pre-line">{message.text}</span>
      )}

      {message.source && (
        <div className="mt-1.5 border-t border-line pt-1.5 text-[11px] text-muted-text">
          {message.source}
        </div>
      )}

      {onExplain && explainLabels && (
        <div className="mt-2">
          <button
            type="button"
            onClick={onExplain}
            disabled={isExplaining}
            className="rounded-lg border border-primary/30 px-2.5 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10 disabled:cursor-wait disabled:opacity-60"
          >
            {isExplaining ? explainLabels.loading : explainLabels.button}
          </button>
        </div>
      )}

      {explanation && explainLabels && (
        <div className="mt-2 rounded-lg border border-primary/20 bg-primary/[.05] p-2.5">
          <div className="mb-1 text-xs font-semibold text-primary">
            {explainLabels.title}
          </div>
          <p className="whitespace-pre-line text-sm">{explanation}</p>
        </div>
      )}

      {explanationError && (
        <p className="mt-2 text-xs text-amber-600">{explanationError}</p>
      )}
    </div>
  )
}
