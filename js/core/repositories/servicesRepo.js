import { getAll, getById, add, put, remove, runTransaction } from '../db.js';

export const servicesRepo = {
  async getAll() {
    return await getAll('services');
  },

  async getById(id) {
    return await getById('services', id);
  },

  async create(data) {
    const service = {
      ...data,
      status: data.status || 'pending',
      completedAt: data.status === 'completed' ? new Date().toISOString() : null
    };
    return await add('services', service);
  },

  async update(id, data) {
    const existing = await this.getById(id);
    if (!existing) throw new Error('Servicio no encontrado');
    
    const completedAt = data.status === 'completed'
      ? (existing.status !== 'completed' ? new Date().toISOString() : (existing.completedAt || new Date().toISOString()))
      : null;

    return await put('services', { ...existing, ...data, id, completedAt });
  },

  async delete(id) {
    return await remove('services', id);
  },

  async attachPart(serviceId, partId) {
    return await runTransaction(['services', 'parts'], 'readwrite', (stores, _tx, { guard }) => {
      const sStore = stores.services;
      const pStore = stores.parts;
      const pReq = pStore.get(Number(partId));
      pReq.onsuccess = guard(() => {
        const part = pReq.result;
        if (!part) throw new Error('El repuesto ya no existe.');
        const sReq = sStore.get(Number(serviceId));
        sReq.onsuccess = guard(() => {
          const service = sReq.result;
          if (!service) throw new Error('El servicio ya no existe.');
          if (!part.vehicleId) {
            part.vehicleId = service.vehicleId;
            pStore.put(part);
          }
          const partIds = service.partIds || [];
          if (!partIds.includes(Number(partId))) {
            partIds.push(Number(partId));
            service.partIds = partIds;
            sStore.put(service);
          }
        });
      });
    });
  },

  async detachPart(serviceId, partId) {
    const existing = await this.getById(serviceId);
    if (!existing) throw new Error('Servicio no encontrado');
    
    const partIds = (existing.partIds || []).filter(id => id !== Number(partId));
    return await put('services', { ...existing, partIds });
  }
};