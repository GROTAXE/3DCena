// Approximate densities in g/cm³. Filament lets the user override them for their spool.
// https://fusedmaterials.com/pages/filament-fact-sheet/
// https://bitfab.io/blog/the-densities-of-all-3d-printing-materials/
export const materials: Readonly<Record<string, {density:number; price?:number}>> = {
  PLA: { density:1.24, price:18 },
  PETG: { density:1.27, price:22 },
  ABS: { density:1.05 },
  ASA: { density:1.05 },
  TPU: { density:1.21 },
  'PA12 (Nylon)': { density:1.04 },
  PC: { density:1.3 },
  'PC/ABS': { density:1.19 },
  PP: { density:0.9 },
  HIPS: { density:1.03 },
  PVA: { density:1.25 },
  POM: { density:1.4 },
  PMMA: { density:1.18 },
}

export function materialName(job:{material:string; customMaterial:string}) {
  return job.material === 'custom' ? job.customMaterial.trim() : job.material
}
