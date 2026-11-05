import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  FileText,
  LockKeyhole,
  ShieldCheck,
  ThermometerSun,
  X,
} from 'lucide-react'
import type { Language } from '../i18n'

// Keep the original v1 key untouched as a legacy backup.
// New checklist progress is stored separately for each selected area.
const STORAGE_KEY_PREFIX = 'geomind-community-resilience-checklist-v2'


const english = {
  title: 'Community Resilience',
  subtitle: 'Preparedness, protection and practical community guidance',
  currentArea: 'Selected area',
  areaContext: 'Use this location as the starting point for your preparedness plan.',
  progress: 'Preparedness progress',
  completed: 'completed',
  readinessTitle: 'Emergency preparedness',
  emergencyPlan: 'Discuss an emergency plan with your household or community.',
  emergencyContacts: 'Write down important emergency and family contact numbers.',
  evacuationRoute: 'Identify safe routes and a possible meeting point.',
  emergencyKit: 'Prepare a basic emergency kit with water, food and first aid.',
  householdNeeds: 'Plan for children, older people and people needing assistance.',
  documentsTitle: 'Digital document protection',
  documentInventory: 'Make an inventory of important personal and household documents.',
  originalsSafe: 'Keep original documents together in a safe, protected location.',
  copiesReady: 'Prepare copies of essential documents for emergency recovery.',
  backupPlan: 'Decide how you will create and maintain a secure digital backup.',
  recoveryContact: 'Identify a trusted person who can help with document recovery.',
  privacyTitle: 'Your documents remain private',
  privacyNote: 'This checklist does not upload or store your documents. Do not enter identity numbers, passwords or private document details here. Secure encrypted document storage is not yet connected.',
  hazardTitle: 'Preparedness guidance',
  floodTitle: 'Flooding',
  floodText: 'Monitor official weather information, avoid walking or driving through floodwater, and move important belongings to safer elevated areas when it is safe to do so.',
  rainTitle: 'Heavy rainfall',
  rainText: 'Check drainage around your home, secure loose outdoor objects and agree on how your household will receive updates.',
  heatTitle: 'Extreme heat',
  heatText: 'Plan access to drinking water, reduce strenuous outdoor activity during the hottest hours and check on people who may need extra support.',
  emergencyTitle: 'During an emergency',
  emergencyText: 'Follow instructions from verified local emergency authorities. Contact details and live emergency alerts are not currently verified by this module.',
  disclaimer: 'Preparedness guidance only. This panel is not a live emergency alert service or a verified local risk assessment. Check official sources for current warnings.',
  close: 'Close Community Resilience panel',
}

type Copy = typeof english

