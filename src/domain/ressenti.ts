import { CONFIG, ZONES_GENE, type ConfigAdaptation } from './config';
import type { Ressenti, ZoneGene } from './types';

/**
 * Boucle de ressenti : si, parmi les dernières séances (chronologique, la plus récente en dernier),
 * « Trop dur » revient au moins `seuilTropDur` fois, on assouplit.
 */
export function doitAssouplir(ressentis: Ressenti[], config: ConfigAdaptation = CONFIG): boolean {
  const { fenetre, seuilTropDur } = config.ressenti;
  return ressentis.slice(-fenetre).filter((r) => r === 'trop_dur').length >= seuilTropDur;
}

/**
 * Zones signalées au moins `seuilGenesZone` fois (une entrée par signalement). L'appelant choisit la période
 * de référence. Ordre stable (celui de `ZONES_GENE`).
 */
export function zonesAlerte(genes: ZoneGene[], config: ConfigAdaptation = CONFIG): ZoneGene[] {
  return ZONES_GENE.filter((z) => genes.filter((g) => g === z).length >= config.ressenti.seuilGenesZone);
}
