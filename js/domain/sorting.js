export function sortByDateDesc(items) {
  if (!Array.isArray(items)) return [];
  
  return [...items].sort((a, b) => {
    const dateA = new Date(a.date || 0).getTime();
    const dateB = new Date(b.date || 0).getTime();
    
    if (dateA !== dateB) {
      return dateB - dateA;
    }
    
    const createdA = new Date(a.createdAt || 0).getTime();
    const createdB = new Date(b.createdAt || 0).getTime();
    return createdB - createdA;
  });
}