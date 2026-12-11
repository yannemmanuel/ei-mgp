-- Habilitation de purge irréversible : uniquement le rôle administrateur digital.
-- À appliquer sur la base cible avant le déploiement du code qui utilise ce droit.
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "ei_mgp"."roles" WHERE "name" = 'administrateur_digital'
  ) THEN
    RAISE EXCEPTION 'Le rôle administrateur_digital est absent ; évolution annulée.';
  END IF;
END $$;

INSERT INTO "ei_mgp"."permissions" ("name", "created_at", "updated_at")
SELECT 'dossiers.delete.permanent', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1 FROM "ei_mgp"."permissions" WHERE "name" = 'dossiers.delete.permanent'
);

-- La permission n'est attribuée qu'au rôle d'administration technique existant.
INSERT INTO "ei_mgp"."role_has_permissions" ("permission_id", "role_id")
SELECT permission."id", role."id"
FROM "ei_mgp"."permissions" permission
JOIN "ei_mgp"."roles" role ON role."name" = 'administrateur_digital'
WHERE permission."name" = 'dossiers.delete.permanent'
ON CONFLICT DO NOTHING;

-- Une permission déjà attribuée directement ou à un autre rôle ne doit pas élargir ce droit.
DELETE FROM "ei_mgp"."role_has_permissions"
WHERE "permission_id" = (
  SELECT "id" FROM "ei_mgp"."permissions" WHERE "name" = 'dossiers.delete.permanent'
)
AND "role_id" NOT IN (
  SELECT "id" FROM "ei_mgp"."roles" WHERE "name" = 'administrateur_digital'
);

DELETE FROM "ei_mgp"."model_has_permissions"
WHERE "permission_id" = (
  SELECT "id" FROM "ei_mgp"."permissions" WHERE "name" = 'dossiers.delete.permanent'
);

COMMIT;