const localized: Partial<Record<Language, Partial<Copy>>> = {
  pcm: {
    title: 'Community Resilience',
    subtitle: 'Preparation, protection and better community guidance',
    currentArea: 'Area wey you select',
    areaContext: 'Use this location as starting point for your preparation plan.',
    progress: 'Preparation progress',
    completed: 'done',
    readinessTitle: 'Emergency preparation',
    emergencyPlan: 'Discuss emergency plan with your household or community.',
    emergencyContacts: 'Write down important emergency and family phone numbers.',
    evacuationRoute: 'Know safe routes and where to meet if wahala happen.',
    emergencyKit: 'Prepare small emergency bag with water, food and first aid.',
    householdNeeds: 'Plan for children, older people and people wey need help.',
    documentsTitle: 'Digital document protection',
    documentInventory: 'List important personal and household documents.',
    originalsSafe: 'Keep original documents together for safe keeping.',
    copiesReady: 'Prepare copies of important documents for recovery.',
    backupPlan: 'Plan how to create and maintain secure digital backup.',
    recoveryContact: 'Identify person wey you trust to help recover documents.',
    privacyTitle: 'Your documents remain private',
    privacyNote: 'This checklist no upload or store your documents. No enter identity numbers, passwords or private document details here. Secure encrypted document storage never connect yet.',
    hazardTitle: 'Preparation guidance',
    floodTitle: 'Flooding',
    floodText: 'Follow official weather information. No walk or drive through floodwater. Move important belongings to higher safe places when possible.',
    rainTitle: 'Heavy rainfall',
    rainText: 'Check drainage around your home, secure loose outdoor things and agree how your household go receive updates.',
    heatTitle: 'Extreme heat',
    heatText: 'Plan for drinking water, reduce hard outdoor work during hottest hours and check on people wey need extra support.',
    emergencyTitle: 'During emergency',
    emergencyText: 'Follow instructions from verified local emergency authorities. This module never verify emergency contacts or live alerts yet.',
    disclaimer: 'Preparation guidance only. This panel no be live emergency alert service or verified local risk assessment. Check official sources for current warnings.',
    close: 'Close Community Resilience panel',
  },
  ha: {
    title: 'Juriyar Al’umma',
    subtitle: 'Shirye-shirye, kariya da jagorar al’umma',
    currentArea: 'Wurin da aka zaɓa',
    areaContext: 'Yi amfani da wannan wuri wajen fara shirin kariya.',
    progress: 'Ci gaban shiri',
    completed: 'an kammala',
    readinessTitle: 'Shirin gaggawa',
    emergencyPlan: 'Tattauna shirin gaggawa da iyali ko al’umma.',
    emergencyContacts: 'Rubuta muhimman lambobin gaggawa da na iyali.',
    evacuationRoute: 'Gano hanyoyin tsira da wurin haɗuwa.',
    emergencyKit: 'Shirya kayan gaggawa da ruwa, abinci da kayan taimakon farko.',
    householdNeeds: 'Yi shiri ga yara, tsofaffi da masu buƙatar taimako.',
    documentsTitle: 'Kariyar takardun dijital',
    documentInventory: 'Jera muhimman takardun kai da na gida.',
    originalsSafe: 'Ajiye takardun asali a wuri mai kariya.',
    copiesReady: 'Shirya kwafin muhimman takardu domin dawo da su.',
    backupPlan: 'Shirya yadda za a samar da amintaccen kwafin dijital.',
    recoveryContact: 'Zaɓi amintaccen mutum da zai taimaka wajen dawo da takardu.',
    privacyTitle: 'Takardunku suna nan sirri',
    privacyNote: 'Wannan jerin ba ya loda ko adana takardunku. Kada ku shigar da lambobin shaida ko kalmomin sirri. Ba a haɗa amintaccen ajiyar takardu mai ɓoye bayanai ba tukuna.',
    hazardTitle: 'Shawarar shiri',
    floodTitle: 'Ambaliya',
    floodText: 'Bi bayanan yanayi na hukuma. Kada ku taka ko tuƙa mota cikin ruwan ambaliya. Matsar da muhimman kaya zuwa wuri mafi tsayi idan hakan yana da aminci.',
    rainTitle: 'Ruwan sama mai ƙarfi',
    rainText: 'Duba magudanan ruwa, tabbatar da kayan waje suna da tsaro kuma ku tsara yadda za ku karɓi sanarwa.',
    heatTitle: 'Tsananin zafi',
    heatText: 'Tabbatar da samun ruwan sha, rage aiki a waje lokacin zafi kuma duba mutanen da ke buƙatar taimako.',
    emergencyTitle: 'Lokacin gaggawa',
    emergencyText: 'Bi umarnin hukumomin gaggawa na yankinku. Wannan ɓangaren bai tabbatar da lambobin gaggawa ko sanarwar kai tsaye ba.',
    disclaimer: 'Shawarar shiri ce kawai. Wannan ba sabis ɗin sanarwar gaggawa kai tsaye ba ne. Duba majiyoyin hukuma don samun gargadi na yanzu.',
    close: 'Rufe ɓangaren juriyar al’umma',
  },
  ig: {
    title: 'Nkwado na Obodo',
    subtitle: 'Nkwadebe, nchekwa na nduzi bara uru maka obodo',
    currentArea: 'Ebe ahọpụtara',
    areaContext: 'Jiri ebe a dịka mmalite atụmatụ nkwadebe gị.',
    progress: 'Ọganihu nkwadebe',
    completed: 'emechaala',
    readinessTitle: 'Nkwadebe maka mberede',
    emergencyPlan: 'Gị na ezinụlọ ma ọ bụ obodo gị kparịta atụmatụ mberede.',
    emergencyContacts: 'Dee nọmba ekwentị ndị dị mkpa maka mberede na ezinụlọ.',
    evacuationRoute: 'Chọpụta ụzọ nchekwa na ebe unu ga-ezukọ.',
    emergencyKit: 'Kwadebe akpa mberede nwere mmiri, nri na ngwa enyemaka mbụ.',
    householdNeeds: 'Mee atụmatụ maka ụmụaka, ndị agadi na ndị chọrọ enyemaka.',
    documentsTitle: 'Nchekwa akwụkwọ dijitalụ',
    documentInventory: 'Depụta akwụkwọ onwe na nke ezinụlọ dị mkpa.',
    originalsSafe: "Debe akwụkwọ mbụ n'otu ebe nchekwa dị mma.",
    copiesReady: 'Kwadebe akwụkwọ oyiri dị mkpa maka mgbake.',
    backupPlan: 'Kpebie otu ị ga-esi mepụta ma chekwaa oyiri dijitalụ.',
    recoveryContact: 'Chọpụta onye ị tụkwasịrị obi ga-enyere aka nwetaghachi akwụkwọ.',
    privacyTitle: 'Akwụkwọ gị ka bụ nke nzuzo',
    privacyNote: 'Ndepụta a anaghị ebugo ma ọ bụ chekwaa akwụkwọ gị. Etinyela nọmba njirimara ma ọ bụ okwuntughe. E jikọtaghị nchekwa akwụkwọ ezoro ezo nke ọma ugbu a.',
    hazardTitle: 'Nduzi nkwadebe',
    floodTitle: 'Idei mmiri',
    floodText: "Soro ozi ihu igwe sitere n’aka ndị ọchịchị. Ejila ụkwụ ma ọ bụ ụgbọala gafee mmiri idei mmiri. Bugharịa ihe dị mkpa n'ebe dị elu ma ọ bụrụ na ọ dị mma.",
    rainTitle: 'Mmiri ozuzo siri ike',
    rainText: "Lelee ọwa mmiri, chekwaa ihe ndị dị n'èzí ma kpebie otu ezinụlọ ga-esi enweta ozi.",
    heatTitle: 'Okpomọkụ siri ike',
    heatText: "Kwadebe mmiri ọṅụṅụ, belata ọrụ n'èzí n'oge kacha ekpo ọkụ ma lelee ndị chọrọ enyemaka.",
    emergencyTitle: "N'oge mberede",
    emergencyText: 'Soro ntuziaka ndị ọrụ mberede mpaghara kwadoro. Akụkụ a akwadobeghị nọmba mberede ma ọ bụ ozi ozugbo.',
    disclaimer: 'Nduzi nkwadebe naanị. Nke a abụghị ọrụ ozi mberede ozugbo. Lelee isi mmalite gọọmentị maka ịdọ aka ná ntị ugbu a.',
    close: 'Mechie akụkụ nkwado obodo',
  },
  yo: {
    title: 'Agbara Awujọ',
    subtitle: 'Ìmúrasílẹ̀, ààbò àti ìtọ́sọ́nà fún àwùjọ',
    currentArea: 'Agbègbè tí a yàn',
    areaContext: 'Lo ibi yìí gẹ́gẹ́ bí ìbẹ̀rẹ̀ ètò ìmúrasílẹ̀ rẹ.',
    progress: 'Ìlọsíwájú ìmúrasílẹ̀',
    completed: 'ti parí',
    readinessTitle: 'Ìmúrasílẹ̀ fún pajawiri',
    emergencyPlan: 'Bá ìdílé tàbí àwùjọ rẹ sọ̀rọ̀ nípa ètò pajawiri.',
    emergencyContacts: 'Kọ àwọn nọ́mbà pàtàkì fún pajawiri àti ìdílé sílẹ̀.',
    evacuationRoute: 'Mọ àwọn ọ̀nà ààbò àti ibi tí ẹ lè pàdé.',
    emergencyKit: 'Pèsè àpò pajawiri pẹ̀lú omi, oúnjẹ àti ohun ìrànlọ́wọ́ àkọ́kọ́.',
    householdNeeds: 'Ṣètò fún àwọn ọmọ, àgbàlagbà àti àwọn tó nílò ìrànlọ́wọ́.',
    documentsTitle: 'Ààbò àwọn ìwé oní-nọ́ńbà',
    documentInventory: 'Ṣe àkójọ àwọn ìwé ara ẹni àti ti ilé tó ṣe pàtàkì.',
    originalsSafe: 'Pa àwọn ìwé àtilẹ̀wá mọ́ sí ibi ààbò.',
    copiesReady: 'Pèsè ẹ̀dà àwọn ìwé pàtàkì fún ìgbàpadà.',
    backupPlan: 'Pinnu bí o ṣe máa ṣe ẹ̀dà oní-nọ́ńbà tó ní ààbò.',
    recoveryContact: 'Yan ẹni tí o gbẹ́kẹ̀lé láti ran ọ́ lọ́wọ́ láti gba ìwé padà.',
    privacyTitle: 'Àwọn ìwé rẹ ṣì jẹ́ àṣírí',
    privacyNote: 'Àkójọ yìí kò gbé àwọn ìwé rẹ sí orí ẹ̀rọ tàbí tọ́jú wọn. Má ṣe tẹ nọ́mbà ìdánimọ̀ tàbí ọ̀rọ̀ aṣínà síbí. A kò tíì so ibi ìpamọ́ ìwé tó ní ìfipamọ́ ààbò pọ̀ mọ́ ètò yìí.',
    hazardTitle: 'Ìtọ́sọ́nà ìmúrasílẹ̀',
    floodTitle: 'Ìkún omi',
    floodText: 'Tẹ̀lé ìròyìn ojú-ọjọ́ láti ọ̀dọ̀ àwọn aláṣẹ. Má ṣe rìn tàbí wakọ̀ sínú omi ìkún omi. Gbé àwọn ohun pàtàkì sí ibi gíga tó bá ṣeé ṣe láìléwu.',
    rainTitle: 'Òjò líle',
    rainText: 'Ṣàyẹ̀wò àwọn ọ̀nà omi, dáàbò bo àwọn ohun tó wà lóde, kí ẹ sì ṣètò bí ẹ ṣe máa gba ìròyìn.',
    heatTitle: 'Ooru tó pọ̀',
    heatText: 'Pèsè omi mímu, dín iṣẹ́ òde kù ní àkókò ooru jù lọ, kí o sì ṣàyẹ̀wò àwọn tó nílò ìrànlọ́wọ́.',
    emergencyTitle: 'Nígbà pajawiri',
    emergencyText: 'Tẹ̀lé ìtọ́sọ́nà àwọn aláṣẹ pajawiri agbègbè tó jẹ́rìí sí. A kò tíì jẹ́rìí sí nọ́mbà pajawiri tàbí ìkìlọ̀ lẹ́sẹ̀kẹsẹ̀ nínú apá yìí.',
    disclaimer: 'Ìtọ́sọ́nà ìmúrasílẹ̀ nìkan ni èyí. Kì í ṣe iṣẹ́ ìkìlọ̀ pajawiri lẹ́sẹ̀kẹsẹ̀. Ṣàyẹ̀wò àwọn orísun ìjọba fún ìkìlọ̀ tuntun.',
    close: 'Pa apá Agbara Awujọ',
  },
}

