import React, { useState, useRef, useEffect } from 'react';
import { Layer } from '../types';
import { Eye, EyeOff, Lock, Unlock, Trash2, Plus, Copy, ArrowUp, ArrowDown } from 'lucide-react';

interface LayerPanelProps {
  layers: Layer[];
  activeLayerId: string | null;
  onLayerSelect: (id: string) => void;
  onLayerVisibilityToggle: (id: string) => void;
  onLayerLockToggle: (id: string) => void;
  onLayerDelete: (id: string) => void;
  onLayerAdd: () => void;
  onLayerDuplicate: (id: string) => void;
  onLayerMove: (id: string, direction: 'up' | 'down') => void;
  onLayerReorder: (dragIndex: number, hoverIndex: number) => void;
  onOpacityChange: (id: string, opacity: number) => void;
  onBlendModeChange: (id: string, mode: string) => void;
  onLayerRename: (id: string, name: string) => void;
}

const LayerPanel: React.FC<LayerPanelProps> = ({
  layers,
  activeLayerId,
  onLayerSelect,
  onLayerVisibilityToggle,
  onLayerLockToggle,
  onLayerDelete,
  onLayerAdd,
  onLayerDuplicate,
  onLayerMove,
  onLayerReorder,
  onOpacityChange,
  onBlendModeChange,
  onLayerRename
}) => {
  const activeLayer = layers.find(l => l.id === activeLayerId);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [draggedLayerIndex, setDraggedLayerIndex] = useState<number | null>(null);
  const [panelWidth, setPanelWidth] = useState(280);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth > 200 && newWidth < 800) {
        setPanelWidth(newWidth);
      }
    };
    const handleMouseUp = () => setIsResizing(false);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  useEffect(() => {
    if (editingLayerId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingLayerId]);

  const handleStartRename = (layer: Layer) => {
    setEditingLayerId(layer.id);
    setEditName(layer.name);
  };

  const handleFinishRename = () => {
    if (editingLayerId && editName.trim()) {
      onLayerRename(editingLayerId, editName.trim());
    }
    setEditingLayerId(null);
    setEditName('');
  };

  // Generate thumbnail
  const getThumbnail = (layer: Layer) => {
    try {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 40;
      tempCanvas.height = 30;
      const ctx = tempCanvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(layer.canvas, 0, 0, 40, 30);
        return tempCanvas.toDataURL();
      }
    } catch {
      return '';
    }
    return '';
  };

  // Handle Drag Start
  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedLayerIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const onDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedLayerIndex === null) return;
    if (draggedLayerIndex === dropIndex) return;
    
    onLayerReorder(draggedLayerIndex, dropIndex);
    setDraggedLayerIndex(null);
  };


  return (
    <div 
      className="flex flex-col flex-none bg-ps-panel border-l border-ps-border select-none overflow-hidden relative"
      style={{ width: `${panelWidth}px` }}
    >
      {/* Resizer Handle */}
      <div 
        className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-ps-accent transition-colors z-50"
        onMouseDown={() => setIsResizing(true)}
      />

      {/* Panel Header */}
      <div className="bg-ps-dark px-3 py-1.5 text-xs font-bold text-gray-400 border-b border-ps-border uppercase tracking-wider flex items-center justify-between">
        <span>Слои</span>
        <span className="text-[10px] font-normal normal-case">{layers.length} слоёв</span>
      </div>

      {/* Layer Controls */}
      <div className="p-2 border-b border-ps-border space-y-2">
        <div className="flex items-center justify-between text-xs text-ps-text">
          <span>Режим:</span>
          <select 
            className="bg-ps-dark border border-ps-border rounded px-1 py-0.5 w-28 outline-none focus:border-ps-accent"
            value={activeLayer?.blendMode || 'source-over'}
            onChange={(e) => activeLayer && onBlendModeChange(activeLayer.id, e.target.value)}
            disabled={!activeLayer}
          >
            <option value="source-over">Обычный</option>
            <option value="multiply">Умножение</option>
            <option value="screen">Экран</option>
            <option value="overlay">Перекрытие</option>
            <option value="darken">Затемнение</option>
            <option value="lighten">Замена светлым</option>
            <option value="color-dodge">Осветление основы</option>
            <option value="color-burn">Затемнение основы</option>
            <option value="hard-light">Жёсткий свет</option>
            <option value="soft-light">Мягкий свет</option>
            <option value="difference">Разница</option>
            <option value="exclusion">Исключение</option>
            <option value="hue">Цветовой тон</option>
            <option value="saturation">Насыщенность</option>
            <option value="color">Цветность</option>
            <option value="luminosity">Яркость</option>
          </select>
        </div>
        <div className="flex items-center justify-between text-xs text-ps-text">
          <span>Непрозр.:</span>
          <div className="flex items-center gap-1">
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={(activeLayer?.opacity || 1) * 100}
              onChange={(e) => activeLayer && onOpacityChange(activeLayer.id, parseInt(e.target.value) / 100)}
              className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-ps-accent"
              disabled={!activeLayer}
            />
            <span className="w-10 text-right">{Math.round((activeLayer?.opacity || 1) * 100)}%</span>
          </div>
        </div>
      </div>

      {/* Layers List */}
      <div className="flex-1 overflow-y-auto">
        {layers.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            Нет слоёв
          </div>
        ) : (
          layers.map((layer, idx) => ({ layer, idx })).reverse().map(({ layer, idx }) => (
            <div 
              key={layer.id}
              draggable={!layer.locked} 
              onDragStart={(e) => onDragStart(e, idx)}
              onDragOver={(e) => onDragOver(e, idx)}
              onDrop={(e) => onDrop(e, idx)}
              className={`flex items-center h-14 px-2 border-b border-ps-border cursor-pointer group transition-colors ${
                activeLayerId === layer.id ? 'bg-ps-accent/30' : 'hover:bg-ps-hover'
              } ${draggedLayerIndex === idx ? 'opacity-50 border-white border-2 border-dashed' : ''}`}
              onClick={() => onLayerSelect(layer.id)}
              onDoubleClick={() => handleStartRename(layer)}
            >
              {/* Visibility */}
              <button 
                className="p-1 text-gray-400 hover:text-white shrink-0"
                onClick={(e) => { e.stopPropagation(); onLayerVisibilityToggle(layer.id); }}
                title={layer.visible ? 'Скрыть слой' : 'Показать слой'}
              >
                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} className="opacity-50" />}
              </button>
              
              {/* Thumbnail */}
              <div className="w-10 h-8 mx-2 bg-white border border-gray-600 canvas-checkerboard relative overflow-hidden shrink-0">
                <img 
                  src={getThumbnail(layer)} 
                  alt="" 
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>

              {/* Name */}
              {editingLayerId === layer.id ? (
                <input
                  ref={inputRef}
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={handleFinishRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleFinishRename();
                    if (e.key === 'Escape') {
                      setEditingLayerId(null);
                      setEditName('');
                    }
                  }}
                  className="flex-1 bg-ps-dark border border-ps-accent rounded px-1 py-0.5 text-sm text-white outline-none"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className={`flex-1 text-sm truncate ${activeLayerId === layer.id ? 'text-white' : 'text-gray-400'} select-none`}>
                  {layer.name}
                </span>
              )}

              {/* Lock */}
              <button
                className={`p-1 shrink-0 ${layer.locked ? 'text-yellow-500' : 'text-gray-500 opacity-0 group-hover:opacity-100'}`}
                onClick={(e) => { e.stopPropagation(); onLayerLockToggle(layer.id); }}
                title={layer.locked ? 'Разблокировать' : 'Заблокировать'}
              >
                {layer.locked ? <Lock size={12} /> : <Unlock size={12} />}
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Buttons */}
      <div className="h-10 border-t border-ps-border flex items-center justify-center px-2 bg-ps-dark gap-1">
        <button 
          className="hover:bg-ps-hover p-2 rounded text-gray-400 hover:text-white transition-colors" 
          title="Создать новый слой"
          onClick={onLayerAdd}
        >
          <Plus size={16} />
        </button>
        <button 
          className="hover:bg-ps-hover p-2 rounded text-gray-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed" 
          title="Дублировать слой"
          onClick={() => activeLayerId && onLayerDuplicate(activeLayerId)}
          disabled={!activeLayerId}
        >
          <Copy size={16} />
        </button>
        <button 
          className="hover:bg-ps-hover p-2 rounded text-gray-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed" 
          title="Поднять слой"
          onClick={() => activeLayerId && onLayerMove(activeLayerId, 'up')}
          disabled={!activeLayerId}
        >
          <ArrowUp size={16} />
        </button>
        <button 
          className="hover:bg-ps-hover p-2 rounded text-gray-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed" 
          title="Опустить слой"
          onClick={() => activeLayerId && onLayerMove(activeLayerId, 'down')}
          disabled={!activeLayerId}
        >
          <ArrowDown size={16} />
        </button>
        <div className="flex-1" />
        <button 
          className="hover:bg-red-600/50 p-2 rounded text-gray-400 hover:text-red-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" 
          title="Удалить слой"
          onClick={() => activeLayerId && onLayerDelete(activeLayerId)}
          disabled={!activeLayerId || layers.length <= 1}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

export default LayerPanel;
