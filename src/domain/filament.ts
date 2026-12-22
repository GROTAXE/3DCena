type Filament = { density: number; diameter: number } & (
  | { mode: 'length'; length: number }
  | { mode: 'size'; width: number; depth: number; height: number; fill: number }
)

export function boxVolume({width,depth,height}:{width:number; depth:number; height:number}) {
  return width * depth * height / 1000
}

export function filamentArea(diameter:number) {
  return Math.PI * (diameter / 2) ** 2
}

export function filledVolume(cm3:number, fill:number) {
  return cm3 * fill / 100
}

// Dimensions and diameter in mm, length in m, density in g/cm³.
export function filament(input: Filament) {
  const { density, diameter } = input
  if (Object.values(input).some(n => typeof n === 'number' && (!Number.isFinite(n) || n < 0))
    || !density || !diameter || (input.mode === 'size' && input.fill > 100)) {
    throw new RangeError('Invalid dimensions')
  }
  const area = filamentArea(diameter)
  // 1 mm² × 1 m = 1 cm³
  const volume = input.mode === 'length'
    ? area * input.length
    : filledVolume(boxVolume(input),input.fill)
  return { grams: volume * density, meters: volume / area }
}
