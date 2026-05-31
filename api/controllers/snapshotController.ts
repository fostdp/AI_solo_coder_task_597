import { Request, Response } from 'express';
import snapshotService from '../services/snapshotService.js';

class SnapshotController {
  async getAll(req: Request, res: Response) {
    try {
      const snapshots = await snapshotService.getAll();
      res.json({ success: true, data: snapshots });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch snapshots' });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const snapshot = await snapshotService.getById(id);
      
      if (!snapshot) {
        return res.status(404).json({ success: false, error: 'Snapshot not found' });
      }
      
      res.json({ success: true, data: snapshot });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch snapshot' });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const { 
        humidity, 
        co2Concentration, 
        adsorptionCapacity, 
        activeSites, 
        poreBlockage, 
        ureaFormation, 
        simulationTime,
        amineEfficiency,
        deactivationRatePerHour,
        estimatedRemainingLife,
        activeSiteRatio,
        poreAccessibility,
        ureaFormationRate,
        ureaFormationChannel,
        amineOxidationChannel,
        poreBlockageChannel,
        poreVolume,
        poreVolumeHistory,
        amineEfficiencyHistory,
        effectiveDiffusivity,
        thieleModulus,
        surfaceConcentration
      } = req.body;

      if (
        humidity === undefined || 
        co2Concentration === undefined || 
        adsorptionCapacity === undefined || 
        activeSites === undefined || 
        poreBlockage === undefined || 
        ureaFormation === undefined || 
        simulationTime === undefined
      ) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
      }

      const snapshot = await snapshotService.create({
        humidity,
        co2Concentration,
        adsorptionCapacity,
        activeSites,
        poreBlockage,
        ureaFormation,
        simulationTime,
        amineEfficiency: amineEfficiency ?? 100,
        deactivationRatePerHour: deactivationRatePerHour ?? 0,
        estimatedRemainingLife: estimatedRemainingLife ?? 9999,
        activeSiteRatio: activeSiteRatio ?? 100,
        poreAccessibility: poreAccessibility ?? 100,
        ureaFormationRate: ureaFormationRate ?? 0,
        ureaFormationChannel: ureaFormationChannel ?? ureaFormation,
        amineOxidationChannel: amineOxidationChannel ?? 0,
        poreBlockageChannel: poreBlockageChannel ?? poreBlockage,
        poreVolume: poreVolume ?? 100,
        poreVolumeHistory: poreVolumeHistory ?? [{ time: 0, value: 100 }],
        amineEfficiencyHistory: amineEfficiencyHistory ?? [{ time: 0, value: 100 }],
        effectiveDiffusivity: effectiveDiffusivity ?? 0.015,
        thieleModulus: thieleModulus ?? 1.0,
        surfaceConcentration: surfaceConcentration ?? co2Concentration
      });

      res.status(201).json({ success: true, data: snapshot });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to create snapshot' });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const deleted = await snapshotService.delete(id);
      
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Snapshot not found' });
      }
      
      res.json({ success: true, message: 'Snapshot deleted successfully' });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to delete snapshot' });
    }
  }
}

export default new SnapshotController();
