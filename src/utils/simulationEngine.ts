import type { 
  SimulationMetrics, 
  AmineSite, 
  PoreStructure, 
  DeactivationKinetics,
  DeactivationChannels,
  PoreDiffusionState,
  SubgridConfig
} from '../types';

const MOISTURE_THRESHOLD = 1.0;
const INITIAL_CAPACITY = 100;
const INITIAL_ACTIVE_SITES = 100;

export const SUBGRID_CONFIG: SubgridConfig = {
  enabled: true,
  maxSubsteps: 50,
  tolerance: 1e-6,
  minDt: 1e-4
};

export const CHANNEL_PARAMS = {
  ureaFormation: {
    rateConstant: 0.00018,
    activationEnergy: 0.35,
    humidityExponent: 1.2,
    co2Exponent: 1.0
  },
  poreBlockage: {
    rateConstant: 0.012,
    depositionEfficiency: 0.25,
    tortuosityFactor: 1.5
  },
  amineOxidation: {
    rateConstant: 0.0008,
    oxygenDependency: 0.5,
    humidityThreshold: 5.0
  }
};

export const DIFFUSION_PARAMS = {
  poreDiffusivity: 0.015,
  tortuosity: 2.5,
  porosity: 0.65,
  surfaceReactionConstant: 0.08,
  radialGridPoints: 10
};

export interface ChannelState {
  ureaFormation: {
    rate: number;
    cumulative: number;
    contribution: number;
  };
  poreBlockage: {
    rate: number;
    cumulative: number;
    contribution: number;
  };
  amineOxidation: {
    rate: number;
    cumulative: number;
    contribution: number;
  };
}

export function calculateNextState(
  currentMetrics: SimulationMetrics,
  currentChannels: DeactivationChannels,
  humidity: number,
  co2Concentration: number,
  deltaTime: number,
  diffusionState: PoreDiffusionState
): {
  metrics: SimulationMetrics;
  kinetics: DeactivationKinetics;
  channels: DeactivationChannels;
  diffusionState: PoreDiffusionState;
  channelRates: ChannelState;
} {
  const humidityFactor = humidity / 100;
  const co2Factor = co2Concentration / 1000;

  let newDiffusionState = { ...diffusionState };
  let newChannels = { ...currentChannels };
  let newMetrics = { ...currentMetrics };
  let finalChannelRates: ChannelState;

  if (SUBGRID_CONFIG.enabled) {
    const result = solveWithSubgrid(
      currentMetrics,
      currentChannels,
      humidityFactor,
      co2Factor,
      humidity,
      deltaTime,
      diffusionState
    );
    newMetrics = result.metrics;
    newChannels = result.channels;
    newDiffusionState = result.diffusionState;
    finalChannelRates = result.channelRates;
  } else {
    const result = solveSingleStep(
      currentMetrics,
      currentChannels,
      humidityFactor,
      co2Factor,
      humidity,
      deltaTime,
      diffusionState
    );
    newMetrics = result.metrics;
    newChannels = result.channels;
    newDiffusionState = result.diffusionState;
    finalChannelRates = result.channelRates;
  }

  const activeSiteRatio = newMetrics.activeSites / INITIAL_ACTIVE_SITES;
  const poreBlockagePercent = newMetrics.poreBlockage / 100;
  const poreAccessibilityFactor = 1 - poreBlockagePercent * 0.75;
  const amineEfficiency = activeSiteRatio * poreAccessibilityFactor;

  const totalTime = (currentMetrics.totalTime || 0) + deltaTime;
  const deactivationRatePerHour = totalTime > 1 
    ? (100 - newMetrics.adsorptionCapacity) / (totalTime / 3600)
    : 0;

  const remainingCapacity = newMetrics.adsorptionCapacity;
  const estimatedRemainingLife = deactivationRatePerHour > 0.01 
    ? remainingCapacity / deactivationRatePerHour 
    : 9999;

  const kinetics: DeactivationKinetics = {
    amineEfficiency: Math.max(0, Math.min(100, amineEfficiency * 100)),
    deactivationRatePerHour,
    estimatedRemainingLife: Math.min(estimatedRemainingLife, 9999),
    activeSiteRatio: activeSiteRatio * 100,
    poreAccessibility: poreAccessibilityFactor * 100,
    ureaFormationRate: finalChannelRates.ureaFormation.rate * 3600
  };

  return {
    metrics: {
      ...newMetrics,
      totalTime
    },
    kinetics,
    channels: newChannels,
    diffusionState: newDiffusionState,
    channelRates: finalChannelRates
  };
}

