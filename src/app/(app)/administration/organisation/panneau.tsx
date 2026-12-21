"use client";

import { useActionState, useState } from "react";
import { BoutonSupprimer } from "../bouton-supprimer";
import {
  actionSupprimerDirection,
  actionSupprimerSite,
} from "../suppressions-actions";
import { Building2, MapPin, Pencil } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  useActualiserApresSucces,
  useRetourEnToast,
} from "@/lib/retour-operation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BoutonIconeAction } from "@/components/ui/bouton-icone-action";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EnTetePage } from "@/components/layout/en-tete-page";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { EtatFormulaire } from "../editeur-referentiel";
import {
  actionEnregistrerDirection,
  actionEnregistrerSite,
  actionRattacherDirection,
} from "../actions";

export type DirectionVue = {
  id: string;
  code: string;
  libelle: string;
  actif: boolean;
  siteId: string | null;
  /** Comptes rattachés à cette direction — un détachement les concerne. */
  comptes: number;
};

export type SiteVue = {
  id: string;
  code: string;
  libelle: string;
  actif: boolean;
  comptes: number;
};

const ETAT: EtatFormulaire = {};
const champ =
  "mt-1 w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";

/**
 * Sites et directions, dans un seul écran.
 *
 * Les deux référentiels décrivent la même organisation et ne se lisent pas séparément : la
 * question qu'on se pose devant eux n'est jamais « quels sites existent ? » mais « quelles
 * directions relèvent de quel site ? ». Deux consoles distinctes obligeaient à ouvrir chaque
 * direction pour lire — puis changer — une information qui n'a de sens que rapportée au site.
 *
 * Le rattachement se fait donc depuis la liste, sans ouvrir de formulaire : déplacer vingt
 * directions ne doit pas demander vingt formulaires.
 *
 * Aucune suppression, ici comme ailleurs (RG-03) : un site ou une direction déjà cité par un
 * dossier ne peut pas disparaître sans rendre l'historique incohérent. La désactivation en tient
 * lieu — et un site ne se désactive pas tant que des directions y sont rattachées.
 */
