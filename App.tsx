import React, { useState, useEffect, useCallback } from 'react';
import { Layer, ToolType, Point } from './types';
import Toolbar from './components/Toolbar';
import TopBar from './components/TopBar';
import LayerPanel from './components/LayerPanel';
import Workspace from './components/Workspace';

const App: React.FC = () => {
  // State
  const [activeTool, setActiveTool] = useState<ToolType>('move');
  const [layers, setLayers] = useState<Layer[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [history, setHistory] = useState<Layer[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  // Canvas Settings
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const [zoom, setZoom] = useState(1);
  
  // Brush Settings
  const [primaryColor, setPrimaryColor] = useState('#000000');
  const [secondaryColor, setSecondaryColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(20);
  const [brushHardness, setBrushHardness] = useState(100);

  // Selection
  const [selection, setSelection] = useState<{x: number, y: number, width: number, height: number} | null>(null);

  // Initialize
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    const initialLayer: Layer = {
      id: 'background',
      name: 'Background',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      canvas: canvas,
      x: 0,
      y: 0,
      width: canvasSize.width,
      height: canvasSize.height
    };
    
    setLayers([initialLayer]);
    setActiveLayerId(initialLayer.id);
    addToHistory([initialLayer]);
  }, []);

  const addToHistory = (currentLayers: Layer[]) => {
    const deepClone = currentLayers.map(layer => {
      const newCanvas = document.createElement('canvas');
      newCanvas.width = layer.canvas.width;
      newCanvas.height = layer.canvas.height;
      const ctx = newCanvas.getContext('2d');
      if (ctx) ctx.drawImage(layer.canvas, 0, 0);
      return { ...layer, canvas: newCanvas };
    });

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(deepClone);
    if (newHistory.length > 10) newHistory.shift();
    setHistory(newHistory);
    setHistoryIndex(Math.min(newHistory.length - 1, 9));
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevLayers = history[historyIndex - 1];
      const restored = prevLayers.map(layer => {
        const newCanvas = document.createElement('canvas');
        newCanvas.width = layer.canvas.width;
        newCanvas.height = layer.canvas.height;
        const ctx = newCanvas.getContext('2d');
        if (ctx) ctx.drawImage(layer.canvas, 0, 0);
        return { ...layer, canvas: newCanvas };
      });
      setLayers(restored);
      setHistoryIndex(historyIndex - 1);
      if (!restored.find(l => l.id === activeLayerId)) {
        setActiveLayerId(restored[restored.length - 1]?.id || null);
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
       const nextLayers = history[historyIndex + 1];
       const restored = nextLayers.map(layer => {
        const newCanvas = document.createElement('canvas');
        newCanvas.width = layer.canvas.width;
        newCanvas.height = layer.canvas.height;
        const ctx = newCanvas.getContext('2d');
        if (ctx) ctx.drawImage(layer.canvas, 0, 0);
        return { ...layer, canvas: newCanvas };
      });
      setLayers(restored);
      setHistoryIndex(historyIndex + 1);
      if (!restored.find(l => l.id === activeLayerId)) {
        setActiveLayerId(restored[restored.length - 1]?.id || null);
      }
    }
  };

  const handleSaveHistory = () => addToHistory(layers);

  const handleLayerUpdate = (id: string, updates: Partial<Layer>) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const handleAddLayer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;
    
    const newLayer: Layer = {
      id: crypto.randomUUID(),
      name: `Layer ${layers.length + 1}`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      canvas: canvas,
      x: 0, 
      y: 0, 
      width: canvasSize.width, 
      height: canvasSize.height
    };
    
    const newLayers = [...layers, newLayer];
    setLayers(newLayers);
    setActiveLayerId(newLayer.id);
    addToHistory(newLayers);
  };

  const handleDeleteLayer = (id: string) => {
    const newLayers = layers.filter(l => l.id !== id);
    if (newLayers.length === 0) return;
    setLayers(newLayers);
    addToHistory(newLayers);
    if (activeLayerId === id) setActiveLayerId(newLayers[newLayers.length - 1].id);
  };

  const handleDuplicateLayer = (id: string) => {
    const layer = layers.find(l => l.id === id);
    if (!layer) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = layer.canvas.width;
    canvas.height = layer.canvas.height;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.drawImage(layer.canvas, 0, 0);
    
    const newLayer: Layer = {
      ...layer,
      id: crypto.randomUUID(),
      name: `${layer.name} copy`,
      canvas: canvas
    };
    
    const newLayers = [...layers];
    const index = newLayers.findIndex(l => l.id === id);
    newLayers.splice(index + 1, 0, newLayer);
    setLayers(newLayers);
    setActiveLayerId(newLayer.id);
    addToHistory(newLayers);
  };

  const handleLayerReorder = (dragIndex: number, hoverIndex: number) => {
    const newLayers = [...layers];
    const [moved] = newLayers.splice(dragIndex, 1);
    newLayers.splice(hoverIndex, 0, moved);
    setLayers(newLayers);
    addToHistory(newLayers);
  };

  const handleLayerMove = (id: string, direction: 'up' | 'down') => {
      const idx = layers.findIndex(l => l.id === id);
      if (idx === -1) return;
      const newLayers = [...layers];
      if (direction === 'up' && idx < layers.length - 1) {
          const temp = newLayers[idx];
          newLayers[idx] = newLayers[idx + 1];
          newLayers[idx + 1] = temp;
      } else if (direction === 'down' && idx > 0) {
          const temp = newLayers[idx];
          newLayers[idx] = newLayers[idx - 1];
          newLayers[idx - 1] = temp;
      }
      setLayers(newLayers);
      addToHistory(newLayers);
  };

  const handleUpdateLayerPos = (id: string, x: number, y: number) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, x, y } : l));
  };

  const handleImageDrop = (file: File, x: number, y: number) => {
      const img = new Image();
      img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) ctx.drawImage(img, 0, 0);

          const newLayer: Layer = {
              id: crypto.randomUUID(),
              name: file.name,
              visible: true,
              locked: false,
              opacity: 1,
              blendMode: 'normal',
              canvas: canvas,
              x: x, 
              y: y,
              width: img.width, 
              height: img.height
          };

          const newLayers = [...layers, newLayer];
          setLayers(newLayers);
          setActiveLayerId(newLayer.id);
          addToHistory(newLayers);
      };
      img.src = URL.createObjectURL(file);
  };

  const renderTextToCanvas = (text: string, color: string, fontSize: number): HTMLCanvasElement => {
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return document.createElement('canvas');
    
    tempCtx.font = `${fontSize}px Arial`;
    const metrics = tempCtx.measureText(text);
    const width = Math.ceil(metrics.width);
    const height = Math.ceil(fontSize * 1.2);
    
    const canvas = document.createElement('canvas');
    canvas.width = width || 1;
    canvas.height = height || 1;
    
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.font = `${fontSize}px Arial`;
        ctx.fillStyle = color;
        ctx.textBaseline = 'top';
        ctx.fillText(text, 0, 0);
    }
    return canvas;
  };

  const handleAddTextLayer = (text: string, color: string, x: number, y: number, fontSize: number) => {
    const canvas = renderTextToCanvas(text, color, fontSize);
    
    const newLayer: Layer = {
      id: crypto.randomUUID(),
      name: text.length > 15 ? text.substring(0, 15) + '...' : text,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      canvas: canvas,
      x: x, 
      y: y, 
      width: canvas.width, 
      height: canvas.height,
      type: 'text',
      textData: { text, color, fontSize }
    };
    
    const newLayers = [...layers, newLayer];
    setLayers(newLayers);
    setActiveLayerId(newLayer.id);
    addToHistory(newLayers);
  };

  const handleUpdateTextLayer = (id: string, text: string, color: string, fontSize: number) => {
      const layer = layers.find(l => l.id === id);
      if (!layer) return;

      const canvas = renderTextToCanvas(text, color, fontSize);
      
      const updates: Partial<Layer> = {
          name: text.length > 15 ? text.substring(0, 15) + '...' : text,
          canvas: canvas,
          width: canvas.width,
          height: canvas.height,
          textData: { text, color, fontSize }
      };

      const newLayers = layers.map(l => l.id === id ? { ...l, ...updates } : l);
      setLayers(newLayers);
      addToHistory(newLayers);
  };

  const handleFilter = (filterType: string) => {
    const activeLayer = layers.find(l => l.id === activeLayerId);
    if (!activeLayer || activeLayer.locked) return;

    // Save state before applying filter
    addToHistory(layers);

    const canvas = activeLayer.canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Apply filter logic
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Draw original to temp
    tempCtx.drawImage(canvas, 0, 0);

    // Filter mapping
    let filterString = 'none';
    switch (filterType) {
        case 'grayscale': filterString = 'grayscale(100%)'; break;
        case 'sepia': filterString = 'sepia(100%)'; break;
        case 'invert': filterString = 'invert(100%)'; break;
        case 'blur': filterString = 'blur(5px)'; break;
        case 'brightness-up': filterString = 'brightness(120%)'; break;
        case 'brightness-down': filterString = 'brightness(80%)'; break;
        case 'contrast-up': filterString = 'contrast(120%)'; break;
        case 'contrast-down': filterString = 'contrast(80%)'; break;
        case 'saturate-up': filterString = 'saturate(150%)'; break;
        case 'saturate-down': filterString = 'saturate(50%)'; break;
        case 'hue-rotate': filterString = 'hue-rotate(90deg)'; break;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = filterString;
    ctx.drawImage(tempCanvas, 0, 0);
    ctx.filter = 'none'; // Reset

    handleLayerUpdate(activeLayer.id, {}); // Trigger re-render
  };

  const handleDownload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvasSize.width;
      canvas.height = canvasSize.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
          layers.forEach(l => {
              if (l.visible) {
                  ctx.globalAlpha = l.opacity;
                  ctx.globalCompositeOperation = l.blendMode as GlobalCompositeOperation;
                  ctx.drawImage(l.canvas, l.x, l.y, l.width, l.height);
              }
          });
          const link = document.createElement('a');
          link.download = 'image.png';
          link.href = canvas.toDataURL();
          link.click();
      }
  };
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault();
        handleRedo();
      }
      // Transform (Ctrl+T)
      else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyT') {
        e.preventDefault();
        setActiveTool('move');
      }
      // Deselect (Ctrl+D)
      else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD') {
        e.preventDefault();
        setSelection(null);
      }
      // Delete Layer (Delete key)
      else if (e.code === 'Delete') {
          // If no active selection, delete active layer
          if (!selection && activeLayerId) {
             handleDeleteLayer(activeLayerId);
          }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history, selection, activeLayerId]); // Dependencies needed for closures in handleUndo/Redo
  return (
    <div className="flex flex-col h-screen bg-[#2d2d2d] text-gray-300 font-sans select-none overflow-hidden">
        <TopBar 
            activeTool={activeTool}
            brushSize={brushSize}
            brushHardness={brushHardness}
            zoom={zoom}
            onBrushSizeChange={setBrushSize}
            onBrushHardnessChange={setBrushHardness}
            onZoomChange={setZoom}
            onUpload={(e) => {
                if(e.target.files && e.target.files[0]) handleImageDrop(e.target.files[0], 0, 0);
            }}
            onDownload={handleDownload}
            onFilter={handleFilter}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={historyIndex > 0}
            canRedo={historyIndex < history.length - 1}
            onMergeDown={() => {}}
            onFlatten={() => {}}
            onAddLayer={handleAddLayer}
        />
        
        <div className="flex flex-1 overflow-hidden">
            <Toolbar 
                activeTool={activeTool}
                onSelectTool={setActiveTool}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                onPrimaryColorChange={setPrimaryColor}
                onSecondaryColorChange={setSecondaryColor}
            />
            
            <Workspace
                width={canvasSize.width}
                height={canvasSize.height}
                zoom={zoom}
                activeTool={activeTool}
                selection={selection}
                onSelectionChange={setSelection}
                activeLayerId={activeLayerId}
                layers={layers}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                onAddTextLayer={handleAddTextLayer}
                onUpdateTextLayer={handleUpdateTextLayer}
                brushSize={brushSize}
                brushHardness={brushHardness}
                onLayerUpdate={handleLayerUpdate}
                onUpdateLayerPos={handleUpdateLayerPos}
                onColorPick={setPrimaryColor}
                onSaveHistory={handleSaveHistory}
                onImageDrop={handleImageDrop}
            />
            
            <LayerPanel
                layers={layers}
                activeLayerId={activeLayerId}
                onLayerSelect={setActiveLayerId}
                onLayerVisibilityToggle={(id) => {
                    const l = layers.find(l => l.id === id);
                    if(l) { handleLayerUpdate(id, { visible: !l.visible }); handleSaveHistory(); }
                }}
                onLayerLockToggle={(id) => {
                   const l = layers.find(l => l.id === id);
                   if(l) { handleLayerUpdate(id, { locked: !l.locked }); handleSaveHistory(); }
                }}
                onLayerDelete={handleDeleteLayer}
                onLayerAdd={handleAddLayer}
                onLayerDuplicate={handleDuplicateLayer}
                onLayerMove={handleLayerMove}
                onLayerReorder={handleLayerReorder}
                onOpacityChange={(id, v) => handleLayerUpdate(id, { opacity: v })}
                onBlendModeChange={(id, v) => { handleLayerUpdate(id, { blendMode: v }); handleSaveHistory(); }}
                onLayerRename={(id, name) => { handleLayerUpdate(id, { name }); handleSaveHistory(); }}
            />
        </div>
    </div>
  );
};

export default App;
