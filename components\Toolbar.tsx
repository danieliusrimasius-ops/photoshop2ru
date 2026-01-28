import React from 'react';
import { 
  Move, MousePointer2, Lasso, Paintbrush, Eraser, PaintBucket, 
  Type, Square, Circle, Pipette, RefreshCw
} from 'lucide-react';
import { ToolType } from '../types';

interface ToolbarProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  primaryColor: string;
  secondaryColor: string;
  onPrimaryColorChange: (color: string) => void;
  onSecondaryColorChange: (color: string) => void;
}

const Toolbar: React.FC<ToolbarProps> = ({ 
  activeTool, 
  onSelectTool, 
  primaryColor, 
  secondaryColor,
  onPrimaryColorChange,
  onSecondaryColorChange
}) => {
  const tools: { id: ToolType; icon: React.ReactNode; label: string; shortcut: string }[] = [
    { id: 'move', icon: <Move size={18} />, label: 'Перемещение', shortcut: 'V' },
    { id: 'marquee', icon: <MousePointer2 size={18} />, label: 'Выделение', shortcut: 'M' },
    { id: 'lasso', icon: <Lasso size={18} />, label: 'Лассо', shortcut: 'L' },
    { id: 'brush', icon: <Paintbrush size={18} />, label: 'Кисть', shortcut: 'B' },
    { id: 'eraser', icon: <Eraser size={18} />, label: 'Ластик', shortcut: 'E' },
    { id: 'bucket', icon: <PaintBucket size={18} />, label: 'Заливка', shortcut: 'G' },
    { id: 'text', icon: <Type size={18} />, label: 'Текст', shortcut: 'T' },
    { id: 'shape-rect', icon: <Square size={18} />, label: 'Прямоугольник', shortcut: 'U' },
    { id: 'shape-circle', icon: <Circle size={18} />, label: 'Эллипс', shortcut: 'O' },
    { id: 'eyedropper', icon: <Pipette size={18} />, label: 'Пипетка', shortcut: 'I' },
  ];

  const swapColors = () => {
    const temp = primaryColor;
    onPrimaryColorChange(secondaryColor);
    onSecondaryColorChange(temp);
  };

  const resetColors = () => {
    onPrimaryColorChange('#000000');
    onSecondaryColorChange('#ffffff');
  };

  return (
    <div className="w-12 bg-ps-panel border-r border-ps-border flex flex-col items-center py-2 z-20 shrink-0">
      {tools.map((tool) => (
        <button
          key={tool.id}
          className={`w-10 h-10 flex items-center justify-center mb-0.5 rounded transition-all relative group ${
            activeTool === tool.id 
              ? 'bg-ps-accent text-white shadow-lg' 
              : 'text-ps-text hover:bg-ps-hover hover:text-white'
          }`}
          onClick={() => onSelectTool(tool.id)}
          title={`${tool.label} (${tool.shortcut})`}
        >
          {tool.icon}
          {/* Tooltip */}
          <div className="absolute left-12 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50 shadow-lg border border-gray-700">
            {tool.label} <span className="text-gray-400 ml-1">({tool.shortcut})</span>
          </div>
        </button>
      ))}

      {/* Color Selection */}
      <div className="mt-auto mb-2 flex flex-col items-center gap-2">
        <div className="relative w-9 h-9">
          {/* Secondary (background) color */}
          <input 
            type="color" 
            value={secondaryColor} 
            onChange={(e) => onSecondaryColorChange(e.target.value)}
            className="absolute bottom-0 right-0 w-5 h-5 border-2 border-gray-400 rounded cursor-pointer" 
            title="Фоновый цвет"
          />
          {/* Primary (foreground) color */}
          <input 
            type="color" 
            value={primaryColor}
            onChange={(e) => onPrimaryColorChange(e.target.value)}
            className="absolute top-0 left-0 w-6 h-6 border-2 border-white z-10 rounded cursor-pointer shadow-md" 
            title="Основной цвет"
          />
        </div>
        
        {/* Swap and Reset */}
        <div className="flex gap-1">
          <button 
            onClick={swapColors}
            className="text-gray-400 hover:text-white p-1 rounded hover:bg-ps-hover"
            title="Поменять цвета местами (X)"
          >
            <RefreshCw size={12} />
          </button>
          <button 
            onClick={resetColors}
            className="text-gray-400 hover:text-white p-1 rounded hover:bg-ps-hover text-[10px] font-bold"
            title="Сбросить цвета (D)"
          >
            D
          </button>
        </div>
      </div>
    </div>
  );
};

export default Toolbar;
