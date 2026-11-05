export interface StateImage {
  src: string
  alt: string
  caption: string
  credit: string
  license: string
  sourceUrl: string
}

export interface GeographySource {
  name: string
  url: string
}

export interface StateGeographyEntry {
  elevation: string
  terrain: string
  climate: string
  vegetation: string
  tourism: string[]
  images: StateImage[]
  sources: GeographySource[]
}

export const stateGeography: Record<string, StateGeographyEntry> = {
  Abuja: {
    elevation:
      'Elevation varies across the FCT. Its landscape includes elevated terrain, hills and lower river valleys; a single city-wide elevation would be misleading.',
    terrain:
      'Undulating savannah terrain with prominent granite formations, hills and river valleys.',
    climate:
      'Tropical wet-and-dry climate, with a rainy season and a dry season. The dry season includes harmattan conditions.',
    vegetation:
      'Predominantly savannah grassland, with other vegetation types occurring across the territory.',
    tourism: [
      'Aso Rock',
      'Millennium Park',
      'Jabi Lake',
      'National Mosque',
      'National Christian Centre',
    ],
    images: [
      {
        src: '/images/states/abuja-aso-rock.webp',
        alt: 'Aso Rock, the prominent granite formation in Abuja',
        caption: 'Aso Rock, photographed from Millennium Park',
        credit: 'Akum20',
        license: 'CC BY-SA 4.0',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Aso_Rock_%2C_Abuja.jpg',
      },
      {
        src: '/images/states/abuja-jabi-lake.webp',
        alt: 'Trees and landscape beside Jabi Lake in Abuja',
        caption: 'A view of Jabi Lake',
        credit: 'Turizimpressions',
        license: 'CC BY-SA 4.0',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:A_view_of_Jabi_lake.jpg',
      },
    ],
    sources: [
      {
        name: 'Federal Capital Development Authority – Geography of Abuja',
        url: 'https://fcda.gov.ng/the-history-of-abuja/',
      },
      {
        name: 'Federal ACReSAL – FCT profile',
        url: 'https://acresal.gov.ng/states/fct/',
      },
      {
        name: 'FCTA – Municipal FAQ and tourist attractions',
        url: 'https://www.fcta.gov.ng/faq/',
      },
      {
        name: 'FCTA – Millennium Park',
        url: 'https://www.fcta.gov.ng/ova_por/millennium-park-abuja/',
      },
    ],
  },

  Abia: {
    elevation:
      'Elevation varies from low-lying southern plains to higher, undulating terrain. Project documentation describes local terrain ranging approximately from 20 to 200 metres above sea level.',
    terrain:
      'A mixture of lowland plains, rolling hills, valleys and river systems, including the Imo River drainage area.',
    climate:
      'Tropical equatorial climate with wet and dry seasons. Rainfall patterns vary across the state.',
    vegetation:
      'Tropical rainforest vegetation, transitioning from Niger Delta swamp forests in the south to Cross-Niger transition forests and pockets of savanna in other areas.',
    tourism: [
      'Azumini Blue River',
      'Arochukwu Waterfall',
      'Long Juju Cave',
      'National War Museum, Umuahia',
    ],
    images: [
      {
        src: '/images/states/abia-azumini-river.webp',
        alt: 'Azumini Blue River in Abia State',
        caption: 'Azumini Blue River',
        credit: 'Onyekachi John',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Azumini_Blue_River_in_Abia_state,_Nigeria.jpg',
      },
      {
        src: '/images/states/abia-arochukwu-waterfall.webp',
        alt: 'Waterfall in Arochukwu, Abia State',
        caption: 'Arochukwu Waterfall',
        credit: 'Realzinks',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Arochukwu_waterfall_02.jpg',
      },
    ],
    sources: [
      {
        name: 'Abia State Government – Education Sector Plan, physical environment',
        url: 'https://abiastate.gov.ng/wp-content/uploads/2025/08/Abia-Education-Sector-Plan-2024-2034.pdf',
      },
      {
        name: 'Abia State RAAMP – Environmental and Social Management Plan',
        url: 'https://ead.gov.ng/wp-content/uploads/2025/11/Abia-RAAMP-ESMP-Draft-Report-for-Phase-II-Road-Interventions-Clean-Copy1.pdf',
      },
      {
        name: 'Abia State Government',
        url: 'https://abiastate.gov.ng/about-abia/',
      },
    ],
  },

  Adamawa: {
    elevation:
      'Elevation varies considerably between the highland areas near the Cameroon border and the lower plains and river valleys. A single statewide elevation would be misleading.',
    terrain:
      'A varied landscape of highlands, mountain slopes, broad plains and river valleys, including the Benue River basin.',
    climate:
      'Two main seasons: a dry season generally from October to April and a rainy season from May to September. Temperature and rainfall vary between northern and southern areas.',
    vegetation:
      'Vegetation includes Sub-Sudan and Northern Guinea Savannah zones, with thicker forest and taller grasses in some southern areas and drier savanna farther north.',
    tourism: [
      'Sukur Cultural Landscape',
      'Black Waterfalls of Toungo',
      'Mandara Mountains',
      'Lamido Palace, Yola',
    ],
    images: [
      {
        src: '/images/states/adamawa-landscape.webp',
        alt: 'Landscape in Adamawa State during the rainy season',
        caption: 'Adamawa landscape',
        credit: 'Ifeatu Nnaobi',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Landscape_Adamawa_State_Nigeria.jpg',
      },
      {
        src: '/images/states/adamawa-toungo-waterfall.webp',
        alt: 'Black Waterfalls in Toungo Local Government Area, Adamawa State',
        caption: 'Black Waterfalls of Toungo',
        credit: 'Ismailalee',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:The_Black_Waterfalls_of_Toungo_LGA_in_Adamawa_State_Nigeria.jpg',
      },
    ],
    sources: [
      {
        name: 'UNICEF – Adamawa Climate Risk Assessment and Action Plan',
        url: 'https://www.unicef.org/nigeria/media/13356/file/Adamawa%20Climate%20Rationale%20-%2028%20Sept%202025.pdf.pdf',
      },
      {
        name: 'Adamawa State Planning Commission – WASH Sector Report',
        url: 'https://adspc.ad.gov.ng/wp-content/uploads/2025/08/Adamawa-State-2023-2025-WASH-Sector-MTSS-Report-Quality-Assured-and-Formatted-051022.pdf',
      },
      {
        name: 'UNESCO – Sukur Cultural Landscape',
        url: 'https://whc.unesco.org/en/list/938/',
      },
      {
        name: 'Adamawa State Government',
        url: 'https://adamawastate.gov.ng/history/',
      },
    ],
  },

  'Akwa Ibom': {
    elevation: 'The landscape rises from low coastal plains to gently elevated inland areas. Elevation varies across the state.',
    terrain: 'Coastal plains, mangrove-lined estuaries, freshwater wetlands and gently rising inland terrain.',
    climate: 'Humid tropical climate with a long rainy season and a shorter dry season.',
    vegetation: 'Mangroves and saltwater swamp vegetation along the coast, with freshwater swamp forests and rainforest inland.',
    tourism: ['Ibeno Beach', 'Ibom Plaza, Uyo', 'Oron Museum', 'Unity Park'],
    images: [
      {
        src: '/images/states/akwa-ibom-ibeno-beach.webp',
        alt: 'Ibeno Beach in Akwa Ibom State',
        caption: 'Ibeno Beach',
        credit: 'Sosoconnect',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:IBENO_BEACH_03.jpg',
      },
      {
        src: '/images/states/akwa-ibom-plaza.webp',
        alt: 'Ibom Plaza roundabout in Uyo',
        caption: 'Ibom Plaza, Uyo',
        credit: 'Aniekpeno Nelson',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ibom_Plaza_Roundabout,_Uyo.jpg',
      },
    ],
    sources: [
      {
        name: 'Akwa Ibom State Government – About the State',
        url: 'https://akwaibomstate.gov.ng/about-akwa-ibom/',
      },
      {
        name: 'Federal ACReSAL – Akwa Ibom State',
        url: 'https://acresal.gov.ng/states/akwa-ibom/',
      },
    ],
  },

  Anambra: {
    elevation: 'Elevation ranges from low riverine plains in the west and south to rolling uplands in the east.',
    terrain: 'A landscape shaped by the Niger and Anambra river basins, with alluvial plains, rolling hills and escarpments.',
    climate: 'Tropical wet and dry climate, with a long rainy season and a dry season that may include harmattan conditions.',
    vegetation: 'Derived savanna and tropical rainforest vegetation, with swamp and riparian vegetation around river systems.',
    tourism: ['Ogbunike Cave', 'Agulu Lake', 'Ogbaukwu Cave and Waterfall', 'Igbo-Ukwu archaeological site'],
    images: [
      {
        src: '/images/states/anambra-ogbunike-cave.webp',
        alt: 'Ogbunike Cave in Anambra State',
        caption: 'Ogbunike Cave',
        credit: 'Dotun55',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ogbunike_Cave.jpg',
      },
      {
        src: '/images/states/anambra-agulu-lake.webp',
        alt: 'Agulu Lake in Anambra State',
        caption: 'Agulu Lake',
        credit: 'Ebere Jude Ekemezie',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Agulu_Lake,_Anambra_State,_Nigeria_01.jpg',
      },
    ],
    sources: [
      {
        name: 'Anambra State Government – History and Geography',
        url: 'https://anambrastate.gov.ng/history/',
      },
      {
        name: 'Anambra State Government – Tourism',
        url: 'https://anambrastate.gov.ng/tourism/',
      },
      {
        name: 'Federal ACReSAL – Anambra State',
        url: 'https://acresal.gov.ng/states/anambra/',
      },
    ],
  },

  Bauchi: {
    elevation: 'The state includes elevated and rocky areas in the west and north, as well as lower river valleys. Yankari Game Reserve ranges from approximately 150 to 750 metres.',
    terrain: 'Sudan and Sahel savannah landscapes, rocky hills, sandstone formations and river valleys.',
    climate: 'Tropical wet and dry climate. Rainfall generally increases towards the south, while northern areas experience a longer dry season.',
    vegetation: 'Sudan savannah woodland and Sahel savannah, with riparian vegetation along rivers and around wetlands.',
    tourism: ['Yankari Game Reserve', 'Wikki Warm Spring', 'Marshall Caves', 'Tilden-Fulani mining heritage site'],
    images: [
      {
        src: '/images/states/bauchi-yankari.webp',
        alt: 'Yankari Game Reserve in Bauchi State',
        caption: 'Yankari Game Reserve',
        credit: 'Sarki.ameer',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Yankari_game_reserve_Bauchi.jpg',
      },
      {
        src: '/images/states/bauchi-wikki-spring.webp',
        alt: 'Wikki Warm Spring in Yankari Game Reserve',
        caption: 'Wikki Warm Spring',
        credit: 'HajiShehu1',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bauchi.jpg',
      },
    ],
    sources: [
      {
        name: 'Bauchi State Government – Tourism and Climate',
        url: 'https://www.bauchistate.gov.ng/tourism/',
      },
      {
        name: 'International Council on Monuments and Sites – Bauchi Inventory',
        url: 'https://icomos.ng/Publications/Final_Result_Bauchi_Inventory%2C%202004.pdf',
      },
      {
        name: 'Key Biodiversity Areas – Yankari Game Reserve',
        url: 'https://www.keybiodiversityareas.org/en/site/factsheet/6751',
      },
    ],
  },

  Bayelsa: {
    elevation: 'Predominantly low-lying coastal and deltaic terrain, with elevations varying across riverbanks, islands and inland communities.',
    terrain: 'Riverine plains, tidal creeks, estuaries, coastal barriers and extensive freshwater and brackish wetlands.',
    climate: 'Humid tropical climate with high rainfall, a long wet season and a shorter dry season.',
    vegetation: 'Mangrove forests, freshwater swamp forests, riparian woodland and lowland rainforest.',
    tourism: ['Ox-Bow Lake, Yenagoa', 'Akassa Lighthouse', 'Oloibiri oil heritage site', 'Okpoama Beach'],
    images: [
      {
        src: '/images/states/bayelsa-agbere-waterways.webp',
        alt: 'Waterways around Agbere community in Bayelsa State',
        caption: 'Agbere community waterways',
        credit: 'Kenogenic',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Rivers_in_bayelsa.jpg',
      },
      {
        src: '/images/states/bayelsa-river-nun.webp',
        alt: 'River Nun in Bayelsa State',
        caption: 'River Nun',
        credit: 'Kenogenic',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Water_side_bayelsa.jpg',
      },
    ],
    sources: [
      {
        name: 'Bayelsa State Government – About the State',
        url: 'https://bayelsastate.gov.ng/about/',
      },
      {
        name: 'Bayelsa State Government – State Symbols and Environment',
        url: 'https://bayelsastate.gov.ng/state-symbols/',
      },
      {
        name: 'Niger Delta Budget Monitoring Group – Overview of Bayelsa',
        url: 'https://www.nigerdeltabudget.org/overview-of-bayelsa/',
      },
      {
        name: 'National Commission for Museums and Monuments – Museums',
        url: 'https://museum.ng/museums/',
      },
    ],
  },
}