export function PanneauOrganisation({
  sites,
  directions,
}: {
  sites: SiteVue[];
  directions: DirectionVue[];
}) {
  const [creation, setCreation] = useState<"site" | "direction" | null>(null);
  const [selection, setSelection] = useState('tous');
  const [recherche, setRecherche] = useState('');
  const [siteEnEdition, setSiteEnEdition] = useState<SiteVue | null>(null);
  const [directionEnEdition, setDirectionEnEdition] =
    useState<DirectionVue | null>(null);

  const orphelines = directions.filter((d) => d.siteId === null && d.actif);
  const sitesActifs = sites.filter((s) => s.actif);
  const terme = recherche.trim().toLocaleLowerCase('fr');
  const correspond = (ligne: { code: string; libelle: string }) => !terme || `${ligne.code} ${ligne.libelle}`.toLocaleLowerCase('fr').includes(terme);
  const sitesVisibles = sites.filter((site) => (selection === 'tous' || selection === site.id) && (correspond(site) || directions.some((d) => d.siteId === site.id && correspond(d))));
  const directionsVisibles = (siteId: string | null) => directions.filter((direction) => direction.siteId === siteId && (!terme || correspond(direction) || sites.some((site) => site.id === siteId && correspond(site))));

  function fermer() {
    setCreation(null);
    setSiteEnEdition(null);
    setDirectionEnEdition(null);
  }

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="CSST et directions"
        lede="Un CSST regroupe ses directions. Une direction autonome conserve son propre périmètre d’habilitation."
        mailles={[
          { libelle: "Administration", href: "/administration" },
          { libelle: "CSST et directions" },
        ]}
        compteur={`${sites.length} CSST · ${directions.length} directions`}
        actions={
          creation === null &&
          siteEnEdition === null &&
          directionEnEdition === null ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCreation("site")}
              >
                Ajouter un CSST
              </Button>
              <Button size="sm" onClick={() => setCreation("direction")}>
                Ajouter une direction
              </Button>
            </>
          ) : null
        }
      />

      <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <div><Label htmlFor="organisation-recherche">Rechercher un CSST ou une direction</Label><Input id="organisation-recherche" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Nom ou code…" className="mt-1" /></div>
        <div><Label htmlFor="organisation-selection">Périmètre à afficher</Label><select id="organisation-selection" className={champ} value={selection} onChange={(e) => setSelection(e.target.value)}><option value="tous">Tous les CSST et directions</option><option value="autonomes">Directions autonomes ({orphelines.length} actives)</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.libelle}{site.actif ? '' : ' — désactivé'}</option>)}</select></div>
        {(recherche || selection !== 'tous') && <Button variant="outline" size="sm" onClick={() => { setRecherche(''); setSelection('tous'); }}>Réinitialiser</Button>}
      </div>

      <Dialog open={creation !== null || siteEnEdition !== null || directionEnEdition !== null} onOpenChange={(open) => { if (!open) fermer(); }}>
      {(creation !== null || siteEnEdition !== null || directionEnEdition !== null) && <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto p-0">
      <DialogTitle className="sr-only">{creation === "site" ? "Ajouter un CSST" : creation === "direction" ? "Ajouter une direction" : siteEnEdition ? `Modifier ${siteEnEdition.libelle}` : `Modifier ${directionEnEdition?.libelle ?? "une direction"}`}</DialogTitle>
      {creation === "site" && <FormulaireSite onFermer={fermer} />}
      {/*
        `key` : même raison qu'au panneau des comptes (`utilisateurs/panneau.tsx`).

        Les champs sont non contrôlés, donc initialisés au seul montage. Passer d'un site à un
        autre sans refermer — « Modifier » reste cliquable — laissait le formulaire en place :
        l'identifiant caché suivait la sélection, le code et le libellé restaient ceux du site
        précédent, et enregistrer écrivait les valeurs de l'un SUR l'autre.
      */}
      {siteEnEdition && (
        <FormulaireSite
          key={siteEnEdition.id}
          site={siteEnEdition}
          onFermer={fermer}
        />
      )}
      {creation === "direction" && (
        <FormulaireDirection sites={sitesActifs} siteInitial={sitesActifs.some((site) => site.id === selection) ? selection : ''} onFermer={fermer} />
      )}
      {directionEnEdition && (
        <FormulaireDirection
          key={directionEnEdition.id}
          direction={directionEnEdition}
          sites={sitesActifs}
          onFermer={fermer}
        />
      )}
      </DialogContent>}
      </Dialog>

      {orphelines.length > 0 && (
        <Alert>
          <AlertDescription>
            <p className="font-medium">
              {orphelines.length > 1
                ? `${orphelines.length} directions autonomes actives.`
                : "1 direction autonome active."}
            </p>
            <p className="mt-1 text-caption">
              Vérifiez que les comptes chargés de leur traitement sont habilités sur la direction concernée. L’absence de CSST n’est pas nécessairement une anomalie.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {sitesVisibles.map((site) => (
        <BlocSite
          key={site.id}
          site={site}
          directions={directionsVisibles(site.id)}
          sites={sitesActifs}
          onModifier={() => {
            fermer();
            setSiteEnEdition(site);
          }}
          onModifierDirection={(direction) => {
            fermer();
            setDirectionEnEdition(direction);
          }}
        />
      ))}

      {(selection === 'tous' || selection === 'autonomes') && <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-secondary-400" aria-hidden />
            <p className="text-h3 text-secondary-900">Directions autonomes</p>
            <Badge
              variant="secondary"
            >
              {directions.filter((d) => d.siteId === null).length}
            </Badge>
          </div>

          <ListeDirections
            directions={directionsVisibles(null)}
            sites={sitesActifs}
            siteCourant={null}
            messageVide={terme ? 'Aucune direction autonome ne correspond à la recherche.' : 'Aucune direction autonome.'}
            onModifier={(direction) => {
              fermer();
              setDirectionEnEdition(direction);
            }}
          />
        </CardContent>
      </Card>}
      {sitesVisibles.length === 0 && selection !== 'tous' && selection !== 'autonomes' && <p className="rounded-xl border p-4 text-sm text-muted-foreground">Aucun CSST ou direction ne correspond à cette recherche.</p>}
    </div>
  );
}

