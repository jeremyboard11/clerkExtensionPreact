import { TrailerCard } from './TrailerCard'; // Cleaned up .js extension

interface TrailerTempsTabProps {
  trailerCards: any[];
  tempRules: Record<string, any>;
  appSettings: Record<string, any>;
}

export function TrailerTempsTab({ trailerCards, tempRules, appSettings }: TrailerTempsTabProps) {
  
  // Helper to determine priority
  const getPriority = (card: any) => {
    const { routeData, trailerData } = card;
    const routeGroup = routeData?.routeGroup;
    const rulesForGroup = tempRules?.[routeGroup?.toLowerCase()];
    
    if (!rulesForGroup) return 3;

    const zonesToCheck: Array<'nose' | 'tail'> = [];
    if (rulesForGroup.nose !== null && rulesForGroup.nose !== undefined) zonesToCheck.push('nose');
    if (rulesForGroup.tail !== null && rulesForGroup.tail !== undefined) zonesToCheck.push('tail');

    let hasSetPointWarning = false;
    let hasDischargeWarning = false;

    for (const zone of zonesToCheck) {
      const zoneData = trailerData?.zones?.[zone];
      if (!zoneData) continue;

      const setPoint = zoneData.setPoint;
      const tempRule = rulesForGroup[zone];
      const discharge = zoneData.dischargeAir;

      // Setpoint warning logic
      let isSetPointWarn = false;
      if (zone === 'nose' && tempRule < 0) {
        isSetPointWarn = setPoint > tempRule;
      } else {
        isSetPointWarn = setPoint !== tempRule;
      }

      if (isSetPointWarn) {
        hasSetPointWarning = true;
        break; // Priority 1 found
      }

      // Discharge warning logic
      if (discharge !== null && discharge !== undefined) {
        let isDischargeWarn = false;
        if (tempRule < 0) {
          isDischargeWarn = discharge > -10;
        } else {
          isDischargeWarn = discharge > tempRule || discharge < (tempRule - 15);
        }
        if (isDischargeWarn) {
          hasDischargeWarning = true;
        }
      }
    }

    if (hasSetPointWarning) return 1;
    if (hasDischargeWarning) return 2;
    return 3;
  };

  // Memoize or compute the sorted list
  const sortedCards = trailerCards 
    ? [...trailerCards].sort((a, b) => {
        const pA = getPriority(a);
        const pB = getPriority(b);
        if (pA !== pB) return pA - pB;
        // Secondary sort by route number if priorities are equal
        return (a.routeData?.route || '').localeCompare(
          b.routeData?.route || '', 
          undefined, 
          { numeric: true }
        );
      }) 
    : [];

  return (
    <div 
      style={{
        padding: '24px',
        paddingTop: '12px',
        overflowY: 'auto',
        height: 'calc(100% - 60px)',
        backgroundColor: '#222'
      }}
    >
      {sortedCards && sortedCards.length > 0 ? (
        sortedCards.map(card => (
          <TrailerCard 
            key={card.trailerCode}
            trailerCode={card.trailerCode}
            routeData={card.routeData}
            trailerData={card.trailerData}
            tempRules={tempRules}
            appSettings={appSettings}
          />
        ))
      ) : (
        <div 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '300px',
            color: '#666'
          }}
        >
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>📭</div>
          <p style={{ margin: '0', fontSize: '14px' }}>No temperature data available</p>
          <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#555' }}>
            Load routes to see data
          </p>
        </div>
      )}
    </div>
  );
}