import { render } from 'preact';
import { useEffect } from 'preact/hooks';
import { signal } from '@preact/signals';

import { FloatingButton } from './components/FloatingButton';
import { Sidebar } from './components/Sidebar';
import { logger } from '../utils/logger';

// ======================================================
// GLOBAL STATE
// ======================================================

const sidebarOpen = signal(false);
const trailerCards = signal<any[]>([]);
const appSettings = signal<any>({});

// ======================================================
// CONSTANTS
// ======================================================

const STORAGE_KEYS = {
  APP_SETTINGS: 'appSettings',
  ROUTE_GROUPS: 'prosperoRouteGroups',
  STOP_LOCATIONS: 'prosperoStopLocations',
  TRAILERS: 'prosperoTrailers',
  THERMOKING_TRAILERS: 'thermokingTrailers',
};

const VALID_ROUTE_GROUPS = ['PDIFRSH', 'PDIFRZ', 'MIX'];

// ======================================================
// TIME HELPERS
// ======================================================

function getNow(format?: 'long' | 'time') {
  const now = new Date();

  if (format === 'long') {
    return now.toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'long' });
  }

  if (format === 'time') {
    return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });
  }

  const datePart = now.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
  const timePart = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  return `${datePart} ${timePart}`;
}

// ======================================================
// GENERIC HELPERS
// ======================================================

const cleanDoor = (door?: string) => door?.replace(/[A-Za-z]+$/, '') || '';

function formatRouteDate(isoString?: string) {
  if (!isoString) return '';
  const date = new Date(isoString);

  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}

async function loadMockJson(file: string) {
  return fetch(chrome.runtime.getURL(file)).then(r => r.json());
}

// ======================================================
// STORAGE HELPERS
// ======================================================

async function saveRouteGroups(filterCategories: any[]) {
  const routeGroupCategory = filterCategories.find(i => i?.code === 'RouteGroup');
  const routeGroups = Object.fromEntries(routeGroupCategory.filterEntry.map((e: any) => [e.id, e.desc]));

  await chrome.storage.local.set({ [STORAGE_KEYS.ROUTE_GROUPS]: routeGroups });
  logger.success(`Prospero route groups updated [${getNow()}].`);
  return routeGroups;
}

async function saveStopLocations(filterCategories: any[]) {
  const stopLocations = filterCategories
    .filter(i => i?.code === 'StoreStopLocations')
    .reduce((acc: any, cat: any) => {
      acc[cat.name] = cat.filterEntry.map((e: any) => e.desc);
      return acc;
    }, {});

  await chrome.storage.local.set({ [STORAGE_KEYS.STOP_LOCATIONS]: stopLocations });
  logger.success(`Prospero stop locations updated [${getNow()}].`);
  return stopLocations;
}

async function saveTrailers(trailers: any[]) {
  const processed = Object.fromEntries(
    trailers.map(t => [t.trailerId, { code: t.trailerCode, desc: t.trailerDesc, year: t.trailerYear }])
  );

  await chrome.storage.local.set({ [STORAGE_KEYS.TRAILERS]: processed });
  logger.success(`Prospero trailers updated [${getNow()}].`);
  return processed;
}

// ======================================================
// DATA ENSURE HELPERS
// ======================================================

async function ensureTrailerData() {
  const { [STORAGE_KEYS.TRAILERS]: trailers } = await chrome.storage.local.get(STORAGE_KEYS.TRAILERS);
  if (trailers) return trailers;

  logger.warning('Missing trailer data.');

  try {
    return await saveTrailers(await loadMockJson('/mock/dev-prospero-trailers.json'));
  } catch (e) {
    logger.error('Failed loading trailer data.', e);
    return {};
  }
}

async function ensureRouteData() {
  const storage = await chrome.storage.local.get([
    STORAGE_KEYS.ROUTE_GROUPS,
    STORAGE_KEYS.STOP_LOCATIONS,
  ]);

  let routeGroups = storage[STORAGE_KEYS.ROUTE_GROUPS];
  let stopLocations = storage[STORAGE_KEYS.STOP_LOCATIONS];

  if (routeGroups && stopLocations) return { routeGroups, stopLocations };

  logger.warning('Missing route group data.');

  try {
    const mockData = await loadMockJson('/mock/dev-prospero-routeGroupsStopsVendors.json');

    if (!routeGroups) routeGroups = await saveRouteGroups(mockData.filterCategory);
    if (!stopLocations) stopLocations = await saveStopLocations(mockData.filterCategory);
  } catch (e) {
    logger.error('Failed loading route data.', e);
  }

  return { routeGroups, stopLocations };
}

// ======================================================
// ROUTES
// ======================================================

