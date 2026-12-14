"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BoutonIconeAction } from "@/components/ui/bouton-icone-action";
import {
  Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { EtatSuppression } from "./suppressions-actions";

const ETAT: EtatSuppression = {};

/**
 * Bouton de suppression, pour les écrans qui n'utilisent pas `EditeurReferentiel`.
 *
 * Celui-ci porte déjà la sienne ; les panneaux propres — organisation, QR codes, comptes — n'ont
 * rien d'équivalent. Plutôt que de recopier la mécanique trois fois, elle vit ici.
 *
 * ⚠️ UN CLIC NE SUFFIT PAS. Le premier arme, le second confirme, et le libellé nomme ce qui va
 * disparaître. Une suppression ne s'annule pas : la seule chose qui la rattrape est de ne pas
 * l'avoir déclenchée par mégarde sur la ligne d'à côté.
 *
 * ⚠️ Et ce n'est pas parce que le bouton est là que la ligne partira. Le service compte d'abord ce
 * qui la cite et refuse tant que ce compte n'est pas nul. Le refus revient ici et s'affiche tel
 * quel — c'est lui qui nomme ce qui s'oppose et propose la désactivation.
 */
export function BoutonSupprimer({
  id,
  nom,
  action,
  libelle = "Supprimer",
}: {
  id: string;
  /** Ce qui va disparaître, en clair : la confirmation le répète. */
  nom: string;
  action: (
    etat: EtatSuppression,
    donnees: FormData,
  ) => Promise<EtatSuppression>;
  libelle?: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, ETAT);
  const [arme, setArme] = useState(false);
  const [refusAnnule, setRefusAnnule] = useState<EtatSuppression | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!etat.succes) return;
    router.refresh();
    setArme(false);
    setRefusAnnule(etat);
  }, [etat, router]);

  return (
    <>
        <BoutonIconeAction
          icone={Trash2}
          libelle={`${libelle} « ${nom} »`}
          danger
          onClick={() => setArme(true)}
        />
        <Dialog open={arme} onOpenChange={(open) => {
          if (!enCours) {
            if (!open) setRefusAnnule(etat);
            setArme(open);
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{libelle} « {nom} » ?</DialogTitle>
              <DialogDescription>Cette action est définitive. Les éléments encore utilisés ne pourront pas être supprimés.</DialogDescription>
            </DialogHeader>
            <form action={envoyer}>
              <input type="hidden" name="id" value={id} />
              <DialogBody>
                {etat !== refusAnnule && etat.erreur && <p role="alert" className="text-sm text-destructive">{etat.erreur}</p>}
              </DialogBody>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setRefusAnnule(etat); setArme(false); }} disabled={enCours}>Annuler</Button>
                <Button type="submit" variant="destructive" disabled={enCours}>{enCours ? "Suppression…" : "Confirmer la suppression"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
    </>
  );
}
