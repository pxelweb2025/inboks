// Topics, sources and filtering rules for Inboks.
// To add a source: copy a line in SOURCES, give it a unique id.
// If you know a source's feed address, set `feed`; otherwise it is found automatically.

export const CATEGORIES = [
  { slug: 'governance', name: 'Condo Law & Governance', short: 'Condo Law', color: '#1F3A8A', mark: '§',
    intro: 'Court and Condominium Authority Tribunal decisions, AGMs and elections, liens, chargebacks, enforcement and the Condominium Act, from Ontario condominium lawyers and regulators.' },
  { slug: 'regulation', name: 'Government & Regulation', short: 'Regulation', color: '#155E75', mark: '⚖',
    intro: 'Legislation, proposed regulations, municipal by-laws and safety-authority updates that affect Ontario condominium corporations, managers and builders.' },
  { slug: 'building', name: 'Engineering & Building Science', short: 'Building', color: '#7A3E00', mark: '◆',
    intro: 'Reserve fund studies, garage and balcony restoration, envelopes, HVAC, elevators, fire protection, EV charging and energy, from engineers and building scientists.' },
  { slug: 'fire', name: 'Fire & Life Safety', short: 'Fire & Safety', color: '#B42318', mark: '✚',
    intro: 'Fire safety news for condominium buildings: fire department and Fire Marshal updates, fire code changes, alarms, sprinklers, inspections and emergency planning, plus announcements from fire-protection companies (labelled as company announcements).' },
  { slug: 'ev', name: 'EV Charging', short: 'EV Charging', color: '#15803D', mark: 'EV',
    intro: 'Electric-vehicle charging in condominiums and multi-unit buildings: projects, costs, load management, incentives, Condominium Act rules for owners\u2019 EV requests, and trends, from EV news outlets, condo publications, lawyers and charging companies.' },
  { slug: 'development', name: 'New Developments & Construction', short: 'Developments', color: '#0B6E69', mark: '▲',
    intro: 'New condominium projects, development applications and construction news across Ontario. Developer announcements are labelled as such.' },
  { slug: 'real-estate', name: 'Real Estate', short: 'Real Estate', color: '#4C1D95', mark: '%',
    intro: 'The Ontario condo market: monthly, quarterly and yearly condo sales, prices, new launches, unsold inventory and condo rents, with the trends behind them.' },
  { slug: 'insurance', name: 'Insurance & Finance', short: 'Insurance', color: '#831843', mark: '◈',
    intro: 'Condominium insurance, deductibles, risk management, audits and financial reporting.' },
  { slug: 'video', name: 'Videos & Training', short: 'Videos', color: '#0F1A2A', mark: '▶',
    intro: 'Webinars, training videos and podcasts from Ontario condo organizations, regulators, law firms, engineers, fire services and restoration companies.' },
];
export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));

// filter: 'all'   = publisher writes for condo audiences; keep everything
//         'topic' = keep if it matches condo terms OR the topic's keywords
//         'condo' = keep only if it clearly concerns condominiums
// corporate: 1 = company announcements (labelled "Company announcement")
// EV news is kept only when it is about charging where people live in multi-unit buildings
export const MURB_WORDS = ['condo', 'condos', 'condominium', 'condominiums', 'murb', 'murbs', 'multi-unit', 'multi-unit residential',
  'apartment', 'apartments', 'multifamily', 'multi-family', 'residential building', 'residential buildings', 'strata', 'parking garage',
  'high-rise', 'rental building', 'rental buildings'];
// Stories from any source whose headline is about EV charging go to the EV Charging topic
export const EV_HEADLINE = ['ev charging', 'ev charger', 'ev chargers', 'electric vehicle charging', 'electric vehicle charger',
  'electric vehicle chargers', 'evse', 'charging stations', 'charging station', 'ev-ready', 'ev ready'];
// Building energy: used to keep only on-subject stories from broader energy and trade sources
export const ENERGY_WORDS = ['energy efficiency', 'energy efficient', 'energy saving', 'energy savings', 'energy retrofit', 'retrofit', 'retrofits',
  'deep retrofit', 'heat pump', 'heat pumps', 'solar', 'solar panels', 'rooftop solar', 'boiler', 'boilers', 'chiller', 'chillers',
  'booster pump', 'booster pumps', 'pump', 'pumps', 'hvac', 'ventilation', 'building automation', 'bas', 'building controls',
  'smart building', 'hot water', 'domestic hot water', 'decarbonization', 'decarbonize', 'electrification', 'insulation',
  'building envelope', 'windows', 'energy benchmarking', 'demand response', 'high-rise', 'multi-unit', 'condo', 'condominium'];
