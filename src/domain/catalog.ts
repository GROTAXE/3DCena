// Display names only. Pricing and average power are user inputs.
export const filamentBrands = [
  '3D-Fuel', '3DJake', 'Anycubic', 'Aurapol', 'AzureFilm', 'Bambu Lab', 'BASF Ultrafuse',
  'colorFabb', 'Creality', 'Devil Design', 'ELEGOO', 'eSUN', 'Extrudr',
  'Fiberlogy', 'Filament PM', 'Fillamentum', 'Flashforge', 'FormFutura', 'Geeetech', 'HATCHBOX', 'JAYO',
  'Kimya', 'Kingroon', 'MatterHackers', 'Overture', 'Polymaker', 'Print With Smile', 'Prusament', 'Recreus',
  'Siraya Tech', 'Spectrum', 'SUNLU', 'UltiMaker', 'Verbatim', 'YOUSU', 'ZIRO',
]

export const printerCatalog: Readonly<Record<string, readonly string[]>> = {
  Anycubic: ['Kobra', 'Kobra 2', 'Kobra 2 Neo', 'Kobra 2 Pro', 'Kobra 2 Plus', 'Kobra 2 Max',
    'Kobra 3', 'Kobra 3 V2', 'Kobra 3 Max', 'Kobra S1', 'Vyper', 'i3 Mega'],
  Artillery: ['Genius', 'Genius Pro', 'Sidewinder X1', 'Sidewinder X2', 'Sidewinder X3 Pro', 'Sidewinder X4 Plus'],
  'Bambu Lab': ['A1', 'A1 mini', 'P1P', 'P1S', 'P2S', 'X1', 'X1 Carbon', 'X1E', 'H2D', 'H2D Pro', 'H2S', 'X2D'],
  Creality: ['Ender-3', 'Ender-3 Pro', 'Ender-3 V2', 'Ender-3 V2 Neo', 'Ender-3 S1', 'Ender-3 S1 Pro',
    'Ender-3 V3', 'Ender-3 V3 SE', 'Ender-3 V3 KE', 'Ender-3 V3 Plus', 'Ender-5 Plus', 'Ender-5 S1',
    'CR-10', 'CR-10 Smart Pro', 'K1', 'K1C', 'K1 Max', 'K1 SE', 'K2', 'K2 Pro', 'K2 Plus'],
  ELEGOO: ['Neptune 3 Pro', 'Neptune 3 Plus', 'Neptune 3 Max', 'Neptune 4', 'Neptune 4 Pro',
    'Neptune 4 Plus', 'Neptune 4 Max', 'Centauri Carbon', 'Centauri Carbon 2'],
  Flashforge: ['Adventurer 3', 'Adventurer 4', 'Adventurer 5M', 'Adventurer 5M Pro', 'AD5X', 'Creator Pro'],
  FLSUN: ['Q5', 'Super Racer', 'V400', 'S1', 'T1'],
  Prusa: ['MINI+', 'i3 MK3S', 'i3 MK3S+', 'MK3.5', 'MK3.5S', 'MK3.9', 'MK3.9S', 'MK4', 'MK4S',
    'XL', 'CORE One', 'CORE One L'],
  'QIDI Tech': ['Q1 Pro', 'Q2', 'Q2C', 'X-Smart 3', 'X-Plus 3', 'X-Max 3', 'Plus4'],
  Raise3D: ['E2', 'E2CF', 'Pro2', 'Pro2 Plus', 'Pro3', 'Pro3 Plus'],
  Snapmaker: ['2.0 A150', '2.0 A250', '2.0 A350', 'Artisan', 'J1', 'J1s', 'U1'],
  Sovol: ['SV01', 'SV04', 'SV06', 'SV06 Plus', 'SV06 ACE', 'SV07', 'SV07 Plus', 'SV08'],
  UltiMaker: ['2+', '2+ Connect', '3', 'S3', 'S5', 'S7', 'S8', 'Factor 4'],
  Voron: ['0.2', '2.4', 'Trident', 'Switchwire'],
}

export const printerBrands = Object.keys(printerCatalog)

export function modelsFor(printer: string): readonly string[] {
  return Object.hasOwn(printerCatalog, printer) ? printerCatalog[printer] : []
}

export function printerName({printer, printerModel}: {printer:string; printerModel:string}) {
  return [printer, printerModel].filter(Boolean).join(' ')
}
