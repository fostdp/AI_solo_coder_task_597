import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import db from '../api/db/index.js';
import snapshotService from '../api/services/snapshotService.js';

describe('Backend API Data Structure Tests', () => {
  beforeAll(async () => {
    await db.read();
    if (!db.data) {
      db.data = { snapshots: [] };
    }
  });

  describe('Test 3: 后端数据结构完整性', () => {
    it('TEST-API-1: 快照数据结构应包含胺效率字段', async () => {
      const snapshot = await snapshotService.create({
        humidity: 50,
        co2Concentration: 400,
        adsorptionCapacity: 85.5,
        activeSites: 90.2,
        poreBlockage: 15.3,
        ureaFormation: 5.2,
        simulationTime: 100,
        amineEfficiency: 87.1,
        deactivationRatePerHour: 0.85,
        estimatedRemainingLife: 1200,
        activeSiteRatio: 90.2,
        poreAccessibility: 96.5,
        ureaFormationRate: 0.015
      });

      expect(snapshot.amineEfficiency).toBeDefined();
      expect(typeof snapshot.amineEfficiency).toBe('number');
      expect(snapshot.amineEfficiency).toBe(87.1);
    });

    it('TEST-API-2: 快照数据结构应包含孔可及性字段', async () => {
      const snapshot = await snapshotService.create({
        humidity: 60,
        co2Concentration: 500,
        adsorptionCapacity: 75.5,
        activeSites: 80.2,
        poreBlockage: 25.3,
        ureaFormation: 8.2,
        simulationTime: 150,
        amineEfficiency: 76.1,
        deactivationRatePerHour: 1.2,
        estimatedRemainingLife: 800,
        activeSiteRatio: 80.2,
        poreAccessibility: 94.9,
        ureaFormationRate: 0.025
      });

      expect(snapshot.poreAccessibility).toBeDefined();
      expect(typeof snapshot.poreAccessibility).toBe('number');
      expect(snapshot.poreAccessibility).toBe(94.9);
    });

    it('TEST-API-3: 快照数据结构应包含完整动力学参数', async () => {
      const snapshot = await snapshotService.create({
        humidity: 70,
        co2Concentration: 600,
        adsorptionCapacity: 65.0,
        activeSites: 70.0,
        poreBlockage: 35.0,
        ureaFormation: 12.0,
        simulationTime: 200,
        amineEfficiency: 65.0,
        deactivationRatePerHour: 1.75,
        estimatedRemainingLife: 500,
        activeSiteRatio: 70.0,
        poreAccessibility: 92.8,
        ureaFormationRate: 0.035
      });

      expect(snapshot.deactivationRatePerHour).toBeDefined();
      expect(snapshot.estimatedRemainingLife).toBeDefined();
      expect(snapshot.activeSiteRatio).toBeDefined();
      expect(snapshot.ureaFormationRate).toBeDefined();

      expect(snapshot.deactivationRatePerHour).toBe(1.75);
      expect(snapshot.estimatedRemainingLife).toBe(500);
      expect(snapshot.activeSiteRatio).toBe(70.0);
      expect(snapshot.ureaFormationRate).toBe(0.035);
    });

    it('TEST-API-4: 从数据库读取的快照应保留所有动力学参数', async () => {
      const testData = {
        humidity: 55,
        co2Concentration: 450,
        adsorptionCapacity: 82.0,
        activeSites: 88.0,
        poreBlockage: 18.0,
        ureaFormation: 6.5,
        simulationTime: 120,
        amineEfficiency: 84.5,
        deactivationRatePerHour: 0.95,
        estimatedRemainingLife: 1050,
        activeSiteRatio: 88.0,
        poreAccessibility: 96.0,
        ureaFormationRate: 0.018
      };

      const created = await snapshotService.create(testData);
      const fetched = await snapshotService.getById(created.id);

      expect(fetched).toBeDefined();
      expect(fetched!.amineEfficiency).toBe(84.5);
      expect(fetched!.poreAccessibility).toBe(96.0);
      expect(fetched!.deactivationRatePerHour).toBe(0.95);
      expect(fetched!.estimatedRemainingLife).toBe(1050);
    });

    it('TEST-API-5: 快照列表应包含完整时间序列参数', async () => {
      await snapshotService.create({
        humidity: 40,
        co2Concentration: 350,
        adsorptionCapacity: 95.0,
        activeSites: 97.0,
        poreBlockage: 5.0,
        ureaFormation: 1.5,
        simulationTime: 50,
        amineEfficiency: 96.5,
        deactivationRatePerHour: 0.3,
        estimatedRemainingLife: 3000,
        activeSiteRatio: 97.0,
        poreAccessibility: 99.5,
        ureaFormationRate: 0.005
      });

      const snapshots = await snapshotService.getAll();
      
      expect(snapshots.length).toBeGreaterThan(0);
      
      snapshots.forEach(snapshot => {
        expect(snapshot.simulationTime).toBeDefined();
        expect(snapshot.createdAt).toBeDefined();
        expect(snapshot.amineEfficiency).toBeDefined();
        expect(snapshot.poreAccessibility).toBeDefined();
      });
    });

    it('TEST-API-6: 时间序列数据应支持寿命趋势分析', async () => {
      const timePoints = [10, 50, 100, 200, 400];
      const createdIds: number[] = [];

      for (const time of timePoints) {
        const snapshot = await snapshotService.create({
          humidity: 75,
          co2Concentration: 800,
          adsorptionCapacity: 100 - time * 0.1,
          activeSites: 100 - time * 0.12,
          poreBlockage: time * 0.2,
          ureaFormation: time * 0.05,
          simulationTime: time,
          amineEfficiency: 100 - time * 0.11,
          deactivationRatePerHour: time * 0.01,
          estimatedRemainingLife: Math.max(100, 1000 - time * 2),
          activeSiteRatio: 100 - time * 0.12,
          poreAccessibility: 100 - time * 0.05,
          ureaFormationRate: time * 0.0005
        });
        createdIds.push(snapshot.id);
      }

      const allSnapshots = await snapshotService.getAll();
      const testSnapshots = allSnapshots.filter(s => createdIds.includes(s.id));
      
      expect(testSnapshots.length).toBe(timePoints.length);
      
      const sortedByTime = testSnapshots.sort((a, b) => a.simulationTime - b.simulationTime);
      
      for (let i = 1; i < sortedByTime.length; i++) {
        expect(sortedByTime[i].adsorptionCapacity).toBeLessThan(sortedByTime[i - 1].adsorptionCapacity);
        expect(sortedByTime[i].amineEfficiency).toBeLessThan(sortedByTime[i - 1].amineEfficiency);
        expect(sortedByTime[i].deactivationRatePerHour).toBeGreaterThan(sortedByTime[i - 1].deactivationRatePerHour);
      }
    });
  });
});
