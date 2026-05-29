import { render } from 'preact';
import { useState, useEffect } from 'preact/hooks';

interface AppSettings {
  scriptsEnabled: boolean;
  prospero_tracking: boolean;
  prospero_lockdownReminders: boolean;
  prospero_closeRouteReminders: boolean;
  prospero_loadAssign: boolean;
  wms_batchCount: boolean;
  devMode: boolean;
  mockData: boolean;
  prospero_ffDoorReminders: boolean;
  prospero_commonStoresPriximity: boolean;
  prospero_repeatedDoors: boolean;
  prospero_notificationSnoozeMinutes: number;
  tempRules: {
    mix: { nose: number | null; tail: number | null };
    pdifrsh: { nose: number | null; tail: number | null };
    pdifrz: { nose: number | null; tail: number | null };
  };
}

const DEFAULT_RULES = {
  mix: { nose: -18, tail: 32 },
  pdifrsh: { nose: 32, tail: null },
  pdifrz: { nose: -18, tail: null }
};

function PopupApp() {
  const [currentView, setCurrentView] = useState<'main' | 'rules' | 'settings'>('main');
  const [settings, setSettings] = useState<AppSettings>({
    scriptsEnabled: false,
    prospero_tracking: false,
    prospero_lockdownReminders: false,
    prospero_closeRouteReminders: false,
    prospero_loadAssign: false,
    wms_batchCount: false,
    devMode: false,
    mockData: false,
    prospero_ffDoorReminders: false,
    prospero_commonStoresPriximity: false,
    prospero_repeatedDoors: false,
    prospero_notificationSnoozeMinutes: 3,
    tempRules: {
      mix: { nose: null, tail: null },
      pdifrsh: { nose: null, tail: null },
      pdifrz: { nose: null, tail: null }
    }
  });

  // Load configuration from local storage on mount
  useEffect(() => {
      chrome.storage.local.get('appSettings', (res) => {
          // 1. Cast the storage object safely using 'as Partial<AppSettings>'
          const stored = (res.appSettings || {}) as Partial<AppSettings>;

          // 2. TypeScript now perfectly understands that tempRules might exist here
          const storedRules = (stored.tempRules || {}) as NonNullable<AppSettings['tempRules']>;

          setSettings({
              scriptsEnabled: stored.scriptsEnabled ?? false,
              prospero_tracking: stored.prospero_tracking ?? false,
              prospero_lockdownReminders: stored.prospero_lockdownReminders ?? false,
              prospero_closeRouteReminders: stored.prospero_closeRouteReminders ?? false,
              prospero_loadAssign: stored.prospero_loadAssign ?? false,
              wms_batchCount: stored.wms_batchCount ?? false,
              devMode: stored.devMode ?? false,
              mockData: stored.mockData ?? false,
              prospero_ffDoorReminders: stored.prospero_ffDoorReminders ?? false,
              prospero_commonStoresPriximity: stored.prospero_commonStoresPriximity ?? false,
              prospero_repeatedDoors: stored.prospero_repeatedDoors ?? false,
              prospero_notificationSnoozeMinutes: stored.prospero_notificationSnoozeMinutes ?? 3,
              tempRules: {
                  mix: { ...DEFAULT_RULES.mix, ...storedRules.mix },
                  pdifrsh: { ...DEFAULT_RULES.pdifrsh, ...storedRules.pdifrsh },
                  pdifrz: { ...DEFAULT_RULES.pdifrz, ...storedRules.pdifrz }
              }
          });
      });
  }, []);

  // Helper method to update and sync settings properties
  const updateSetting = (key: keyof Omit<AppSettings, 'tempRules'>, value: any) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    chrome.storage.local.set({ appSettings: updated });
  };

  // Helper method to handle deeply nested numerical rule targets
  const updateTempRule = (group: 'mix' | 'pdifrsh' | 'pdifrz', key: 'nose' | 'tail', value: string) => {
    const parsedVal = value === '' ? null : parseFloat(value);
    const updated = {
      ...settings,
      tempRules: {
        ...settings.tempRules,
        [group]: {
          ...settings.tempRules[group],
          [key]: parsedVal
        }
      }
    };
    setSettings(updated);
    chrome.storage.local.set({ appSettings: updated });
  };

  return (
    <div style={{ width: '350px', height: '480px', fontFamily: "'Segoe UI', Arial, sans-serif", margin: 0, backgroundColor: '#f0f2f5', overflowY: 'auto', boxSizing: 'border-box' }}>
      
      {/* Global Style Rules Extracted From Original Template Markup */}
      <style>{`
        .view { padding: 16px; box-sizing: border-box; }
        .header { display: flex; align-items: center; margin-bottom: 15px; height: 40px; }
        .header h2 { margin: 0; font-size: 22px; color: #050505; }
        .back-btn { cursor: pointer; background: #e4e6eb; border: none; border-radius: 4px; font-size: 13px; padding: 6px 10px; margin-right: 12px; font-weight: 600; }
        .section-title { font-size: 11px; font-weight: 700; color: #65676b; text-transform: uppercase; margin: 15px 0 8px 4px; }
        .settings-row { display: flex; justify-content: space-between; align-items: center; background: #ffffff; padding: 12px 16px; margin-bottom: 2px; border-radius: 6px; border: 1px solid transparent; }
        .menu-row:hover { border-color: #2196F3; cursor: pointer; }
        .label-text { font-size: 14px; color: #050505; }
        .arrow-text { color: #bcc0c4; font-family: monospace; }
        .master-container { background: #ffffff; padding: 16px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; border-radius: 8px; border-left: 4px solid #2196F3; }
        .toggle-input { cursor: pointer; width: 16px; height: 16px; }
        .rule-group { background: #ffffff; padding: 12px; margin-bottom: 10px; border-radius: 8px; }
        .rule-row { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
        .rule-input { width: 60px; padding: 4px 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 13px; text-align: right; }
      `}</style>

      {/* VIEW: MAIN DASHBOARD PANEL */}
      {currentView === 'main' && (
        <div class="view">
          <div class="header"><h2>Clerk Extension</h2></div>
          <div class="master-container">
            <span class="label-text" style={{ fontWeight: 'bold' }}>Enable Clerk Extension</span>
            <input 
              type="checkbox" 
              class="toggle-input"
              checked={settings.scriptsEnabled} 
              onChange={(e) => updateSetting('scriptsEnabled', e.currentTarget.checked)}
            />
          </div>
          <div class="settings-row menu-row" onClick={() => setCurrentView('settings')}>
            <span class="label-text">Settings</span><span class="arrow-text">-&gt;</span>
          </div>
          <div class="settings-row menu-row" onClick={() => setCurrentView('rules')}>
            <span class="label-text">Rules</span><span class="arrow-text">-&gt;</span>
          </div>
        </div>
      )}

      {/* VIEW: TEMPERATURE RULES CONTROLS */}
      {currentView === 'rules' && (
        <div class="view">
          <div class="header">
            <button class="back-btn" onClick={() => setCurrentView('main')}>Back</button>
            <h2>Rules</h2>
          </div>
          
          {(['mix', 'pdifrsh', 'pdifrz'] as const).map((group) => (
            <div key={group}>
              <div class="section-title">{group}</div>
              <div class="rule-group">
                {(['nose', 'tail'] as const).map((zone) => (
                  <div class="rule-row" key={zone}>
                    <span class="label-text" style={{ textTransform: 'capitalize' }}>{zone}</span>
                    <input 
                      type="number" 
                      class="rule-input"
                      value={settings.tempRules[group][zone] ?? ''} 
                      onInput={(e) => updateTempRule(group, zone, e.currentTarget.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW: SUBSIDIARY TOGGLES PANEL */}
      {currentView === 'settings' && (
        <div class="view">
          <div class="header">
            <button class="back-btn" onClick={() => setCurrentView('main')}>Back</button>
            <h2>Settings</h2>
          </div>

          <div class="section-title">Prospero</div>
          {[
            { label: 'TracKing', key: 'prospero_tracking' },
            { label: 'Lockdown Reminders', key: 'prospero_lockdownReminders' },
            { label: 'Door Double Booked Reminders', key: 'prospero_repeatedDoors' },
            { label: 'Common Stores Staged Too Close Reminders', key: 'prospero_commonStoresPriximity' },
            { label: 'F&F Door Reminders', key: 'prospero_ffDoorReminders' },
            { label: 'Close Route Reminders', key: 'prospero_closeRouteReminders' },
            { label: 'Load Assignment Reminders', key: 'prospero_loadAssign' },
          ].map((item) => (
            <div class="settings-row" key={item.key}>
              <span class="label-text">{item.label}</span>
              <input 
                type="checkbox" 
                class="toggle-input"
                checked={!!(settings as any)[item.key]} 
                onChange={(e) => updateSetting(item.key as keyof Omit<AppSettings, 'tempRules'>, e.currentTarget.checked)}
              />
            </div>
          ))}

          <div class="settings-row">
            <span class="label-text">Notification Snooze Duration<br/>(in minutes)</span>
            <input 
              type="number" 
              class="rule-input" 
              min="1" max="10" 
              value={settings.prospero_notificationSnoozeMinutes}
              onInput={(e) => {
                let val = parseInt(e.currentTarget.value, 10);
                if (val > 10) val = 10;
                if (val < 1) val = 1;
                updateSetting('prospero_notificationSnoozeMinutes', isNaN(val) ? 3 : val);
              }}
            />
          </div>

          <div class="section-title">WMS</div>
          <div class="settings-row">
            <span class="label-text">Display Batch Count</span>
            <input 
              type="checkbox" 
              class="toggle-input"
              checked={settings.wms_batchCount} 
              onChange={(e) => updateSetting('wms_batchCount', e.currentTarget.checked)}
            />
          </div>

          <div class="section-title">Development</div>
          <div class="settings-row">
            <span class="label-text">Dev Mode</span>
            <input 
              type="checkbox" 
              class="toggle-input"
              checked={settings.devMode} 
              onChange={(e) => updateSetting('devMode', e.currentTarget.checked)}
            />
          </div>
          <div class="settings-row">
            <span class="label-text">Use Mock Data</span>
            <input 
              type="checkbox" 
              class="toggle-input"
              checked={settings.mockData} 
              onChange={(e) => updateSetting('mockData', e.currentTarget.checked)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

render(<PopupApp />, document.getElementById('app')!);