function standardizeRoutes(routes: any[], routeGroups: any, trailers: any) {
  return routes
    .filter(r => VALID_ROUTE_GROUPS.includes(routeGroups[r.siteRouteGroupId]))
    .map(r => ({
      route: r.routeNum,
      shipment: r.customField03,
      routeGroup: routeGroups[r.siteRouteGroupId],
      door: cleanDoor(r.trailer1DoorNum),
      trailer: trailers[r.trailer1OutId]?.code || '',
      plannedDispatchDate: r.plannedDispatchDate,
      displayedDispatchDate: formatRouteDate(r.plannedDispatchDate),
      readyTime: r.trailer1ReadyTime,
      tripId: r.tripId,
      deliverySequence: r.deliverySequence,
    }));
}

// ======================================================
// PROCESS ROUTES (Create trailer cards, add notifications, etc)
// ======================================================

async function processRoutes(routes: any[]) {
  const { [STORAGE_KEYS.THERMOKING_TRAILERS]: thermoking }: { [STORAGE_KEYS.THERMOKING_TRAILERS]: any } =
    await chrome.storage.local.get(STORAGE_KEYS.THERMOKING_TRAILERS);

  const tempRules = appSettings.value.tempRules || {};

  trailerCards.value = routes
    .filter(r => {
      const rules = tempRules[r.routeGroup.toLowerCase()];
      if (!rules) return false;

      const hasRules = Object.values(rules).some(v => v != null);
      return hasRules && thermoking?.[r.trailer];
    })
    .map(r => ({
      trailerCode: r.trailer,
      routeData: r,
      trailerData: thermoking[r.trailer],
    }));
}

// ======================================================
// MAIN HANDLER
// ======================================================

async function handleProsperoData(type: string, data: any) {
  switch (type) {
    case 'routeGroupStopVendor':
      await saveRouteGroups(data.filterCategory);
      await saveStopLocations(data.filterCategory);
      break;

    case 'trailer':
      await saveTrailers(data);
      break;

    case 'listing': {
      const trailers = await ensureTrailerData();
      const { routeGroups } = await ensureRouteData();

      const routes = standardizeRoutes(data, routeGroups, trailers);

      if (appSettings.value.devMode) {
        logger.info(`Standardized routes [${getNow()}]`, routes);
      }

      await processRoutes(routes);
      break;
    }
  }
}

// ======================================================
// CONTEXT INJECTION
// ======================================================

function injectProsperoContext() {
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('prospero-context.js');

  script.dataset.devProsperoDataUrl = chrome.runtime.getURL('/mock/dev-prospero-data.json');
  script.dataset.devProsperoRouteGroupsStopsVendorsUrl =
    chrome.runtime.getURL('/mock/dev-prospero-routeGroupsStopsVendors.json');
  script.dataset.devProsperoTrailersUrl = chrome.runtime.getURL('/mock/dev-prospero-trailers.json');

  script.dataset.appSettings = JSON.stringify(appSettings.value);

  script.onload = () => script.remove();
  (document.head || document.documentElement).appendChild(script);
}

// ======================================================
// APP
// ======================================================

function App() {
  useEffect(() => {
    initializeApp();

    const handler = async (event: any) => {
      const detail = event.detail;
      if (!detail?.response) return;

      if (appSettings.value.devMode) {
        logger.info('Running prospero data.', detail.type);
      }

      await handleProsperoData(detail.type, detail.response);
    };

    window.addEventListener('PROSPERO_DATA_READY', handler);
    return () => window.removeEventListener('PROSPERO_DATA_READY', handler);
  }, []);

  return (
    <>
      <FloatingButton onClick={() => (sidebarOpen.value = !sidebarOpen.value)} />
      <Sidebar
        isOpen={sidebarOpen.value}
        onClose={() => (sidebarOpen.value = false)}
        trailerCards={trailerCards.value}
        tempRules={appSettings.value.tempRules || {}}
        appSettings={appSettings.value}
      />
    </>
  );
}

// ======================================================
// BOOTSTRAP
// ======================================================

async function initializeApp() {
  const { [STORAGE_KEYS.APP_SETTINGS]: settings } =
    await chrome.storage.local.get(STORAGE_KEYS.APP_SETTINGS);

  appSettings.value = settings || {};

  if (!appSettings.value.scriptsEnabled) {
    logger.error('Clerk Extension is toggled off.');
    return false;
  }

  logger.success('Clerk Extension is running.');
  injectProsperoContext();
  return true;
}

function mountApp() {
  const container = document.createElement('div');
  container.id = 'prospero-ui-root';
  document.body.appendChild(container);

  render(<App />, container);
}

export default defineContentScript({
  matches: [
    'https://web.prospero.com/hyvee/outbound/trip',
    'file:///*/@DEV/prospero.html',
  ],

  main() {
    if (document.body) return mountApp();
    document.addEventListener('DOMContentLoaded', mountApp, { once: true });
  },
});