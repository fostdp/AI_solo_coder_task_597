import { useEffect, useRef } from 'react';
import useSimulationStore from '../store/useSimulationStore';

export function useSimulationLoop() {
  const { isRunning, updateSimulation } = useSimulationStore();
  const lastTimeRef = useRef<number>(0);
  const animationRef = useRef<number>();

  useEffect(() => {
    if (!isRunning) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = undefined;
      }
      return;
    }

    lastTimeRef.current = performance.now();

    const loop = (currentTime: number) => {
      const deltaTime = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;

      const scaledDelta = deltaTime * 10;
      
      updateSimulation(scaledDelta);
      
      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRunning, updateSimulation]);
}