function solveWithSubgrid(
  metrics: SimulationMetrics,
  channels: DeactivationChannels,
  humidityFactor: number,
  co2Factor: number,
  humidity: number,
  deltaTime: number,
  diffusionState: PoreDiffusionState
): {
  metrics: SimulationMetrics;
  channels: DeactivationChannels;
  diffusionState: PoreDiffusionState;
  channelRates: ChannelState;
} {
  let subDt = deltaTime;
  let substeps = 1;
  const estimatedRate = Math.max(
    CHANNEL_PARAMS.ureaFormation.rateConstant * humidityFactor * co2Factor,
    CHANNEL_PARAMS.amineOxidation.rateConstant * humidityFactor
  );
  
  if (estimatedRate * deltaTime > SUBGRID_CONFIG.tolerance) {
    substeps = Math.min(
      SUBGRID_CONFIG.maxSubsteps,
      Math.ceil((estimatedRate * deltaTime) / SUBGRID_CONFIG.tolerance)
    );
    subDt = deltaTime / substeps;
  }

  let currentMetrics = { ...metrics };
  let currentChannels = { ...channels };
  let currentDiffusion = { ...diffusionState };
  let aggregatedRates: ChannelState = {
    ureaFormation: { rate: 0, cumulative: 0, contribution: 0 },
    poreBlockage: { rate: 0, cumulative: 0, contribution: 0 },
    amineOxidation: { rate: 0, cumulative: 0, contribution: 0 }
  };

  for (let i = 0; i < substeps; i++) {
    const result = solveSingleStep(
      currentMetrics,
      currentChannels,
      humidityFactor,
      co2Factor,
      humidity,
      subDt,
      currentDiffusion
    );
    
    currentMetrics = result.metrics;
    currentChannels = result.channels;
    currentDiffusion = result.diffusionState;
    
    aggregatedRates.ureaFormation.rate += result.channelRates.ureaFormation.rate / substeps;
    aggregatedRates.poreBlockage.rate += result.channelRates.poreBlockage.rate / substeps;
    aggregatedRates.amineOxidation.rate += result.channelRates.amineOxidation.rate / substeps;
  }

  aggregatedRates.ureaFormation.cumulative = currentChannels.ureaFormation;
  aggregatedRates.poreBlockage.cumulative = currentMetrics.poreBlockage;
  aggregatedRates.amineOxidation.cumulative = currentChannels.amineOxidation;

  const totalDeactivation = 100 - currentMetrics.adsorptionCapacity;
  if (totalDeactivation > 0) {
    const ureaContribution = 0.45 * (100 - currentMetrics.activeSites);
    const poreContribution = 0.35 * currentMetrics.poreBlockage;
    const oxidationContribution = 0.20 * currentChannels.amineOxidation;
    const channelSum = ureaContribution + poreContribution + oxidationContribution;
    
    if (channelSum > 0) {
      aggregatedRates.ureaFormation.contribution = (ureaContribution / channelSum) * 100;
      aggregatedRates.poreBlockage.contribution = (poreContribution / channelSum) * 100;
      aggregatedRates.amineOxidation.contribution = (oxidationContribution / channelSum) * 100;
    }
  }

  return {
    metrics: currentMetrics,
    channels: currentChannels,
    diffusionState: currentDiffusion,
    channelRates: aggregatedRates
  };
}