const checklistIds = [
  'emergency-plan',
  'emergency-contacts',
  'evacuation-route',
  'emergency-kit',
  'household-needs',
  'document-inventory',
  'originals-safe',
  'copies-ready',
  'backup-plan',
  'recovery-contact',
] as const

function checklistStorageKey(location: string, latitude: number, longitude: number) {
  const area = location
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70) || 'selected-area'

  return `${STORAGE_KEY_PREFIX}:${area}:${latitude.toFixed(4)}:${longitude.toFixed(4)}`
}

export interface CommunityChecklistSnapshot {
  hasRecord: boolean
  completedCount: number
  totalCount: number
}

function readCompletedChecklist(storageKey: string): string[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const saved = localStorage.getItem(storageKey)
    const parsed: unknown = saved ? JSON.parse(saved) : []

    if (Array.isArray(parsed)) {
      return parsed.filter(
        (value): value is string =>
          typeof value === 'string' &&
          checklistIds.some(id => id === value),
      )
    }
  } catch {
    // Continue with an empty checklist if local storage is unavailable.
  }

  return []
}

/** Read only completion counts. No document contents or personal details are exposed. */
export function readCommunityChecklistSnapshot(
  location: string,
  latitude: number,
  longitude: number,
): CommunityChecklistSnapshot {
  const storageKey = checklistStorageKey(location, latitude, longitude)

  let hasRecord = false
  try {
    hasRecord =
      typeof localStorage !== 'undefined' &&
      localStorage.getItem(storageKey) !== null
  } catch {
    // Storage unavailable means no report can be confirmed.
  }

  const completed = readCompletedChecklist(storageKey)

  return {
    hasRecord,
    completedCount: completed.length,
    totalCount: checklistIds.length,
  }
}

