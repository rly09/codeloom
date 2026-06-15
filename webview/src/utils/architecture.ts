export type ArchitectureCategory = 'Presentation' | 'Business' | 'Data' | 'Infrastructure' | 'Other';

export const categorizeFile = (path: string): ArchitectureCategory => {
  const lowerPath = path.toLowerCase();
  
  if (
    lowerPath.includes('/ui/') || 
    lowerPath.includes('/components/') || 
    lowerPath.includes('/views/') || 
    lowerPath.includes('/pages/') ||
    lowerPath.endsWith('.tsx') ||
    lowerPath.endsWith('.jsx') ||
    lowerPath.includes('css')
  ) {
    return 'Presentation';
  }
  
  if (
    lowerPath.includes('/services/') || 
    lowerPath.includes('/logic/') || 
    lowerPath.includes('/domain/') || 
    lowerPath.includes('/use-cases/') ||
    lowerPath.includes('controller')
  ) {
    return 'Business';
  }
  
  if (
    lowerPath.includes('/api/') || 
    lowerPath.includes('/repositories/') || 
    lowerPath.includes('/db/') || 
    lowerPath.includes('/data/') ||
    lowerPath.includes('/models/') ||
    lowerPath.includes('/dto/')
  ) {
    return 'Data';
  }
  
  if (
    lowerPath.includes('/infra/') || 
    lowerPath.includes('/infrastructure/') || 
    lowerPath.includes('/config/') || 
    lowerPath.includes('/utils/') ||
    lowerPath.includes('/helpers/') ||
    lowerPath.includes('/middleware/')
  ) {
    return 'Infrastructure';
  }
  
  return 'Other';
};

export const getHealthScore = (nodes: any[], edges: any[]) => {
  // Simple heuristic: 
  // - Deduct points for high number of edges per node (coupling)
  // - Deduct points for circular dependencies (if we had them detected)
  // - Base score 100
  
  if (nodes.length === 0) return 100;
  
  const couplingRatio = edges.length / nodes.length;
  let score = 100;
  
  // High coupling penalty
  if (couplingRatio > 5) score -= 20;
  else if (couplingRatio > 2) score -= 10;
  
  // Complexity penalty (mocked based on file count)
  if (nodes.length > 100) score -= 10;
  
  return Math.max(0, Math.min(100, score));
};