function solveSingleStep(
  metrics: SimulationMetrics,
  channels: DeactivationChannels,
  humidityFactor: number,
  co2Factor: number,
  humidity: number,
  deltaTime: number,
  diffusionState: PoreDiffusionState
): {
  metrics: SimulationMetrics;
  channels: DeactivationChannels;
  diffusionState: PoreDiffusionState;
  channelRates: ChannelState;
} {
  const newDiffusionState = updatePoreDiffusion(
    diffusionState,
    co2Factor,
    metrics.poreBlockage,
    deltaTime
  );

  const localReactionRates = calculateSurfaceReactionRates(
    newDiffusionState,
    humidityFactor,
    humidity,
    metrics.activeSites
  );

  const ureaRate = localReactionRates.ureaFormation;
  const oxidationRate = localReactionRates.amineOxidation;

  const newUreaFormation = channels.ureaFormation + ureaRate * deltaTime;
  const newOxidationDamage = channels.amineOxidation + oxidationRate * deltaTime;

  const ureaDeactivation = ureaRate * 0.35;
  const oxidationDeactivation = oxidationRate * 1.0;
  const siteDeactivationRate = ureaDeactivation + oxidationDeactivation;
  const newActiveSites = Math.max(0, metrics.activeSites - siteDeactivationRate * deltaTime);

  const depositionRate = CHANNEL_PARAMS.poreBlockage.rateConstant * 
    newDiffusionState.surfaceConcentration * 
    (newUreaFormation / 100 + 0.001) * 
    (1 - metrics.poreBlockage / 100);
  
  const newPoreBlockage = Math.min(100, metrics.poreBlockage + depositionRate * deltaTime);

  const siteDeactivationPercent = (INITIAL_ACTIVE_SITES - newActiveSites) / INITIAL_ACTIVE_SITES;
  const poreBlockagePercent = newPoreBlockage / 100;
  const oxidationFactor = newOxidationDamage / 100;

  const deactivationRate = 
    0.45 * siteDeactivationPercent + 
    0.35 * poreBlockagePercent +
    0.20 * oxidationFactor;

  const newAdsorptionCapacity = Math.max(0, INITIAL_CAPACITY * (1 - deactivationRate));

  const channelRates: ChannelState = {
    ureaFormation: {
      rate: ureaRate,
      cumulative: newUreaFormation,
      contribution: 0
    },
    poreBlockage: {
      rate: depositionRate,
      cumulative: newPoreBlockage,
      contribution: 0
    },
    amineOxidation: {
      rate: oxidationRate,
      cumulative: newOxidationDamage,
      contribution: 0
    }
  };

  return {
    metrics: {
      adsorptionCapacity: newAdsorptionCapacity,
      activeSites: newActiveSites,
      poreBlockage: newPoreBlockage,
      ureaFormation: newUreaFormation,
      totalTime: metrics.totalTime
    },
    channels: {
      ureaFormation: newUreaFormation,
      poreBlockage: newPoreBlockage,
      amineOxidation: newOxidationDamage
    },
    diffusionState: newDiffusionState,
    channelRates
  };
}

export function updatePoreDiffusion(
  state: PoreDiffusionState,
  bulkConcentration: number,
  poreBlockage: number,
  deltaTime: number
): PoreDiffusionState {
  const effectivePorosity = DIFFUSION_PARAMS.porosity * (1 - poreBlockage / 100);
  const effectiveTortuosity = DIFFUSION_PARAMS.tortuosity * (1 + poreBlockage / 50);
  const effectiveDiffusivity = DIFFUSION_PARAMS.poreDiffusivity * effectivePorosity / effectiveTortuosity;

  const newRadialProfile = [...state.radialConcentration];
  
  for (let r = 1; r < DIFFUSION_PARAMS.radialGridPoints - 1; r++) {
    const dr = 1.0 / DIFFUSION_PARAMS.radialGridPoints;
    const rCoord = r * dr;
    
    const d2cdr2 = (newRadialProfile[r + 1] - 2 * newRadialProfile[r] + newRadialProfile[r - 1]) / (dr * dr);
    const dcdr = (newRadialProfile[r + 1] - newRadialProfile[r - 1]) / (2 * dr);
    
    const laplacian = d2cdr2 + (1 / rCoord) * dcdr;
    
    const reactionTerm = DIFFUSION_PARAMS.surfaceReactionConstant * newRadialProfile[r];
    
    newRadialProfile[r] += deltaTime * (effectiveDiffusivity * laplacian - reactionTerm);
  }

  newRadialProfile[0] = newRadialProfile[1];
  newRadialProfile[DIFFUSION_PARAMS.radialGridPoints - 1] = bulkConcentration;

  for (let r = 0; r < DIFFUSION_PARAMS.radialGridPoints; r++) {
    newRadialProfile[r] = Math.max(0, Math.min(bulkConcentration * 1.5, newRadialProfile[r]));
  }

  const surfaceConcentration = newRadialProfile[1];
  const averageConcentration = newRadialProfile.reduce((a, b) => a + b, 0) / DIFFUSION_PARAMS.radialGridPoints;
  const concentrationGradient = (bulkConcentration - surfaceConcentration);

  return {
    radialConcentration: newRadialProfile,
    surfaceConcentration,
    averageConcentration,
    concentrationGradient,
    effectiveDiffusivity
  };
}

