import { describe, it, expect } from 'vitest';
import { calculateNextState, getInitialMetrics, getInitialKinetics } from '../src/utils/simulationEngine';

describe('Simulation Engine Tests', () => {
  describe('Test 1: 湿度阈值激活型尿素生成', () => {
    const co2Concentration = 400;
    const deltaTime = 1;

    it('TEST-1-1: 湿度0%时尿素生成速率应为0', () => {
      const metrics = getInitialMetrics();
      const result = calculateNextState(metrics, 0, co2Concentration, deltaTime, 0);
      
      expect(result.kinetics.ureaFormationRate).toBe(0);
      expect(result.metrics.ureaFormation).toBe(0);
    });

    it('TEST-1-2: 湿度0.5%时(低于阈值1%)尿素生成速率应为0', () => {
      const metrics = getInitialMetrics();
      const result = calculateNextState(metrics, 0.5, co2Concentration, deltaTime, 0);
      
      expect(result.kinetics.ureaFormationRate).toBe(0);
      expect(result.metrics.ureaFormation).toBe(0);
    });

    it('TEST-1-3: 湿度1%时(等于阈值)尿素生成速率应大于0', () => {
      const metrics = getInitialMetrics();
      const result = calculateNextState(metrics, 1, co2Concentration, deltaTime, 0);
      
      expect(result.kinetics.ureaFormationRate).toBeGreaterThan(0);
    });

    it('TEST-1-4: 湿度5%时尿素生成速率应大于1%时的速率', () => {
      const metrics = getInitialMetrics();
      const result1 = calculateNextState(metrics, 1, co2Concentration, deltaTime, 0);
      const result5 = calculateNextState(metrics, 5, co2Concentration, deltaTime, 0);
      
      expect(result5.kinetics.ureaFormationRate).toBeGreaterThan(result1.kinetics.ureaFormationRate);
    });

    it('TEST-1-5: 湿度10%到80%区间尿素生成速率应随湿度增加', () => {
      const metrics = getInitialMetrics();
      const rates: number[] = [];
      
      for (let humidity = 10; humidity <= 80; humidity += 10) {
        const result = calculateNextState(metrics, humidity, co2Concentration, deltaTime, 0);
        rates.push(result.kinetics.ureaFormationRate);
      }
      
      for (let i = 1; i < rates.length; i++) {
        expect(rates[i]).toBeGreaterThan(rates[i - 1]);
      }
    });

    it('TEST-1-6: 阈值激活验证 - 0-1%无活性，1%后突然激活', () => {
      const metrics = getInitialMetrics();
      const rates: { humidity: number; rate: number }[] = [];
      
      for (let humidity = 0; humidity <= 5; humidity += 0.5) {
        const result = calculateNextState(metrics, humidity, co2Concentration, deltaTime, 0);
        rates.push({ humidity, rate: result.kinetics.ureaFormationRate });
      }
      
      const zeroRates = rates.filter(r => r.humidity < 1);
      const activeRates = rates.filter(r => r.humidity >= 1);
      
      expect(zeroRates.every(r => r.rate === 0)).toBe(true);
      expect(activeRates.every(r => r.rate > 0)).toBe(true);
    });
  });

  describe('Test 2: CO2浓度与吸附容量衰减速率线性关系', () => {
    const humidity = 50;
    const deltaTime = 10;

    it('TEST-2-1: CO2浓度400ppm时失活速率应为正', () => {
      const metrics = getInitialMetrics();
      const result = calculateNextState(metrics, humidity, 400, deltaTime, 0);
      
      expect(result.kinetics.deactivationRatePerHour).toBeGreaterThan(0);
    });

    it('TEST-2-2: CO2浓度5000ppm时失活速率应大于400ppm', () => {
      const metrics = getInitialMetrics();
      const result400 = calculateNextState(metrics, humidity, 400, deltaTime * 100, 0);
      const metrics2 = getInitialMetrics();
      const result5000 = calculateNextState(metrics2, humidity, 5000, deltaTime * 100, 0);
      
      expect(result5000.kinetics.deactivationRatePerHour).toBeGreaterThan(result400.kinetics.deactivationRatePerHour);
    });

    it('TEST-2-3: CO2浓度升高时失活速率应单调增加', () => {
      const concentrations = [400, 800, 1500, 2500, 4000, 5000];
      const rates: number[] = [];
      
      concentrations.forEach(co2 => {
        const metrics = getInitialMetrics();
        const result = calculateNextState(metrics, humidity, co2, deltaTime * 50, 0);
        rates.push(result.kinetics.deactivationRatePerHour);
      });
      
      for (let i = 1; i < rates.length; i++) {
        expect(rates[i]).toBeGreaterThan(rates[i - 1]);
      }
    });

    it('TEST-2-4: CO2浓度与失活速率应近似线性相关', () => {
      const concentrations = [400, 800, 1500, 2500, 4000];
      const rates: number[] = [];
      
      concentrations.forEach(co2 => {
        const metrics = getInitialMetrics();
        const result = calculateNextState(metrics, humidity, co2, deltaTime * 50, 0);
        rates.push(result.kinetics.deactivationRatePerHour);
      });
      
      const n = concentrations.length;
      const sumX = concentrations.reduce((a, b) => a + b, 0);
      const sumY = rates.reduce((a, b) => a + b, 0);
      const sumXY = concentrations.reduce((a, c, i) => a + c * rates[i], 0);
      const sumX2 = concentrations.reduce((a, c) => a + c * c, 0);
      
      const r = (n * sumXY - sumX * sumY) / 
                Math.sqrt((n * sumX2 - sumX * sumX) * (n * rates.reduce((a, r) => a + r * r, 0) - sumY * sumY));
      
      expect(r).toBeGreaterThan(0.95);
    });

    it('TEST-2-5: 不同CO2浓度下吸附容量最终值应与浓度负相关', () => {
      const concentrations = [400, 1000, 3000, 5000];
      const finalCapacities: number[] = [];
      
      concentrations.forEach(co2 => {
        let metrics = getInitialMetrics();
        let diffusionMemory = 0;
        
        for (let i = 0; i < 100; i++) {
          const result = calculateNextState(metrics, humidity, co2, deltaTime, diffusionMemory);
          metrics = result.metrics;
          diffusionMemory = result.newPoreDiffusionMemory;
        }
        
        finalCapacities.push(metrics.adsorptionCapacity);
      });
      
      for (let i = 1; i < finalCapacities.length; i++) {
        expect(finalCapacities[i]).toBeLessThan(finalCapacities[i - 1]);
      }
    });
  });
});

