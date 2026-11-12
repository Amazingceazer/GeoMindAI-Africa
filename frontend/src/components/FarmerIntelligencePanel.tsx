import { Sprout, RefreshCw, X, MapPin, CloudSun } from 'lucide-react'
import type { FloodSite } from '../types'
import type { Language } from '../i18n'
import type { WeatherAnalysis } from '../services/weatherService'

const words = {
  en: {
    title: 'Farmer Intelligence',
    intro: 'Field planning from available weather and mapped market data.',
    refresh: 'Refresh weather',
    weather: 'Weather conditions',
    risk: 'Primary weather risk',
    rainfall: 'Current precipitation',
    humidity: 'Humidity',
    temperature: 'Temperature',
    forecast: 'Forecast outlook',
    markets: 'Mapped nearby markets',
    noWeather: 'Run Weather Vulnerability analysis to load weather information for this location.',
    noMarkets: 'No mapped OpenStreetMap market locations are currently available in the loaded map results.',
    advice: 'Practical field considerations',
    adviceText: 'Check local forecasts before planting, spraying, applying fertilizer or harvesting. Avoid field operations during hazardous weather.',
    limitations: 'Important data limitations',
    limitationsText: 'This panel does not establish soil quality, pH, nutrient levels, crop suitability, expected yield, crop prices or buyer demand. Those require local soil tests, crop calendars, validated agronomic data and market research.',
    source: 'Weather data is provider-retrieved. Market locations are OpenStreetMap records, not confirmed buyers.',
    close: 'Close panel',
  },
  ha: {
    title: 'Bayanan Manoma',
    intro: 'Shirin gona bisa bayanan yanayi da kasuwannin da aka taswira.',
    refresh: 'Sabunta yanayi',
    weather: 'Yanayin sararin sama',
    risk: 'Babban haɗarin yanayi',
    rainfall: 'Ruwan sama yanzu',
    humidity: 'Danshi',
    temperature: 'Zafin jiki',
    forecast: 'Hasashen yanayi',
    markets: 'Kasuwannin da aka taswira',
    noWeather: 'Yi nazarin Weather Vulnerability domin samun bayanan yanayi.',
    noMarkets: 'Ba a samu bayanan kasuwanni na OSM a sakamakon taswira ba.',
    advice: 'Shawarwarin aikin gona',
    adviceText: 'Duba hasashen yanayi kafin shuka, feshi, zuba taki ko girbi.',
    limitations: 'Iyakar bayanai',
    limitationsText: 'Wannan ba ya tabbatar da ingancin ƙasa, pH, sinadarai, dacewar amfanin gona ko yawan amfanin gona. Ana buƙatar gwajin ƙasa da bayanan noma na gida.',
    source: 'Bayanan yanayi daga mai bayar da bayanai ne. Kasuwanni bayanan OpenStreetMap ne, ba tabbatattun masu saye ba.',
    close: 'Rufe',
  },
  ig: {
    title: 'Ozi Ọrụ Ugbo',
    intro: 'Atụmatụ ubi dabere na ihu igwe na ahịa ndị e depụtara na maapụ.',
    refresh: 'Melite ihu igwe',
    weather: 'Ọnọdụ ihu igwe',
    risk: 'Isi ihe egwu ihu igwe',
    rainfall: 'Mmiri ozuzo ugbu a',
    humidity: 'Mmiri dị n ikuku',
    temperature: 'Okpomọkụ',
    forecast: 'Amụma ihu igwe',
    markets: 'Ahịa dị na maapụ',
    noWeather: 'Mee nyocha Weather Vulnerability iji nweta ozi ihu igwe.',
    noMarkets: 'Enweghị ahịa OSM dị na nsonaazụ maapụ ugbu a.',
    advice: 'Ntụle maka ọrụ ugbo',
    adviceText: 'Lelee amụma ihu igwe tupu ịkụ mkpụrụ, ịgba ọgwụ, itinye fatịlaịza ma ọ bụ iwe ihe ubi.',
    limitations: 'Oke ozi dị',
    limitationsText: 'Nke a anaghị egosi ogo ala, pH, nri ala, ụdị ihe ubi kwesịrị ekwesị ma ọ bụ mkpụrụ a ga-enweta. A chọrọ nyocha ala na ozi ọrụ ugbo mpaghara.',
    source: "Ozi ihu igwe sitere n'aka onye na-enye data. Ahịa bụ ndekọ OpenStreetMap, ọ bụghị ndị na-azụ ahịa akwadoro.",
    close: 'Mechie',
  },
  yo: {
    title: 'Ọgbọ́n fún Àgbẹ̀',
    intro: 'Ètò oko láti inú àsọtẹ́lẹ̀ ojú-ọjọ́ àti àwọn ọjà lórí maapu.',
    refresh: 'Ṣe àtúnṣe ojú-ọjọ́',
    weather: 'Ipò ojú-ọjọ́',
    risk: 'Ewu ojú-ọjọ́ pàtàkì',
    rainfall: 'Òjò lọ́wọ́lọ́wọ́',
    humidity: 'Ọrinrin',
    temperature: 'Ìwọ̀n ooru',
    forecast: 'Àsọtẹ́lẹ̀',
    markets: 'Àwọn ọjà lórí maapu',
    noWeather: 'Ṣe àyẹ̀wò Weather Vulnerability láti gba ìwífún ojú-ọjọ́.',
    noMarkets: 'Kò sí ọjà OSM tí a rí nínú àbájáde maapu lọ́wọ́lọ́wọ́.',
    advice: 'Àwọn ìmọ̀ràn fún oko',
    adviceText: 'Ṣàyẹ̀wò àsọtẹ́lẹ̀ ojú-ọjọ́ kí o tó gbin, fọ́n oogun, lo ajílẹ̀ tàbí kórè.',
    limitations: 'Ààlà ìwífún',
    limitationsText: 'Èyí kò jẹ́rìí sí dídára ilẹ̀, pH, oúnjẹ inú ilẹ̀, irúgbìn tó yẹ tàbí iye ìkórè. A nílò àyẹ̀wò ilẹ̀ àti ìwádìí iṣẹ́ àgbẹ̀ agbègbè.',
    source: 'Ìwífún ojú-ọjọ́ jẹ́ ti olùpèsè. Àwọn ọjà jẹ́ àkọsílẹ̀ OpenStreetMap, kì í ṣe àwọn oníbàárà tí a fìdí rẹ̀ múlẹ̀.',
    close: 'Pa',
  },
  pcm: {
    title: 'Farmer Intelligence',
    intro: 'Farm planning from available weather and mapped market information.',
    refresh: 'Refresh weather',
    weather: 'Weather condition',
    risk: 'Main weather risk',
    rainfall: 'Rainfall now',
    humidity: 'Humidity',
    temperature: 'Temperature',
    forecast: 'Weather forecast',
    markets: 'Markets wey map show',
    noWeather: 'Run Weather Vulnerability analysis to load weather information.',
    noMarkets: 'No OSM market location dey inside the map results wey load now.',
    advice: 'Practical farm advice',
    adviceText: 'Check weather forecast before planting, spraying, applying fertilizer or harvesting.',
    limitations: 'Important data limits',
    limitationsText: 'This panel no confirm soil quality, pH, soil nutrients, crop suitability or expected harvest. Soil test and local farming information still dey needed.',
    source: 'Weather data come from provider. Market locations na OpenStreetMap records, no be confirmed buyers.',
    close: 'Close',
  },
} satisfies Record<Language, Record<string, string>>

