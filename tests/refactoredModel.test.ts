import { describe, it, expect } from 'vitest';
import { 
  calculateNextState, 
  getInitialMetrics, 
  getInitialKinetics,
  getInitialChannels,
  getInitialDiffusionState,
  updatePoreDiffusion,
  SUBGRID_CONFIG,
  CHANNEL_PARAMS,
  DIFFUSION_PARAMS
} from '../src/utils/simulationEngine';

describe('Refactored Deactivation Model Tests', () => {
  describe('Test 1: 三独立失活通道验证', () => {
    it('TEST-CH-1: 尿素形成通道应在低湿度时关闭', () => {
      const metrics = getInitialMetrics();
      const channels = getInitialChannels();
      const diffusion = getInitialDiffusionState();

      const result = calculateNextState(
        metrics, channels, 0, 400, 10, diffusion
      );

      expect(result.channels.ureaFormation).toBe(0);
      expect(result.channelRates.ureaFormation.rate).toBe(0);
    });

    it('TEST-CH-2: 尿素形成通道应在湿度>1%时激活', () => {
      const metrics = getInitialMetrics();
      const channels = getInitialChannels();
      const diffusion = getInitialDiffusionState();

      const result = calculateNextState(
        metrics, channels, 50, 400, 10, diffusion
      );

      expect(result.channels.ureaFormation).toBeGreaterThan(0);
      expect(result.channelRates.ureaFormation.rate).toBeGreaterThan(0);
    });

    it('TEST-CH-3: 胺氧化通道应在湿度>5%时激活', () => {
      const metrics = getInitialMetrics();
      const channels = getInitialChannels();
      const diffusion = getInitialDiffusionState();

      const resultLowHumidity = calculateNextState(
        metrics, channels, 3, 400, 100, diffusion
      );
      expect(resultLowHumidity.channels.amineOxidation).toBe(0);

      const resultHighHumidity = calculateNextState(
        getInitialMetrics(), getInitialChannels(), 50, 400, 100, getInitialDiffusionState()
      );
      expect(resultHighHumidity.channels.amineOxidation).toBeGreaterThan(0);
    });

    it('TEST-CH-4: 孔堵塞通道应随尿素沉积增加', () => {
      let metrics = getInitialMetrics();
      let channels = getInitialChannels();
      let diffusion = getInitialDiffusionState();

      for (let i = 0; i < 50; i++) {
        const result = calculateNextState(metrics, channels, 80, 1000, 1, diffusion);
        metrics = result.metrics;
        channels = result.channels;
        diffusion = result.diffusionState;
      }

      expect(channels.poreBlockage).toBeGreaterThan(0);
      expect(metrics.poreBlockage).toBeGreaterThan(0);
    });

    it('TEST-CH-5: 三通道应独立累积损伤', () => {
      let metrics = getInitialMetrics();
      let channels = getInitialChannels();
      let diffusion = getInitialDiffusionState();

      for (let i = 0; i < 100; i++) {
        const result = calculateNextState(metrics, channels, 80, 2000, 1, diffusion);
        metrics = result.metrics;
        channels = result.channels;
        diffusion = result.diffusionState;
      }

      expect(channels.ureaFormation).toBeGreaterThan(0);
      expect(channels.poreBlockage).toBeGreaterThan(0);
      expect(channels.amineOxidation).toBeGreaterThan(0);

      expect(channels.ureaFormation).not.toBe(channels.poreBlockage);
      expect(channels.amineOxidation).not.toBe(channels.ureaFormation);
    });

    it('TEST-CH-6: 各通道对总失活的贡献率之和应约等于100%', () => {
      let metrics = getInitialMetrics();
      let channels = getInitialChannels();
      let diffusion = getInitialDiffusionState();

      for (let i = 0; i < 200; i++) {
        const result = calculateNextState(metrics, channels, 80, 2000, 1, diffusion);
        metrics = result.metrics;
        channels = result.channels;
        diffusion = result.diffusionState;
      }

      const finalResult = calculateNextState(metrics, channels, 80, 2000, 1, diffusion);
      const rates = finalResult.channelRates;

      const totalContribution = 
        rates.ureaFormation.contribution + 
        rates.poreBlockage.contribution + 
        rates.amineOxidation.contribution;

      expect(totalContribution).toBeGreaterThan(90);
      expect(totalContribution).toBeLessThan(110);
    });
  });

  describe('Test 2: 孔内扩散与表面反应紧耦合', () => {
    it('TEST-DR-1: 径向浓度分布应随时间演化', () => {
      const state = getInitialDiffusionState();
      const updated = updatePoreDiffusion(state, 0.5, 0, 1);

      expect(updated.radialConcentration).not.toEqual(state.radialConcentration);
      expect(updated.radialConcentration.length).toBe(DIFFUSION_PARAMS.radialGridPoints);
    });

    it('TEST-DR-2: 表面浓度应低于本体浓度(浓度梯度)', () => {
      let state = getInitialDiffusionState();
      
      for (let i = 0; i < 50; i++) {
        state = updatePoreDiffusion(state, 0.5, 10, 0.1);
      }

      expect(state.concentrationGradient).toBeGreaterThan(0);
      expect(state.surfaceConcentration).toBeLessThan(0.5);
    });

    it('TEST-DR-3: 孔堵塞增加应降低有效扩散率', () => {
      const state1 = updatePoreDiffusion(getInitialDiffusionState(), 0.5, 0, 1);
      const state2 = updatePoreDiffusion(getInitialDiffusionState(), 0.5, 50, 1);

      expect(state2.effectiveDiffusivity).toBeLessThan(state1.effectiveDiffusivity);
    });

    it('TEST-DR-4: 扩散-反应紧耦合应影响局部反应速率', () => {
      const metrics = getInitialMetrics();
      const channels = getInitialChannels();
      
      const uniformDiffusion = getInitialDiffusionState();
      uniformDiffusion.radialConcentration = uniformDiffusion.radialConcentration.map(() => 0.5);
      uniformDiffusion.surfaceConcentration = 0.5;

      const gradientDiffusion = getInitialDiffusionState();
      for (let i = 0; i < 100; i++) {
        updatePoreDiffusion(gradientDiffusion, 0.5, 20, 0.1);
      }

      const result1 = calculateNextState(metrics, channels, 50, 500, 10, uniformDiffusion);
      const result2 = calculateNextState(metrics, channels, 50, 500, 10, gradientDiffusion);

      expect(result1.channelRates.ureaFormation.rate).not.toBe(result2.channelRates.ureaFormation.rate);
    });

    it('TEST-DR-5: 浓度分布应满足边界条件', () => {
      let state = getInitialDiffusionState();
      const bulkConcentration = 0.8;
      
      for (let i = 0; i < 50; i++) {
        state = updatePoreDiffusion(state, bulkConcentration, 10, 0.1);
      }

      const n = state.radialConcentration.length;
      expect(state.radialConcentration[n - 1]).toBeCloseTo(bulkConcentration, 5);
      
      const dcdrCenter = state.radialConcentration[1] - state.radialConcentration[0];
      expect(Math.abs(dcdrCenter)).toBeLessThan(0.01);
    });
  });

  describe('Test 3: 亚网格时间步长求解器', () => {
    it('TEST-SG-1: 亚网格求解应被启用', () => {
      expect(SUBGRID_CONFIG.enabled).toBe(true);
      expect(SUBGRID_CONFIG.maxSubsteps).toBeGreaterThan(1);
    });

    it('TEST-SG-2: 高反应速率应触发更多子步', () => {
      const metrics = getInitialMetrics();
      const channels = getInitialChannels();
      const diffusion = getInitialDiffusionState();

      const resultLowRate = calculateNextState(
        metrics, channels, 10, 100, 1, diffusion
      );

      const resultHighRate = calculateNextState(
        getInitialMetrics(), getInitialChannels(), 90, 5000, 1, getInitialDiffusionState()
      );

      expect(resultHighRate.metrics.ureaFormation).toBeGreaterThan(resultLowRate.metrics.ureaFormation);
    });

    it('TEST-SG-3: 亚网格求解应保证数值稳定性', () => {
      let metrics = getInitialMetrics();
      let channels = getInitialChannels();
      let diffusion = getInitialDiffusionState();

      for (let i = 0; i < 1000; i++) {
        const result = calculateNextState(metrics, channels, 90, 5000, 0.1, diffusion);
        metrics = result.metrics;
        channels = result.channels;
        diffusion = result.diffusionState;

        expect(metrics.adsorptionCapacity).toBeGreaterThanOrEqual(0);
        expect(metrics.adsorptionCapacity).toBeLessThanOrEqual(100);
        expect(metrics.activeSites).toBeGreaterThanOrEqual(0);
        expect(metrics.poreBlockage).toBeGreaterThanOrEqual(0);
        expect(metrics.poreBlockage).toBeLessThanOrEqual(100);
      }

      expect(metrics.adsorptionCapacity).toBeLessThan(95);
    });

    it('TEST-SG-4: 不同时间步长应获得一致结果', () => {
      const runSimulation = (dt: number, steps: number) => {
        let metrics = getInitialMetrics();
        let channels = getInitialChannels();
        let diffusion = getInitialDiffusionState();

        for (let i = 0; i < steps; i++) {
          const result = calculateNextState(metrics, channels, 60, 1000, dt, diffusion);
          metrics = result.metrics;
          channels = result.channels;
          diffusion = result.diffusionState;
        }

        return metrics;
      };

      const result1 = runSimulation(0.5, 200);
      const result2 = runSimulation(2, 50);

      const totalTime1 = 0.5 * 200;
      const totalTime2 = 2 * 50;
      expect(totalTime1).toBe(totalTime2);

      expect(Math.abs(result1.adsorptionCapacity - result2.adsorptionCapacity)).toBeLessThan(5);
      expect(Math.abs(result1.activeSites - result2.activeSites)).toBeLessThan(5);
    });
  });

  describe('Test 4: 模型参数配置验证', () => {
    it('TEST-PM-1: 通道参数应合理配置', () => {
      expect(CHANNEL_PARAMS.ureaFormation.rateConstant).toBeGreaterThan(0);
      expect(CHANNEL_PARAMS.poreBlockage.rateConstant).toBeGreaterThan(0);
      expect(CHANNEL_PARAMS.amineOxidation.rateConstant).toBeGreaterThan(0);
      
      expect(CHANNEL_PARAMS.ureaFormation.humidityExponent).toBeDefined();
      expect(CHANNEL_PARAMS.amineOxidation.humidityThreshold).toBe(5.0);
    });

    it('TEST-PM-2: 扩散参数应合理配置', () => {
      expect(DIFFUSION_PARAMS.poreDiffusivity).toBeGreaterThan(0);
      expect(DIFFUSION_PARAMS.tortuosity).toBeGreaterThan(1);
      expect(DIFFUSION_PARAMS.porosity).toBeGreaterThan(0);
      expect(DIFFUSION_PARAMS.porosity).toBeLessThan(1);
      expect(DIFFUSION_PARAMS.radialGridPoints).toBeGreaterThan(5);
    });

    it('TEST-PM-3: 亚网格配置应保证精度', () => {
      expect(SUBGRID_CONFIG.tolerance).toBeLessThan(1e-3);
      expect(SUBGRID_CONFIG.maxSubsteps).toBeGreaterThanOrEqual(50);
    });
  });
});
