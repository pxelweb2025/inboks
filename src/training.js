// Training and continuing education directory (/training). Edit freely.
// `cpe`: 'approved' only where the CMRAO or the provider says the activity counts toward the
// CMRAO's Continuing Professional Education (CPE) requirement; 'check' otherwise.

export const CPE_RULES = [
  'General Licence holders need at least 10 CPE credits every licensing year (July 1 to June 30).',
  'At least 1 credit must come from each of 3 of the 5 categories: Communication and Interpersonal Skills, Physical Building, Building Operations and Information, Legal and Ethics, and Finance.',
  'Eligible activities include college courses, industry conferences, seminars and webinars, and training from the CMRAO and other administrative authorities (such as the CAO, Tarion and the HCRA).',
  'Up to 10 extra credits carry over to the next year. Credits are reported in your CMRAO portal account; missing the requirement means the licence is not renewed.',
];

export const TRAINING = [
  {
    group: 'Condo managers: CMRAO CPE credits',
    intro: 'Courses and webinars that count toward the yearly CPE requirement for licensed condominium managers.',
    items: [
      { name: 'CMRAO webinars and video gallery', by: 'Condominium Management Regulatory Authority of Ontario',
        url: 'https://cmrao.ca/?p=7836', format: 'Live webinars, recordings in the CMRAO video gallery', cost: 'Free', cpe: 'approved',
        note: 'CMRAO webinars such as "Fire Safety for Condo Managers" (with the Office of the Fire Marshal) have been approved CPE activities.' },
      { name: 'Condo Director Training', by: 'Condominium Authority of Ontario (CAO)',
        url: 'https://www.condoauthorityontario.ca/knowledge-base/how-do-you-complete-the-director-training/', format: 'Online, self-paced modules', cost: 'Free', cpe: 'approved',
        note: 'The CMRAO counts completing all modules of a CAO director training course as 1 CPE credit (foundational and advanced).' },
      { name: 'Empowered Condominium Professional micro-credentials', by: 'Humber College',
        url: 'https://humber.ca/education-training-solutions/association-and-professional-programs/cmrao-continuing-professional-education-credits.html',
        format: 'Online, self-paced', cost: 'Paid', cpe: 'approved',
        note: 'Pre-approved CMRAO CPE activities. Each micro-credential is 1 CPE unit; the full certificate (about 20 hours) covers the 10-credit requirement.' },
      { name: 'ACMO webinars, luncheons, certificate courses and the Condo Conference', by: 'Association of Condominium Managers of Ontario',
        url: 'https://acmo.org/rcm-designation/continuing-education', format: 'Webinars, in person, conference', cost: 'Free and paid', cpe: 'check',
        note: 'ACMO submits its programs to the CMRAO; approved events show the CPE credits and a CMRAO approval number on the ACMO event calendar.' },
      { name: 'CCI Toronto courses and webinars', by: 'Canadian Condominium Institute, Toronto & Area',
        url: 'https://ccitoronto.cci.ca/education-events/event-info-registration', format: 'Webinars, courses, in person', cost: 'Free and paid', cpe: 'check',
        note: 'CCI is one of the associations the CMRAO names as an education provider. Check each event for its CPE approval.' },
    ],
  },
  {
    group: 'Condo law: lawyers and legal updates',
    intro: 'Free legal webinars on condo law, many with on-demand recordings.',
    items: [
      { name: 'Condo Adviser webinars', by: 'Gowling WLG', url: 'https://condoadviser.ca/webinars',
        format: 'Live on Zoom, recordings on demand and on YouTube', cost: 'Free', cpe: 'check',
        note: 'Topics include condo insurance, EV charging, life and safety, tenants, changing managers and changes to common elements.' },
      { name: 'Webinar library', by: 'FirstService Residential Ontario', url: 'https://www.fsresidential.com/ontario/webinar-library/',
        format: 'Recorded webinars', cost: 'Free', cpe: 'check', note: 'Includes Condominium Authority Tribunal (CAT) case reviews and insurance sessions for boards and managers.' },
      { name: 'Condominium Law Primer', by: 'Law Society of Ontario', url: 'https://store.lso.ca/condominium-law-primer',
        format: 'Program and replay', cost: 'Paid', cpe: 'check', note: 'For lawyers: counts toward the Law Society’s own CPD hours.' },
    ],
  },
  {
    group: 'Fire and life safety',
    intro: 'Fire Code and fire safety plan training for managers, supervisory staff, security and concierge.',
    items: [
      { name: 'Fire Code Updates with the Toronto Fire Department (full webinar)', by: 'CCI Toronto & Area',
        url: 'https://www.youtube.com/channel/UCeTjLgqUj3603h08fE8zNwQ', format: 'YouTube recording', cost: 'Free', cpe: 'check', note: 'Posted February 2026.' },
      { name: 'Fire Safety Plan implementation training', by: 'National Life Safety Group',
        url: 'https://www.firefightingincanada.com/ontarios-first-accredited-fire-safety-certification-program-launches-to-better-protect-the-public-and-responding-firefighters/',
        format: 'Online, or in person at your building', cost: 'Paid', cpe: 'check',
        note: 'Accredited by the Institution of Fire Engineers (Canada); for owners, property managers, supervisory staff, security and concierge under section 2.8 of the Ontario Fire Code.' },
    ],
  },
  {
    group: 'Building, engineering and flood restoration',
    intro: 'Technical sessions on building repairs, water damage and restoration.',
    items: [
      { name: 'ACMO TECH videos', by: 'ACMO with engineering firms', url: 'https://www.youtube.com/channel/UCODL2O88r_dzwFzjbc0mqgg',
        format: 'YouTube', cost: 'Free', cpe: 'check', note: 'Short technical sessions, for example "Balcony Repairs in Condominiums" with Synergy Partners.' },
      { name: 'Water Damage Restoration Technician (WRT)', by: 'IICRC', url: 'https://iicrc.org/wrt/',
        format: 'Classroom and livestream courses', cost: 'Paid', cpe: 'check', note: 'The standard certification for flood and water damage restoration technicians.' },
      { name: 'Storm and water damage videos', by: 'Paul Davis Canada', url: 'https://www.youtube.com/@pauldavisrestorationcanada',
        format: 'YouTube', cost: 'Free', cpe: 'check', note: 'Short explainers on wind, rain, hail and water damage.' },
    ],
  },
];
