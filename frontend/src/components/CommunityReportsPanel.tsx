import { useEffect, useState } from 'react'
import {
  ClipboardList,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  Video,
  X,
} from 'lucide-react'
import type { Language } from '../i18n'
import {
  fetchVerifiedCommunityReports,
  submitCommunityReport,
  type ReportCategory,
  type VerifiedCommunityReport,
  type LocationVisibility,
} from '../services/reportsService'

const copy = {
  en: {
    title: 'Community Reports',
    intro: 'Share an environmental issue at this location.',
    category: 'Issue category',
    description: 'Describe what you observed',
    location: 'Location name (optional)',
    submit: 'Submit report',
    submitted: 'Your report was received.',
    pending: 'Status: Submitted · Awaiting review',
    reference: 'Reference ID',
    verified: 'Verified community reports',
    empty: 'No verified community reports are available for display.',
    note: 'New reports are not shown in the public verified-report list until reviewed.',
    categories: ['Flooding', 'Blocked drainage', 'Erosion', 'Pollution', 'Damaged infrastructure', 'Other'],
    close: 'Close',
    loading: 'Submitting…',
    error: 'Unable to submit report.',
  },
  ha: {
    title: 'Rahotannin Al’umma',
    intro: 'Bayyana matsalar muhalli a wannan wuri.',
    category: 'Nau’in matsala',
    description: 'Bayyana abin da kuka gani',
    location: 'Sunan wuri (na zaɓi)',
    submit: 'Aika rahoto',
    submitted: 'An karɓi rahotonku.',
    pending: 'Matsayi: An aika · Ana jiran dubawa',
    reference: 'Lambar rahoto',
    verified: 'Rahotannin da aka tabbatar',
    empty: 'Babu rahoton da aka tabbatar a yanzu.',
    note: "Ba a nuna sabbin rahotanni ga jama'a sai an duba su.",
    categories: ['Ambaliya', 'Magudanar ruwa ta toshe', 'Zaizayar ƙasa', 'Gurbatar muhalli', 'Lalacewar ababen more rayuwa', 'Sauran'],
    close: 'Rufe',
    loading: 'Ana aikawa…',
    error: 'Ba a iya aika rahoton ba.',
  },
  ig: {
    title: 'Akụkọ Obodo',
    intro: 'Kọọ nsogbu gburugburu ebe obibi n’ebe a.',
    category: 'Ụdị nsogbu',
    description: 'Kọwaa ihe ị hụrụ',
    location: 'Aha ebe ahụ (nhọrọ)',
    submit: 'Zipu akụkọ',
    submitted: 'Anatala akụkọ gị.',
    pending: 'Ọnọdụ: Ezigara · Na-eche nyocha',
    reference: 'Nọmba ntụaka',
    verified: 'Akụkọ obodo akwadoro',
    empty: 'Enweghị akụkọ akwadoro ugbu a.',
    note: 'A naghị egosi akụkọ ọhụrụ n’ndepụta ọha ruo mgbe e nyochara ha.',
    categories: ['Idei mmiri', 'Ọwa mmiri mechiri', 'Mbize ala', 'Mmetọ', 'Akụrụngwa mebiri emebi', 'Ndị ọzọ'],
    close: 'Mechie',
    loading: 'Na-eziga…',
    error: 'Enweghị ike izipu akụkọ.',
  },
  yo: {
    title: 'Ìròyìn Àwùjọ',
    intro: 'Ròyìn ìṣòro àyíká ní agbègbè yìí.',
    category: 'Irú ìṣòro',
    description: 'Ṣàlàyé ohun tí o rí',
    location: 'Orúkọ ibi (àṣàyàn)',
    submit: 'Fi ìròyìn ránṣẹ́',
    submitted: 'A ti gba ìròyìn rẹ.',
    pending: 'Ipò: Ti fi ránṣẹ́ · Ó ń dúró de àyẹ̀wò',
    reference: 'Nọ́mbà ìtọ́kasí',
    verified: 'Àwọn ìròyìn àwùjọ tí a ti fìdí múlẹ̀',
    empty: 'Kò sí ìròyìn tí a fìdí rẹ̀ múlẹ̀ lọ́wọ́lọ́wọ́.',
    note: 'A kì í fi àwọn ìròyìn tuntun hàn títí tí a ó fi ṣàyẹ̀wò wọn.',
    categories: ['Ìkún omi', 'Ọ̀nà omi tó dí', 'Ìbàjẹ́ ilẹ̀', 'Ìbàjẹ́ àyíká', 'Ohun èlò tó bàjẹ́', 'Òmíràn'],
    close: 'Pa',
    loading: 'Ó ń lọ…',
    error: 'A kò lè fi ìròyìn ránṣẹ́.',
  },
  pcm: {
    title: 'Community Reports',
    intro: 'Report environmental problem for this location.',
    category: 'Problem type',
    description: 'Describe wetin you see',
    location: 'Location name (optional)',
    submit: 'Send report',
    submitted: 'We don receive your report.',
    pending: 'Status: Submitted · E dey wait for review',
    reference: 'Report reference',
    verified: 'Verified community reports',
    empty: 'No verified community report dey available now.',
    note: 'New reports no go show for public list until person review am.',
    categories: ['Flooding', 'Blocked drainage', 'Erosion', 'Pollution', 'Damaged infrastructure', 'Other'],
    close: 'Close',
    loading: 'E dey submit…',
    error: 'Report no fit submit.',
  },
} satisfies Record<Language, Record<string, string | string[]>>