export const SOLAR_WORDS = ['solar', 'rooftop', 'net metering', 'battery storage', 'distributed energy', 'microgrid'];
// Fire service videos: keep safety and prevention topics, not staff events or awards
export const FIRE_SAFETY_TOPICS = ['fire safety', 'fire prevention', 'fire code', 'smoke alarm', 'smoke alarms', 'carbon monoxide', 'co alarm', 'co alarms',
  'high-rise', 'highrise', 'condo', 'condos', 'apartment', 'apartments', 'evacuation', 'evacuate', 'sprinkler', 'sprinklers', 'fire alarm', 'fire alarms',
  'lithium', 'e-bike', 'e-bikes', 'battery', 'batteries', 'cooking', 'escape plan', 'fire drill', 'balcony', 'extinguisher', 'safety tips'];
// Restoration companies' videos: keep the ones about water, flood, fire or mould damage
export const RESTORATION_WORDS = ['flood', 'flooding', 'water damage', 'water', 'leak', 'leaks', 'mould', 'mold', 'fire', 'smoke', 'storm', 'storms', 'restoration', 'condo', 'dommages', 'eau', 'inondation', 'tempête'];
// EV Charging: stories from general companies must be about EV charging
export const EV_WORDS = ['ev', 'evs', 'electric vehicle', 'electric vehicles', 'ev charging', 'ev charger', 'ev chargers', 'evems', 'evse', 'charging station', 'charging stations'];
// Real Estate topic: keep only stories about condos
export const CONDO_MARKET = ['condo', 'condos', 'condominium', 'condominiums', 'high-rise', 'highrise', 'pre-construction', 'presale', 'presales'];
export const CANADA_WORDS = ['canada', 'canadian', 'ontario', 'toronto', 'ottawa', 'gta', 'condo', 'condominium'];

export const FIRE_WORDS = ['fire', 'fires', 'firefighter', 'firefighters', 'fire safety', 'fire code', 'fire marshal',
  'smoke alarm', 'smoke alarms', 'carbon monoxide', 'sprinkler', 'sprinklers', 'evacuation', 'fire alarm'];

// Sources that publish on many subjects: each story is filed under the topic its words fit best
export const ROUTED = new Set(['acmo', 'acmo-news', 'cci', 'ccito', 'ccieo', 'ccigr', 'ccihur', 'ccilon', 'condobiz',
  'cpm', 'cfmd', 'fcm', 'boma']);
export const ROUTE_TOPICS = ['governance', 'regulation', 'building', 'fire', 'ev', 'insurance', 'real-estate'];

const S = (id, name, homepage, category, filter = 'condo', extra = {}) =>
  ({ id, name, homepage, category, filter, corporate: 0, ...extra });

