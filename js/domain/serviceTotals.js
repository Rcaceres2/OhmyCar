import { roundMoney } from './money.js';
export function sumTasks(tasks) {
  return (tasks || []).reduce((acc, t) => acc + (Number(t.cost) || 0), 0);
}

export function computeServiceTotal(service, partsById) {
  if (service.status === 'pending') return 0;

  const tasks = sumTasks(service.tasks);
  const labor = Number(service.laborCost) || 0;
  const partsCost = (service.partIds || []).reduce((acc, id) => {
    const p = partsById.get(id);
    return acc + (Number(p?.totalCost) || 0);
  }, 0);
  
  return roundMoney(tasks + labor + partsCost);
}