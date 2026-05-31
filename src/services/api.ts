import type { Snapshot } from '../types';

const API_BASE_URL = '/api';

export interface TimeSeriesPoint {
  time: number;
  value: number;
}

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
  poreVolumeHistory: TimeSeriesPoint[];
  amineEfficiencyHistory: TimeSeriesPoint[];
  effectiveDiffusivity: number;
  thieleModulus: number;
  surfaceConcentration: number;
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    return response.json();
  }

  async getSnapshots(): Promise<{ success: boolean; data: Snapshot[] }> {
    return this.request('/snapshots');
  }

  async getSnapshot(id: number): Promise<{ success: boolean; data: Snapshot }> {
    return this.request(`/snapshots/${id}`);
  }

  async createSnapshot(dto: CreateSnapshotDto): Promise<{ success: boolean; data: Snapshot }> {
    return this.request('/snapshots', {
      method: 'POST',
      body: JSON.stringify(dto)
    });
  }

  async deleteSnapshot(id: number): Promise<{ success: boolean; message: string }> {
    return this.request(`/snapshots/${id}`, {
      method: 'DELETE'
    });
  }
}

export default new ApiService();
