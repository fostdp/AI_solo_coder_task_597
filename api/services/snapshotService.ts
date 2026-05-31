import db, { Snapshot } from '../db/index.js';

export interface CreateSnapshotDto {
  humidity: number;
  co2Concentration: number;
  adsorptionCapacity: number;
  activeSites: number;
  poreBlockage: number;
  ureaFormation: number;
  simulationTime: number;
  amineEfficiency: number;
  deactivationRatePerHour: number;
  estimatedRemainingLife: number;
  activeSiteRatio: number;
  poreAccessibility: number;
  ureaFormationRate: number;
  ureaFormationChannel: number;
  amineOxidationChannel: number;
  poreBlockageChannel: number;
  poreVolume: number;
  poreVolumeHistory: { time: number; value: number }[];
  amineEfficiencyHistory: { time: number; value: number }[];
  effectiveDiffusivity: number;
  thieleModulus: number;
  surfaceConcentration: number;
}

class SnapshotService {
  async getAll(): Promise<Snapshot[]> {
    await db.read();
    return db.data!.snapshots.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getById(id: number): Promise<Snapshot | undefined> {
    await db.read();
    return db.data!.snapshots.find(s => s.id === id);
  }

  async create(dto: CreateSnapshotDto): Promise<Snapshot> {
    await db.read();
    const newId = db.data!.snapshots.length > 0 
      ? Math.max(...db.data!.snapshots.map(s => s.id)) + 1 
      : 1;
    
    const snapshot: Snapshot = {
      id: newId,
      ...dto,
      createdAt: new Date().toISOString()
    };
    
    db.data!.snapshots.push(snapshot);
    await db.write();
    return snapshot;
  }

  async delete(id: number): Promise<boolean> {
    await db.read();
    const initialLength = db.data!.snapshots.length;
    db.data!.snapshots = db.data!.snapshots.filter(s => s.id !== id);
    await db.write();
    return db.data!.snapshots.length < initialLength;
  }
}

export default new SnapshotService();
