import { getAll, getById, add, put, runTransaction } from '../db.js';

export const vehiclesRepo = {
  async getAll() {
    return await getAll('vehicles');
  },

  async getById(id) {
    return await getById('vehicles', id);
  },

  async create(data) {
    return await add('vehicles', { ...data, active: true });
  },

  async update(id, data) {
    const existing = await this.getById(id);
    if (!existing) throw new Error('Vehículo no encontrado');
    return await put('vehicles', { ...existing, ...data, id: Number(id) });
  },

  async archive(id, isActive) {
    const existing = await this.getById(id);
    if (!existing) throw new Error('Vehículo no encontrado');
    return await put('vehicles', { ...existing, active: isActive });
  },

  async deleteCascade(id) {
    const vId = Number(id);
    return await runTransaction(['vehicles', 'services', 'parts', 'fuelLogs'], 'readwrite', (stores, _tx, { guard }) => {
      stores.vehicles.delete(vId);
      const serviceReq = stores.services.index('vehicleId').getAll(vId);
      serviceReq.onsuccess = guard(() => {
        serviceReq.result.forEach(s => stores.services.delete(s.id));});
      const partReq = stores.parts.index('vehicleId').getAll(vId);
      partReq.onsuccess = guard(() => {
        partReq.result.forEach(p => stores.parts.delete(p.id));});
      const fuelReq = stores.fuelLogs.index('vehicleId').getAll(vId);
      fuelReq.onsuccess = guard(() => {
        fuelReq.result.forEach(f => stores.fuelLogs.delete(f.id));
      });
    });
  }
};