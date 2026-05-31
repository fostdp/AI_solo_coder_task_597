import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface TimeSeriesPoint {
  time: number;
  value: number;
}

export interface Snapshot {
  id: number;
  humidity: number;
  co2Concentration: number;
  adsorptionCapacity: number;
  activeSites: number;
  poreBlockage: number;
  ureaFormation: number;
  simulationTime: number;
  createdAt: string;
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
  poreVolumeHistory: TimeSeriesPoint[];
  amineEfficiencyHistory: TimeSeriesPoint[];
  effectiveDiffusivity: number;
  thieleModulus: number;
  surfaceConcentration: number;
}

interface Data {
  snapshots: Snapshot[];
}

const dbPath = path.join(__dirname, '../../data/db.json');

const adapter = new JSONFile<Data>(dbPath);
const defaultData: Data = { snapshots: [] };
const db = new Low<Data>(adapter, defaultData);

await db.read();
if (!db.data) {
  db.data = defaultData;
  await db.write();
}

export default db;
