import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import Button from './Button';

interface SimpleCaptchaProps {
  onGenerated: (text: string) => void;
}

export interface SimpleCaptchaRef {
  regenerate: () => void;
}

const SimpleCaptcha = forwardRef<SimpleCaptchaRef, SimpleCaptchaProps>(({ onGenerated }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captchaTextRef = useRef('');

  const generateCaptcha = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let text = '';
    for (let i = 0; i < 6; i++) {
      text += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    captchaTextRef.current = text;
    onGenerated(text);
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Background
    ctx.fillStyle = '#f9fafb'; // bg-gray-50
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw text
    ctx.font = '30px Arial';
    ctx.fillStyle = '#374151'; // text-gray-700
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    for (let i = 0; i < text.length; i++) {
        const x = (canvas.width / 7) * (i + 1.5);
        const y = canvas.height / 2;
        ctx.save();
        ctx.translate(x, y);
        const rotation = (Math.random() - 0.5) * 0.4; // a bit of rotation
        ctx.rotate(rotation);
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
    }

    // Add noise lines
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.strokeStyle = '#d1d5db'; // gray-300
        ctx.stroke();
    }
  };

  useEffect(() => {
    generateCaptcha();
  }, []);
  
  useImperativeHandle(ref, () => ({
    regenerate: generateCaptcha,
  }));

  return (
    <div className="flex items-center gap-2">
      <canvas ref={canvasRef} width="200" height="50" className="border border-gray-300 rounded-lg" />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={generateCaptcha}
        aria-label="Neues CAPTCHA generieren"
      >
        &#x21bb;
      </Button>
    </div>
  );
});

SimpleCaptcha.displayName = "SimpleCaptcha";

export default SimpleCaptcha;
