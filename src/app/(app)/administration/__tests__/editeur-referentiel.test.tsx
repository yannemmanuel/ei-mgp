// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { EtatFormulaire, LigneReferentiel } from "../editeur-referentiel";

vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))

/**
 * L'éditeur commun aux référentiels, exercé dans un vrai DOM.
 *
 * ⚠️ LE DÉFAUT QUE CE FICHIER PROTÈGE N'ÉTAIT PAS UN AVERTISSEMENT DE CONSOLE.
 *
 * Base UI signalait « a component is changing the default value state of an uncontrolled
 * FieldControl after being initialized ». Derrière ce message, une corruption silencieuse : les
 * champs du formulaire sont NON CONTRÔLÉS et amorcés par `defaultValue`. React ignore un
 * `defaultValue` qui change sur un champ déjà monté — le DOM garde l'ancienne valeur.
 *
 * Le bouton « Modifier » est offert sur CHAQUE ligne, y compris pendant qu'on en édite une autre.
 * L'enchaînement était donc :
 *
 *   1. « Modifier » sur la ligne A — le formulaire montre les valeurs de A ;
 *   2. « Modifier » sur la ligne B — l'identifiant caché passe à B, car il est contrôlé…
 *      mais les champs affichent toujours A ;
 *   3. « Enregistrer » — la ligne B est écrasée par le libellé de la ligne A.
 *
 * Aucune erreur, aucun refus : le mauvais enregistrement aboutit. Les six écrans de référentiel
 * partagent ce composant.
 */
const inerte = async (): Promise<EtatFormulaire> => ({});

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const { EditeurReferentiel } = await import("../editeur-referentiel");

afterEach(cleanup);

