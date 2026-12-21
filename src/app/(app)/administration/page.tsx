import type { Metadata } from "next";
import Link from "next/link";
import {
  BellRing,
  Building2,
  ChevronRight,
  CircleGauge,
  Database,
  FileSliders,
  KeyRound,
  ListChecks,
  MapPinned,
  MessageSquareMore,
  QrCode,
  ShieldCheck,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { EnTetePage } from "@/components/layout/en-tete-page";
import { prisma } from "@/lib/prisma";
import { exigerUnePermissionParmi } from "@/server/auth";
import { aPermission, type Permission } from "@/server/authz";
import { compterDeclarationsRetirees } from "@/server/services/administration/politique-suppression";

export const metadata: Metadata = { title: "Administration" };
export const dynamic = "force-dynamic";

/**
 * Sommaire de l'administration.
 *
 * Chaque entrée n'apparaît que si la permission correspondante est détenue, et la page cible
 * refait sa propre vérification : ce sommaire ne fait que ne pas proposer une impasse.
 *
 * Les dix consoles étaient présentées à plat, dans l'ordre où elles avaient été écrites. On les
 * regroupe ici par nature de décision — qui accède, comment un dossier progresse, comment il se
 * nomme, ce qui part vers le déclarant. Un regroupement de trois ou quatre entrées se parcourt
 * d'un regard, une grille de dix se lit ligne à ligne.
 */
type Entree = {
  libelle: string;
  href: string;
  permission: Permission;
  description: string;
  compter: () => Promise<number>;
  /** Unité au singulier puis au pluriel — jamais de « compte(s) ». */
  unite: readonly [string, string];
};

type Groupe = { titre: string; entrees: Entree[] };

const ICONES: Record<string, LucideIcon> = {
  "/administration/utilisateurs": Users,
  "/administration/habilitations": KeyRound,
  "/administration/conservation": Database,
  "/administration/statuts": ListChecks,
  "/administration/delais": CircleGauge,
  "/administration/gravites": ShieldCheck,
  "/administration/categories": Tags,
  "/administration/familles-risque": FileSliders,
  "/administration/organisation": Building2,
  "/administration/postes": MapPinned,
  "/administration/listes-formulaires": ListChecks,
  "/administration/canaux": MessageSquareMore,
  "/administration/notifications": BellRing,
  "/administration/qr-codes": QrCode,
};

const GROUPES: Groupe[] = [
  {
    titre: "Accès et droits",
    entrees: [
      {
        libelle: "Comptes",
        href: "/administration/utilisateurs",
        permission: "users.manage",
        description: "Comptes, rôles et rattachements.",
        compter: () => prisma.users.count(),
        unite: ["compte", "comptes"],
      },
      {
        libelle: "Habilitations",
        href: "/administration/habilitations",
        permission: "roles.manage",
        description:
          "Ce que chaque rôle a le droit de faire. Modifiable, avec journalisation.",
        compter: () => prisma.roles.count(),
        unite: ["rôle", "rôles"],
      },
      {
        libelle: "Conservation des données",
        href: "/administration/conservation",
        permission: "users.manage",
        description: "Règles de retrait et d’effacement des déclarations.",
        compter: compterDeclarationsRetirees,
        unite: ["déclaration retirée", "déclarations retirées"],
      },
    ],
  },
  {
    titre: "Traitement des dossiers",
    entrees: [
      {
        libelle: "Statuts",
        href: "/administration/statuts",
        permission: "referentiels.statuts.manage",
        description: "Libellés internes et libellés montrés au déclarant.",
        compter: () => prisma.statuts_dossier.count(),
        unite: ["statut", "statuts"],
      },
      {
        libelle: "Délais de traitement",
        href: "/administration/delais",
        permission: "referentiels.delais.manage",
        description:
          "Délais par étape et par parcours, et leur validation métier.",
        compter: () =>
          prisma.sla_delais.count({ where: { est_valide_metier: true } }),
        unite: ["délai validé", "délais validés"],
      },
      {
        libelle: "Niveaux de gravité",
        href: "/administration/gravites",
        permission: "referentiels.gravites.manage",
        description: "Échelle de gravité et déclenchement du circuit accéléré.",
        compter: () => prisma.niveaux_gravite.count({ where: { actif: true } }),
        unite: ["niveau actif", "niveaux actifs"],
      },
    ],
  },
  {
    titre: "Nomenclatures",
    entrees: [
      {
        libelle: "Catégories",
        href: "/administration/categories",
        permission: "referentiels.categories.manage",
        description: "Catégories de déclaration, par parcours.",
        compter: () => prisma.categories.count(),
        unite: ["catégorie", "catégories"],
      },
      {
        /*
          ⚠️ CETTE ENTRÉE EST NÉE D'UN RETRAIT (2026-09-21). Le métier a retiré les familles de
          risque des évènements indésirables « mais en laissant une possibilité de paramétrage » :
          la décision se coche ici, type par type, plutôt que de vivre dans le code.
        */
        libelle: "Familles de risque",
        href: "/administration/familles-risque",
        permission: "referentiels.categories.manage",
        description:
          "À quels types de déclaration la famille est demandée au traitement.",
        compter: () => prisma.familles_risque.count({ where: { actif: true } }),
        unite: ["famille", "familles"],
      },
      {
        libelle: "CSST et directions",
        href: "/administration/organisation",
        permission: "referentiels.sites.manage",
        description:
          "Un CSST regroupe plusieurs directions. Ce rattachement détermine le périmètre de réception du dossier.",
        // Ce sont les directions ORPHELINES qui méritent l'attention : leurs dossiers
        // n'atteignent aucun secrétaire habilité par site. Compter les sites n'appellerait
        // aucune action.
        compter: () =>
          prisma.directions.count({ where: { actif: true, site_id: null } }),
        unite: ["direction sans CSST", "directions sans CSST"],
      },
      {
        libelle: "Postes",
        href: "/administration/postes",
        permission: "referentiels.sites.manage",
        description: "Postes par direction, proposés dans le formulaire.",
        compter: () => prisma.postes.count({ where: { actif: true } }),
        unite: ["poste actif", "postes actifs"],
      },
      {
        libelle: "Listes des formulaires",
        href: "/administration/listes-formulaires",
        permission: "referentiels.categories.manage",
        description: "Régions et communes proposées dans les formulaires.",
        compter: async () => {
          const [regions, communes] = await Promise.all([
            prisma.lieux.count({ where: { actif: true } }),
            prisma.villes.count({ where: { actif: true } }),
          ]);
          return regions + communes;
        },
        unite: ["valeur active", "valeurs actives"],
      },
      {
        libelle: "Canaux de captage",
        href: "/administration/canaux",
        permission: "canaux.manage",
        description: "Voies par lesquelles une déclaration parvient.",
        compter: () => prisma.canaux_captage.count(),
        unite: ["canal", "canaux"],
      },
    ],
  },
  {
    titre: "Vers le déclarant",
    entrees: [
      {
        libelle: "Gabarits de notification",
        href: "/administration/notifications",
        permission: "notifications.templates.manage",
        description: "Objets, corps et destinataires supplémentaires.",
        compter: () => prisma.notification_templates.count(),
        unite: ["gabarit", "gabarits"],
      },
      {
        libelle: "QR codes",
        href: "/administration/qr-codes",
        permission: "qrcodes.manage",
        description: "Supports physiques de déclaration.",
        compter: () => prisma.qr_codes.count(),
        unite: ["code", "codes"],
      },
    ],
  },
];

/**
 * Les droits qui ouvrent ce sommaire — dérivés des consoles elles-mêmes.
 *
 * Écrire la liste une seconde fois à la main aurait laissé la garde se désaligner du contenu à la
 * première console ajoutée. Elle est donc calculée : la page s'ouvre exactement à qui peut voir
 * au moins une carte, jamais à moins, jamais à plus.
 */
export const PERMISSIONS_CONSOLES = GROUPES.flatMap((groupe) =>
  groupe.entrees.map((entree) => entree.permission),
);

export default async function PageAdministration() {
  /*
    ⚠️ Cette page n'exigeait RIEN : `exigerUtilisateur()` seul.

    La barre latérale masquait bien le lien à qui n'a aucun droit d'administration, et chaque
    console vérifie le sien — mais l'adresse tapée à la main répondait 200 à n'importe quel compte
    connecté, qui découvrait un sommaire vide et le nombre d'entrées de chaque référentiel. Or
    masquer un lien n'est pas un contrôle d'accès : c'est écrit en tête de `navigation.ts`, et le
    contrôle manquait ici.
  */
  const utilisateur = await exigerUnePermissionParmi(PERMISSIONS_CONSOLES);

  const groupes = GROUPES.map((groupe) => ({
    titre: groupe.titre,
    entrees: groupe.entrees.filter((entree) =>
      aPermission(utilisateur, entree.permission),
    ),
  })).filter((groupe) => groupe.entrees.length > 0);

  const accessibles = groupes.flatMap((groupe) => groupe.entrees);
  const compteurs = new Map(
    await Promise.all(
      accessibles.map(
        async (entree) => [entree.href, await entree.compter()] as const,
      ),
    ),
  );

  return (
    <div className="space-y-9">
      <EnTetePage
        titre="Administration"
        lede="Gérez les accès, les règles métier et les points de contact depuis un espace centralisé."
      />

      {accessibles.length === 0 ? (
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">
            Aucune console d’administration n’est accessible à votre rôle.
          </p>
        </Card>
      ) : (
        groupes.map((groupe) => (
          <section key={groupe.titre} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <h2 className="text-label uppercase tracking-[0.14em] text-secondary-500">
                {groupe.titre}
              </h2>
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {groupe.entrees.map((entree) => {
                const nombre = compteurs.get(entree.href) ?? 0;
                const Icone = ICONES[entree.href] ?? FileSliders;

                return (
                  <Link
                    key={entree.href}
                    href={entree.href}
                    className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <Card className="h-full p-5 transition-[translate,border-color,box-shadow] duration-200 motion-safe:group-hover:-translate-y-0.5 group-hover:border-primary-200 group-hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                          <Icone className="h-5 w-5" aria-hidden />
                        </span>
                        <ChevronRight
                          className="mt-1 h-4 w-4 shrink-0 text-secondary-300 transition motion-safe:group-hover:translate-x-1 group-hover:text-primary-600"
                          aria-hidden
                        />
                      </div>
                      <p className="mt-4 text-h3 text-secondary-900">
                        {entree.libelle}
                      </p>
                      <p className="mt-1.5 min-h-10 text-sm leading-5 text-muted-foreground">
                        {entree.description}
                      </p>
                      <p className="mt-4 w-fit rounded-full bg-secondary-50 px-2.5 py-1 text-caption font-semibold text-secondary-600">
                        {nombre}{" "}
                        {nombre > 1 ? entree.unite[1] : entree.unite[0]}
                      </p>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