function BlocSite({
  site,
  directions,
  sites,
  onModifier,
  onModifierDirection,
}: {
  site: SiteVue;
  directions: DirectionVue[];
  sites: SiteVue[];
  onModifier: () => void;
  onModifierDirection: (direction: DirectionVue) => void;
}) {
  return (
    <Card className={site.actif ? undefined : "border-dashed bg-muted/30"}>
      <CardContent className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Building2 className="h-4 w-4 text-secondary-400" aria-hidden />
              <p
                className={`text-h3 ${site.actif ? "text-secondary-900" : "text-secondary-500"}`}
              >
                {site.libelle}
              </p>
              {!site.actif && <Badge variant="destructive">Désactivé</Badge>}
            </div>
            <p className="mt-0.5 font-mono text-caption text-muted-foreground">
              {site.code}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {directions.length} direction{directions.length > 1 ? "s" : ""}
            </Badge>
            <Badge variant="secondary">
              {site.comptes} compte{site.comptes > 1 ? "s" : ""}
            </Badge>
            <BoutonIconeAction
              icone={Pencil}
              libelle={`Modifier le CSST ${site.libelle}`}
              onClick={onModifier}
            />
            {/* Refusé tant qu'une direction, un dossier ou un compte s'y rattache — le message le
                dit, et renvoie vers la désactivation. */}
            <BoutonSupprimer
              id={site.id}
              nom={site.libelle}
              action={actionSupprimerSite}
            />
          </div>
        </div>

        <ListeDirections
          directions={directions}
          sites={sites}
          siteCourant={site.id}
          messageVide="Aucune direction rattachée à ce CSST."
          onModifier={onModifierDirection}
        />
      </CardContent>
    </Card>
  );
}

