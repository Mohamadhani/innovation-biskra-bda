// =============================================================================
// Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
// Fichier : 03_aggregations_and_crud.js
// Description : Opérations CRUD commentées et pipelines d'agrégation utilisant
//               $match, $group, $project, $sort et $unwind (Exigence PDF sec. 8).
// =============================================================================

const innovationDb = db.getSiblingDB('innovation');

// -----------------------------------------------------------------------------
// A. Opérations CRUD et opérateurs de mise à jour
// -----------------------------------------------------------------------------

// READ : Rechercher les projets avancés (TRL >= 6) utilisant "Python" ou "LoRaWAN"
print('--- READ : Projets TRL >= 6 ---');
printjson(
  innovationDb.project_technical_specs
    .find(
      { trlLevel: { $gte: 6 }, techStack: { $in: ['Python', 'LoRaWAN'] } },
      { _id: 0, projectId: 1, domain: 1, trlLevel: 1, techStack: 1 }
    )
    .sort({ trlLevel: -1 })
    .limit(5)
    .toArray()
);

// UPDATE : Ajouter une technologie ($addToSet) et incrémenter le TRL ($inc)
innovationDb.project_technical_specs.updateOne(
  { projectId: 'PRJ-2026-001' },
  {
    $addToSet: { techStack: 'Grafana', tags: 'Audit-OK' },
    $set: { updatedAt: new Date() }
  }
);

// UPDATE : Ajouter un jalon ($push) sur un projet
innovationDb.project_technical_specs.updateOne(
  { projectId: 'PRJ-2026-002' },
  {
    $push: {
      milestones: {
        label: 'Démonstration devant le conseil scientifique',
        done: false,
        targetDate: new Date('2027-01-15')
      }
    },
    $set: { updatedAt: new Date() }
  }
);

// -----------------------------------------------------------------------------
// B. Pipelines d'agrégation ($match, $group, $project, $sort, $unwind)
// -----------------------------------------------------------------------------

// Pipeline 1 : Statistiques TRL par domaine ($match -> $group -> $project -> $sort)
print('--- PIPELINE 1 : TRL moyen par domaine ---');
printjson(
  innovationDb.project_technical_specs.aggregate([
    { $match: { trlLevel: { $gte: 1 } } },
    {
      $group: {
        _id: '$domain',
        nbProjets: { $sum: 1 },
        trlMoyen: { $avg: '$trlLevel' },
        trlMax: { $max: '$trlLevel' }
      }
    },
    {
      $project: {
        _id: 0,
        domaine: '$_id',
        nbProjets: 1,
        trlMoyen: { $round: ['$trlMoyen', 2] },
        trlMax: 1
      }
    },
    { $sort: { trlMoyen: -1, nbProjets: -1 } }
  ]).toArray()
);

// Pipeline 2 : Top 8 des technologies les plus utilisées ($unwind -> $group -> $sort)
print('--- PIPELINE 2 : Technologies les plus utilisées ---');
printjson(
  innovationDb.project_technical_specs.aggregate([
    { $unwind: '$techStack' },
    {
      $group: {
        _id: '$techStack',
        occurrences: { $sum: 1 },
        projets: { $addToSet: '$projectId' }
      }
    },
    {
      $project: {
        _id: 0,
        technologie: '$_id',
        occurrences: 1,
        nbProjetsUniques: { $size: '$projets' }
      }
    },
    { $sort: { occurrences: -1 } },
    { $limit: 8 }
  ]).toArray()
);

// Pipeline 3 : Taux de réalisation des jalons (milestones) par projet
print('--- PIPELINE 3 : Progression des jalons ---');
printjson(
  innovationDb.project_technical_specs.aggregate([
    { $unwind: '$milestones' },
    {
      $group: {
        _id: '$projectId',
        totalJalons: { $sum: 1 },
        jalonsTermines: {
          $sum: { $cond: ['$milestones.done', 1, 0] }
        }
      }
    },
    {
      $project: {
        _id: 0,
        projectId: '$_id',
        totalJalons: 1,
        jalonsTermines: 1,
        tauxCompletionPct: {
          $round: [{ $multiply: [{ $divide: ['$jalonsTermines', '$totalJalons'] }, 100] }, 1]
        }
      }
    },
    { $sort: { tauxCompletionPct: -1, projectId: 1 } },
    { $limit: 10 }
  ]).toArray()
);

// Pipeline 4 : Volume des justificatifs par catégorie (en Ko)
print('--- PIPELINE 4 : Volume des justificatifs par catégorie ---');
printjson(
  innovationDb.justification_metadata.aggregate([
    {
      $group: {
        _id: '$category',
        nbFichiers: { $sum: 1 },
        tailleTotaleOctets: { $sum: '$sizeBytes' }
      }
    },
    {
      $project: {
        _id: 0,
        categorie: '$_id',
        nbFichiers: 1,
        tailleTotaleMo: { $round: [{ $divide: ['$tailleTotaleOctets', 1048576] }, 2] }
      }
    },
    { $sort: { nbFichiers: -1 } }
  ]).toArray()
);
