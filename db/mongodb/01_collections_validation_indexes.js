// =============================================================================
// Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
// Module : Bases de Données Avancées (Master 1)
// Fichier : 01_collections_validation_indexes.js
// Exécution : mongosh "mongodb://..." 01_collections_validation_indexes.js
// Description : Création des collections MongoDB avec validation $jsonSchema
//               et index (lien stable via `projectId` vers PostgreSQL).
// =============================================================================

const dbName = 'innovation';
const innovationDb = db.getSiblingDB(dbName);

// Nettoyage optionnel en environnement de développement
['project_technical_specs', 'progress_reports', 'justification_metadata'].forEach((col) => {
  if (innovationDb.getCollectionNames().includes(col)) {
    innovationDb[col].drop();
  }
});

// -----------------------------------------------------------------------------
// 1. Collection : project_technical_specs
//    Stocke les caractéristiques techniques variables selon la nature du projet
//    (IoT, IA, Agronomie, Matériaux, Santé...) — données semi-structurées.
// -----------------------------------------------------------------------------
innovationDb.createCollection('project_technical_specs', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['projectId', 'domain', 'trlLevel', 'techStack', 'updatedAt'],
      properties: {
        projectId: {
          bsonType: 'string',
          pattern: '^PRJ-[0-9]{4}-[0-9]{3,}$',
          description: 'Identifiant métier stable identique à PostgreSQL (ex: PRJ-2026-001).'
        },
        domain: {
          bsonType: 'string',
          minLength: 2
        },
        trlLevel: {
          bsonType: 'int',
          minimum: 1,
          maximum: 9,
          description: 'Niveau de maturité technologique TRL entre 1 et 9.'
        },
        techStack: {
          bsonType: 'array',
          items: { bsonType: 'string' },
          minItems: 1
        },
        hardwareSpecs: {
          bsonType: ['object', 'null'],
          description: 'Sous-document flexible pour projets matériels/IoT.'
        },
        softwareSpecs: {
          bsonType: ['object', 'null'],
          description: 'Sous-document flexible pour projets logiciels/IA.'
        },
        milestones: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['label', 'done'],
            properties: {
              label: { bsonType: 'string' },
              done: { bsonType: 'bool' },
              targetDate: { bsonType: 'date' }
            }
          }
        },
        tags: {
          bsonType: 'array',
          items: { bsonType: 'string' }
        },
        updatedAt: { bsonType: 'date' }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});

innovationDb.project_technical_specs.createIndex({ projectId: 1 }, { unique: true, name: 'uq_specs_projectId' });
innovationDb.project_technical_specs.createIndex({ domain: 1, trlLevel: -1 }, { name: 'idx_specs_domain_trl' });
innovationDb.project_technical_specs.createIndex({ techStack: 1 }, { name: 'idx_specs_techStack' });
innovationDb.project_technical_specs.createIndex({ tags: 1 }, { name: 'idx_specs_tags' });

// -----------------------------------------------------------------------------
// 2. Collection : progress_reports
//    Historique documentaire des rapports d'avancement saisis par l'équipe.
// -----------------------------------------------------------------------------
innovationDb.createCollection('progress_reports', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['projectId', 'authorEmail', 'reportDate', 'progressPercent', 'summary'],
      properties: {
        projectId: {
          bsonType: 'string',
          pattern: '^PRJ-[0-9]{4}-[0-9]{3,}$'
        },
        authorEmail: {
          bsonType: 'string',
          pattern: '^.+@.+$'
        },
        reportDate: { bsonType: 'date' },
        progressPercent: {
          bsonType: 'int',
          minimum: 0,
          maximum: 100
        },
        summary: {
          bsonType: 'string',
          minLength: 10
        },
        achievements: {
          bsonType: 'array',
          items: { bsonType: 'string' }
        },
        blockers: {
          bsonType: 'array',
          items: { bsonType: 'string' }
        },
        nextSteps: {
          bsonType: 'string'
        }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});

innovationDb.progress_reports.createIndex({ projectId: 1, reportDate: -1 }, { name: 'idx_reports_project_date' });
innovationDb.progress_reports.createIndex({ authorEmail: 1 }, { name: 'idx_reports_author' });
innovationDb.progress_reports.createIndex({ summary: 'text' }, { name: 'idx_reports_text_summary' });

// -----------------------------------------------------------------------------
// 3. Collection : justification_metadata
//    Métadonnées des justificatifs (les fichiers binaires restent sur disque
//    sécurisé hors webroot ; MongoDB conserve empreinte SHA-256, MIME et taille).
// -----------------------------------------------------------------------------
innovationDb.createCollection('justification_metadata', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['projectId', 'originalName', 'storageKey', 'mimeType', 'sizeBytes', 'sha256', 'uploadedAt', 'uploadedBy'],
      properties: {
        projectId: {
          bsonType: 'string',
          pattern: '^PRJ-[0-9]{4}-[0-9]{3,}$'
        },
        originalName: { bsonType: 'string', minLength: 1 },
        storageKey: { bsonType: 'string', minLength: 5 },
        category: {
          enum: ['CAHIER_CHARGES', 'PROTOYPE_PHOTO', 'RAPPORT_LABO', 'DEPOT_BREVET', 'BUSINESS_PLAN', 'AUTRE']
        },
        mimeType: {
          enum: ['application/pdf', 'image/png', 'image/jpeg', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
        },
        sizeBytes: {
          bsonType: 'int',
          minimum: 1,
          maximum: 10485760,
          description: 'Taille limitée à 10 Mo.'
        },
        sha256: {
          bsonType: 'string',
          pattern: '^[a-fA-F0-9]{64}$'
        },
        isConfidential: { bsonType: 'bool' },
        uploadedBy: { bsonType: 'string' },
        uploadedAt: { bsonType: 'date' }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});

innovationDb.justification_metadata.createIndex({ projectId: 1, uploadedAt: -1 }, { name: 'idx_justif_project_date' });
innovationDb.justification_metadata.createIndex({ storageKey: 1 }, { unique: true, name: 'uq_justif_storageKey' });
innovationDb.justification_metadata.createIndex({ category: 1 }, { name: 'idx_justif_category' });

print('Collections MongoDB, validations $jsonSchema et index créés avec succès.');