describe('Rattachement conservé lors d’un ajout', () => {
  it('ne propose pas d’annuler ou fermer un enregistrement déjà en cours', async () => {
    let terminer!: (etat: EtatFormulaire) => void
    const attente = new Promise<EtatFormulaire>((resolve) => { terminer = resolve })
    const clavier = userEvent.setup()
    render(<EditeurReferentiel titre="Communes" colonnes={['Commune']} lignes={[]}
      champs={[{ type: 'texte', nom: 'libelle', libelle: 'Commune' }]}
      action={async () => attente} creationPossible />)
    await clavier.click(screen.getByRole('button', { name: 'Ajouter' }))
    await clavier.type(screen.getByLabelText('Commune'), 'Commune test')
    await clavier.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect((screen.getByRole('button', { name: 'Annuler' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Fermer le formulaire' }) as HTMLButtonElement).disabled).toBe(true)
    terminer({})
    await waitFor(() => expect((screen.getByRole('button', { name: 'Annuler' }) as HTMLButtonElement).disabled).toBe(false))
  })

  it('permet de choisir un groupe vide et le préremplit dans le formulaire', async () => {
    const clavier = userEvent.setup();
    render(<EditeurReferentiel titre="Communes" colonnes={['Région', 'Commune']} lignes={[]}
      champs={[{ type: 'liste', nom: 'regionId', libelle: 'Région', options: [{ valeur: '42', libelle: 'Région sans commune' }] }, { type: 'texte', nom: 'libelle', libelle: 'Commune' }]}
      champGroupe="regionId" optionsGroupes={[{ valeur: '42', libelle: 'Région sans commune' }]}
      action={inerte} creationPossible libelleCreation="Ajouter une commune" />);
    await clavier.selectOptions(screen.getByRole('combobox', { name: 'Filtrer communes' }), '42');
    await clavier.click(screen.getByRole('button', { name: 'Ajouter une commune' }));
    expect((screen.getByLabelText('Région') as HTMLSelectElement).value).toBe('42');
  });
});

const LIGNES: LigneReferentiel[] = [
  {
    id: "1",
    cellules: ["Première"],
    valeurs: { libelle: "Première", actif: true },
  },
  {
    id: "2",
    cellules: ["Seconde"],
    valeurs: { libelle: "Seconde", actif: false },
  },
];

function afficher() {
  render(
    <EditeurReferentiel
      titre="Référentiel de test"
      colonnes={["Libellé"]}
      lignes={LIGNES}
      champs={[
        {
          type: "texte",
          nom: "libelle",
          libelle: "Libellé",
          requis: true,
          max: 255,
        },
        { type: "booleen", nom: "actif", libelle: "Actif" },
      ]}
      action={inerte}
      creationPossible
      libelleCreation="Ajouter"
    />,
  );

  return userEvent.setup();
}

const champLibelle = () =>
  screen.getByLabelText(/Libellé/i) as HTMLInputElement;
const champActif = () => screen.getByLabelText("Actif") as HTMLInputElement;

/** Les boutons « Modifier » de chaque ligne, dans l'ordre du tableau. */
const boutonsModifier = () =>
  screen.getAllByRole("button", { name: /^Modifier / });

describe("⚠️ Changer de ligne en cours d’édition", () => {
  it("⚠️ recharge les champs avec les valeurs de la NOUVELLE ligne", async () => {
    /*
      Le cas qui reproduit la corruption. Sans remontage des champs, le second « Modifier »
      laissait « Première » affiché alors que l'identifiant soumis était celui de la seconde.
    */
    const clavier = afficher();

    await clavier.click(boutonsModifier()[0]);
    expect(champLibelle().value).toBe("Première");

    await clavier.click(screen.getByRole("button", { name: "Annuler" }));
    await clavier.click(boutonsModifier()[1]);

    await waitFor(() =>
      expect(
        champLibelle().value,
        "le formulaire affiche encore la ligne précédente : enregistrer écraserait la mauvaise",
      ).toBe("Seconde"),
    );

    // La case suit aussi : « Seconde » est inactive, « Première » ne l'était pas.
    expect(
      champActif().checked,
      "la case garde l’état de la ligne précédente",
    ).toBe(false);
  });

  it("⚠️ soumet bien l’identifiant de la ligne affichée", async () => {
    // La moitié qui rendait le défaut silencieux : l'identifiant, lui, est contrôlé et suivait
    // déjà. C'est l'écart entre les deux qui écrasait la mauvaise ligne.
    const clavier = afficher();

    await clavier.click(boutonsModifier()[0]);
    await clavier.click(screen.getByRole("button", { name: "Annuler" }));
    await clavier.click(boutonsModifier()[1]);

    const id = document.querySelector<HTMLInputElement>(
      'input[type="hidden"][name="id"]',
    );

    expect(
      id?.value,
      "l’identifiant soumis n’est pas celui de la ligne affichée",
    ).toBe("2");
    expect(champLibelle().value).toBe("Seconde");
  });

  it("vide les champs quand on ouvre la CRÉATION après une édition", async () => {
    /*
      Le même risque par l'autre bout : un formulaire de création pré-rempli avec la ligne qu'on
      venait d'éditer ferait créer un doublon sans qu'on s'en aperçoive — le libellé paraissant
      simplement « déjà saisi ».

      ⚠️ Le bouton « Ajouter » DISPARAÎT tant qu'une édition est ouverte : il faut annuler d'abord.
      Ce cas fige donc le chemin réellement atteignable, et vérifie qu'il repart propre.
    */
    const clavier = afficher();

    await clavier.click(boutonsModifier()[0]);
    expect(champLibelle().value).toBe("Première");

    await clavier.click(screen.getByRole("button", { name: "Annuler" }));
    await clavier.click(screen.getByRole("button", { name: "Ajouter" }));

    await waitFor(() =>
      expect(
        champLibelle().value,
        "le formulaire de création s’ouvre pré-rempli avec la ligne éditée",
      ).toBe(""),
    );
  });

  it("ne perd PAS une saisie en cours sur la même ligne", async () => {
    /*
      La contrepartie. Remonter les champs à chaque rendu effacerait ce qu'on est en train de
      taper : le composant se rerend à chaque frappe, et la saisie disparaîtrait lettre à lettre.
      Le remontage ne doit se produire QUE lorsque la ligne éditée change.
    */
    const clavier = afficher();

    await clavier.click(boutonsModifier()[0]);
    await clavier.clear(champLibelle());
    await clavier.type(champLibelle(), "Saisie en cours");

    expect(
      champLibelle().value,
      "la saisie a été effacée par un remontage intempestif",
    ).toBe("Saisie en cours");
  });
});

describe("Affichage des référentiels volumineux", () => {
  const communes: LigneReferentiel[] = Array.from({ length: 10 }, (_, index) => {
    const numero = index + 1;
    const region = numero <= 5 ? "Région A" : "Région B";
    return {
      id: String(numero),
      groupe: region,
      cellules: [region, `Commune ${numero}`],
      valeurs: { regionId: region, libelle: `Commune ${numero}`, actif: true },
    };
  });

  function afficherCommunes() {
    render(
      <EditeurReferentiel
        titre="Communes"
        colonnes={["Région", "Commune"]}
        lignes={communes}
        champs={[]}
        action={inerte}
        creationPossible={false}
        taillePage={4}
        libelleTousGroupes="Toutes les régions"
      />,
    );
    return userEvent.setup();
  }

  it("recherche, filtre par région et limite le nombre de lignes affichées", async () => {
    const clavier = afficherCommunes();

    expect(screen.getByText("Page 1 sur 3")).toBeDefined();
    expect(screen.queryAllByText("Commune 5")).toHaveLength(0);

    await clavier.selectOptions(screen.getByLabelText("Filtrer communes"), "Région B");
    expect(screen.getByText("5 résultats sur 10")).toBeDefined();
    expect(screen.getByText("Page 1 sur 2")).toBeDefined();

    await clavier.type(screen.getByLabelText("Rechercher dans communes"), "Commune 10");
    expect(screen.getByText("1 résultat sur 10")).toBeDefined();
    expect(screen.queryAllByText("Commune 10")).toHaveLength(2);
    expect(screen.queryAllByText("Commune 6")).toHaveLength(0);
  });
});
