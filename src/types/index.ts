export interface SimulationMetrics {
  adsorptionCapacity: number;
  activeSites: number;
  poreBlockage: number;
  ureaFormation: number;
  totalTime?: number;
}

export interface DeactivationChannels {
  ureaFormation: number;
  poreBlockage: number;
  amineOxidation: number;
}

export interface PoreDiffusionState {
  radialConcentration: number[];
  surfaceConcentration: number;
  averageConcentration: number;
  concentrationGradient: number;
  effectiveDiffusivity: number;
}

export interface SubgridConfig {
  enabled: boolean;
  maxSubsteps: number;
  tolerance: number;
  minDt: number;
}

export interface DeactivationKinetics {
  amineEfficiency: number;
  deactivationRatePerHour: number;
  estimatedRemainingLife: number;
  activeSiteRatio: number;
  poreAccessibility: number;
  ureaFormationRate: number;
}

export interface SimulationState {
  isRunning: boolean;
  humidity: number;
  co2Concentration: number;
  simulationTime: number;
  metrics: SimulationMetrics;
}

export interface AmineSite {
  id: number;
  x: number;
  y: number;
  active: boolean;
  deactivationProgress: number;
  oxidationLevel?: number;
}

export interface PoreStructure {
  id: number;
  x: number;
  y: number;
  radius: number;
  blockageLevel: number;
  vertices: { x: number; y: number }[];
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
}
