import { useMemo, useState, useEffect } from 'react';
import { fr } from '@/i18n/fr';
import { EnTete } from '@/ui/EnTete';
import { IconeProgression } from '@/ui/Icones';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart, Bar } from 'recharts';
import { PieChart, Pie } from 'recharts';
import { volumeSeance } from '@/domain/volume';
import { meilleur1RM } from '@/domain/rm';
import { sessionRepository } from '@/data/sessions';
import { useProfil } from '@/stores/profile';
import { useCatalogue } from '@/stores/bibliotheque';
import type { WorkoutSession } from '@/domain/types';

interface ChartDataPoint {
  mois: string;
  tonnage: number;
  rm1: number;
  series: number;
}

interface ExportData {
  sessions: WorkoutSession[];
  exportDate: string;
  version: string;
}

export function Progression() {
  const profil = useProfil((s) => s.profil);
  const catalogue = useCatalogue();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [exportData, setExportData] = useState<ExportData | null>(null);

  useEffect(() => {
    const load = async () => {
      const all = await sessionRepository.toutes();
      const terminees = all.filter(s => s.finished);
      setSessions(terminees);
    };
    load();
  }, []);

  const data = useMemo<ChartDataPoint[]>(() => {
    if (!profil) return [];

    const poidsCorps = 75; // TODO: Récupérer du profil lorsque disponible

    const grouped = sessions.reduce((acc, session) => {
      const date = new Date(session.date);
      const mois = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const volume = volumeSeance(session.items, catalogue, poidsCorps);
      const rm1s = session.items.flatMap(item => {
        const ex = catalogue[item.exerciseId];
        return ex ? [meilleur1RM(item.sets, ex)] : [];
      }).filter((rm): rm is number => rm !== null);
      const rm1 = rm1s.length > 0 ? Math.max(...rm1s) : 0;

      if (!acc[mois]) {
        acc[mois] = { tonnage: 0, rm1: 0, series: 0 };
      }
      acc[mois].tonnage += volume.tonnageKg;
      acc[mois].rm1 = Math.max(acc[mois].rm1, rm1);
      acc[mois].series += volume.series;

      return acc;
    }, {} as Record<string, { tonnage: number; rm1: number; series: number }>);

    const chartData = Object.entries(grouped)
      .map(([mois, { tonnage, rm1, series }]) => ({
        mois: mois,
        tonnage: Math.round(tonnage),
        rm1: Math.round(rm1),
        series: series
      }))
      .sort((a, b) => a.mois.localeCompare(b.mois));

    return chartData;
  }, [sessions, catalogue, profil]);

  const exportToJSON = () => {
    const exportData: ExportData = {
      sessions,
      exportDate: new Date().toISOString(),
      version: '1.0'
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;

    const dateStr = new Date().toISOString().split('T')[0] ?? new Date().toISOString().slice(0, 10);
    const exportName = fr.progression.export.fichier(dateStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportName);
    linkElement.click();
  };

  const importFromJSON = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData: ExportData = JSON.parse(e.target?.result as string);
        if (importedData.sessions && Array.isArray(importedData.sessions)) {
          setExportData(importedData);
          // Optionnel : fusionner avec les données existantes
          const merged = [...sessions, ...importedData.sessions.filter(s => !sessions.some(existing => existing.id === s.id))];
          setSessions(merged);
          // Sauvegarder dans IndexedDB
          merged.forEach(session => sessionRepository.sauverSession(session));
        }
      } catch (error) {
        console.error('Erreur lors de l\'importation:', error);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const maxTonnage = Math.max(...data.map(d => d.tonnage), 100);
  const maxRM = Math.max(...data.map(d => d.rm1), 0);
  const totalTonnage = data.reduce((sum, d) => sum + d.tonnage, 0);
  const totalSeries = data.reduce((sum, d) => sum + d.series, 0);

  const tonnageData = data.map(d => ({ mois: d.mois, tonnage: d.tonnage }));
  const rmData = data.map(d => ({ mois: d.mois, rm1: d.rm1 }));
  const seriesData = data.map(d => ({ mois: d.mois, series: d.series }));

  return (
    <section className="flex flex-col gap-6">
      <EnTete titre={fr.pages.progression.titre} />

      {data.length === 0 ? (
        <div className="hero flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-volt text-[rgb(14_26_22)]">
            <IconeProgression width={28} height={28} />
          </span>
          <p className="font-titre text-2xl font-bold uppercase leading-tight tracking-wide">
            {fr.pages.progression.vide}
          </p>
        </div>
      ) : (
        <>
          <div className="flex gap-4 mb-4">
            <button
              type="button"
              onClick={exportToJSON}
              className="btn-principal px-4 py-2"
            >
              {fr.progression.export.bouton}
            </button>
            <label className="btn-secondaire px-4 py-2 cursor-pointer">
              {fr.progression.import.bouton}
              <input
                type="file"
                accept=".json"
                onChange={importFromJSON}
                className="hidden"
              />
            </label>
          </div>

          {exportData && (
            <div className="carte p-3 bg-texte/5 rounded-forma mb-4">
              <p className="text-sm">
                {fr.progression.import.succes(
                  exportData.sessions.length,
                  new Date(exportData.exportDate).toLocaleDateString('fr-FR')
                )}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="carte p-4">
              <h3 className="font-titre text-lg font-bold uppercase mb-2">{fr.progression.stats.tonnageTotal}</h3>
              <p className="text-3xl font-bold text-volt">
                {totalTonnage} kg
              </p>
              <p className="text-sm text-texte/70">{fr.progression.stats.chargesDeplacees}</p>
            </div>

            <div className="carte p-4">
              <h3 className="font-titre text-lg font-bold uppercase mb-2">{fr.progression.stats.seriesEffectuees}</h3>
              <p className="text-3xl font-bold text-volt">
                {totalSeries}
              </p>
              <p className="text-sm text-texte/70">{fr.progression.stats.seriesValidees}</p>
            </div>

            <div className="carte p-4">
              <h3 className="font-titre text-lg font-bold uppercase mb-2">{fr.progression.stats.seancesTerminees}</h3>
              <p className="text-3xl font-bold text-volt">
                {sessions.length}
              </p>
              <p className="text-sm text-texte/70">{fr.progression.stats.seancesCompletes}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="carte p-4">
              <h3 className="font-titre text-xl font-bold uppercase tracking-wide mb-4">
                {fr.progression.graphiques.tonnage.titre}
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={tonnageData}
                    margin={{ top: 20, right: 30, left: 40, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="mois"
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis
                      domain={[0, Math.ceil(maxTonnage * 1.1)]}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} ${fr.progression.graphiques.tonnage.unite}`, fr.progression.graphiques.tonnage.tooltip]}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="tonnage"
                      stroke="#D4FF3A"
                      strokeWidth={2}
                      name={fr.progression.graphiques.tonnage.tooltip}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="carte p-4">
              <h3 className="font-titre text-xl font-bold uppercase tracking-wide mb-4">
                {fr.progression.graphiques.rm.titre}
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={rmData}
                    margin={{ top: 20, right: 30, left: 40, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="mois"
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis
                      domain={[0, Math.ceil(maxRM * 1.1)]}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} ${fr.progression.graphiques.rm.unite}`, fr.progression.graphiques.rm.tooltip]}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="rm1"
                      stroke="#0B5D4F"
                      strokeWidth={2}
                      name={fr.progression.graphiques.rm.tooltip}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="carte p-4">
              <h3 className="font-titre text-xl font-bold uppercase tracking-wide mb-4">
                {fr.progression.graphiques.series.titre}
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={seriesData}
                    margin={{ top: 20, right: 30, left: 40, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="mois"
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} ${fr.progression.graphiques.series.tooltip}`, fr.progression.graphiques.series.tooltip]}
                    />
                    <Legend />
                    <Bar
                      dataKey="series"
                      fill="#0B5D4F"
                      name={fr.progression.graphiques.series.tooltip}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="carte p-4">
              <h3 className="font-titre text-xl font-bold uppercase tracking-wide mb-4">
                {fr.progression.graphiques.repartition.titre}
              </h3>
              <div className="h-80">
                {data.length > 0 && (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.reduce((acc, curr) => {
                          const monthData = sessions.filter(s => {
                            const d = new Date(s.date);
                            return d.getFullYear() === new Date(curr.mois + '-01').getFullYear() &&
                                   d.getMonth() === new Date(curr.mois + '-01').getMonth();
                          });
                          const monthTonnage = monthData.reduce((sum, s) => {
                            const vol = volumeSeance(s.items, catalogue, 75);
                            return sum + vol.tonnageKg;
                          }, 0);
                          if (monthTonnage > 0) {
                            acc.push({ mois: curr.mois, tonnage: monthTonnage });
                          }
                          return acc;
                        }, [] as { mois: string; tonnage: number }[])
                        }
                        dataKey="tonnage"
                        nameKey="mois"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#D4FF3A"
                        label={({ mois, percent }) => fr.progression.graphiques.repartition.label(mois, percent * 100)}
                      />
                      <Tooltip formatter={(value) => [`${value} ${fr.progression.graphiques.repartition.unite}`, fr.progression.graphiques.repartition.tooltip]} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}