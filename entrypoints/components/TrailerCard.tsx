import { useState } from 'preact/hooks';
import { QuickCopy } from './QuickCopy'; // Cleaned up .js extension

interface TrailerCardProps {
  trailerCode: string;
  routeData: Record<string, any>;
  trailerData: Record<string, any>;
  tempRules: Record<string, any>;
  appSettings: Record<string, any>;
}

export function TrailerCard({ trailerCode, routeData, trailerData, tempRules, appSettings }: TrailerCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const routeGroup = routeData?.routeGroup;
  const rulesForGroup = tempRules?.[routeGroup?.toLowerCase()];
  
  // Determine which zones to display based on appSettings.tempRules
  const zonesToShow: Array<'nose' | 'tail'> = [];
  if (rulesForGroup?.nose !== null && rulesForGroup?.nose !== undefined) {
    zonesToShow.push('nose');
  }
  if (rulesForGroup?.tail !== null && rulesForGroup?.tail !== undefined) {
    zonesToShow.push('tail');
  }

  // Helper function to check if setpoint should be red
  const isSetPointWarning = (zone: 'nose' | 'tail') => {
    const setPoint = trailerData?.zones?.[zone]?.setPoint;
    const tempRule = rulesForGroup?.[zone];
    if (setPoint == null || tempRule == null) return false;

    // For nose zone freezer (tempRule < 0), allow setpoints colder than the rule
    if (zone === 'nose' && tempRule < 0) {
      return setPoint > tempRule;
    }

    return setPoint !== tempRule;
  };

  // Helper function to check if discharge should be red
  const isDischargeWarning = (zone: 'nose' | 'tail') => {
    const tempRule = rulesForGroup?.[zone];
    const discharge = trailerData?.zones?.[zone]?.dischargeAir;
    
    if (discharge === null || discharge === undefined || tempRule == null) return false;
    
    // For negative tempRules (freezer): discharge must be <= -10
    if (tempRule < 0) {
      return discharge > -10;
    }
    // For positive tempRules (cooler): discharge must be <= (tempRule - 15)
    else {
      return discharge > tempRule || discharge < (tempRule - 15);
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string | number) => {
    if (!timestamp) return 'No data';
    const date = new Date(timestamp);
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${dateStr} ${time}`;
  };

  // Determine status configurations
  const status = 'active'; // 'active', 'complete', 'loading'
  const statusColors: Record<string, string> = {
    'active': '#4CAF50',
    'complete': '#2196F3',
    'loading': '#FFA500'
  };

  return (
    <div 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        backgroundColor: '#2a2a2a',
        border: isHovered ? '1px solid #DDD' : '1px solid #444',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '16px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease'
      }}
    >
      {/* Card Header */}
      <div 
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '16px'
        }}
      >
        <div>
          <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#fff', marginBottom: '4px' }}>
            Route: <QuickCopy value={routeData?.route}>{routeData?.route}</QuickCopy> - {routeData?.routeGroup}
          </div>
          <div style={{ fontSize: '16px', color: '#aaa' }}>
            Trailer: <QuickCopy value={trailerCode}>{trailerCode}</QuickCopy>
          </div>
          {routeData?.position && (
            <div style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>
              📍 {routeData.position}
            </div>
          )}
        </div>
        
        {/* Progress Pill Status Indicator */}
        <div 
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            backgroundColor: `${statusColors[status]}20',`,
            borderRadius: '6px',
            border: `1px solid ${statusColors[status]}40`
          }}
        >
          <div 
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: statusColors[status],
              animation: status === 'loading' ? 'pulse 1.5s ease-in-out infinite' : 'none'
            }}
          />
          <div 
            style={{
              fontSize: '12px',
              fontWeight: '600',
              color: statusColors[status],
              textTransform: 'uppercase'
            }}
          >
            {status === 'active' ? 'In Progress' : status === 'complete' ? 'Complete' : 'Loading'}
          </div>
        </div>
      </div>
      
      {/* Temperature Zones Grid View layout */}
      <div 
        style={{
          display: 'grid',
          gridTemplateColumns: zonesToShow.length > 1 ? '1fr 1fr' : '1fr',
          gap: '16px'
        }}
      >
        {zonesToShow.map(zone => {
          const currentZone = trailerData?.zones?.[zone];

          return (
            <div 
              key={zone}
              style={{
                backgroundColor: '#1a1a1a',
                borderRadius: '8px',
                padding: '12px',
                textAlign: 'center'
              }}
            >
              <div 
                style={{
                  fontSize: '20px',
                  textTransform: 'uppercase',
                  color: '#888',
                  fontWeight: '600',
                  marginBottom: '8px',
                  letterSpacing: '0.5px'
                }}
              >
                {zone}
              </div>
              <div 
                style={{
                  fontSize: '32px',
                  fontWeight: 'bold',
                  color: isSetPointWarning(zone) || currentZone?.setPoint === null ? '#ff4444' : '#4CAF50',
                  marginBottom: '6px'
                }}
              >
                {currentZone?.setPoint != null ? `${currentZone.setPoint}°` : 'INACTIVE'}
              </div>
              <div 
                style={{
                  fontSize: '12px',
                  color: '#666',
                  marginBottom: '8px'
                }}
              >
                Discharge:{' '}
                <span style={{ color: isDischargeWarning(zone) ? '#ff4444' : '#aaa', fontWeight: '600' }}>
                  {currentZone?.dischargeAir != null ? `${currentZone.dischargeAir}°` : '--'}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: '#888' }}>
                Mode: {currentZone?.operatingMode && !['Null', 'null'].includes(currentZone.operatingMode) ? currentZone.operatingMode : '--'}
              </div>
            </div>
          );
        })}
      </div>
        {/* trailer card footer */}
      <div 
        style={{
          marginTop: '16px',
          paddingTop: '12px',
          borderTop: '1px solid #444',
          fontSize: '14px',
          color: '#DDD',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>Stationary: <span>{trailerData?.stationaryMinutes || 0} minutes</span></div>
        <div>Updated: <span style={{color: trailerData?.updatedMinutes > 120 ? '#ff4444' : '#666', fontWeight: trailerData?.updatedMinutes > 120 ? '600' : '400'}}>{formatTimestamp(trailerData?.updated)}</span></div>
      </div>
    </div>
  );
}