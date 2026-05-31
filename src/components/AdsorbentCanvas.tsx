import { useEffect, useRef } from 'react';
import useSimulationStore from '../store/useSimulationStore';

const CANVAS_SIZE = 500;
const CENTER_X = CANVAS_SIZE / 2;
const CENTER_Y = CANVAS_SIZE / 2;
const PARTICLE_RADIUS = 220;

export default function AdsorbentCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const timeRef = useRef(0);
  
  const { amineSites, poreStructures, isRunning, metrics } = useSimulationStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      timeRef.current += 0.016;
      const time = timeRef.current;
      
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      
      drawBackground(ctx);
      drawParticleGlow(ctx, time);
      drawPoreStructures(ctx, poreStructures, time);
      drawParticleBorder(ctx, time);
      drawAmineSites(ctx, amineSites, time);
      
      animationRef.current = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [amineSites, poreStructures, isRunning, metrics.activeSites]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="rounded-2xl shadow-2xl"
        style={{ background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)' }}
      />
      <div className="absolute bottom-4 left-4 text-white/60 text-sm font-mono">
        吸附剂颗粒截面
      </div>
    </div>
  );
}

function drawBackground(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createRadialGradient(
    CENTER_X, CENTER_Y, 0,
    CENTER_X, CENTER_Y, PARTICLE_RADIUS + 50
  );
  gradient.addColorStop(0, 'rgba(22, 93, 255, 0.05)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
}

function drawParticleGlow(ctx: CanvasRenderingContext2D, time: number) {
  const pulseIntensity = 0.5 + Math.sin(time * 2) * 0.2;
  
  for (let i = 3; i >= 0; i--) {
    const radius = PARTICLE_RADIUS + i * 15;
    const alpha = (0.1 - i * 0.02) * pulseIntensity;
    
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(22, 93, 255, ${alpha})`;
    ctx.fill();
  }
}

function drawParticleBorder(ctx: CanvasRenderingContext2D, time: number) {
  const gradient = ctx.createRadialGradient(
    CENTER_X, CENTER_Y, PARTICLE_RADIUS - 5,
    CENTER_X, CENTER_Y, PARTICLE_RADIUS + 5
  );
  gradient.addColorStop(0, 'rgba(100, 150, 255, 0.3)');
  gradient.addColorStop(0.5, 'rgba(100, 150, 255, 0.8)');
  gradient.addColorStop(1, 'rgba(100, 150, 255, 0.1)');
  
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, PARTICLE_RADIUS, 0, Math.PI * 2);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 4;
  ctx.stroke();
  
  const innerGradient = ctx.createRadialGradient(
    CENTER_X, CENTER_Y, 0,
    CENTER_X, CENTER_Y, PARTICLE_RADIUS
  );
  innerGradient.addColorStop(0, 'rgba(30, 40, 60, 0.9)');
  innerGradient.addColorStop(0.7, 'rgba(20, 30, 50, 0.95)');
  innerGradient.addColorStop(1, 'rgba(15, 20, 35, 1)');
  
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, PARTICLE_RADIUS - 2, 0, Math.PI * 2);
  ctx.fillStyle = innerGradient;
  ctx.fill();
  
  const noiseIntensity = 0.03 + Math.sin(time * 1.5) * 0.01;
  for (let i = 0; i < 50; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * (PARTICLE_RADIUS - 20);
    const x = CENTER_X + Math.cos(angle) * dist;
    const y = CENTER_Y + Math.sin(angle) * dist;
    const size = Math.random() * 2 + 0.5;
    
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(100, 150, 200, ${noiseIntensity})`;
    ctx.fill();
  }
}

function drawPoreStructures(
  ctx: CanvasRenderingContext2D, 
  pores: { 
    id: number; 
    x: number; 
    y: number; 
    radius: number; 
    blockageLevel: number;
    vertices: { x: number; y: number }[];
  }[],
  time: number
) {
  pores.forEach(pore => {
    const offsetX = pore.x - 250 + CENTER_X;
    const offsetY = pore.y - 250 + CENTER_Y;
    
    ctx.beginPath();
    if (pore.vertices.length > 0) {
      ctx.moveTo(
        pore.vertices[0].x - 250 + CENTER_X,
        pore.vertices[0].y - 250 + CENTER_Y
      );
      for (let i = 1; i < pore.vertices.length; i++) {
        ctx.lineTo(
          pore.vertices[i].x - 250 + CENTER_X,
          pore.vertices[i].y - 250 + CENTER_Y
        );
      }
      ctx.closePath();
    } else {
      ctx.arc(offsetX, offsetY, pore.radius, 0, Math.PI * 2);
    }
    
    const blockageGradient = ctx.createRadialGradient(
      offsetX, offsetY, 0,
      offsetX, offsetY, pore.radius
    );
    
    const blockageColor = `rgba(255, 165, 2, ${pore.blockageLevel * 0.8})`;
    const emptyColor = 'rgba(50, 70, 100, 0.3)';
    
    if (pore.blockageLevel > 0) {
      blockageGradient.addColorStop(0, blockageColor);
      blockageGradient.addColorStop(pore.blockageLevel * 0.8, blockageColor);
      blockageGradient.addColorStop(pore.blockageLevel, emptyColor);
      blockageGradient.addColorStop(1, emptyColor);
    } else {
      blockageGradient.addColorStop(0, 'rgba(80, 120, 180, 0.15)');
      blockageGradient.addColorStop(1, 'rgba(50, 70, 100, 0.1)');
    }
    
    ctx.fillStyle = blockageGradient;
    ctx.fill();
    
    ctx.strokeStyle = `rgba(100, 150, 200, ${0.3 + pore.blockageLevel * 0.3})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    if (pore.blockageLevel > 0.3) {
      const particleCount = Math.floor(pore.blockageLevel * 8);
      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * pore.radius * pore.blockageLevel;
        const px = offsetX + Math.cos(angle) * dist;
        const py = offsetY + Math.sin(angle) * dist;
        const size = 1 + Math.random() * 2;
        
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 180, 50, ${0.6 + Math.sin(time * 3 + i) * 0.2})`;
        ctx.fill();
      }
    }
  });
}