const categoryValues: ReportCategory[] = [
  'flooding',
  'blocked_drainage',
  'erosion',
  'pollution',
  'damaged_infrastructure',
  'other',
]

const MAX_IMAGES = 3
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const MAX_VIDEO_SIZE = 25 * 1024 * 1024

export function CommunityReportsPanel({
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
  const t = copy[language] ?? copy.en
  const categories = t.categories as string[]

  const [category, setCategory] = useState<ReportCategory>('flooding')
  const [description, setDescription] = useState('')
  const [place, setPlace] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<{ id: string; date: string }>()
  const [verified, setVerified] = useState<VerifiedCommunityReport[]>([])
  const [verifiedNotice, setVerifiedNotice] = useState('')

  const [deviceLocation, setDeviceLocation] = useState<{
    latitude: number
    longitude: number
  } | null>(null)
  const [locationBusy, setLocationBusy] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [locationVisibility, setLocationVisibility] =
    useState<LocationVisibility>('private')
  const [publicLocation, setPublicLocation] = useState('')
  const [shareMedia, setShareMedia] = useState(false)

  const [images, setImages] = useState<File[]>([])
  const [video, setVideo] = useState<File | null>(null)
  const [previews, setPreviews] = useState<string[]>([])
  const [videoPreview, setVideoPreview] = useState('')

  useEffect(() => {
    const urls = images.map(file => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [images])

  useEffect(() => {
    if (!video) {
      setVideoPreview('')
      return
    }

    const url = URL.createObjectURL(video)
    setVideoPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [video])

  useEffect(() => {
    let alive = true

    fetchVerifiedCommunityReports(latitude, longitude, radiusKm)
      .then(result => {
        if (!alive) return
        setVerified(result.reports)
        setVerifiedNotice(result.notice)
      })
      .catch(() => {
        if (alive) {
          setVerifiedNotice('Verified community reports are temporarily unavailable.')
        }
      })

    return () => { alive = false }
  }, [latitude, longitude, radiusKm])

  function requestDeviceLocation() {
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError('Location services are not available in this browser.')
      return
    }

    setLocationBusy(true)

    navigator.geolocation.getCurrentPosition(
      position => {
        setDeviceLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        setLocationBusy(false)
      },
      cause => {
        setLocationError(
          cause.code === cause.PERMISSION_DENIED
            ? 'Location permission was denied. You can still submit without GPS.'
            : 'Unable to determine your location. Try again or continue without it.',
        )
        setLocationBusy(false)
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  }

  function handleImages(files: FileList | null) {
    if (!files) return
    setError('')

    const selected = Array.from(files)

    if (images.length + selected.length > MAX_IMAGES) {
      setError(`You can attach up to ${MAX_IMAGES} photos.`)
      return
    }

    if (selected.some(file => file.size > MAX_IMAGE_SIZE)) {
      setError('Each photo must be 5 MB or smaller.')
      return
    }

    if (selected.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('Photos must be JPEG, PNG or WebP.')
      return
    }

    setImages(current => [...current, ...selected])
  }

  function handleVideo(file: File | undefined) {
    setError('')
    if (!file) {
      setVideo(null)
      return
    }

    if (file.size > MAX_VIDEO_SIZE) {
      setError('The video must be 25 MB or smaller.')
      return
    }

    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      setError('Video must be MP4 or WebM.')
      return
    }

    setVideo(file)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const result = await submitCommunityReport({
        category,
        description: description.trim(),
        location: place.trim(),
        latitude: deviceLocation?.latitude ?? null,
        longitude: deviceLocation?.longitude ?? null,
        locationVisibility: deviceLocation ? locationVisibility : 'private',
        publicLocation: publicLocation.trim(),
        shareMedia,
        images,
        video,
      })

      setReceipt({ id: result.report_id, date: result.created_at })
      setDescription('')
      setImages([])
      setVideo(null)
      setDeviceLocation(null)
      setLocationVisibility('private')
      setPublicLocation('')
      setShareMedia(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(t.error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="community-reports-panel" aria-label={String(t.title)}>
      <header className="field-intelligence-header">
        <div>
          <span className="field-intelligence-eyebrow">GEOMINDAI · COMMUNITY INPUT</span>
          <h2><ClipboardList size={17} /> {t.title}</h2>
          <p>{location}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={String(t.close)}>
          <X size={17} />
        </button>
      </header>

      <div className="field-intelligence-content">
        <p>{t.intro}</p>

        {receipt ? (
          <section className="report-receipt">
            <strong>{t.submitted}</strong>
            <p>{t.pending}</p>
            <small>{t.reference}</small>
            <code>{receipt.id}</code>
            <small>{new Date(receipt.date).toLocaleString()}</small>
            <button type="button" onClick={() => setReceipt(undefined)}>
              Submit another report
            </button>
          </section>
        ) : (
          <form className="community-report-form" onSubmit={handleSubmit}>
            <label>
              {t.category}
              <select
                value={category}
                onChange={event => setCategory(event.target.value as ReportCategory)}
              >
                {categoryValues.map((value, index) => (
                  <option key={value} value={value}>{categories[index]}</option>
                ))}
              </select>
            </label>

            <label>
              {t.location}
              <input
                value={place}
                onChange={event => setPlace(event.target.value)}
                maxLength={200}
                placeholder="e.g. Angwan Rukuba, Jos"
              />
            </label>

            <section className="report-location-card">
              <div className="report-section-heading">
                <MapPin size={16} />
                <strong>Device location</strong>
                <span>Optional</span>
              </div>

              <p>
                Your GPS location is not collected unless you request it.
                Exact coordinates remain private by default.
              </p>

              {deviceLocation ? (
                <>
                  <p className="report-coordinate">
                    <MapPin size={13} />
                    {deviceLocation.latitude.toFixed(5)}, {deviceLocation.longitude.toFixed(5)}
                  </p>
                  <button
                    type="button"
                    className="report-secondary-button"
                    onClick={() => {
                      setDeviceLocation(null)
                      setLocationVisibility('private')
                    }}
                  >
                    Turn location off
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="report-secondary-button"
                  onClick={requestDeviceLocation}
                  disabled={locationBusy}
                >
                  {locationBusy
                    ? <><Loader2 size={14} className="animate-spin" /> Getting location…</>
                    : <><LocateFixed size={14} /> Use my current location</>}
                </button>
              )}

              {locationError && <p className="report-error">{locationError}</p>}

              {deviceLocation && (
                <label>
                  Public location sharing
                  <select
                    value={locationVisibility}
                    onChange={event => setLocationVisibility(event.target.value as LocationVisibility)}
                  >
                    <option value="private">Private — only authorised reviewers</option>
                    <option value="approximate">Approximate — share a community or area name</option>
                    <option value="exact">Exact — share my GPS coordinates publicly</option>
                  </select>
                </label>
              )}

              {deviceLocation && locationVisibility === 'approximate' && (
                <label>
                  Public area or community name
                  <input
                    value={publicLocation}
                    onChange={event => setPublicLocation(event.target.value)}
                    minLength={2}
                    maxLength={200}
                    placeholder="e.g. Rayfield, Jos"
                    required
                  />
                </label>
              )}

              {deviceLocation && locationVisibility === 'exact' && (
                <p className="report-privacy-warning">
                  Your exact GPS coordinates will be visible with the report after moderator verification.
                </p>
              )}
            </section>

            <label>
              {t.description}
              <textarea
                value={description}
                onChange={event => setDescription(event.target.value)}
                required
                minLength={10}
                maxLength={1200}
                rows={4}
              />
            </label>

            <section className="report-evidence-card">
              <div className="report-section-heading">
                <ImagePlus size={16} />
                <strong>Photo and video evidence</strong>
                <span>Optional</span>
              </div>

              <p>
                Add up to three photos (5 MB each) and one video (25 MB).
                Uploaded evidence remains private until review.
              </p>

              <label className="report-upload-control">
                <ImagePlus size={15} />
                Add photos
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={event => handleImages(event.target.files)}
                />
              </label>

              {previews.length > 0 && (
                <div className="report-preview-grid">
                  {previews.map((preview, index) => (
                    <div className="report-preview-item" key={`${preview}-${index}`}>
                      <img src={preview} alt={`Selected evidence ${index + 1}`} />
                      <button
                        type="button"
                        aria-label={`Remove photo ${index + 1}`}
                        onClick={() => setImages(current => current.filter((_, i) => i !== index))}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="report-upload-control">
                <Video size={15} />
                Add video
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={event => handleVideo(event.target.files?.[0])}
                />
              </label>

              {video && (
                <div className="report-video-preview">
                  <video src={videoPreview} controls preload="metadata" />
                  <button type="button" onClick={() => setVideo(null)}>
                    Remove video
                  </button>
                </div>
              )}

              <label className="report-consent-control">
                <input
                  type="checkbox"
                  checked={shareMedia}
                  onChange={event => setShareMedia(event.target.checked)}
                />
                <span>
                  I consent to these attachments being displayed publicly after the report is verified.
                </span>
              </label>
            </section>

            <p className="report-coordinate">
              <MapPin size={13} />
              Device location is optional. The map's selected centre is not automatically submitted as your location.
            </p>

            {error && <p className="report-error" role="alert">{error}</p>}

            <button
              type="submit"
              disabled={
                busy ||
                description.trim().length < 10 ||
                (deviceLocation !== null &&
                  locationVisibility === 'approximate' &&
                  publicLocation.trim().length < 2)
              }
            >
              {busy
                ? <><Loader2 size={14} className="animate-spin" /> {t.loading}</>
                : t.submit}
            </button>
          </form>
        )}

        <p className="field-intelligence-note">{t.note}</p>

        <section className="field-intelligence-section">
          <h3>{t.verified} ({verified.length})</h3>
          {verified.length ? verified.map(report => (
            <article className="verified-community-report" key={report.id}>
              <strong>{categories[categoryValues.indexOf(report.category)] ?? report.category}</strong>
              <p>{report.description}</p>
              <small>{report.location} · {new Date(report.created_at).toLocaleDateString()}</small>
              <small>Community-reported · Moderator reviewed · Not independently verified</small>
              {report.media?.map(item => (
                item.media_type === 'image'
                  ? <a key={item.id} href={item.url} target="_blank" rel="noreferrer">View submitted photo</a>
                  : <a key={item.id} href={item.url} target="_blank" rel="noreferrer">View submitted video</a>
              ))}
            </article>
          )) : <p className="field-intelligence-note">{t.empty}</p>}
          {verifiedNotice && <small className="field-intelligence-source">{verifiedNotice}</small>}
        </section>
      </div>
    </aside>
  )
}
