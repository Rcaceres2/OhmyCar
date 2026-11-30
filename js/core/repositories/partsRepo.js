import { getAll, getById, add, put, runTransaction } from '../db.js';

export const partsRepo = {
  async getAll() {
    return await getAll('parts');
  },

  async getById(id) {
    return await getById('parts', id);
  },

  async create(data) {
    return await add('parts', data);
  },

  async update(id, data) {
    const existing = await this.getById(id);
    if (!existing) throw new Error('Repuesto no encontrado');
    return await put('parts', { ...existing, ...data, id });
  },

  async delete(id) {
    return await runTransaction(['services', 'parts'], 'readwrite', (stores, _tx, { guard }) => {
      const pStore = stores.parts;
      const sStore = stores.services;
      pStore.delete(Number(id));
      const allServicesReq = sStore.getAll();
      allServicesReq.onsuccess = guard(() => {
        const services = allServicesReq.result;
        services.forEach(service => {
          if (service.partIds && service.partIds.includes(Number(id))) {
            service.partIds = service.partIds.filter(pid => pid !== Number(id));
            sStore.put(service);
          }
        });
      });
    });
  }
};