function drawAmineSites(
  ctx: CanvasRenderingContext2D, 
  sites: { 
    id: number; 
    x: number; 
    y: number; 
    active: boolean;
    deactivationProgress: number;
    oxidationLevel?: number;
  }[],
  time: number
) {
  sites.forEach(site => {
    const offsetX = site.x - 250 + CENTER_X;
    const offsetY = site.y - 250 + CENTER_Y;
    
    const baseRadius = 3.5;
    const glowRadius = baseRadius + 6 + Math.sin(time * 4 + site.id) * 2;
    
    if (site.oxidationLevel && site.oxidationLevel > 0.5) {
      const glowGradient = ctx.createRadialGradient(
        offsetX, offsetY, 0,
        offsetX, offsetY, glowRadius * 0.8
      );
      glowGradient.addColorStop(0, 'rgba(168, 85, 247, 0.5)');
      glowGradient.addColorStop(0.5, 'rgba(168, 85, 247, 0.15)');
      glowGradient.addColorStop(1, 'rgba(168, 85, 247, 0)');
      
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, glowRadius * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = glowGradient;
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, baseRadius * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = '#a855f7';
      ctx.fill();
      
      ctx.strokeStyle = 'rgba(100, 50, 150, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(offsetX - 3, offsetY);
      ctx.lineTo(offsetX + 3, offsetY);
      ctx.moveTo(offsetX, offsetY - 3);
      ctx.lineTo(offsetX, offsetY + 3);
      ctx.stroke();
    } else if (site.active) {
      const glowGradient = ctx.createRadialGradient(
        offsetX, offsetY, 0,
        offsetX, offsetY, glowRadius
      );
      glowGradient.addColorStop(0, 'rgba(0, 255, 136, 0.6)');
      glowGradient.addColorStop(0.5, 'rgba(0, 255, 136, 0.2)');
      glowGradient.addColorStop(1, 'rgba(0, 255, 136, 0)');
      
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, glowRadius, 0, Math.PI * 2);
      ctx.fillStyle = glowGradient;
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, baseRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#00ff88';
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(offsetX - 1, offsetY - 1, baseRadius * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 255, 220, 0.8)';
      ctx.fill();
    } else {
      const fadeRadius = baseRadius * (1 - site.deactivationProgress * 0.3);
      
      const glowGradient = ctx.createRadialGradient(
        offsetX, offsetY, 0,
        offsetX, offsetY, glowRadius * 0.6
      );
      glowGradient.addColorStop(0, 'rgba(255, 71, 87, 0.4)');
      glowGradient.addColorStop(0.5, 'rgba(255, 71, 87, 0.1)');
      glowGradient.addColorStop(1, 'rgba(255, 71, 87, 0)');
      
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, glowRadius * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = glowGradient;
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, fadeRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#ff4757';
      ctx.fill();
      
      ctx.strokeStyle = 'rgba(100, 30, 40, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(offsetX - 2, offsetY - 2);
      ctx.lineTo(offsetX + 2, offsetY + 2);
      ctx.moveTo(offsetX + 2, offsetY - 2);
      ctx.lineTo(offsetX - 2, offsetY + 2);
      ctx.stroke();
    }
  });
}