export function FarmerIntelligencePanel({
  location,
  weather,
  weatherLoading,
  markets,
  onRefresh,
  onClose,
  language,
}: {
  location: string
  weather?: WeatherAnalysis
  weatherLoading: boolean
  markets: FloodSite[]
  onRefresh: () => void
  onClose: () => void
  language: Language
}) {
  const t = words[language] ?? words.en
  const marketSites = markets.filter(
    site => site.source === 'OSM' && site.type.toLowerCase().includes('market'),
  )

  const current = weather?.weather.current
  const primary = weather?.weather.primary

  return (
    <aside className="field-intelligence-panel" aria-label={t.title}>
      <header className="field-intelligence-header">
        <div>
          <span className="field-intelligence-eyebrow">GEOMINDAI · AGRICULTURE</span>
          <h2><Sprout size={17} /> {t.title}</h2>
          <p>{location}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t.close}><X size={17} /></button>
      </header>

      <div className="field-intelligence-content">
        <p>{t.intro}</p>

        <section className="field-intelligence-section">
          <div className="field-intelligence-section-title">
            <h3><CloudSun size={15} /> {t.weather}</h3>
            <button type="button" onClick={onRefresh} disabled={weatherLoading}>
              <RefreshCw size={13} className={weatherLoading ? 'animate-spin' : ''} />
              {t.refresh}
            </button>
          </div>

          {current && primary ? (
            <>
              <div className="field-intelligence-metrics">
                <div><small>{t.temperature}</small><strong>{current.temperature_c}°C</strong></div>
                <div><small>{t.rainfall}</small><strong>{current.precipitation_mm} mm</strong></div>
                <div><small>{t.humidity}</small><strong>{current.humidity_percent ?? '—'}%</strong></div>
                <div><small>{t.risk}</small><strong className="capitalize">{primary.risk_level.replace('_', ' ')}</strong></div>
              </div>
              <h4>{t.forecast}</h4>
              {weather?.weather.forecast.slice(0, 3).map(day => (
                <div className="field-intelligence-forecast" key={day.date}>
                  <strong>{day.date}</strong>
                  <span>{day.temperature_min_c}–{day.temperature_max_c}°C</span>
                  <span>{day.precipitation_mm} mm rain</span>
                  <span>{day.risk_level}</span>
                </div>
              ))}
            </>
          ) : (
            <p className="field-intelligence-note">{t.noWeather}</p>
          )}
        </section>

        <section className="field-intelligence-section">
          <h3><MapPin size={15} /> {t.markets} ({marketSites.length})</h3>
          {marketSites.length ? (
            <ul className="field-intelligence-markets">
              {marketSites.slice(0, 12).map(site => (
                <li key={site.id}>
                  <span>{site.name}</span>
                  <small>{site.distance.toFixed(1)} km · OSM</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="field-intelligence-note">{t.noMarkets}</p>
          )}
        </section>

        <section className="field-intelligence-section">
          <h3>{t.advice}</h3>
          <p>{t.adviceText}</p>
        </section>

        <section className="field-intelligence-warning">
          <h3>{t.limitations}</h3>
          <p>{t.limitationsText}</p>
        </section>

        <p className="field-intelligence-source">{t.source}</p>
      </div>
    </aside>
  )
}
