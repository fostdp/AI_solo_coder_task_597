import { create } from 'zustand';
import type { 
  SimulationMetrics, 
  AmineSite, 
  PoreStructure, 
  Snapshot, 
  DeactivationKinetics,
  DeactivationChannels,
  PoreDiffusionState
} from '../types';
import { 
  calculateNextState, 
  generateAmineSites, 
  generatePoreStructures,
  updateSitesDeactivation,
  updatePoresBlockage,
  getInitialMetrics,
  getInitialKinetics,
  getInitialChannels,
  getInitialDiffusionState,
  type ChannelState
} from '../utils/simulationEngine';
import apiService from '../services/api';

interface SimulationStore {
  isRunning: boolean;
  humidity: number;
  co2Concentration: number;
  simulationTime: number;
  metrics: SimulationMetrics;
  kinetics: DeactivationKinetics;
  channels: DeactivationChannels;
  diffusionState: PoreDiffusionState;
  channelRates: ChannelState | null;
  amineSites: AmineSite[];
  poreStructures: PoreStructure[];
  snapshots: Snapshot[];
  isLoading: boolean;
  
  setHumidity: (value: number) => void;
  setCo2Concentration: (value: number) => void;
  toggleRunning: () => void;
  resetSimulation: () => void;
  updateSimulation: (deltaTime: number) => void;
  loadSnapshots: () => Promise<void>;
  saveSnapshot: () => Promise<void>;
  deleteSnapshot: (id: number) => Promise<void>;
  loadSnapshot: (snapshot: Snapshot) => void;
}

const CANVAS_RADIUS = 250;
const SITE_COUNT = 80;
const PORE_COUNT = 12;

const useSimulationStore = create<SimulationStore>((set, get) => ({
  isRunning: false,
  humidity: 50,
  co2Concentration: 400,
  simulationTime: 0,
  metrics: getInitialMetrics(),
  kinetics: getInitialKinetics(),
  channels: getInitialChannels(),
  diffusionState: getInitialDiffusionState(),
  channelRates: null,
  amineSites: generateAmineSites(SITE_COUNT, CANVAS_RADIUS),
  poreStructures: generatePoreStructures(PORE_COUNT, CANVAS_RADIUS),
  snapshots: [],
  isLoading: false,

  setHumidity: (value: number) => set({ humidity: value }),
  
  setCo2Concentration: (value: number) => set({ co2Concentration: value }),
  
  toggleRunning: () => set(state => ({ isRunning: !state.isRunning })),
  
  resetSimulation: () => set({
    isRunning: false,
    simulationTime: 0,
    metrics: getInitialMetrics(),
    kinetics: getInitialKinetics(),
    channels: getInitialChannels(),
    diffusionState: getInitialDiffusionState(),
    channelRates: null,
    amineSites: generateAmineSites(SITE_COUNT, CANVAS_RADIUS),
    poreStructures: generatePoreStructures(PORE_COUNT, CANVAS_RADIUS)
  }),
  
  updateSimulation: (deltaTime: number) => {
    const state = get();
    if (!state.isRunning) return;
    
    const result = calculateNextState(
      state.metrics,
      state.channels,
      state.humidity,
      state.co2Concentration,
      deltaTime,
      state.diffusionState
    );
    
    const updatedSites = updateSitesDeactivation(
      state.amineSites, 
      result.metrics.activeSites,
      result.channels.amineOxidation
    );
    const updatedPores = updatePoresBlockage(state.poreStructures, result.metrics.poreBlockage);
    
    set({
      simulationTime: state.simulationTime + deltaTime,
      metrics: result.metrics,
      kinetics: result.kinetics,
      channels: result.channels,
      diffusionState: result.diffusionState,
      channelRates: result.channelRates,
      amineSites: updatedSites,
      poreStructures: updatedPores
    });
  },
  
  loadSnapshots: async () => {
    set({ isLoading: true });
    try {
      const response = await apiService.getSnapshots();
      set({ snapshots: response.data });
    } catch (error) {
      console.error('Failed to load snapshots:', error);
    } finally {
      set({ isLoading: false });
    }
  },
  
  saveSnapshot: async () => {
    const state = get();
    try {
      const response = await apiService.createSnapshot({
        humidity: state.humidity,
        co2Concentration: state.co2Concentration,
        adsorptionCapacity: state.metrics.adsorptionCapacity,
        activeSites: state.metrics.activeSites,
        poreBlockage: state.metrics.poreBlockage,
        ureaFormation: state.metrics.ureaFormation,
        simulationTime: state.simulationTime,
        amineEfficiency: state.kinetics.amineEfficiency,
        deactivationRatePerHour: state.kinetics.deactivationRatePerHour,
        estimatedRemainingLife: state.kinetics.estimatedRemainingLife,
        activeSiteRatio: state.kinetics.activeSiteRatio,
        poreAccessibility: state.kinetics.poreAccessibility,
        ureaFormationRate: state.kinetics.ureaFormationRate,
        ureaFormationChannel: state.channels.ureaFormation,
        amineOxidationChannel: state.channels.amineOxidation,
        poreBlockageChannel: state.channels.poreBlockage
      });
      set(state => ({
        snapshots: [response.data, ...state.snapshots]
      }));
    } catch (error) {
      console.error('Failed to save snapshot:', error);
    }
  },
  
  deleteSnapshot: async (id: number) => {
    try {
      await apiService.deleteSnapshot(id);
      set(state => ({
        snapshots: state.snapshots.filter(s => s.id !== id)
      }));
    } catch (error) {
      console.error('Failed to delete snapshot:', error);
    }
  },
  
  loadSnapshot: (snapshot: Snapshot) => {
    const updatedSites = updateSitesDeactivation(
      generateAmineSites(SITE_COUNT, CANVAS_RADIUS), 
      snapshot.activeSites,
      snapshot.amineOxidationChannel ?? 0
    );
    const updatedPores = updatePoresBlockage(
      generatePoreStructures(PORE_COUNT, CANVAS_RADIUS), 
      snapshot.poreBlockage
    );
    
    set({
      isRunning: false,
      humidity: snapshot.humidity,
      co2Concentration: snapshot.co2Concentration,
      simulationTime: snapshot.simulationTime,
      metrics: {
        adsorptionCapacity: snapshot.adsorptionCapacity,
        activeSites: snapshot.activeSites,
        poreBlockage: snapshot.poreBlockage,
        ureaFormation: snapshot.ureaFormation,
        totalTime: snapshot.simulationTime
      },
      kinetics: {
        amineEfficiency: snapshot.amineEfficiency ?? 100,
        deactivationRatePerHour: snapshot.deactivationRatePerHour ?? 0,
        estimatedRemainingLife: snapshot.estimatedRemainingLife ?? 9999,
        activeSiteRatio: snapshot.activeSiteRatio ?? 100,
        poreAccessibility: snapshot.poreAccessibility ?? 100,
        ureaFormationRate: snapshot.ureaFormationRate ?? 0
      },
      channels: {
        ureaFormation: snapshot.ureaFormationChannel ?? snapshot.ureaFormation,
        poreBlockage: snapshot.poreBlockageChannel ?? snapshot.poreBlockage,
        amineOxidation: snapshot.amineOxidationChannel ?? 0
      },
      diffusionState: getInitialDiffusionState(),
      channelRates: null,
      amineSites: updatedSites,
      poreStructures: updatedPores
    });
  }
}));

export default useSimulationStore;
