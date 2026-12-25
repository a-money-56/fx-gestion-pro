'use client';

import React, { useRef, useState, useEffect } from 'react';

interface SignaturePadProps {
  onSignatureChange: (base64: string | null) => void;
  disabled?: boolean;
}

export default function SignaturePad({ onSignatureChange, disabled = false }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Initialiser le canvas au montage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Définir la résolution interne du canvas (indépendante du CSS)
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Fond blanc pour éviter les problèmes de transparence lors de l'export PDF
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    e.preventDefault(); // Empêche le scroll sur mobile
    setIsDrawing(true);
    
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || disabled) return;
    e.preventDefault();

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    setIsDrawing(false);

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.closePath();
    }

    // Exporter en Base64 dès qu'on arrête de dessiner
    exportSignature();
  };

  const exportSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Vérifier si le canvas est vide (optionnel, mais utile)
const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const isEmpty = !imageData.data.some((pixel, i) => i % 4 !== 3 && pixel > 0);

    if (isEmpty) {
      onSignatureChange(null);
    } else {
      onSignatureChange(canvas.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      onSignatureChange(null);
    }
  };

  return (
    <div className="w-full">
      <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl bg-white overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          className={`w-full h-[200px] cursor-crosshair ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        
        {!isDrawing && !disabled && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-30">
            <span className="text-gray-400 text-sm">Dessinez ici</span>
          </div>
        )}
      </div>
      
      {!disabled && (
        <div className="flex justify-end mt-2">
          <button 
            type="button"
            onClick={clearCanvas}
            className="text-xs text-red-600 hover:text-red-700 font-medium underline"
          >
            Effacer la signature
          </button>
        </div>
      )}
    </div>
  );
}