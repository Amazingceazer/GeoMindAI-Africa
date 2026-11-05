import { CircleAlert, Loader2, RefreshCw, X } from 'lucide-react'
import type { Language, TranslationKey } from '../i18n'
import { translate } from '../i18n'
import type {
  PollutionAnalysis,
  PollutionCategory,
} from '../services/pollutionService'

const categoryKeys: Record<PollutionCategory, TranslationKey> = {
  air: 'pollutionAir',
  noise: 'pollutionNoise',
  land: 'pollutionLand',
  sea: 'pollutionSea',
}

export function PollutionPanel({
  analysis,
  category,
  loading,
  error,
  onRefresh,
  onClose,
  language,
}: {
  analysis?: PollutionAnalysis
  category: PollutionCategory
  loading: boolean
  error: string
  onRefresh: () => void
  onClose: () => void
  language: Language
}) {
  const t = (key: TranslationKey) => translate(key, language)

  const primaryMetric =
    analysis?.metrics.find(metric =>
      /pm.?2.?5/i.test(`${metric.key} ${metric.label}`)
    ) ?? analysis?.metrics[0]

  return (
    <aside className="weather-panel pollution-panel" aria-live="polite">
      <header className="weather-panel-header">
        <div>
          <span className="section-kicker">{t('pollutionIntelligence')}</span>
          <h2>{t(categoryKeys[category])}</h2>
        </div>

        <div className="weather-panel-actions">
          <button
            type="button"
            className="icon-button"
            aria-label={t('refreshAnalysis')}
            onClick={onRefresh}
            disabled={loading}
          >
            {loading
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <RefreshCw className="h-4 w-4" />}
          </button>

          <button
            type="button"
            className="icon-button"
            aria-label={t('closePanel')}
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <p className="weather-coordinate-hint">
        {t('pollutionCoordinateNote')}
      </p>

      {loading && (
        <div className="weather-loading">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('pollutionLoading')}
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          <CircleAlert className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      {!analysis && !loading && !error && (
        <p className="weather-coordinate-hint">
          {t('pollutionRunPrompt')}
        </p>
      )}

      {analysis && (
        <div className="weather-panel-content">
          {analysis.status === 'available' && (
            <section className="module-hero-card pollution-hero-card">
              <div className="module-hero-topline">
                <span className="module-eyebrow">
                  {primaryMetric?.label ?? t('pollutionMeasurements')}
                </span>
                <span className="module-status-pill">
                  {t('pollutionAvailable')}
                </span>
              </div>

              {primaryMetric ? (
                <div className="pollution-hero-reading">
                  <strong>
                    {primaryMetric.value.toLocaleString(language, {
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                  <span>{primaryMetric.unit}</span>
                </div>
              ) : (
                <p>{t('pollutionNoMeasurements')}</p>
              )}

              <p className="module-hero-footnote">
                {analysis.provider}
                {analysis.model ? ` · ${analysis.model}` : ''}
                {analysis.approximate_resolution_km !== null
                  ? ` · ~${analysis.approximate_resolution_km} km`
                  : ''}
              </p>
            </section>
          )}

          <div className="weather-summary pollution-source-summary">
            <div>
              <span>{t('pollutionDataStatus')}</span>
              <strong>
                {analysis.status === 'available'
                  ? t('pollutionAvailable')
                  : t('pollutionUnavailable')}
              </strong>
              <small>
                {analysis.status === 'available'
                  ? t('pollutionEvidenceNotice')
                  : t('pollutionNoDataNotice')}
              </small>
            </div>

            <div>
              <span>{t('pollutionProvider')}</span>
              <strong>{analysis.provider}</strong>
            </div>

            {analysis.model && (
              <div>
                <span>{t('pollutionModel')}</span>
                <strong>{analysis.model}</strong>
              </div>
            )}
          </div>

          {analysis.status === 'available' && (
            <>
              <section className="pollution-section">
                <h3>{t('pollutionMeasurements')}</h3>

                {analysis.metrics.length > 0 ? (
                  <div className="pollution-metric-grid">
                    {analysis.metrics.map(metric => (
                      <div key={metric.key}>
                        <strong>
                          {metric.value.toLocaleString(language, {
                            maximumFractionDigits: 2,
                          })}
                        </strong>
                        <span>{metric.label}</span>
                        <small>{metric.unit}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>{t('pollutionNoMeasurements')}</p>
                )}
              </section>

              {analysis.provider_aqi.length > 0 && (
                <section className="pollution-section">
                  <h3>{t('pollutionAQI')}</h3>
                  <div className="pollution-metric-grid">
                    {analysis.provider_aqi.map(item => (
                      <div key={item.type}>
                        <strong>{item.value}</strong>
                        <span>{item.type}</span>
                      </div>
                    ))}
                  </div>
                  <p className="weather-coordinate-hint">
                    {t('pollutionAqiDisclaimer')}
                  </p>
                </section>
              )}
            </>
          )}

          <section className="pollution-section">
            <h3>{t('pollutionMethodology')}</h3>
            <p>{analysis.methodology}</p>
          </section>

          <section className="pollution-section">
            <h3>{t('pollutionMetadata')}</h3>
            <dl>
              <div>
                <dt>{t('pollutionObservationTime')}</dt>
                <dd>
                  {analysis.observation_time ?? t('pollutionNotProvided')}
                </dd>
              </div>
              <div>
                <dt>{t('pollutionRetrievedAt')}</dt>
                <dd>
                  {new Date(analysis.retrieved_at).toLocaleString(language)}
                </dd>
              </div>
              <div>
                <dt>{t('pollutionModelResolution')}</dt>
                <dd>
                  {analysis.approximate_resolution_km !== null
                    ? `~${analysis.approximate_resolution_km} km`
                    : t('pollutionNotProvided')}
                </dd>
              </div>
              <div>
                <dt>{t('pollutionAnalysisCoordinates')}</dt>
                <dd>
                  {analysis.analysis_area.latitude.toFixed(4)},{' '}
                  {analysis.analysis_area.longitude.toFixed(4)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="pollution-section">
            <h3>{t('pollutionLimitations')}</h3>
            <ul>
              {analysis.limitations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="pollution-section">
            <h3>{t('pollutionRecommendations')}</h3>
            <ul>
              {analysis.recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </aside>
  )
}