export function CommunityResiliencePanel({
  location,
  latitude,
  longitude,
  radiusKm,
  language,
  onClose,
}: {
  location: string
  latitude: number
  longitude: number
  radiusKm: number
  language: Language
  onClose: () => void
}) {
  const t: Copy = { ...english, ...localized[language] }
  const storageKey = checklistStorageKey(location, latitude, longitude)

  const [completed, setCompleted] = useState<string[]>(() =>
    readCompletedChecklist(storageKey),
  )
  const [hasInteracted, setHasInteracted] = useState(false)

  useEffect(() => {
    if (!hasInteracted) return

    try {
      localStorage.setItem(storageKey, JSON.stringify(completed))
    } catch {
      // The panel remains usable if local storage is unavailable.
    }
  }, [completed, storageKey, hasInteracted])

  const toggleItem = (id: string) => {
    setHasInteracted(true)
    setCompleted(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id],
    )
  }

  const preparednessItems = [
    { id: 'emergency-plan', label: t.emergencyPlan },
    { id: 'emergency-contacts', label: t.emergencyContacts },
    { id: 'evacuation-route', label: t.evacuationRoute },
    { id: 'emergency-kit', label: t.emergencyKit },
    { id: 'household-needs', label: t.householdNeeds },
  ]

  const documentItems = [
    { id: 'document-inventory', label: t.documentInventory },
    { id: 'originals-safe', label: t.originalsSafe },
    { id: 'copies-ready', label: t.copiesReady },
    { id: 'backup-plan', label: t.backupPlan },
    { id: 'recovery-contact', label: t.recoveryContact },
  ]

  const progress = Math.round((completed.length / checklistIds.length) * 100)

  const renderChecklist = (items: typeof preparednessItems) => (
    <div className="community-checklist">
      {items.map(item => (
        <label className="community-checklist-item" key={item.id}>
          <input
            type="checkbox"
            checked={completed.includes(item.id)}
            onChange={() => toggleItem(item.id)}
          />
          <span>{item.label}</span>
          {completed.includes(item.id) && (
            <CheckCircle2 className="community-check-icon" aria-hidden="true" />
          )}
        </label>
      ))}
    </div>
  )

  return (
    <aside className="weather-panel community-resilience-panel" aria-live="polite">
      <header className="weather-panel-header">
        <div>
          <span className="section-kicker">{t.title}</span>
          <h2>{t.subtitle}</h2>
        </div>
        <div className="weather-panel-actions">
          <button
            type="button"
            className="icon-button"
            aria-label={t.close}
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="weather-panel-content">
        <div className="weather-summary community-summary">
          <div>
            <span>{t.currentArea}</span>
            <strong>{location}</strong>
            <small>{t.areaContext}</small>
          </div>
          <div>
            <span>{t.progress}</span>
            <strong>{progress}%</strong>
            <small>{completed.length}/{checklistIds.length} {t.completed}</small>
          </div>
        </div>

        <div
          className="community-progress-track"
          role="progressbar"
          aria-label={t.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>

        <section className="weather-section">
          <h3><ClipboardCheck className="community-section-icon" /> {t.readinessTitle}</h3>
          {renderChecklist(preparednessItems)}
        </section>

        <section className="weather-section">
          <h3><FileText className="community-section-icon" /> {t.documentsTitle}</h3>
          {renderChecklist(documentItems)}
          <div className="community-privacy-note">
            <LockKeyhole className="community-note-icon" />
            <div>
              <strong>{t.privacyTitle}</strong>
              <p>{t.privacyNote}</p>
            </div>
          </div>
        </section>

        <section className="weather-section">
          <h3><ShieldCheck className="community-section-icon" /> {t.hazardTitle}</h3>
          <div className="community-guidance-card">
            <CloudRain className="community-guidance-icon" />
            <div>
              <strong>{t.floodTitle}</strong>
              <p>{t.floodText}</p>
            </div>
          </div>
          <div className="community-guidance-card">
            <CloudRain className="community-guidance-icon" />
            <div>
              <strong>{t.rainTitle}</strong>
              <p>{t.rainText}</p>
            </div>
          </div>
          <div className="community-guidance-card">
            <ThermometerSun className="community-guidance-icon" />
            <div>
              <strong>{t.heatTitle}</strong>
              <p>{t.heatText}</p>
            </div>
          </div>
          <div className="community-guidance-card community-emergency-note">
            <AlertTriangle className="community-guidance-icon" />
            <div>
              <strong>{t.emergencyTitle}</strong>
              <p>{t.emergencyText}</p>
            </div>
          </div>
        </section>

        <p className="community-disclaimer">{t.disclaimer}</p>
      </div>
    </aside>
  )
}
