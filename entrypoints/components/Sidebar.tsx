import { useSignal } from '@preact/signals';
import { NotificationsTab } from './NotificationsTab';
import { TrailerTempsTab } from './TrailerTempsTab';

// Define the TypeScript properties for clean code safety
interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  trailerCards: any[];
  tempRules: Record<string, any>;
  appSettings: Record<string, any>;
}

export function Sidebar({ isOpen, onClose, trailerCards, tempRules, appSettings }: SidebarProps) {
  // Creating a component-scoped signal for active tab state
  const activeTab = useSignal('trailerTemps');

  return (
    <>
      <div 
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          height: '100vh',
          width: '512px',
          backgroundColor: '#222',
          boxShadow: '-2px 0 10px rgba(0,0,0,0.3)',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.3s ease-out',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
        }}
      >
        {/* Header */}
        <div 
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px 24px',
            borderBottom: '1px solid #444',
            backgroundColor: '#1a1a1a'
          }}
        >
          <h2 style={{ margin: '0', fontSize: '20px', fontWeight: 'bold', color: '#fff' }}>
            Dashboard
          </h2>
          <button 
            onClick={onClose}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#aaa'
            }}
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div 
          style={{
            display: 'flex',
            borderBottom: '1px solid #444',
            backgroundColor: '#1a1a1a'
          }}
        >
          <button
            onClick={() => { activeTab.value = 'notifications'; }}
            style={{
              flex: 1,
              padding: '14px 24px',
              border: 'none',
              backgroundColor: activeTab.value === 'notifications' ? '#2a2a2a' : 'transparent',
              borderBottom: activeTab.value === 'notifications' ? '3px solid #4CAF50' : 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: activeTab.value === 'notifications' ? 'bold' : 'normal',
              color: activeTab.value === 'notifications' ? '#4CAF50' : '#999',
              transition: 'all 0.2s ease'
            }}
          >
            Notifications
          </button>
          <button
            onClick={() => { activeTab.value = 'trailerTemps'; }}
            style={{
              flex: 1,
              padding: '14px 24px',
              border: 'none',
              backgroundColor: activeTab.value === 'trailerTemps' ? '#2a2a2a' : 'transparent',
              borderBottom: activeTab.value === 'trailerTemps' ? '3px solid #4CAF50' : 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: activeTab.value === 'trailerTemps' ? 'bold' : 'normal',
              color: activeTab.value === 'trailerTemps' ? '#4CAF50' : '#999',
              transition: 'all 0.2s ease'
            }}
          >
            Trailer Temps
          </button>
        </div>

        {/* Tab Content */}
        <div 
          style={{
            flex: 1,
            overflowY: 'auto',
            backgroundColor: '#222'
          }}
        >
          {activeTab.value === 'notifications' ? (
            <NotificationsTab />
          ) : (
            <TrailerTempsTab 
              trailerCards={trailerCards}
              tempRules={tempRules}
              appSettings={appSettings}
            />
          )}
        </div>
      </div>

      {/* Background Dimming Overlay */}
      <div 
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.3)',
          zIndex: 9998,
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.3s ease-out'
        }}
      />
    </>
  );
}