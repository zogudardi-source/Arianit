import React, { useRef, useEffect, useImperativeHandle, forwardRef, useState } from 'react';

export interface SignaturePadRef {
  clear: () => void;
  getSignatureDataURL: () => string | undefined;
  isEmpty: () => boolean;
}

const SignaturePad = forwardRef<SignaturePadRef>((props, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);

  const getContext = () => {
    const canvas = canvasRef.current;
    return canvas?.getContext('2d');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(ratio, ratio);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  const getEventCoordinates = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let clientX: number;
    let clientY: number;

    const nativeEvent = event.nativeEvent;

    if (window.TouchEvent && nativeEvent instanceof TouchEvent && nativeEvent.touches[0]) {
      clientX = nativeEvent.touches[0].clientX;
      clientY = nativeEvent.touches[0].clientY;
    } else if (nativeEvent instanceof MouseEvent) {
      clientX = nativeEvent.clientX;
      clientY = nativeEvent.clientY;
    } else {
      return null;
    }
    
    return [clientX - rect.left, clientY - rect.top];
  };


  const startDrawing = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const ctx = getContext();
    if (!ctx) return;

    const coords = getEventCoordinates(event);
    if (!coords) return;

    ctx.beginPath();
    ctx.moveTo(coords[0], coords[1]);
    setIsDrawing(true);
    setIsEmpty(false);
  };

  const draw = (event: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    
    const ctx = getContext();
    if (!ctx) return;
    
    const coords = getEventCoordinates(event);
    if (!coords) return;

    ctx.lineTo(coords[0], coords[1]);
    ctx.stroke();
  };

  const stopDrawing = () => {
    const ctx = getContext();
    if (!ctx) return;
    ctx.closePath();
    setIsDrawing(false);
  };
  
  useImperativeHandle(ref, () => ({
    clear: () => {
      const canvas = canvasRef.current;
      const ctx = getContext();
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setIsEmpty(true);
      }
    },
    getSignatureDataURL: () => {
      return canvasRef.current?.toDataURL('image/png');
    },
    isEmpty: () => {
        return isEmpty;
    }
  }));

  return (
    <div className="relative w-full h-64 md:h-80 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg cursor-crosshair touch-none overflow-hidden">
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className="w-full h-full"
      />
    </div>
  );
});

SignaturePad.displayName = "SignaturePad";

export default SignaturePad;
