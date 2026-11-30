import { getAll, getById, add, put, remove } from '../db.js';

export const fuelLogsRepo = {
  async getAll() {
    return await getAll('fuelLogs');
  },

  async getById(id) {
    return await getById('fuelLogs', id);
  },

  async create(data) {
    return await add('fuelLogs', data);
  },

  async update(id, data) {
    const existing = await this.getById(id);
    if (!existing) throw new Error('Carga no encontrada');
    return await put('fuelLogs', { ...existing, ...data, id });
  },

  async delete(id) {
    return await remove('fuelLogs', id);
  }
};