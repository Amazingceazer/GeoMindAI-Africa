type GeoModuleIconKind =
  | 'flood'
  | 'healthcare'
  | 'weather'
  | 'pollution'
  | 'farmer'
  | 'resilience'
  | 'reports'
  | 'home'
  | 'map'
  | 'chat'
  | 'community'
  | 'profile'

export function GeoModuleIcon({ kind }: { kind: GeoModuleIconKind }) {
  return (
    <svg
      className={`geomind-cartographic-icon geomind-cartographic-icon--${kind}`}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {kind === 'flood' && (
        <>
          <path d="M3 8.5c4-3.5 7.5-3.5 11.5 0s7.5 3.5 14 0" />
          <path d="M3 14.5c4-3.5 7.5-3.5 11.5 0s7.5 3.5 14 0" />
          <path d="M3 20.5c4-3.5 7.5-3.5 11.5 0s7.5 3.5 14 0" />
          <path d="M8 26h16" />
          <path d="M16 3v3m-2-1 2-2 2 2" />
        </>
      )}
      {kind === 'healthcare' && (
        <>
          <path d="M16 28s-10-8.2-10-15a10 10 0 0 1 20 0c0 6.8-10 15-10 15Z" />
          <path d="M16 8v10m-5-5h10" />
          <circle cx="16" cy="13" r="7" opacity=".3" />
        </>
      )}
      {kind === 'weather' && (
        <>
          <circle cx="20.5" cy="10" r="4" />
          <path d="M20.5 2v2m0 12v2m-8-8h2m12 0h2m-2.4-5.6-1.4 1.4m-8.4 8.4-1.4 1.4" />
          <path d="M7 23.5a5 5 0 0 1 .7-10 7.5 7.5 0 0 1 14.2 2.2 4 4 0 0 1-.4 7.8H7Z" />
          <path d="M10 27h12" />
        </>
      )}
      {kind === 'pollution' && (
        <>
          <path d="M3 10c5 0 5-4 10-4 3 0 4 2 7 2h8" />
          <path d="M3 16h12c4 0 4-4 8-4h4" />
          <path d="M3 22h7c4 0 5 4 9 4h8" />
          <circle cx="23" cy="4" r="1" />
          <circle cx="12" cy="27" r="1" />
        </>
      )}
      {kind === 'farmer' && (
        <>
          <path d="M4 27 16 5l12 22" opacity=".35" />
          <path d="M7 27c2-6 5-10 9-14m9 14c-2-6-5-10-9-14" />
          <path d="M16 27V13" />
          <path d="M16 19c-5 0-7-3-7-7 5 0 7 3 7 7Zm0-3c0-5 3-8 8-8 0 5-3 8-8 8Z" />
          <path d="M4 27h24" />
        </>
      )}
      {kind === 'resilience' && (
        <>
          <path d="m16 3 11 5v8c0 6-4.5 10-11 13C9.5 26 5 22 5 16V8l11-5Z" />
          <circle cx="16" cy="12" r="2.5" />
          <circle cx="10" cy="19" r="2" />
          <circle cx="22" cy="19" r="2" />
          <path d="m14.5 14-3 3m6-3 3 3m-8.5 2h8" />
        </>
      )}
      {kind === 'reports' && (
        <>
          <path d="M8 3h11l6 6v20H8V3Z" />
          <path d="M19 3v7h6M12 15h9m-9 4h9" />
          <path d="m12 24 2 2 4-4" />
        </>
      )}
      {kind === 'home' && (
        <>
          <path d="m4 14 12-10 12 10" />
          <path d="M7 13v15h18V13M13 28v-9h6v9" />
          <path d="M3 18c3-2 5-2 8 0" opacity=".45" />
        </>
      )}
      {kind === 'map' && (
        <>
          <path d="m3 7 8-4 10 4 8-4v22l-8 4-10-4-8 4V7Z" />
          <path d="M11 3v22m10-18v22" />
          <path d="M5.5 13c2-2 3.5-2 5.5 0m2 4c2-2 4-2 6 0m3-7c2-2 3.5-2 5.5 0" opacity=".6" />
        </>
      )}
      {kind === 'chat' && (
        <>
          <path d="M5 5h22v17H15l-7 6v-6H5V5Z" />
          <path d="M10 11c3-2 5-2 8 0s4 2 6 0m-14 5h12" />
        </>
      )}
      {kind === 'community' && (
        <>
          <circle cx="16" cy="8" r="3" />
          <circle cx="7" cy="22" r="3" />
          <circle cx="25" cy="22" r="3" />
          <path d="m14.5 10.5-5.5 9m9-9 5.5 9M10 22h12" />
          <path d="M3 29c0-3 2-5 4-5m22 5c0-3-2-5-4-5" opacity=".45" />
        </>
      )}
      {kind === 'profile' && (
        <>
          <circle cx="16" cy="10" r="5" />
          <path d="M5 28c0-6 4-10 11-10s11 4 11 10" />
          <path d="M3 5h4m-2-2v4m20 17h4" opacity=".5" />
        </>
      )}
    </svg>
  )
}
