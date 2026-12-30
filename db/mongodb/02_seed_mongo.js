// =============================================================================
// Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
// Fichier : 02_seed_mongo.js
// Description : Génère les documents MongoDB correspondant exactement aux
//               50 projets PostgreSQL (PRJ-2026-001 à PRJ-2026-050).
// =============================================================================

const innovationDb = db.getSiblingDB('innovation');

const domains = [
  'IA & Systèmes',
  'Agronomie Saharienne',
  'Matériaux & Génie',
  'Santé Numérique',
  'FinTech & Économie',
  'Énergie & Eau'
];

const techPools = [
  ['ESP32', 'LoRaWAN', 'MQTT', 'Next.js', 'PostgreSQL'],
  ['Python', 'PyTorch', 'OpenCV', 'FastAPI', 'Docker'],
  ['Panneau PV', 'MPPT', 'Capteurs humidité', 'Spring Boot'],
  ['AutoCAD', 'COMSOL', 'Essais thermiques', 'Excel'],
  ['Flutter', 'FHIR', 'Spring Security', 'MongoDB'],
  ['Solidity', 'Node.js', 'PostgreSQL', 'API REST']
];

const specsDocs = [];
const reportDocs = [];
const justifDocs = [];

for (let i = 1; i <= 50; i++) {
  const code = `PRJ-2026-${String(i).padStart(3, '0')}`;
  const domain = domains[i % domains.length];
  const stack = techPools[i % techPools.length];
  const trl = Math.min(9, 2 + (i % 7));
  const baseDate = new Date(Date.UTC(2025, i % 12, 10 + (i % 15)));

  // 1. Fiche technique variable
  specsDocs.push({
    projectId: code,
    domain,
    trlLevel: NumberInt(trl),
    techStack: stack,
    hardwareSpecs: i % 2 === 1 ? {
      powerSupply: 'Panneau solaire 12V + batterie LiFePO4',
      autonomyHours: NumberInt(48 + (i % 5) * 12),
      sensors: ['Humidité sol', 'Température', 'Salinité']
    } : null,
    softwareSpecs: {
      architecture: 'Microservices / API REST',
      languages: stack.slice(0, 2),
      repoPrivate: true
    },
    milestones: [
      { label: 'Étude bibliographique & état de l\'art', done: true, targetDate: baseDate },
      { label: 'Réalisation du prototype fonctionnel', done: i <= 34, targetDate: new Date(baseDate.getTime() + 45 * 86400000) },
      { label: 'Tests terrain & dépôt CATI', done: i <= 24, targetDate: new Date(baseDate.getTime() + 90 * 86400000) }
    ],
    tags: [domain.split(' ')[0], 'Biskra', i <= 24 ? 'TRL-Avancé' : 'Prototype'],
    updatedAt: new Date()
  });

  // 2. Deux rapports d'avancement par projet (100 rapports)
  reportDocs.push({
    projectId: code,
    authorEmail: `user${i}@univ-biskra.dz`,
    reportDate: new Date(baseDate.getTime() + 30 * 86400000),
    progressPercent: NumberInt(Math.min(100, 20 + (i % 40))),
    summary: `Rapport intermédiaire du projet ${code} : validation du cahier des charges et lancement des essais.`,
    achievements: ['Conception validée par l\'encadrant', 'Premiers résultats mesurés'],
    blockers: i % 4 === 0 ? ['Délai d\'approvisionnement des composants'] : [],
    nextSteps: 'Finaliser le prototype et déposer les justificatifs au CATI.'
  });

  reportDocs.push({
    projectId: code,
    authorEmail: `user${i}@univ-biskra.dz`,
    reportDate: new Date(baseDate.getTime() + 75 * 86400000),
    progressPercent: NumberInt(i <= 24 ? 85 : i <= 34 ? 60 : 35),
    summary: `Mise à jour de suivi pour ${code} (${domain}) avec évaluation de l'avancement expérimental.`,
    achievements: ['Tests fonctionnels effectués', 'Documentation technique enrichie'],
    blockers: [],
    nextSteps: i <= 24 ? 'Préparer le dossier de valorisation / brevet INAPI.' : 'Poursuivre les essais.'
  });

  // 3. Métadonnées des justificatifs (50 documents)
  const hexSuffix = String(i).padStart(8, '0');
  justifDocs.push({
    projectId: code,
    originalName: `dossier_technique_${code}.pdf`,
    storageKey: `uploads/${code}/dossier_${i}.pdf`,
    category: i <= 22 ? 'DEPOT_BREVET' : i % 3 === 0 ? 'RAPPORT_LABO' : 'CAHIER_CHARGES',
    mimeType: 'application/pdf',
    sizeBytes: NumberInt(245760 + i * 15000),
    sha256: `${hexSuffix.repeat(8)}`,
    isConfidential: i % 3 !== 0,
    uploadedBy: `user${i}@univ-biskra.dz`,
    uploadedAt: new Date(baseDate.getTime() + 40 * 86400000)
  });
}

innovationDb.project_technical_specs.insertMany(specsDocs);
innovationDb.progress_reports.insertMany(reportDocs);
innovationDb.justification_metadata.insertMany(justifDocs);

print(`Seed terminé : ${specsDocs.length} fiches techniques, ${reportDocs.length} rapports, ${justifDocs.length} métadonnées justificatifs.`);