describe('Test 3: 数据结构完整性验证', () => {
  it('TEST-3-1: 模拟输出应包含胺效率参数', () => {
    const metrics = getInitialMetrics();
    const result = calculateNextState(metrics, 50, 400, 1, 0);
    
    expect(result.kinetics.amineEfficiency).toBeDefined();
    expect(typeof result.kinetics.amineEfficiency).toBe('number');
    expect(result.kinetics.amineEfficiency).toBeGreaterThanOrEqual(0);
    expect(result.kinetics.amineEfficiency).toBeLessThanOrEqual(100);
  });

  it('TEST-3-2: 模拟输出应包含孔可及性参数', () => {
    const metrics = getInitialMetrics();
    const result = calculateNextState(metrics, 50, 400, 1, 0);
    
    expect(result.kinetics.poreAccessibility).toBeDefined();
    expect(typeof result.kinetics.poreAccessibility).toBe('number');
    expect(result.kinetics.poreAccessibility).toBeGreaterThanOrEqual(0);
    expect(result.kinetics.poreAccessibility).toBeLessThanOrEqual(100);
  });

  it('TEST-3-3: 模拟输出应包含完整时间序列参数', () => {
    const metrics = getInitialMetrics();
    const result = calculateNextState(metrics, 50, 400, 1, 0);
    
    expect(result.metrics.totalTime).toBeDefined();
    expect(typeof result.metrics.totalTime).toBe('number');
    expect(result.metrics.totalTime).toBeGreaterThan(0);
  });

  it('TEST-3-4: 动力学参数应包含所有6个字段', () => {
    const kinetics = getInitialKinetics();
    
    expect(kinetics.amineEfficiency).toBeDefined();
    expect(kinetics.deactivationRatePerHour).toBeDefined();
    expect(kinetics.estimatedRemainingLife).toBeDefined();
    expect(kinetics.activeSiteRatio).toBeDefined();
    expect(kinetics.poreAccessibility).toBeDefined();
    expect(kinetics.ureaFormationRate).toBeDefined();
  });

  it('TEST-3-5: 连续模拟后胺效率应随时间下降', () => {
    let metrics = getInitialMetrics();
    let diffusionMemory = 0;
    const efficiencies: number[] = [];
    
    for (let i = 0; i < 5; i++) {
      const result = calculateNextState(metrics, 80, 1000, 10, diffusionMemory);
      metrics = result.metrics;
      diffusionMemory = result.newPoreDiffusionMemory;
      efficiencies.push(result.kinetics.amineEfficiency);
    }
    
    for (let i = 1; i < efficiencies.length; i++) {
      expect(efficiencies[i]).toBeLessThanOrEqual(efficiencies[i - 1]);
    }
  });

  it('TEST-3-6: 孔可及性应随孔堵塞率增加而下降', () => {
    let metrics = getInitialMetrics();
    let diffusionMemory = 0;
    const accessibilityData: { blockage: number; accessibility: number }[] = [];
    
    for (let i = 0; i < 10; i++) {
      const result = calculateNextState(metrics, 80, 3000, 5, diffusionMemory);
      metrics = result.metrics;
      diffusionMemory = result.newPoreDiffusionMemory;
      accessibilityData.push({
        blockage: metrics.poreBlockage,
        accessibility: result.kinetics.poreAccessibility
      });
    }
    
    const first = accessibilityData[0];
    const last = accessibilityData[accessibilityData.length - 1];
    
    expect(last.blockage).toBeGreaterThan(first.blockage);
    expect(last.accessibility).toBeLessThan(first.accessibility);
  });
});
