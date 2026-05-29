export function NotificationsTab() {
  return (
    <div 
      style={{
        padding: '24px',
        color: '#aaa',
        backgroundColor: '#222'
      }}
    >
      <div 
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '300px'
        }}
      >
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔔</div>
        <p style={{ margin: '0', fontSize: '14px' }}>No notifications yet</p>
        <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#555' }}>
          You'll see updates here
        </p>
      </div>
    </div>
  );
}