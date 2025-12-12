import React, { useEffect, useRef } from 'react';
import { Icon } from './icons';
import type { IconName } from '../design-service';

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  children: React.ReactNode;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, onClose, children }) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const style: React.CSSProperties = {
    position: 'fixed',
    top: y,
    left: x,
    zIndex: 1000,
  };

  return (
    <div ref={menuRef} style={style} className="bg-[#1F2437] border border-white/10 rounded-lg shadow-2xl p-2 animate-subtle-fade-in w-56">
      {children}
    </div>
  );
};

export const ContextMenuItem: React.FC<{ onClick: () => void; children: React.ReactNode, isDestructive?: boolean, icon?: IconName }> = ({ onClick, children, isDestructive, icon }) => {
    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onClick();
    };

    return (
        <button
            onClick={handleClick}
            className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-md text-sm ${isDestructive ? 'text-red-400 hover:bg-red-500/20' : 'text-gray-200 hover:bg-white/10'}`}
        >
            {icon && <Icon name={icon} className="w-5 h-5 flex-shrink-0" />}
            <span>{children}</span>
        </button>
    );
};