export const SOURCES = [
  // 1. Regulators and government
  S('cao', 'Condominium Authority of Ontario', 'https://www.condoauthorityontario.ca', 'governance', 'all'),
  S('cat', 'Condominium Authority Tribunal (CanLII)', 'https://www.canlii.org/en/on/oncat/', 'governance', 'all',
    { disabled: 'CanLII does not allow automated collection without an API key. Request one at canlii.org, then enable.' }),
  S('cmrao', 'CMRAO', 'https://www.cmrao.ca', 'regulation', 'all',
    { disabled: 'CMRAO blocks automated readers. Their updates usually also appear via CCI, ACMO and the law firms.' }),
  S('elaws', 'Ontario e-Laws', 'https://www.ontario.ca/laws', 'regulation', 'condo',
    { disabled: 'e-Laws has no news feed. Changes are covered through the Regulatory Registry and Ontario Newsroom.' }),
  S('orr', 'Ontario Regulatory Registry', 'https://www.ontariocanada.com/registry/', 'regulation', 'condo',
    { disabled: 'The Registry only works in a full browser (no feed). Condo regulation changes are covered by the ministry feeds and law firms.' }),
  S('tarion', 'Tarion', 'https://www.tarion.com', 'regulation', 'all',
    { page: { url: 'https://www.tarion.com/newsroom', match: '^/media/[a-z0-9-]{8,}$' } }),
  S('hcra', 'Home Construction Regulatory Authority', 'https://www.hcraontario.ca', 'regulation', 'all'),
  S('tssa', 'Technical Standards and Safety Authority', 'https://www.tssa.org', 'regulation', 'topic'),
  S('esa', 'Electrical Safety Authority', 'https://esasafe.com', 'regulation', 'all',
    { page: { url: 'https://esasafe.com/newsroom/', match: '^/newsroom-\\d{4}/[^/]+$' } }),
  S('ohrc', 'Ontario Human Rights Commission', 'https://www.ohrc.on.ca', 'governance', 'condo'),
  S('toronto', 'City of Toronto', 'https://www.toronto.ca', 'regulation', 'condo'),
  S('onnews-mpbsdp', 'Ontario Newsroom — Public and Business Service Delivery', 'https://news.ontario.ca/mpbsdp/en', 'regulation', 'condo',
    { feed: 'https://news.ontario.ca/mpbsdp/en/rss/news.rss' }),
  S('onnews-mmah', 'Ontario Newsroom — Municipal Affairs and Housing', 'https://news.ontario.ca/mmah/en', 'regulation', 'topic',
    { feed: 'https://news.ontario.ca/mmah/en/rss/news.rss' }),

  // Fire and life safety. `require`: keep only stories that mention these words
  S('toronto-fire', 'Toronto Fire Services', 'https://www.toronto.ca/community-people/public-safety-alerts/', 'fire', 'all',
    { feed: 'https://www.toronto.ca/news/feed/', require: FIRE_WORDS }),
  S('ofm', 'Ontario Fire Marshal (Ministry of the Solicitor General)', 'https://www.ontario.ca/firemarshal', 'fire', 'all',
    { feed: 'https://news.ontario.ca/solgen/en/rss/news.rss', require: FIRE_WORDS }),
  S('oafc', 'Ontario Association of Fire Chiefs', 'https://oafc.on.ca', 'fire', 'topic',
    { page: { url: 'https://oafc.on.ca/about/announcements/fire-news', match: '^/about/announcements/fire-news-headlines/[a-z0-9-]+$' } }),
  S('mircom', 'Mircom', 'https://mircom.com', 'fire', 'all', { corporate: 1, feed: 'https://mircom.com/category/news/feed/' }),

  // 3. Condominium law firms
  S('lash', 'Lash Condo Law', 'https://www.lashcondolaw.com', 'governance', 'all'),
  S('stack', 'Stack Condo Law', 'https://stackcondolaw.com', 'governance', 'all'),
  S('horlick', 'Horlick Condominium Law', 'https://www.horlicklaw.com', 'governance', 'all'),
  S('condoadviser', 'Condo Adviser (Gowling WLG)', 'https://condoadviser.ca', 'governance', 'all'),
  S('ocl', 'Ontario Condo Law (Michelle Kelly)', 'https://www.ontariocondolaw.com', 'governance', 'all'),
  S('dha', 'Davidson Houle Allen', 'https://davidsoncondolaw.ca', 'governance', 'all'),
  S('shibley', 'Shibley Righton', 'https://www.shibleyrighton.com', 'governance', 'condo'),
  S('gma', 'Gardiner Miller Arnold', 'https://www.gmalaw.ca', 'governance', 'condo'),
  S('elia', 'Elia Associates', 'https://elia.org', 'governance', 'all'),
  S('robson', 'Robson Carpenter', 'https://robsoncarpenter.ca', 'governance', 'all'),
  S('cohen', 'Cohen Highley', 'https://www.cohenhighley.com', 'governance', 'condo'),
  S('millert', 'Miller Thomson', 'https://www.millerthomson.com', 'governance', 'condo'),
  S('finedeo', 'Fine & Deo', 'https://www.finedeo.com', 'governance', 'all'),

  // 4. Associations and industry publications
  S('acmo', 'ACMO — Condominium Manager magazine', 'https://acmo.org/publications/cm-magazine', 'governance', 'all',
    { page: { url: 'https://acmo.org/publications/cm-magazine#v3', match: '^/publications/cm-magazine/article/\\d+$' } }),
  S('acmo-news', 'ACMO — News', 'https://acmo.org/news', 'governance', 'all',
    { page: { url: 'https://acmo.org/news#v2', match: '^/news/view/[a-z0-9-]+$' } }),
  S('cci', 'Canadian Condominium Institute', 'https://cci.ca', 'governance', 'all',
    { page: { url: 'https://cci.ca/news#v3', match: '^/news/view/[a-z0-9-]+$' } }),
  S('ccito', 'CCI Toronto & Area', 'https://ccitoronto.ca', 'governance', 'all',
    { page: { url: 'https://ccitoronto.ca/news', match: '^/news/view/[a-z0-9-]+$' } }),
  S('ccieo', 'CCI Eastern Ontario', 'https://cci-easternontario.ca', 'governance', 'all',
    { page: { url: 'https://cci-easternontario.ca/news#v2', match: '^/news/view/[a-z0-9-]+$' } }),
  S('ccigr', 'CCI Grand River', 'https://cci-grc.ca', 'governance', 'all',
    { disabled: 'The chapter blog has not been updated since 2023. Its podcast is collected through Condos Unplugged videos.' }),
  S('ccihur', 'CCI Huronia', 'https://ccihuronia.com', 'governance', 'all',
    { page: { url: 'https://ccihuronia.com/news#v2', match: '^/news/view/[a-z0-9-]+$' } }),
  S('ccilon', 'CCI London', 'https://ccilondon.ca', 'governance', 'all',
    { disabled: 'The chapter news page only lists old event and sponsorship notices (last post 2024). Its podcast is covered by Condos Unplugged videos.' }),
  S('condobiz', 'CondoBusiness (REMI Network)', 'https://www.reminetwork.com/condobusiness/', 'building', 'all', { notTopics: ['governance'] }),
  S('cpm', 'Canadian Property Management', 'https://www.reminetwork.com/canadian-property-management/', 'building', 'topic'),
  S('cfmd', 'Canadian Facility Management & Design', 'https://www.reminetwork.com/canadian-facility-management-design/', 'building', 'topic'),
  S('fcm', 'Facility Cleaning & Maintenance', 'https://www.reminetwork.com/facility-cleaning-maintenance/', 'building', 'condo'),
  S('bild', 'BILD GTA', 'https://www.bildgta.ca', 'development', 'topic'),
  S('ohba', 'Ontario Home Builders’ Association', 'https://www.ohba.ca', 'development', 'topic'),
  S('boma', 'BOMA Toronto', 'https://www.bomatoronto.org', 'building', 'topic'),

  // 5. Engineering and building science
  S('synergy', 'Synergy Partners', 'https://www.synergypartners.ca', 'building', 'topic'),
  S('rjc', 'RJC Engineers', 'https://www.rjc.ca', 'building', 'topic'),
  S('wsp', 'WSP Canada', 'https://www.wsp.com/en-ca', 'building', 'condo'),
  S('exp', 'EXP', 'https://www.exp.com', 'building', 'condo'),
  S('rdh', 'RDH Building Science', 'https://www.rdh.com', 'building', 'topic'),
  S('edison', 'Edison Engineers', 'https://www.edisonengineers.ca', 'building', 'topic'),
  S('pretium', 'Pretium Engineering', 'https://www.pretiumeng.com', 'building', 'topic'),
  S('sense', 'Sense Engineering', 'https://www.senseengineering.com', 'building', 'topic'),
  S('englink', 'Engineering Link', 'https://www.engineeringlink.ca', 'building', 'topic'),
  S('egis', 'Egis', 'https://www.egis-group.com', 'building', 'condo'),
  S('stantec', 'Stantec (Morrison Hershfield)', 'https://www.stantec.com', 'building', 'condo'),
  S('cce', 'Canadian Consulting Engineer', 'https://www.canadianconsultingengineer.com', 'building', 'topic'),
  S('concan', 'Construction Canada', 'https://www.constructioncanada.net', 'building', 'topic'),
  S('canarch', 'Canadian Architect', 'https://www.canadianarchitect.com', 'building', 'condo'),
  S('ashrae', 'ASHRAE', 'https://www.ashrae.org', 'building', 'topic'),
  S('gbc', 'Green Building Canada', 'https://greenbuildingcanada.ca', 'building', 'topic'),
  S('cagbc', 'Canada Green Building Council', 'https://www.cagbc.org', 'building', 'topic'),
  // Building energy: retrofits, solar, heat pumps, pumps, building automation
  S('taf', 'The Atmospheric Fund', 'https://taf.ca', 'building', 'all', { feed: 'https://taf.ca/feed/', require: ENERGY_WORDS }),
  S('efficiencycan', 'Efficiency Canada', 'https://www.efficiencycanada.org', 'building', 'all',
    { feed: 'https://www.efficiencycanada.org/feed/', require: ENERGY_WORDS }),
  S('saveonenergy', 'Save on Energy (IESO)', 'https://saveonenergy.ca', 'building', 'all',
    { page: { url: 'https://saveonenergy.ca/News-and-Updates', match: '^/News-and-Updates/[A-Za-z0-9-]{8,}$' } }),
  S('canrea', 'Canadian Renewable Energy Association', 'https://renewablesassociation.ca', 'building', 'all',
    { feed: 'https://renewablesassociation.ca/feed/', require: SOLAR_WORDS }),
  S('mechbiz', 'Mechanical Business', 'https://www.mechanicalbusiness.com', 'building', 'all',
    { feed: 'https://www.mechanicalbusiness.com/feed/', require: ENERGY_WORDS }),
  S('hpac', 'HPAC Magazine', 'https://www.hpacmag.com', 'building', 'all',
    { feed: 'https://www.hpacmag.com/feed/', require: ENERGY_WORDS }),
  S('armstrong', 'Armstrong Fluid Technology', 'https://armstrongfluidtechnology.com', 'building', 'all',
    { corporate: 1, feed: 'https://blog.armstrongfluidtechnology.com/rss.xml', require: ENERGY_WORDS }),

  // EV charging in condos
  S('electricautonomy', 'Electric Autonomy Canada', 'https://electricautonomy.ca', 'ev', 'all',
    { feed: 'https://electricautonomy.ca/feed/', require: MURB_WORDS }),
  S('plugndrive', 'Plug\u2019n Drive', 'https://www.plugndrive.ca', 'ev', 'all',
    { feed: 'https://www.plugndrive.ca/feed/', require: MURB_WORDS }),
  S('swtch', 'SWTCH Energy', 'https://swtchenergy.com', 'ev', 'all',
    { corporate: 1, require: CANADA_WORDS, feed: 'https://swtchenergy.com/feed/' }),
  S('flo', 'FLO', 'https://www.flo.com', 'ev', 'all',
    { corporate: 1, require: CANADA_WORDS, feed: 'https://www.flo.com/feed/' }),
  S('metroev', 'metroEV', 'https://www.metroev.ca', 'ev', 'all',
    { corporate: 1, feed: 'https://www.metroev.ca/blog/rss.xml', require: MURB_WORDS }),
  S('enercare', 'Enercare', 'https://www.enercare.ca', 'ev', 'all',
    { corporate: 1, feed: 'https://www.enercare.ca/feed/', require: EV_WORDS }),
  S('unitedchargers', 'United Chargers (Grizzl-E)', 'https://unitedchargers.com', 'ev', 'all',
    { corporate: 1, require: CANADA_WORDS }),

  // 6. New developments and construction
  S('urbantoronto', 'UrbanToronto', 'https://urbantoronto.ca', 'development', 'topic'),
  S('storeys', 'STOREYS', 'https://storeys.com', 'development', 'topic'),
  S('dcn', 'Daily Commercial News', 'https://canada.constructconnect.com/dcn', 'development', 'condo'),
  S('ocn', 'Ontario Construction News', 'https://ontarioconstructionnews.com', 'development', 'topic'),
  S('renx', 'RENX', 'https://renx.ca', 'development', 'condo'),
  S('cconnect', 'ConstructConnect', 'https://www.constructconnect.com', 'development', 'condo'),
  S('livabl', 'Livabl', 'https://www.livabl.com', 'development', 'topic'),
  S('blogto', 'BlogTO — Real Estate', 'https://www.blogto.com/real-estate-toronto/', 'development', 'condo'),
  S('aic', 'Toronto Development Applications', 'https://www.toronto.ca/city-government/planning-development/application-information-centre/', 'development', 'topic',
    { disabled: 'The Application Information Centre is a search tool, not a feed. Planned for a later version using the City’s open data.' }),
  S('dream', 'Dream', 'https://www.dream.ca', 'development', 'topic', { corporate: 1 }),
  S('tridel', 'Tridel', 'https://www.tridel.com', 'development', 'topic', { corporate: 1 }),
  S('daniels', 'The Daniels Corporation', 'https://danielshomes.ca', 'development', 'topic', { corporate: 1 }),
  S('menkes', 'Menkes', 'https://www.menkes.com', 'development', 'topic', { corporate: 1 }),
  S('greatgulf', 'Great Gulf', 'https://greatgulf.com', 'development', 'topic', { corporate: 1 }),
  S('tribute', 'Tribute Communities', 'https://www.mytribute.ca', 'development', 'topic', { corporate: 1 }),

  // 7. Real estate: the condo market only (sales, prices, launches, inventory, rents).
  // `require`: a story must mention condos (or high-rise sales) to be kept.
  S('trreb', 'Toronto Regional Real Estate Board', 'https://trreb.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('urbanation', 'Urbanation', 'https://www.urbanation.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('bild', 'BILD — Building Industry and Land Development Association', 'https://www.bildgta.ca', 'real-estate', 'all',
    { feed: 'https://www.bildgta.ca/feed/', require: CONDO_MARKET }),
  S('oreb', 'Ottawa Real Estate Board', 'https://www.oreb.ca', 'real-estate', 'all',
    { feed: 'https://www.oreb.ca/feed/', require: CONDO_MARKET }),
  S('storeys', 'Storeys', 'https://storeys.com', 'real-estate', 'all',
    { feed: 'https://storeys.com/feed/', require: CONDO_MARKET }),
  S('cmp', 'Canadian Mortgage Professional', 'https://www.mpamag.com/ca', 'real-estate', 'all',
    { feed: 'https://www.mpamag.com/ca/rss', require: CONDO_MARKET }),
  S('remax', 'RE/MAX Canada', 'https://blog.remax.ca', 'real-estate', 'all',
    { feed: 'https://blog.remax.ca/feed/', require: CONDO_MARKET, requireTitle: true, corporate: 1 }),
  S('cmhc', 'CMHC', 'https://www.cmhc-schl.gc.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('statcan-housing', 'Statistics Canada — Housing', 'https://www150.statcan.gc.ca/n1/dai-quo/index-eng.htm', 'real-estate', 'all',
    { feed: 'https://www150.statcan.gc.ca/n1/rss/dai-quo/46-eng.atom', require: CONDO_MARKET }),
  S('statcan-construction', 'Statistics Canada — Construction', 'https://www150.statcan.gc.ca/n1/dai-quo/index-eng.htm', 'real-estate', 'all',
    { feed: 'https://www150.statcan.gc.ca/n1/rss/dai-quo/34-eng.atom', require: CONDO_MARKET }),
  S('boc', 'Bank of Canada', 'https://www.bankofcanada.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('crea', 'Canadian Real Estate Association', 'https://www.crea.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('orea', 'Ontario Real Estate Association', 'https://www.orea.com', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('betterdw', 'Better Dwelling', 'https://betterdwelling.com', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('crem', 'Canadian Real Estate Magazine', 'https://www.canadianrealestatemagazine.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('rentals', 'Rentals.ca', 'https://rentals.ca', 'real-estate', 'all', { require: CONDO_MARKET }),
  S('altus', 'Altus Group', 'https://www.altusgroup.com', 'real-estate', 'all', { require: CONDO_MARKET }),

  // 8. Insurance, risk management and accounting
  S('bfl', 'BFL Canada', 'https://www.bflcanada.ca', 'insurance', 'topic'),
  S('atrens', 'Atrens-Counsel Insurance Brokers (Gallagher)', 'https://www.atrens-counsel.com', 'insurance', 'all',
    { corporate: 1, page: { url: 'https://www.atrens-counsel.com/blog/', match: '^/[a-z0-9]+(-[a-z0-9]+){4,}$' } }),
  S('ibm', 'Insurance Business Canada', 'https://www.insurancebusinessmag.com/ca/', 'insurance', 'condo',
    { feed: 'https://www.insurancebusinessmag.com/ca/rss/' }),
  S('hub', 'HUB International', 'https://www.hubinternational.com', 'insurance', 'condo'),
  S('ajg', 'Gallagher', 'https://www.ajg.com/ca/', 'insurance', 'condo'),
  S('marsh', 'Marsh Canada', 'https://www.marsh.com/ca/en/', 'insurance', 'condo'),
  S('ibc', 'Insurance Bureau of Canada', 'https://www.ibc.ca', 'insurance', 'topic'),
  S('canund', 'Canadian Underwriter', 'https://www.canadianunderwriter.ca', 'insurance', 'condo'),
  S('intact', 'Intact Insurance', 'https://www.intact.ca', 'insurance', 'condo'),
  S('mnp', 'MNP', 'https://www.mnp.ca', 'insurance', 'condo'),
  S('bdo', 'BDO Canada', 'https://www.bdo.ca', 'insurance', 'condo'),
  S('djb', 'DJB Chartered Professional Accountants', 'https://www.djb.com', 'insurance', 'topic'),

  // 9. Video and training channels (YouTube). `channel` = the channel ID (starts with "UC");
  // or give the channel page as the homepage and Inboks finds its feed automatically.
  S('yt-cao', 'Condominium Authority of Ontario (videos)', 'https://www.youtube.com/@condoauthority', 'video', 'all', { channel: 'UCcTbd74PZGNViPDyIikyBxA' }),
  S('yt-cmrao', 'CMRAO (videos)', 'https://www.youtube.com/channel/UC6Rukm-s7m9PILLZrNEqWFA', 'video', 'all', { channel: 'UC6Rukm-s7m9PILLZrNEqWFA' }),
  S('yt-acmo', 'ACMO (videos and podcast)', 'https://www.youtube.com/channel/UCODL2O88r_dzwFzjbc0mqgg', 'video', 'all', { channel: 'UCODL2O88r_dzwFzjbc0mqgg' }),
  S('yt-ccito', 'CCI Toronto & Area (videos)', 'https://www.youtube.com/channel/UCeTjLgqUj3603h08fE8zNwQ', 'video', 'all', { channel: 'UCeTjLgqUj3603h08fE8zNwQ' }),
  S('yt-condoconf', 'The Condo Conference (videos)', 'https://www.youtube.com/channel/UCdm0DLMJm6sLxSdvbkEqoPA', 'video', 'all', { channel: 'UCdm0DLMJm6sLxSdvbkEqoPA' }),
  S('yt-ccighc', 'CCI Golden Horseshoe (videos)', 'https://www.youtube.com/channel/UC5BcEEfIgOjv8AAzXGBwg5g', 'video', 'all', { channel: 'UC5BcEEfIgOjv8AAzXGBwg5g' }),
  S('yt-ccieo', 'CCI Eastern Ontario (videos)', 'https://www.youtube.com/@ccieasternontario', 'video', 'all'),
  S('yt-gowling', 'Gowling WLG — Condo Adviser (videos)', 'https://www.youtube.com/channel/UC42ZE10ihuxVFYiuxlsSjAw', 'video', 'condo', { channel: 'UC42ZE10ihuxVFYiuxlsSjAw' }),
  S('yt-torontofire', 'Toronto Fire Services (videos)', 'https://www.youtube.com/channel/UCyUB8BDUuwOpAInYjza2ZeQ', 'video', 'all',
    { channel: 'UCyUB8BDUuwOpAInYjza2ZeQ', require: FIRE_SAFETY_TOPICS, requireTitle: true }),
  S('yt-pauldavis', 'Paul Davis Canada (videos)', 'https://www.youtube.com/@pauldavisrestorationcanada', 'video', 'all',
    { channel: 'UCdDmAVKqZ6mCTn7R9bPNDeg', corporate: 1, require: RESTORATION_WORDS }),
];

// ---- Relevance rules ----
// Terms that show a story concerns condominiums.
export const CONDO_TERMS = [
  'condominium', 'condo', 'condos', 'strata', 'common element', 'common elements', 'reserve fund',
  'owners meeting', "owners' meeting", 'owners’ meeting',
  'property manager', 'property management', 'condominium act', 'condominium authority', 'cat decision',
  'chargeback', 'condo board', 'unit owner', 'unit owners', 'declaration and by-laws', 'status certificate',
  'tarion', 'multi-residential', 'high-rise', 'highrise', 'mid-rise', 'residential tower',
];

// Topics the person asked the collector to prioritise. Matches raise a story's score.
export const PRIORITY_TERMS = {
  governance: ['governance', 'lien', 'liens', 'chargeback', 'shared facilit', 'insurance deductible', 'deductible',
    'enforcement', 'court', 'decision', 'tribunal', 'agm', 'election', 'reserve fund', 'dispute', 'by-law', 'bylaw',
    'rules', 'records request', 'mediation', 'arbitration', 'harassment', 'nuisance', 'pets', 'short-term rental'],
  regulation: ['regulation', 'amendment', 'bill ', 'proposal', 'consultation', 'by-law', 'bylaw', 'licen', 'standard',
    'housing', 'homes', 'homebuyer', 'home buyer', 'new home', 'affordable', 'building code', 'deposit', 'builder',
    'code', 'warranty', 'builder', 'elevator', 'boiler', 'electrical', 'fire'],
  building: ['reserve fund study', 'capital plan', 'garage', 'balcony', 'restoration', 'window', 'roof', 'waterproof',
    'hvac', 'chiller', 'boiler', 'plumbing', 'elevator', 'fire protection', 'sprinkler', 'ev charging', 'electric vehicle', 'ev charger', 'evse', 'charging station', 'load management',
    'energy', 'building automation', 'water damage', 'leak', 'structural', 'deteriorat', 'envelope', 'retrofit', 'concrete',
    'heat pump', 'solar', 'booster pump', 'bas', 'decarboni', 'electrification', 'efficien', 'incentive'],
  development: ['condo', 'condominium', 'tower', 'storey', 'residential', 'proposal', 'application', 'rezoning',
    'site plan', 'groundbreaking', 'topped off', 'occupancy', 'housing'],
  'real-estate': ['condo sales', 'condo market', 'condo prices', 'new condo', 'pre-construction', 'presale', 'resale', 'home sales', 'unsold', 'bulk purchase', 'mortgage', 'interest rate', 'rent', 'rental', 'mortgage', 'interest rate', 'policy rate', 'inflation',
    'construction cost', 'building construction price', 'residential', 'real estate', 'new home'],
  insurance: ['insurance', 'insurer', 'coverage', 'flood', 'tax', 'deductible', 'property insurance', 'water damage', 'claims', 'audit',
    'financial statement', 'reserve', 'risk', 'liability', 'premium', 'severe weather'],
  fire: ['fire safety', 'fire code', 'fire marshal', 'smoke alarm', 'carbon monoxide', 'sprinkler', 'fire alarm', 'alarm',
    'high-rise', 'highrise', 'inspection', 'evacuation', 'emergency', 'lithium', 'e-bike', 'battery', 'prevention', 'firefighting'],
  ev: ['ev charging', 'electric vehicle', 'ev charger', 'evse', 'charging station', 'load management', 'level 2', 'charger', 'chargers', 'incentive'],
  video: [],
};

// Stories containing these are never shown.
export const EXCLUDE_TERMS = [
  'word builder', 'crossword', 'puzzle', 'holiday social', 'golf tournament', 'job posting', 'we are hiring',
  'careers at', 'film, television', 'food services and drinking places', 'amusement and recreation',
  'accounting services, 20', 'employment services, 20', 'surveying and mapping', 'trade of culture',
  'film and video', 'prepared food and beverage',
  // Round-ups and filler posts
  "this week's top stories", 'this week’s top stories', 'top stories this week', 'photo of the day', 'week in review',
  'weekly roundup', 'weekly round-up', 'news roundup', 'news round-up', 'daily roundup', 'contest winner', 'giveaway', 'sponsored content', 'sponsorship opportunities',
  'golf tournament', 'holiday luncheon', 'call for nominations', 'announcing the passing',
];

// Stories about places outside Ontario are dropped unless they also mention Ontario.
export const OTHER_REGIONS = [
  'british columbia', 'vancouver', 'victoria, b.c', 'kelowna', 'alberta', 'edmonton', 'calgary', 'saskatchewan', 'regina',
  'saskatoon', 'manitoba', 'winnipeg', 'quebec', 'québec', 'montreal', 'montréal', 'nova scotia', 'halifax', 'new brunswick',
  'newfoundland', 'prince edward island', 'yukon', 'northwest territories', 'nunavut', 'florida', 'new york', 'california',
  'texas', 'u.s.', 'united states', 'australia', 'united kingdom', 'london, u.k', 'dubai',
];
export const ONTARIO_TERMS = [
  'ontario', 'toronto', 'gta', 'ottawa', 'mississauga', 'brampton', 'hamilton', 'markham', 'vaughan', 'oakville',
  'burlington', 'kitchener', 'waterloo', 'guelph', 'london, ont', 'london, ontario', 'barrie', 'kingston', 'oshawa', 'whitby',
  'durham', 'york region', 'peel', 'halton', 'niagara', 'windsor', 'sudbury', 'thunder bay', 'etobicoke', 'scarborough',
  'north york', 'richmond hill', 'pickering', 'ajax', 'milton', 'collingwood', 'muskoka', 'huronia', 'canada', 'canadian',
  'national',
];

// Ignore items older than this when first collected.
export const MAX_AGE_DAYS = 120;