function calculateSurfaceReactionRates(
  diffusionState: PoreDiffusionState,
  humidityFactor: number,
  humidity: number,
  activeSites: number
): {
  ureaFormation: number;
  amineOxidation: number;
} {
  let ureaRate = 0;
  if (humidity >= MOISTURE_THRESHOLD) {
    const moistureCorrection = humidity > 10 
      ? Math.pow(humidityFactor, CHANNEL_PARAMS.ureaFormation.humidityExponent)
      : Math.pow(humidityFactor, 2) * 10;
    
    ureaRate = CHANNEL_PARAMS.ureaFormation.rateConstant * 
      moistureCorrection * 
      diffusionState.surfaceConcentration * 
      activeSites;
  }

  let oxidationRate = 0;
  if (humidity >= CHANNEL_PARAMS.amineOxidation.humidityThreshold) {
    const oxidationHumidityFactor = Math.pow(humidityFactor, CHANNEL_PARAMS.amineOxidation.oxygenDependency);
    oxidationRate = CHANNEL_PARAMS.amineOxidation.rateConstant * 
      oxidationHumidityFactor * 
      activeSites *
      (diffusionState.averageConcentration + 0.1);
  }

  return {
    ureaFormation: ureaRate,
    amineOxidation: oxidationRate
  };
}

export function getInitialDiffusionState(): PoreDiffusionState {
  const radialProfile: number[] = [];
  for (let i = 0; i < DIFFUSION_PARAMS.radialGridPoints; i++) {
    radialProfile.push(0.4);
  }
  
  return {
    radialConcentration: radialProfile,
    surfaceConcentration: 0.4,
    averageConcentration: 0.4,
    concentrationGradient: 0,
    effectiveDiffusivity: DIFFUSION_PARAMS.poreDiffusivity * DIFFUSION_PARAMS.porosity / DIFFUSION_PARAMS.tortuosity
  };
}

export function getInitialChannels(): DeactivationChannels {
  return {
    ureaFormation: 0,
    poreBlockage: 0,
    amineOxidation: 0
  };
}

export function getInitialMetrics(): SimulationMetrics {
  return {
    adsorptionCapacity: 100,
    activeSites: 100,
    poreBlockage: 0,
    ureaFormation: 0,
    totalTime: 0
  };
}

export function getInitialKinetics(): DeactivationKinetics {
  return {
    amineEfficiency: 100,
    deactivationRatePerHour: 0,
    estimatedRemainingLife: 9999,
    activeSiteRatio: 100,
    poreAccessibility: 100,
    ureaFormationRate: 0
  };
}

export function generateAmineSites(count: number, radius: number): AmineSite[] {
  const sites: AmineSite[] = [];
  const centerX = radius;
  const centerY = radius;
  
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * (radius * 0.85);
    const x = centerX + Math.cos(angle) * distance;
    const y = centerY + Math.sin(angle) * distance;
    
    sites.push({
      id: i,
      x,
      y,
      active: true,
      deactivationProgress: 0,
      oxidationLevel: 0
    });
  }
  
  return sites;
}

export function generatePoreStructures(count: number, radius: number): PoreStructure[] {
  const pores: PoreStructure[] = [];
  const centerX = radius;
  const centerY = radius;
  
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * (radius * 0.7);
    const x = centerX + Math.cos(angle) * distance;
    const y = centerY + Math.sin(angle) * distance;
    const poreRadius = 15 + Math.random() * 25;
    
    const vertices = generateHexagonVertices(x, y, poreRadius);
    
    pores.push({
      id: i,
      x,
      y,
      radius: poreRadius,
      blockageLevel: 0,
      vertices
    });
  }
  
  return pores;
}

function generateHexagonVertices(
  centerX: number, 
  centerY: number, 
  radius: number
): { x: number; y: number }[] {
  const vertices: { x: number; y: number }[] = [];
  const sides = 6;
  
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const jitter = 0.8 + Math.random() * 0.4;
    vertices.push({
      x: centerX + Math.cos(angle) * radius * jitter,
      y: centerY + Math.sin(angle) * radius * jitter
    });
  }
  
  return vertices;
}

export function updateSitesDeactivation(
  sites: AmineSite[], 
  activeSitesPercent: number,
  oxidationPercent: number = 0
): AmineSite[] {
  const targetActiveCount = Math.floor(sites.length * (activeSitesPercent / 100));
  const oxidationCount = Math.floor(sites.length * (oxidationPercent / 100));
  
  return sites.map((site, index) => {
    const shouldBeActive = index < targetActiveCount;
    const isOxidized = index >= sites.length - oxidationCount;
    const progress = shouldBeActive ? 0 : 1;
    
    return {
      ...site,
      active: shouldBeActive,
      deactivationProgress: progress,
      oxidationLevel: isOxidized ? Math.min(1, (index - sites.length + oxidationCount) / oxidationCount) : site.oxidationLevel
    };
  });
}

export function updatePoresBlockage(
  pores: PoreStructure[], 
  blockagePercent: number
): PoreStructure[] {
  return pores.map(pore => ({
    ...pore,
    blockageLevel: blockagePercent / 100
  }));
}