function ListeDirections({
  directions,
  sites,
  siteCourant,
  messageVide,
  onModifier,
}: {
  directions: DirectionVue[];
  sites: SiteVue[];
  siteCourant: string | null;
  messageVide: string;
  onModifier: (direction: DirectionVue) => void;
}) {
  if (directions.length === 0) {
    return <p className="mt-3 text-sm text-muted-foreground">{messageVide}</p>;
  }

  return (
    <ul className="mt-3 divide-y divide-border">
      {directions.map((direction) => (
        <li
          key={direction.id}
          className="flex flex-wrap items-center justify-between gap-3 py-2"
        >
          <div className="min-w-0">
            <p
              className={`break-words text-sm font-medium ${
                direction.actif ? "text-secondary-900" : "text-secondary-500"
              }`}
            >
              {direction.libelle}
              {!direction.actif && (
                <span className="ml-2 text-caption font-normal text-destructive">
                  désactivée
                </span>
              )}
            </p>
            <p className="font-mono text-caption text-muted-foreground">
              {direction.code}
              {direction.comptes > 0 && (
                <span className="ml-2 font-sans">
                  · {direction.comptes} compte{direction.comptes > 1 ? "s" : ""}
                </span>
              )}
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
            <DeplacerDirection
              direction={direction}
              sites={sites}
              siteCourant={siteCourant}
            />
            <BoutonIconeAction
              icone={Pencil}
              libelle={`Modifier la direction ${direction.libelle}`}
              onClick={() => onModifier(direction)}
            />
            {/* Refusé tant qu'un dossier, un poste ou un compte la cite — y compris comme
                direction du DÉCLARANT, qui est un second rattachement au même dossier. */}
            <BoutonSupprimer
              id={direction.id}
              nom={direction.libelle}
              action={actionSupprimerDirection}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Le geste d'affectation : une liste déroulante qui soumet d'elle-même, sans formulaire à ouvrir. */
function DeplacerDirection({
  direction,
  sites,
  siteCourant,
}: {
  direction: DirectionVue;
  sites: SiteVue[];
  siteCourant: string | null;
}) {
  const [etat, envoyer, enCours] = useActionState(
    actionRattacherDirection,
    ETAT,
  );

  return (
    <form action={envoyer} className="flex min-w-0 w-full items-center gap-2 sm:w-auto">
      <input type="hidden" name="directionId" value={direction.id} />
      <label className="sr-only" htmlFor={`site-${direction.id}`}>
        CSST de {direction.libelle}
      </label>
      <select
        id={`site-${direction.id}`}
        name="siteId"
        defaultValue={siteCourant ?? ""}
        disabled={enCours}
        className="min-h-9 min-w-0 w-full max-w-full rounded-md border border-input bg-background px-2 py-1 text-sm sm:w-auto sm:max-w-64"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        <option value="">— Aucun CSST —</option>
        {sites.map((s) => (
          <option key={s.id} value={s.id}>
            {s.libelle}
          </option>
        ))}
      </select>
      {etat.erreur && (
        <span className="text-caption text-destructive">{etat.erreur}</span>
      )}
    </form>
  );
}

function FormulaireSite({
  site,
  onFermer,
}: {
  site?: SiteVue;
  onFermer: () => void;
}) {
  const [etat, envoyer, enCours] = useActionState(actionEnregistrerSite, ETAT);

  return (
    <Card>
      <CardContent className="p-4">
        <form action={envoyer} className="space-y-4">
          {site && <input type="hidden" name="id" value={site.id} />}

          <p className="text-h3 text-secondary-900">
            {site ? `Modifier « ${site.libelle} »` : "Nouveau CSST"}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label
                htmlFor="code-site"
                className="text-caption text-muted-foreground"
              >
                Code
              </Label>
              <Input
                id="code-site"
                name="code"
                defaultValue={site?.code ?? ""}
                required
                maxLength={100}
                className="mt-1"
              />
            </div>
            <div>
              <Label
                htmlFor="libelle-site"
                className="text-caption text-muted-foreground"
              >
                Libellé
              </Label>
              <Input
                id="libelle-site"
                name="libelle"
                defaultValue={site?.libelle ?? ""}
                required
                maxLength={255}
                className="mt-1"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="actif"
              value="1"
              defaultChecked={site?.actif ?? true}
            />
            Actif
          </label>

          <AnnonceRetour etat={etat} />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={enCours}>
              {enCours ? "Enregistrement…" : "Enregistrer"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onFermer}
            >
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function FormulaireDirection({
  direction,
  sites,
  onFermer,
  siteInitial = '',
}: {
  direction?: DirectionVue;
  sites: SiteVue[];
  onFermer: () => void;
  siteInitial?: string;
}) {
  const [etat, envoyer, enCours] = useActionState(
    actionEnregistrerDirection,
    ETAT,
  );

  return (
    <Card>
      <CardContent className="p-4">
        <form action={envoyer} className="space-y-4">
          {direction && <input type="hidden" name="id" value={direction.id} />}

          <p className="text-h3 text-secondary-900">
            {direction
              ? `Modifier « ${direction.libelle} »`
              : "Nouvelle direction"}
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label
                htmlFor="code-direction"
                className="text-caption text-muted-foreground"
              >
                Code
              </Label>
              <Input
                id="code-direction"
                name="code"
                defaultValue={direction?.code ?? ""}
                required
                maxLength={100}
                className="mt-1"
              />
            </div>
            <div>
              <Label
                htmlFor="libelle-direction"
                className="text-caption text-muted-foreground"
              >
                Libellé
              </Label>
              <Input
                id="libelle-direction"
                name="libelle"
                defaultValue={direction?.libelle ?? ""}
                required
                maxLength={255}
                className="mt-1"
              />
            </div>
            <div>
              <Label
                htmlFor="site-direction"
                className="text-caption text-muted-foreground"
              >
                CSST
              </Label>
              <select
                id="site-direction"
                name="siteId"
                defaultValue={direction ? direction.siteId ?? '' : siteInitial}
                className={champ}
              >
                <option value="">— Aucun —</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.libelle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="actif"
              value="1"
              defaultChecked={direction?.actif ?? true}
            />
            Active
          </label>

          <AnnonceRetour etat={etat} />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={enCours}>
              {enCours ? "Enregistrement…" : "Enregistrer"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onFermer}
            >
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/**
 * Annonce le retour de l'opération en surimpression. NE REND RIEN.
 *
 * Le nom dit « annonce » et non « retour » : ce composant n'occupe aucune place dans la page. Il
 * existe parce que le retour doit être annoncé depuis plusieurs formulaires de ce fichier, et
 * qu'un composant se place là où l'ancien encart se trouvait — le point d'appel reste lisible.
 */
function AnnonceRetour({ etat }: { etat: EtatFormulaire }) {
  useRetourEnToast(etat);
  useActualiserApresSucces(etat);
  return null;
}
