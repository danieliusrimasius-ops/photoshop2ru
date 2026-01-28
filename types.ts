export type ToolType = 
  | 'move' 
  | 'marquee' 
  | 'lasso' 
  | 'brush' 
  | 'eraser' 
  | 'bucket' 
  | 'text' 
  | 'shape-rect' 
  | 'shape-circle' 
  | 'eyedropper';

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: string;
  canvas: HTMLCanvasElement; // Each layer has its own off-screen canvas
  x: number;
  y: number;
  width: number;
  height: number;
  type?: 'raster' | 'text';
  textData?: {
    text: string;
    color: string;
    fontSize: number;
  };
}

export interface AppState {
  width: number;
  height: number;
  scale: number;
  activeTool: ToolType;
  brushSize: number;
  brushColor: string;
  brushHardness: number;
  layers: Layer[];
  activeLayerId: string | null;
}

export interface Point {
  x: number;
  y: number;
}
