// Fichier: App.tsx (Version finale, lit la date de simulation)

import React, { useState, useEffect, useMemo } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { Header } from './components/Header';
import { KpiCard } from './components/KpiCard';
import { DashboardCharts } from './components/DashboardCharts';
import { Loader } from './components/Loader';
import { SunIcon, WindIcon, DropletIcon, ZapIcon, ThermometerIcon } from './components/icons';
import { useTimeSimulation } from './hooks/useTimeSimulation';
import type { HourlyData } from './types'; // Assure-toi que types.ts est aussi à jour
import { supabase } from './services/supabase';

// Récupère les données en utilisant la colonne 'timestamp_simule'
const fetchDataForYear = async (supabaseClient: SupabaseClient, year: number, sensorName: string): Promise<HourlyData[]> => {
    const startDate = `${year}-01-01T00:00:00Z`;
    const endDate = `${year}-12-31T23:59:59Z`;

    const { data, error } = await supabaseClient
        .from('donnees_capteurs_reels')
        .select('*')
        .eq('nom_capteur', sensorName)
        // === MODIFICATION ICI ===
        .gte('timestamp_simule', startDate)
        .lte('timestamp_simule', endDate)
        .order('timestamp_simule', { ascending: true });
    // ========================

    if (error) {
        console.error('Error fetching Supabase data:', error);
        throw error;
    }
    return data as any; // On utilise 'any' car la structure est dynamique
};


const App: React.FC = () => {
    const [allData, setAllData] = useState<HourlyData[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedPlant, setSelectedPlant] = useState<string>('virtual_sensor_1');

    const SIMULATION_START_DATE = new Date('2022-01-01T00:00:00Z');
    const SIMULATION_END_DATE = new Date('2022-12-31T23:00:00Z');

    const { currentTime, isRunning, setCurrentTime, setIsRunning } = useTimeSimulation(SIMULATION_START_DATE, SIMULATION_END_DATE);

    useEffect(() => {
        const loadData = async () => {
            try {
                setIsLoading(true);
                setError(null);
                const data = await fetchDataForYear(supabase, 2022, selectedPlant);
                setAllData(data);
                if (data.length === 0) {
                    setError(`No data found for sensor '${selectedPlant}' in 2022. Is the Python script running?`);
                }
            } catch (err) {
                setError('Failed to fetch data from Supabase. Check console for details.');
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [selectedPlant]);

    const dataMap = useMemo(() => {
        const map = new Map<string, HourlyData>();
        allData.forEach((d: any) => {
            // === MODIFICATION ICI ===
            map.set(new Date(d.timestamp_simule).toISOString(), d);
            // ========================
        });
        return map;
    }, [allData]);

    const currentData: HourlyData | undefined = useMemo(() => {
        return dataMap.get(currentTime.toISOString());
    }, [currentTime, dataMap]);

    const dailyData = useMemo(() => {
        const dayStart = new Date(currentTime);
        dayStart.setUTCHours(0, 0, 0, 0);
        const dayEnd = new Date(dayStart);
        dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

        return allData.filter((d: any) => {
            // === MODIFICATION ICI ===
            const dDate = new Date(d.timestamp_simule);
            // ========================
            return dDate >= dayStart && dDate < dayEnd;
        });
    }, [currentTime, allData]);

    // ... (le reste du code est correct)

    const kpiValues = useMemo(() => {
        const dailyProduction = dailyData.reduce((sum, d) => sum + (d.power_output_mw || 0), 0);
        return {
            hourlyProduction: currentData?.power_output_mw ?? 0,
            dailyProduction: dailyProduction,
            humidity: currentData?.relative_humidity ?? 0,
            windSpeed: currentData?.wind_speed ?? 0,
            hourlyIrradiance: currentData?.ghi_agrivoltaic ?? 0,
            temperature: currentData?.temperature_air ?? 0,
        };
    }, [currentData, dailyData]);

    const handleDateChange = (date: Date) => { setIsRunning(false); const newDate = new Date(date); newDate.setUTCHours(currentTime.getUTCHours()); setCurrentTime(newDate); };
    const handleTimeChange = (hour: number) => { setIsRunning(false); const newTime = new Date(currentTime); newTime.setUTCHours(hour, 0, 0, 0); setCurrentTime(newTime); };
    const handleGoLive = () => { setIsRunning(true); };
    
    if (isLoading) { return <Loader message="Connecting to Supabase and fetching 2022 data..." />; }
    if (error) { return <div className="flex items-center justify-center h-screen bg-gray-900 text-red-400"><div className="text-center"><h1 className="text-2xl font-bold mb-4">An Error Occurred</h1><p>{error}</p></div></div>; }

    return (
        <div className="min-h-screen bg-gray-900 p-4 lg:p-6">
            <Header currentTime={currentTime} isRunning={isRunning} onDateChange={handleDateChange} onTimeChange={handleTimeChange} onGoLive={handleGoLive} onPlantChange={setSelectedPlant} selectedPlant={selectedPlant} />
            <main className="mt-6">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
                    <KpiCard title="Hourly Production" value={`${kpiValues.hourlyProduction.toFixed(2)} MW`} icon={<ZapIcon />} />
                    <KpiCard title="Daily Production" value={`${kpiValues.dailyProduction.toFixed(2)} MWh`} icon={<ZapIcon className="text-cyan-400"/>} />
                    <KpiCard title="Temperature" value={`${kpiValues.temperature.toFixed(1)} °C`} icon={<ThermometerIcon />} />
                    <KpiCard title="Humidity" value={`${kpiValues.humidity.toFixed(1)} %`} icon={<DropletIcon />} />
                    <KpiCard title="Wind Speed" value={`${kpiValues.windSpeed.toFixed(1)} m/s`} icon={<WindIcon />} />
                    <KpiCard title="Irradiance" value={`${kpiValues.hourlyIrradiance.toFixed(0)} W/m²`} icon={<SunIcon />} />
                </div>
                <div className="mt-6">
                     <DashboardCharts allData={allData} dailyData={dailyData} />
                </div>
            </main>
        </div>
    );
};

export default App;