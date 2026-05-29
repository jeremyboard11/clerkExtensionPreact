// entrypoints/thermoking.content.ts
import { logger } from '../utils/logger';

// --- TELEMETRY TYPE DEFINITIONS ---
interface TrailerZone {
    setPoint: number | null;
    returnAir: number | null;
    dischargeAir: number | null;
    active: any | null;
    operatingMode: string;
}

interface StandardizedTrailer {
    zones: {
        nose: TrailerZone;
        tail: TrailerZone;
    };
    ambientTemperature: number | null;
    ignitionStatus: string;
    reefer: any;
    updated: string;
    updatedMinutes: number | null;
    stationaryMinutes: number;
    position: string;
    coordinates: { lat: number; lng: number };
    trailerCode: string;
}

interface ThermokingTrailerPayload {
    vehicleName: string;
    stationary?: string;
    zones: Array<{
        setPoint?: string | number;
        returnAir?: string | number;
        dischargeAir?: string | number;
        active?: any;
    }>;
    operatingMode1: string;
    operatingMode2: string;
    ambientTemperature?: string | number;
    ignitionStatus: string;
    reefer: any;
    formattedDataDate: string;
    shortPosition: string;
    latitude: number;
    longitude: number;
}

interface AppSettings {
    scriptsEnabled?: boolean;
    devMode?: boolean;
    [key: string]: any;
}

// --- WXT CONTENT SCRIPT ENTRYPOINT ---
export default defineContentScript({
    // Replace this string array with your exact logistics tracking domain pattern matching rule
    matches: ["https://www.tracking.thermoking.com/Combo/v2/navigateToTrackAndTrace",
                "file:///*/@DEV/thermoking.html"],

    async main(ctx) {
        let appSettings: AppSettings = {};

        // ==========================================
        // DATA PROCESSING HELPERS
        // ==========================================
        function getNow(format?: 'long' | 'time'): string {
            const now = new Date();
            if (format === 'long') {
                return now.toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'long' });
            } else if (format === 'time') {
                return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });
            } else {
                const datePart = now.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
                const timePart = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
                return `${datePart} ${timePart}`;
            }
        }

        function standardizeTrailerData(data: { aaData: ThermokingTrailerPayload[] }): Record<string, StandardizedTrailer> {
            const parseFormattedDataDate = (value: string) => {
                const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})\s+(AM|PM)$/i);
                if (!match) return null;

                const [, month, day, year, hour, minute, second, period] = match;
                let h = Number(hour);
                const m = Number(minute);
                const s = Number(second);
                const y = 2000 + Number(year);

                if (period.toUpperCase() === 'PM' && h !== 12) h += 12;
                if (period.toUpperCase() === 'AM' && h === 12) h = 0;

                return new Date(y, Number(month) - 1, Number(day), h, m, s);
            };

            return data.aaData.reduce((acc, trailer) => {
                const trailerCode = trailer.vehicleName;
                
                // --- PARSE STATIONARY TIME TO MINUTES ---
                let stationaryMinutes = 0;
                if (trailer.stationary) {
                    const [hours, minutes, seconds] = trailer.stationary.split(':').map(Number);
                    const totalSeconds = (hours * 3600) + (minutes * 60) + seconds;
                    stationaryMinutes = Math.floor(totalSeconds / 60); 
                }

                const updatedTimestamp = parseFormattedDataDate(trailer.formattedDataDate);
                const updatedMinutes = updatedTimestamp
                    ? Math.round((Date.now() - updatedTimestamp.getTime()) / 60000)
                    : null;

                acc[trailerCode] = {
                    zones: {
                        "nose": {
                            setPoint: trailer.zones[0]?.setPoint ? parseInt(trailer.zones[0].setPoint as string, 10) : null,
                            returnAir: trailer.zones[0]?.returnAir ? parseInt(trailer.zones[0].returnAir as string, 10) : null,
                            dischargeAir: trailer.zones[0]?.dischargeAir ? parseInt(trailer.zones[0].dischargeAir as string, 10) : null,
                            active: trailer.zones[0]?.active ?? null,
                            operatingMode: trailer.operatingMode1,
                        },
                        "tail": {
                            setPoint: trailer.zones[1]?.setPoint ? parseInt(trailer.zones[1].setPoint as string, 10) : null,
                            returnAir: trailer.zones[1]?.returnAir ? parseInt(trailer.zones[1].returnAir as string, 10) : null,
                            dischargeAir: trailer.zones[1]?.dischargeAir ? parseInt(trailer.zones[1].dischargeAir as string, 10) : null,
                            active: trailer.zones[1]?.active ?? null,
                            operatingMode: trailer.operatingMode2,
                        }
                    },
                    ambientTemperature: trailer.ambientTemperature ? parseInt(trailer.ambientTemperature as string, 10) : null,
                    ignitionStatus: trailer.ignitionStatus,
                    reefer: trailer.reefer,
                    updated: trailer.formattedDataDate,
                    updatedMinutes,
                    stationaryMinutes: stationaryMinutes,
                    position: trailer.shortPosition,
                    coordinates: { lat: trailer.latitude, lng: trailer.longitude },
                    trailerCode: trailerCode
                };

                return acc;
            }, {} as Record<string, StandardizedTrailer>);
        }

        // ==========================================
        // MAIN PROCESSING ROUTER
        // ==========================================
        async function runTKData(type: string, data: any) {
            if (type === 'trailers') {
                const processedTrailers = standardizeTrailerData(data);
                
                // Securely store transformed payload map locally
                await chrome.storage.local.set({
                    thermokingTrailers: processedTrailers,
                    thermokingLastUpdate: Date.now()
                });
                
                logger.success(
                    `Updated trailer temperature data [${getNow()}]`, 
                    ...(appSettings.devMode ? [processedTrailers] : [])
                );
            }
        }

        // ==========================================
        // INITIALIZATION
        // ==========================================
        async function init() {
            // 2. Fetch runtime setting cache arrays
            const appSettingsResult = await chrome.storage.local.get('appSettings');
            appSettings = appSettingsResult.appSettings || {};

            if (!appSettings.scriptsEnabled) {
                logger.error("Clerk Extension is toggled off.");
                return;
            } else {
                logger.success("Clerk Extension is running.");
            }

            // 3. Register custom bridge thread listener channel
            window.addEventListener('THERMOKING_DATA_READY', (event: any) => {
                if (appSettings.devMode) {
                    logger.info("Thermoking data ready event received.");
                }
                const { type, response } = event.detail || {};
                runTKData(type, response);
            });

            // 4. Create and inject context element script configuration layer 
            const injectedScript = document.createElement('script');
            
            // Point target location precisely to WXT's unlisted output address
            injectedScript.src = chrome.runtime.getURL('/thermoking-context.js');
            
            // Point mock variables target to the unified public folder asset layout structure
            injectedScript.dataset.devThermokingDataUrl = chrome.runtime.getURL('/mock/dev-thermoking-data.json');
            injectedScript.dataset.appSettings = JSON.stringify(appSettings);
            
            // Unmount DOM node trace immediately upon successful main thread interpretation
            injectedScript.onload = () => injectedScript.remove();
            (document.head || document.documentElement).appendChild(injectedScript);
        }

        // Initialize execution routine
        await init();
    },
});