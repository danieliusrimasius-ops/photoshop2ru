import React, { useRef, useState } from 'react';
import { ToolType } from '../types';
import { Download, Upload, Undo2, Redo2, ZoomIn, ZoomOut, Layers, Merge, ChevronDown } from 'lucide-react';

interface TopBarProps {
  activeTool: ToolType;
  brushSize: number;
  brushHardness: number;
  zoom: number;
  onBrushSizeChange: (size: number) => void;
  onBrushHardnessChange: (hardness: number) => void;
  onZoomChange: (zoom: number) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownload: () => void;
  onFilter: (filter: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onMergeDown: () => void;
  onFlatten: () => void;
  onAddLayer: () => void;
}

const TopBar: React.FC<TopBarProps> = ({
  activeTool,
  brushSize,
  brushHardness,
  zoom,
  onBrushSizeChange,
  onBrushHardnessChange,
  onZoomChange,
  onUpload,
  onDownload,
  onFilter,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onMergeDown,
  onFlatten,
  onAddLayer
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const menus = [
    { 
      label: 'Файл', 
      items: [
        { label: 'Открыть изображение...', action: () => fileInputRef.current?.click() },
        { label: 'Сохранить как PNG', action: onDownload, shortcut: 'Ctrl+S' },
        { label: 'divider' },
        { label: 'Новый слой', action: onAddLayer },
      ] 
    },
    { 
      label: 'Редактирование', 
      items: [
        { label: 'Отменить', action: onUndo, shortcut: 'Ctrl+Z', disabled: !canUndo },
        { label: 'Повторить', action: onRedo, shortcut: 'Ctrl+Y', disabled: !canRedo },
      ] 
    },
    { 
      label: 'Изображение', 
      items: [
        { label: 'Яркость +', action: () => onFilter('brightness-up') },
        { label: 'Яркость −', action: () => onFilter('brightness-down') },
        { label: 'Контраст +', action: () => onFilter('contrast-up') },
        { label: 'Контраст −', action: () => onFilter('contrast-down') },
        { label: 'Насыщенность +', action: () => onFilter('saturate-up') },
        { label: 'Насыщенность −', action: () => onFilter('saturate-down') },
      ] 
    },
    { 
      label: 'Слой', 
      items: [
        { label: 'Новый слой', action: onAddLayer },
        { label: 'divider' },
        { label: 'Объединить с нижним', action: onMergeDown, shortcut: 'Ctrl+E' },
        { label: 'Выполнить сведение', action: onFlatten },
      ] 
    },
    { 
      label: 'Фильтр', 
      items: [
        { label: 'Чёрно-белое', action: () => onFilter('grayscale') },
        { label: 'Сепия', action: () => onFilter('sepia') },
        { label: 'Инверсия', action: () => onFilter('invert') },
        { label: 'divider' },
        { label: 'Размытие', action: () => onFilter('blur') },
        { label: 'Сдвиг оттенка', action: () => onFilter('hue-rotate') },
      ] 
    },
  ];

  return (
    <div className="flex flex-col w-full bg-ps-dark border-b border-ps-border shrink-0">
      {/* Menu Bar */}
      <div className="flex items-center px-1 h-8 text-xs text-ps-text select-none relative">
        <div className="flex items-center mr-4 font-bold text-sky-500 px-2">
           <div className="w-5 h-5 bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center rounded text-[10px] mr-1 font-bold">Ps</div>
           <span className="hidden sm:inline">Photoshop 2.0</span>
        </div>
        {menus.map((menu) => (
          <div 
            key={menu.label} 
            className="relative"
            onMouseEnter={() => openMenu && setOpenMenu(menu.label)}
          >
            <div 
              className={`px-3 py-1 cursor-pointer rounded-sm ${openMenu === menu.label ? 'bg-ps-accent text-white' : 'hover:bg-ps-hover'}`}
              onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
            >
              {menu.label}
            </div>
            {openMenu === menu.label && (
              <div 
                className="absolute top-full left-0 bg-ps-panel border border-ps-border shadow-xl rounded-sm py-1 min-w-[200px] z-50"
                onMouseLeave={() => setOpenMenu(null)}
              >
                {menu.items.map((item, idx) => (
                  item.label === 'divider' ? (
                    <div key={idx} className="border-t border-ps-border my-1" />
                  ) : (
                    <div
                      key={idx}
                      className={`px-4 py-1.5 flex items-center justify-between hover:bg-ps-accent hover:text-white cursor-pointer ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      onClick={() => {
                        if (!item.disabled && item.action) {
                          item.action();
                          setOpenMenu(null);
                        }
                      }}
                    >
                      <span>{item.label}</span>
                      {item.shortcut && <span className="text-gray-500 text-[10px] ml-4">{item.shortcut}</span>}
                      {item.submenu && <ChevronDown size={12} className="ml-2 -rotate-90" />}
                    </div>
                  )
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Options Bar */}
      <div className="flex items-center px-2 h-10 bg-ps-panel border-t border-ps-border gap-3 text-xs text-ps-text overflow-x-auto">
        {/* Quick Actions */}
        <div className="flex items-center border-r border-gray-600 pr-3 gap-1">
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 hover:bg-ps-hover rounded text-gray-300" 
                title="Открыть изображение"
            >
                <Upload size={16} />
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={onUpload} 
                className="hidden" 
                accept="image/*"
            />
            
            <button 
                onClick={onDownload}
                className="p-1.5 hover:bg-ps-hover rounded text-gray-300" 
                title="Сохранить как PNG"
            >
                <Download size={16} />
            </button>

            <div className="w-px h-5 bg-gray-600 mx-1" />
            
            <button 
                onClick={onUndo}
                disabled={!canUndo}
                className="p-1.5 hover:bg-ps-hover rounded text-gray-300 disabled:opacity-30" 
                title="Отменить (Ctrl+Z)"
            >
                <Undo2 size={16} />
            </button>
            <button 
                onClick={onRedo}
                disabled={!canRedo}
                className="p-1.5 hover:bg-ps-hover rounded text-gray-300 disabled:opacity-30" 
                title="Повторить (Ctrl+Y)"
            >
                <Redo2 size={16} />
            </button>
        </div>

        {/* Dynamic Tool Options */}
        {(activeTool === 'brush' || activeTool === 'eraser') && (
          <>
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Размер:</span>
              <input 
                type="range" 
                min="1" 
                max="200" 
                value={brushSize} 
                onChange={(e) => onBrushSizeChange(parseInt(e.target.value))}
                className="w-24 cursor-pointer accent-ps-accent"
              />
              <input 
                type="number" 
                value={brushSize}
                onChange={(e) => onBrushSizeChange(Math.max(1, Math.min(200, parseInt(e.target.value) || 1)))}
                className="w-12 bg-ps-dark border border-ps-border rounded px-1 text-center"
              />
              <div 
                className="rounded-full bg-white border border-gray-500" 
                style={{ width: Math.min(24, Math.max(4, brushSize/4)), height: Math.min(24, Math.max(4, brushSize/4)) }}
              />
            </div>
            <div className="w-px h-6 bg-gray-600" />
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Жёсткость:</span>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={brushHardness} 
                onChange={(e) => onBrushHardnessChange(parseInt(e.target.value))}
                className="w-20 cursor-pointer accent-ps-accent"
              />
              <span className="w-8">{brushHardness}%</span>
            </div>
          </>
        )}

        {activeTool === 'text' && (
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Размер шрифта:</span>
            <input 
              type="number" 
              value={brushSize}
              onChange={(e) => onBrushSizeChange(Math.max(8, Math.min(200, parseInt(e.target.value) || 20)))}
              className="w-16 bg-ps-dark border border-ps-border rounded px-2 text-center"
            />
            <span className="text-gray-500 italic ml-2">Кликните на холст для ввода текста</span>
          </div>
        )}

        {activeTool === 'move' && (
           <div className="flex items-center gap-2 text-gray-400">
             <span>Перетаскивайте слой мышкой</span>
           </div>
        )}

        {activeTool === 'marquee' && (
           <div className="flex items-center gap-2 text-gray-400">
             <span>Выделите область. Delete — удалить, G — залить</span>
           </div>
        )}

        {['shape-rect', 'shape-circle'].includes(activeTool) && (
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Толщина линии:</span>
            <input 
              type="range" 
              min="1" 
              max="50" 
              value={brushSize / 5} 
              onChange={(e) => onBrushSizeChange(parseInt(e.target.value) * 5)}
              className="w-20 cursor-pointer accent-ps-accent"
            />
            <span>{Math.round(brushSize / 5)}px</span>
          </div>
        )}

        {/* Zoom Controls */}
        <div className="ml-auto flex items-center gap-2 border-l border-gray-600 pl-3">
          <button onClick={() => onZoomChange(Math.max(0.1, zoom - 0.25))} className="p-1 hover:bg-ps-hover rounded">
            <ZoomOut size={16} />
          </button>
          <span className="w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => onZoomChange(Math.min(5, zoom + 0.25))} className="p-1 hover:bg-ps-hover rounded">
            <ZoomIn size={16} />
          </button>
          <select 
            value={zoom} 
            onChange={(e) => onZoomChange(parseFloat(e.target.value))}
            className="bg-ps-dark border border-ps-border rounded px-1 py-0.5"
          >
            <option value={0.25}>25%</option>
            <option value={0.5}>50%</option>
            <option value={1}>100%</option>
            <option value={1.5}>150%</option>
            <option value={2}>200%</option>
            <option value={3}>300%</option>
          </select>
        </div>
      </div>

      {/* Click outside to close menu */}
      {openMenu && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setOpenMenu(null)}
        />
      )}
    </div>
  );
};

export default TopBar;
