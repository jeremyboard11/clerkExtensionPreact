import { useSignal } from '@preact/signals';
import { useState } from 'preact/hooks';
import { ComponentChildren } from 'preact';

interface QuickCopyProps {
  value: string;
  children?: ComponentChildren;
}

export function QuickCopy({ value, children }: QuickCopyProps) {
  const isCopied = useSignal(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = async (e: MouseEvent) => {
    // Prevent the click from bubbling up or triggering parent element events
    e.stopPropagation();

    if (!value || isCopied.value) return;

    try {
      await navigator.clipboard.writeText(value);
      isCopied.value = true;
      
      setTimeout(() => {
        isCopied.value = false;
      }, 1000);
    } catch (err) {
      console.warn('QuickCopy failed:', err);
    }
  };

  return (
    <span
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'inline-block',
        padding: '1px 4px',
        border: '1px dotted rgba(255, 255, 255, 0.3)',
        borderRadius: '4px',
        backgroundColor: isHovered ? 'rgba(5, 158, 71, 0.15)' : 'transparent',
        color: 'inherit',
        cursor: 'pointer',
        transition: 'background-color 0.2s ease, border-color 0.2s ease'
      }}
    >
      {isCopied.value ? 'Copied!' : (children || value)}
    </span>
  );
}