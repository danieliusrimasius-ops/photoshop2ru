import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Layer, ToolType, Point } from '../types';

interface WorkspaceProps {
  width: number;
  height: number;
  zoom: number;
  activeTool: ToolType;
  activeLayerId: string | null;
  layers: Layer[];
  primaryColor: string;
  secondaryColor: string;
  brushSize: number;
  brushHardness: number;
  onLayerUpdate: (id: string, newLayer?: Partial<Layer>) => void;
  onUpdateLayerPos: (id: string, x: number, y: number) => void;
  onColorPick: (color: string) => void;
  onSaveHistory: () => void;
  onImageDrop: (file: File, x: number, y: number) => void;
  onAddTextLayer: (text: string, color: string, x: number, y: number, fontSize: number) => void;
  onUpdateTextLayer: (id: string, text: string, color: string, fontSize: number) => void;
  selection: {x: number, y: number, width: number, height: number} | null;
  onSelectionChange: (selection: {x: number, y: number, width: number, height: number} | null) => void;
}

const Workspace: React.FC<WorkspaceProps> = ({
  width,
  height,
  zoom,
  activeTool,
  activeLayerId,
  layers,
  primaryColor,
  secondaryColor,
  brushSize,
  brushHardness,
  onLayerUpdate,
  onUpdateLayerPos,
  onColorPick,
  onSaveHistory,
  onImageDrop,
  onAddTextLayer,
  onUpdateTextLayer,
  selection,
  onSelectionChange
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const ignoreBlurRef = useRef(false);
  
  const [isDragging, setIsDragging] = useState(false);
  const [lastPos, setLastPos] = useState<Point | null>(null);
  const [shapeStart, setShapeStart] = useState<Point | null>(null);
  // const [selection, setSelection] = useState<{x: number, y: number, width: number, height: number} | null>(null);
  const [textInput, setTextInput] = useState<{
    x: number, 
    y: number, 
    active: boolean, 
    layerId?: string,
    fontSize?: number,
    color?: string
  }>({ x: 0, y: 0, active: false });
  const [textValue, setTextValue] = useState('');
  const [cursorPos, setCursorPos] = useState<Point | null>(null);

  // Transform Controls State
  interface TransformState {
    active: boolean;
    handle: string | null; // 'tl', 't', 'tr', 'l', 'r', 'bl', 'b', 'br'
    startLayerState: { x: number, y: number, width: number, height: number } | null;
    startMouse: Point | null;
  }
  const [transform, setTransform] = useState<TransformState>({ 
    active: false, 
    handle: null,
    startLayerState: null,
    startMouse: null
  });


  // Compose all layers onto the main canvas
  const compose = useCallback(() => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background color (optional, photoshop grey)
    // ctx.fillStyle = '#1a1a1a';
    // ctx.fillRect(0, 0, canvas.width, canvas.height);

    layers.forEach(layer => {
      if (!layer.visible) return;
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode as GlobalCompositeOperation;
      
      // Use layer's width and height for scaling
      ctx.drawImage(layer.canvas, layer.x, layer.y, layer.width, layer.height);
    });
    
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'source-over';

    // Draw selection if exists
    if (selection) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(selection.x, selection.y, selection.width, selection.height);
      ctx.strokeStyle = '#000';
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = 4;
      ctx.strokeRect(selection.x, selection.y, selection.width, selection.height);
      ctx.setLineDash([]);
    }

    // Draw Transform Handles if active
    const activeLayer = layers.find(l => l.id === activeLayerId);
    if (activeTool === 'move' && activeLayer && !activeLayer.locked) {
      drawTransformHandles(ctx, activeLayer);
    }

  }, [layers, selection, activeTool, activeLayerId]);

  const drawTransformHandles = (ctx: CanvasRenderingContext2D, layer: Layer) => {
    const { x, y, width, height } = layer;
    const handleSize = 8 / zoom; // Scale handle size inversely with zoom so it remains constant visual size

    ctx.strokeStyle = '#0078d7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, width, height);

    const handles = [
      { x: x, y: y }, // tl
      { x: x + width/2, y: y }, // t
      { x: x + width, y: y }, // tr
      { x: x, y: y + height/2 }, // l
      { x: x + width, y: y + height/2 }, // r
      { x: x, y: y + height }, // bl
      { x: x + width/2, y: y + height }, // b
      { x: x + width, y: y + height } // br
    ];

    ctx.fillStyle = '#fff';
    handles.forEach(h => {
      ctx.fillRect(h.x - handleSize/2, h.y - handleSize/2, handleSize, handleSize);
      ctx.strokeRect(h.x - handleSize/2, h.y - handleSize/2, handleSize, handleSize);
    });
  };

  useEffect(() => {
    compose();
  }, [layers, compose]);

  const getMousePos = (e: React.MouseEvent | MouseEvent): Point => {
    if (!mainCanvasRef.current) return { x: 0, y: 0 };
    const rect = mainCanvasRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom
    };
  };

  const isOverHandle = (pos: Point, layer: Layer): string | null => {
    const { x, y, width, height } = layer;
    const handleSize = 10 / zoom; // Hit area slightly larger
    
    // Check handles
    // tl, t, tr
    if (Math.abs(pos.x - x) < handleSize && Math.abs(pos.y - y) < handleSize) return 'tl';
    if (Math.abs(pos.x - (x + width/2)) < handleSize && Math.abs(pos.y - y) < handleSize) return 't';
    if (Math.abs(pos.x - (x + width)) < handleSize && Math.abs(pos.y - y) < handleSize) return 'tr';
    
    // l, r
    if (Math.abs(pos.x - x) < handleSize && Math.abs(pos.y - (y + height/2)) < handleSize) return 'l';
    if (Math.abs(pos.x - (x + width)) < handleSize && Math.abs(pos.y - (y + height/2)) < handleSize) return 'r';

    // bl, b, br
    if (Math.abs(pos.x - x) < handleSize && Math.abs(pos.y - (y + height)) < handleSize) return 'bl';
    if (Math.abs(pos.x - (x + width/2)) < handleSize && Math.abs(pos.y - (y + height)) < handleSize) return 'b';
    if (Math.abs(pos.x - (x + width)) < handleSize && Math.abs(pos.y - (y + height)) < handleSize) return 'br';

    return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    
    const activeLayer = layers.find(l => l.id === activeLayerId);
    const pos = getMousePos(e);

    // Text tool
    if (activeTool === 'text') {
       if (textInput.active) {
         // Commit text if clicking elsewhere
         if (textValue.trim()) {
           if (textInput.layerId) {
             onUpdateTextLayer(textInput.layerId, textValue, textInput.color || primaryColor, textInput.fontSize || brushSize);
           } else {
             onAddTextLayer(textValue, primaryColor, textInput.x, textInput.y, brushSize);
           }
         }
         setTextValue('');
         ignoreBlurRef.current = true; // prevent blur from closing the new input
         // Don't just return. Proceed to open the new input at keys clicked position.
       } 
       
       const hitLayer = layers.slice().reverse().find(l => 
          l.visible && !l.locked && l.type === 'text' && 
          pos.x >= l.x && pos.x <= l.x + l.width &&
          pos.y >= l.y && pos.y <= l.y + l.height
       );
       
       if (hitLayer && hitLayer.textData) {
          // Calculate effective font size in case layer was resized
          const scale = hitLayer.height / (hitLayer.canvas.height || 1);
          setTextInput({ 
             x: hitLayer.x, 
             y: hitLayer.y, 
             active: true, 
             layerId: hitLayer.id,
             fontSize: hitLayer.textData.fontSize * scale,
             color: hitLayer.textData.color
          });
          setTextValue(hitLayer.textData.text);
       } else {
          setTextInput({ x: pos.x, y: pos.y, active: true, fontSize: brushSize, color: primaryColor });
       }
       
       return;
    }

    // Transform / Move Logic
    if (activeTool === 'move' && activeLayer && !activeLayer.locked) {
       // Check handles first
       const handle = isOverHandle(pos, activeLayer);
       if (handle) {
         setTransform({
           active: true,
           handle: handle,
           startLayerState: { x: activeLayer.x, y: activeLayer.y, width: activeLayer.width, height: activeLayer.height },
           startMouse: pos
         });
         return;
       }
    }

    setIsDragging(true);
    setLastPos(pos);

    if (activeTool === 'move') {
      // Just moving, assume clicking on layer body
    } else if (activeTool === 'marquee') {
      setShapeStart(pos);
      onSelectionChange(null);
    } else if (['shape-rect', 'shape-circle'].includes(activeTool)) {
      setShapeStart(pos);
    } else if (['brush', 'eraser'].includes(activeTool) && activeLayer && !activeLayer.locked) {
      draw(activeLayer, pos, pos);
      compose();
    } else if (activeTool === 'bucket' && activeLayer && !activeLayer.locked) {
      if (selection) {
        fillSelection(activeLayer, primaryColor, selection);
      } else {
        fill(activeLayer, primaryColor);
      }
      onSaveHistory(); // Save AFTER fill
      compose();
      onLayerUpdate(activeLayer.id);
    } else if (activeTool === 'eyedropper') {
      const canvas = mainCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
           // We need to sample from screen pixels, which might be scaled by zoom? 
           // getMousePos returns logical canvas coordinates.
           // Since we draw logically to canvas, getting pixel at pos.x, pos.y is correct.
           const pixel = ctx.getImageData(pos.x, pos.y, 1, 1).data;
           const color = `#${pixel[0].toString(16).padStart(2, '0')}${pixel[1].toString(16).padStart(2, '0')}${pixel[2].toString(16).padStart(2, '0')}`;
           onColorPick(color);
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    
    // Cursor updates
    const currentPos = getMousePos(e);
    setCursorPos(currentPos);
    if (activeTool === 'move' && layers.find(l => l.id === activeLayerId)) {
       const activeLayer = layers.find(l => l.id === activeLayerId)!;
       const handle = isOverHandle(currentPos, activeLayer);
       if (handle) {
          if (containerRef.current) containerRef.current.style.cursor = getResizeCursor(handle);
       } else {
          if (containerRef.current) containerRef.current.style.cursor = 'move';
       }
    } else {
       if (containerRef.current) containerRef.current.style.cursor = getCursor();
    }

    if (transform.active && transform.startLayerState && transform.startMouse) {
      // Handle resizing
      const dx = currentPos.x - transform.startMouse.x;
      const dy = currentPos.y - transform.startMouse.y;
      
      let { x, y, width, height } = transform.startLayerState;
      const h = transform.handle;

      if (h?.includes('r')) width += dx;
      if (h?.includes('l')) { x += dx; width -= dx; }
      if (h?.includes('b')) height += dy;
      if (h?.includes('t')) { y += dy; height -= dy; }

      // Constrain?
      // For now, allow negative width/height (will flip image)
      
      onLayerUpdate(activeLayerId!, { x, y, width, height });
      return;
    }

    if (!isDragging || !lastPos) return;
    
    const activeLayer = layers.find(l => l.id === activeLayerId);
    
    if (activeTool === 'move' && activeLayer && !activeLayer.locked) {
      const dx = currentPos.x - lastPos.x;
      const dy = currentPos.y - lastPos.y;
      onUpdateLayerPos(activeLayer.id, activeLayer.x + dx, activeLayer.y + dy);
    } else if (activeTool === 'marquee' && shapeStart) {
      onSelectionChange({
        x: Math.min(shapeStart.x, currentPos.x),
        y: Math.min(shapeStart.y, currentPos.y),
        width: Math.abs(currentPos.x - shapeStart.x),
        height: Math.abs(currentPos.y - shapeStart.y)
      });
    } else if (['brush', 'eraser'].includes(activeTool) && activeLayer && !activeLayer.locked) {
      draw(activeLayer, lastPos, currentPos);
      compose();
    } else if (['shape-rect', 'shape-circle'].includes(activeTool) && shapeStart) {
      compose(); // redraw base
      const canvas = mainCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.strokeStyle = primaryColor;
          ctx.fillStyle = primaryColor;
          ctx.lineWidth = 2;
          const x = Math.min(shapeStart.x, currentPos.x);
          const y = Math.min(shapeStart.y, currentPos.y);
          const w = Math.abs(currentPos.x - shapeStart.x);
          const h = Math.abs(currentPos.y - shapeStart.y);
          
          if (activeTool === 'shape-rect') {
            ctx.strokeRect(x, y, w, h);
          } else {
            ctx.beginPath();
            ctx.ellipse(x + w/2, y + h/2, w/2, h/2, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    setLastPos(currentPos);
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (transform.active) {
      setTransform({ ...transform, active: false, handle: null });
      if (activeLayerId) onSaveHistory(); // Save state after transform
      return;
    }

    if (isDragging) {
      const activeLayer = layers.find(l => l.id === activeLayerId);
      const currentPos = getMousePos(e);

      // Save history after MOVE / BRUSH / ERASER finished dragging
      if (activeTool === 'move' && activeLayer && !activeLayer.locked && lastPos && (lastPos.x !== currentPos.x || lastPos.y !== currentPos.y)) {
         onSaveHistory();
      } else if (['brush', 'eraser'].includes(activeTool) && activeLayer && !activeLayer.locked) {
         onSaveHistory();
      }

      // Draw shape on layer
      if (['shape-rect', 'shape-circle'].includes(activeTool) && shapeStart && activeLayer && !activeLayer.locked) {
        
        const ctx = activeLayer.canvas.getContext('2d');
        if (ctx) {
          ctx.strokeStyle = primaryColor;
          ctx.fillStyle = primaryColor;
          ctx.lineWidth = brushSize / 5;
          // Coordinates relative to layer. Requires scale awareness?
          // Since we paint directly on canvas, we need to map from logical pos to layer local pos.
          // BUT layer might be scaled!
          // We must take the drawn pixel coords and map them to the original canvas content.
          const scaleX = activeLayer.width / activeLayer.canvas.width;
          const scaleY = activeLayer.height / activeLayer.canvas.height;

          const gx = Math.min(shapeStart.x, currentPos.x);
          const gy = Math.min(shapeStart.y, currentPos.y);
          const gw = Math.abs(currentPos.x - shapeStart.x);
          const gh = Math.abs(currentPos.y - shapeStart.y);

          const lx = (gx - activeLayer.x) / scaleX;
          const ly = (gy - activeLayer.y) / scaleY;
          const lw = gw / scaleX;
          const lh = gh / scaleY;
          
          if (activeTool === 'shape-rect') {
            ctx.strokeRect(lx, ly, lw, lh);
          } else {
            ctx.beginPath();
            ctx.ellipse(lx + lw/2, ly + lh/2, lw/2, lh/2, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          onLayerUpdate(activeLayer.id);
          onSaveHistory(); // Save AFTER shape is drawn
        }
      }

      if (activeLayerId && activeTool !== 'marquee') onLayerUpdate(activeLayerId);
    }

    if (!isDragging) {
      setCursorPos(null);
    }
    setIsDragging(false);
    setLastPos(null);
    setShapeStart(null);
    compose();
  };

  const draw = (layer: Layer, from: Point, to: Point) => {
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;

    // Map global coords to local layer coords taking scale into account
    // layer.width is the display width, layer.canvas.width is the internal width
    // scale = display / internal
    const scaleX = layer.width / layer.canvas.width;
    const scaleY = layer.height / layer.canvas.height;
    
    // Safety check for 0
    if (scaleX === 0 || scaleY === 0) return;

    const fromX = (from.x - layer.x) / scaleX;
    const fromY = (from.y - layer.y) / scaleY;
    const toX = (to.x - layer.x) / scaleX;
    const toY = (to.y - layer.y) / scaleY;

    // Check if within selection (mapped to local layer?)
    // This is hard if layers are moved/scaled. 
    // Simplified: Check against global selection rect. But we are drawing in local space.
    // For simplicity in Lite version, ignore selection masking when drawing on scaled layers or just check against bounds logic roughly.

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Adjust brush size by scale? Usually brush size is in screen pixels, so dragging on zoomed/scaled layer should paint "same size on screen".
    // If scaleX < 1 (layer shrunk), stroke needs to be larger on internal canvas to appear 'brushSize' on screen.
    // Use average scale?
    const avgScale = (Math.abs(scaleX) + Math.abs(scaleY)) / 2;
    ctx.lineWidth = brushSize / avgScale;
    
    if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = primaryColor;
      
      if (brushHardness < 100) {
        ctx.shadowBlur = (100 - brushHardness) * 0.3;
        ctx.shadowColor = primaryColor;
      } else {
        ctx.shadowBlur = 0;
      }
    }

    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
  };

  const fill = (layer: Layer, color: string) => {
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, layer.canvas.width, layer.canvas.height);
  };

  const fillSelection = (layer: Layer, color: string, sel: {x: number, y: number, width: number, height: number}) => {
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;
    
    const scaleX = layer.width / layer.canvas.width;
    const scaleY = layer.height / layer.canvas.height;

    const lx = (sel.x - layer.x) / scaleX;
    const ly = (sel.y - layer.y) / scaleY;
    const lw = sel.width / scaleX;
    const lh = sel.height / scaleY;

    ctx.fillStyle = color;
    ctx.fillRect(lx, ly, lw, lh);
  };

  const clearSelection = useCallback(() => {
    onSelectionChange(null);
  }, [onSelectionChange]);

  // Clear selection on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSelection();
        setTextInput({ x: 0, y: 0, active: false });
        setTextValue('');
      }
      if (e.key === 'Delete' && selection && activeLayerId) {
        const activeLayer = layers.find(l => l.id === activeLayerId);
        if (activeLayer && !activeLayer.locked) {
          onSaveHistory();
          const ctx = activeLayer.canvas.getContext('2d');
          if (ctx) {
            const scaleX = activeLayer.width / activeLayer.canvas.width;
            const scaleY = activeLayer.height / activeLayer.canvas.height;

            const lx = (selection.x - activeLayer.x) / scaleX;
            const ly = (selection.y - activeLayer.y) / scaleY;
            const lw = selection.width / scaleX;
            const lh = selection.height / scaleY;
            
            ctx.clearRect(lx, ly, lw, lh);
            onLayerUpdate(activeLayer.id);
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selection, activeLayerId, layers, onSaveHistory, onLayerUpdate, clearSelection]);

  const getCursor = () => {
    switch (activeTool) {
      case 'move': return 'move';
      case 'text': return 'text';
      case 'eyedropper': return 'crosshair';
      case 'bucket': return 'crosshair';
      case 'marquee': return 'crosshair';
      case 'lasso': return 'crosshair';
      case 'brush': case 'eraser': return 'none';
      case 'shape-rect':
      case 'shape-circle': return 'crosshair';
      default: return 'crosshair';
    }
  };

  const getResizeCursor = (handle: string) => {
      switch(handle) {
          case 'tl': case 'br': return 'nwse-resize';
          case 'tr': case 'bl': return 'nesw-resize';
          case 't': case 'b': return 'ns-resize';
          case 'l': case 'r': return 'ew-resize';
          default: return 'move';
      }
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        // cast DragEvent to MouseEvent-like structure for getMousePos
        const rect = mainCanvasRef.current?.getBoundingClientRect();
        if (rect) {
            const x = (e.clientX - rect.left) / zoom;
            const y = (e.clientY - rect.top) / zoom;
            onImageDrop(file, x, y);
        }
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`flex-1 bg-[#1a1a1a] overflow-auto flex items-center justify-center p-8 relative`}
      onMouseUp={handleMouseUp}
      onMouseLeave={(e) => {
        handleMouseUp(e);
        setCursorPos(null);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleFileDrop}
    >
      <div 
        className="relative shadow-2xl canvas-checkerboard"
        style={{ 
          width: width * zoom, 
          height: height * zoom,
        }}
      >
        <canvas
          ref={mainCanvasRef}
          width={width}
          height={height}
          style={{ width: '100%', height: '100%', imageRendering: zoom > 2 ? 'pixelated' : 'auto' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
        />

        {/* Text Input Overlay */}
        {textInput.active && (
          <input
            type="text"
            autoFocus
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (textValue.trim()) {
                  if (textInput.layerId) {
                     onUpdateTextLayer(textInput.layerId, textValue, textInput.color || primaryColor, textInput.fontSize || brushSize);
                  } else {
                     onAddTextLayer(textValue, primaryColor, textInput.x, textInput.y, brushSize);
                  }
                }
                setTextValue('');
                setTextInput({ x: 0, y: 0, active: false });
              } else if (e.key === 'Escape') {
                setTextValue('');
                setTextInput({ x: 0, y: 0, active: false });
              }
            }}
            onBlur={() => {
              if (ignoreBlurRef.current) {
                ignoreBlurRef.current = false;
                return;
              }
              if (textValue.trim()) {
                  if (textInput.layerId) {
                     onUpdateTextLayer(textInput.layerId, textValue, textInput.color || primaryColor, textInput.fontSize || brushSize);
                  } else {
                     onAddTextLayer(textValue, primaryColor, textInput.x, textInput.y, brushSize);
                  }
              }
              setTextValue('');
              setTextInput({ x: 0, y: 0, active: false });
            }}
            className="absolute bg-black/30 border border-white/50 outline-none px-1 rounded"
            style={{
              left: textInput.x * zoom,
              top: textInput.y * zoom,
              fontSize: (textInput.fontSize || brushSize) * zoom,
              color: textInput.color || primaryColor,
              minWidth: Math.max(150, (textInput.fontSize || brushSize) * 5) * zoom,
              textShadow: '1px 1px 2px black, -1px -1px 2px black'
            }}
            placeholder="Введите текст..."
          />
        )}

        {/* Brush Cursor Overlay */}
        {cursorPos && (activeTool === 'brush' || activeTool === 'eraser') && (
           <div
             className="pointer-events-none absolute border border-gray-500 rounded-full box-border"
             style={{
               left: cursorPos.x * zoom - (brushSize * zoom) / 2,
               top: cursorPos.y * zoom - (brushSize * zoom) / 2,
               width: brushSize * zoom,
               height: brushSize * zoom,
               transform: 'translate(0, 0)', // Fix subpixel rendering sometimes
               borderColor: activeTool === 'eraser' ? '#fff' : '#000',
               boxShadow: '0 0 2px rgba(255,255,255,0.8)'
             }}
           />
        )}
      </div>
      
      {/* Info Panel */}
      <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-2 rounded text-xs pointer-events-none space-y-1 z-50">
        <div>Масштаб: {Math.round(zoom * 100)}%</div>
        <div>Холст: {width} × {height}</div>
        {selection && <div>Выделение: {Math.round(selection.width)} × {Math.round(selection.height)}</div>}
      </div>
    </div>
  );
};

export default Workspace;
