import { BANDES } from './adaptation';
import { CONFIG, validerConfig } from './config';

/** Vue souple de la configuration, pour fabriquer volontairement des configurations invalides. */
type Flou = {
  bandes: Record<string, Record<string, unknown>>;
  paliersKg: Record<string, unknown>;
  zonesGene: Record<string, unknown>;
};

describe('configuration d’adaptation', () => {
  it('le JSON par défaut est valide', () => {
    expect(() => validerConfig(structuredClone(CONFIG))).not.toThrow();
  });

  it('reprend les valeurs de la spec', () => {
    const b = CONFIG.bandes;
    expect(b['40-49']).toMatchObject({
      echauffementMin: 8,
      reposSupplementaireS: { lourd: 15, autre: 0 },
      deloadSemaines: [5, 6],
      recuperationH: 48,
      confortArticulaire: true,
    });
    expect(b['50-59']).toMatchObject({
      echauffementMin: 10,
      volumeFacteur: 0.875,
      deloadSemaines: [4, 5],
      remplacerImpactEleve: true,
      exerciceEquilibre: true,
      facteurPalier: 0.5,
    });
    expect(b['60+']).toMatchObject({ volumeFacteur: 0.8, dureeMaxMin: 45, remplacerImpactEleve: true });
    expect(b['30-39']).toMatchObject({ echauffementMin: 5, deloadSemaines: [6, 8] });
    expect(b['18-29']).toMatchObject({
      volumeFacteur: 1,
      reposSupplementaireS: { lourd: 0, autre: 0 },
      deloadSemaines: null,
    });
  });

  it('devient plus protectrice avec l’âge', () => {
    const l = BANDES.map((x) => CONFIG.bandes[x]);
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1]!,
        c = l[i]!;
      expect(c.echauffementMin).toBeGreaterThanOrEqual(a.echauffementMin);
      expect(c.volumeFacteur).toBeLessThanOrEqual(a.volumeFacteur);
      expect(c.reposSupplementaireS.lourd).toBeGreaterThanOrEqual(a.reposSupplementaireS.lourd);
      expect(c.facteurPalier).toBeLessThanOrEqual(a.facteurPalier);
    }
  });

  it('le niveau augmente le plafond de séries', () => {
    const n = CONFIG.niveaux;
    expect(n.debutant.seriesMax).toBeLessThan(n.intermediaire.seriesMax);
    expect(n.intermediaire.seriesMax).toBeLessThan(n.confirme.seriesMax);
  });

  it.each([
    ['tranche manquante', (c: Flou) => delete c.bandes['60+']],
    [
      'palier négatif',
      (c: Flou) => {
        c.paliersKg.barre = -1;
      },
    ],
    [
      'facteur de volume nul',
      (c: Flou) => {
        c.bandes['50-59']!.volumeFacteur = 0;
      },
    ],
    ['zone de gêne manquante', (c: Flou) => delete c.zonesGene.dos],
    [
      'deload mal formé',
      (c: Flou) => {
        c.bandes['40-49']!.deloadSemaines = [5];
      },
    ],
  ])('refuse une configuration invalide : %s', (_nom, abimer) => {
    const c = structuredClone(CONFIG) as unknown as Flou;
    abimer(c);
    expect(() => validerConfig(c)).toThrow();
  });
});
