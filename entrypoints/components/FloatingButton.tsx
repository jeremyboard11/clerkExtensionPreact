// entrypoints/components/FloatingButton.tsx
import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';

interface FloatingButtonProps {
  onClick: (e: MouseEvent) => void;
}

export function FloatingButton({ onClick }: FloatingButtonProps) {
  const buttonX = useSignal(window.innerWidth - 80);
  const buttonY = useSignal(window.innerHeight - 80);
  const isDragging = useSignal(false);
  const dragStart = useSignal({ x: 0, y: 0 });
  const hasMoved = useSignal(false); // <-- Track actual displacement
  const isHovered = useSignal(false);

  const handleMouseDown = (e: MouseEvent) => {
    isDragging.value = true;
    hasMoved.value = false; // Reset on new click
    dragStart.value = {
      x: e.clientX - buttonX.value,
      y: e.clientY - buttonY.value
    };
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.value) return;

      let newX = e.clientX - dragStart.value.x;
      let newY = e.clientY - dragStart.value.y;

      const minX = 0;
      const maxX = window.innerWidth - 60;
      const minY = 0;
      const maxY = window.innerHeight - 60;

      newX = Math.max(minX, Math.min(maxX, newX));
      newY = Math.max(minY, Math.min(maxY, newY));

      // Only flag as a drag if the coordinates genuinely changed
      if (newX !== buttonX.value || newY !== buttonY.value) {
        hasMoved.value = true;
      }

      buttonX.value = newX;
      buttonY.value = newY;
    };

    const handleMouseUp = () => {
      // Small delay prevents drag state from swallowing the immediate click event
      setTimeout(() => {
        isDragging.value = false;
      }, 0);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <button 
      onMouseDown={handleMouseDown}
      onClick={(e) => {
        // Genuinely verify they weren't dragging around the screen
        if (!hasMoved.value) {
          onClick(e);
        }
      }}
      onMouseEnter={() => { isHovered.value = true; }}
      onMouseLeave={() => { isHovered.value = false; }}
      style={{
        position: 'fixed',
        left: `${buttonX.value}px`,
        top: `${buttonY.value}px`,
        width: '60px',
        height: '60px',
        borderRadius: '50%',
        backgroundColor: isHovered.value && !isDragging.value ? '#45a049' : '#4CAF50',
        color: 'white',
        border: 'none',
        cursor: isDragging.value ? 'grabbing' : 'grab',
        fontSize: '24px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
        zIndex: 9998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: isDragging.value ? 'none' : 'background-color 0.3s ease',
        userSelect: 'none'
      }}
    >
      ☰
    </button>
  );
}