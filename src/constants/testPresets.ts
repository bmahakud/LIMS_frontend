export interface TestMeta {
  code: string;
  name: string;
  shortName: string;
  meaning: string;
  standard: string;
  unit: string;
  discipline: string;
}

export const TEST_CATALOGUE: Record<string, TestMeta> = {
  BD: {
    code: 'BD',
    name: 'Bulk Density',
    shortName: 'Density',
    meaning: 'Measures how dense and heavy the brick is (compactness)',
    standard: 'ISO 5017',
    unit: 'g/cm³',
    discipline: 'Physical',
  },
  AP: {
    code: 'AP',
    name: 'Apparent Porosity',
    shortName: 'Porosity',
    meaning: 'Measures volume percentage of open pores/air cavities in the brick',
    standard: 'ISO 5017',
    unit: '%',
    discipline: 'Physical',
  },
  TRUE_DENSITY: {
    code: 'TRUE_DENSITY',
    name: 'True Density',
    shortName: 'True Density',
    meaning: 'Measures absolute grain density of pulverized brick free of all pores',
    standard: 'ISO 5018',
    unit: 'g/cm³',
    discipline: 'Physical',
  },
  TRUE_POROSITY: {
    code: 'TRUE_POROSITY',
    name: 'True Porosity',
    shortName: 'Total Porosity',
    meaning: 'Measures total open + closed pore volume percentage in the brick',
    standard: 'ISO 5017',
    unit: '%',
    discipline: 'Physical',
  },
  CCS: {
    code: 'CCS',
    name: 'Cold Crushing Strength',
    shortName: 'Crush Strength',
    meaning: 'Hydraulic press crushing force before the brick fractures',
    standard: 'ISO 10059-1',
    unit: 'MPa',
    discipline: 'Thermo-Mechanical',
  },
  PLC: {
    code: 'PLC',
    name: 'Permanent Linear Change',
    shortName: 'High-Heat Shrinkage',
    meaning: 'Measures permanent expansion or shrinkage after high-temp furnace firing (1500°C)',
    standard: 'ISO 2478',
    unit: '%',
    discipline: 'Thermo-Mechanical',
  },
  CHEMICAL_ANALYSIS: {
    code: 'CHEMICAL_ANALYSIS',
    name: 'Chemical Oxide Assay (XRF)',
    shortName: 'Chemical Purity',
    meaning: 'X-Ray Fluorescence analysis of oxide purity (% Al₂O₃, SiO₂, Fe₂O₃, etc.)',
    standard: 'ISO 12677',
    unit: 'Oxide %',
    discipline: 'Chemical',
  },
  MOR: {
    code: 'MOR',
    name: 'Modulus of Rupture',
    shortName: 'Bending Strength',
    meaning: 'Measures flexural bending strength across a 3-point support span',
    standard: 'ISO 5013',
    unit: 'MPa',
    discipline: 'Thermo-Mechanical',
  },
  TC: {
    code: 'TC',
    name: 'Thermal Conductivity',
    shortName: 'Heat Transfer Rate',
    meaning: 'Measures the rate of heat conduction through the refractory wall',
    standard: 'ISO 8894-2',
    unit: 'W/m·K',
    discipline: 'Thermo-Mechanical',
  },
  RUL: {
    code: 'RUL',
    name: 'Refractoriness Under Load',
    shortName: 'High-Heat Softening',
    meaning: 'Measures exact temperature at which the brick slumps under mechanical weight',
    standard: 'ISO 1893',
    unit: '°C (T0.5 / T1.0 / T2.0)',
    discipline: 'Thermo-Mechanical',
  },
  CREEP: {
    code: 'CREEP',
    name: 'Creep in Compression',
    shortName: 'Long-Term Heat Sag',
    meaning: 'Measures continuous deformation over 25–50 hours of constant high heat and stress',
    standard: 'ISO 3187',
    unit: '% deformation',
    discipline: 'Thermo-Mechanical',
  },
  GRAIN_SIZE: {
    code: 'GRAIN_SIZE',
    name: 'Sieve Grain Size Distribution',
    shortName: 'Particle Sieve Mesh',
    meaning: 'Vibratory mesh screening to verify refractory aggregate particle sizes',
    standard: 'ISO 1927-3',
    unit: '% passing sieve',
    discipline: 'Physical',
  },
  FLOW: {
    code: 'FLOW',
    name: 'Consistency & Flowability',
    shortName: 'Castable Slump Flow',
    meaning: 'Measures the flow spread diameter of wet mixed castable concrete',
    standard: 'ISO 1927-4',
    unit: 'mm / % flow',
    discipline: 'Physical',
  },
  ABRASION: {
    code: 'ABRASION',
    name: 'Abrasion Resistance',
    shortName: 'Abrasive Wear Loss',
    meaning: 'Measures volume loss from high-velocity silicon carbide particle blasting',
    standard: 'ISO 1927-8',
    unit: 'cm³ loss',
    discipline: 'Physical',
  },
  ALKALI_RESISTANCE: {
    code: 'ALKALI_RESISTANCE',
    name: 'Alkali Resistance',
    shortName: 'Alkali Attack',
    meaning: 'Evaluates resistance to potassium/sodium vapor & slag attack in blast furnaces',
    standard: 'ASTM C 452',
    unit: 'Grade',
    discipline: 'Chemical',
  },
  BONDING_STRENGTH: {
    code: 'BONDING_STRENGTH',
    name: 'Bonding Strength',
    shortName: 'Mortar Bond',
    meaning: 'Measures adhesive shear/tensile strength of refractory jointing mortars',
    standard: 'ISO 13765-4',
    unit: 'MPa',
    discipline: 'Thermo-Mechanical',
  },
  JOINT_STABILITY: {
    code: 'JOINT_STABILITY',
    name: 'Joint Stability',
    shortName: 'Mortar Joint',
    meaning: 'Evaluates mortar joint integrity and shrinkage under high temperature',
    standard: 'ISO 13765-3',
    unit: 'Pass/Fail',
    discipline: 'Thermo-Mechanical',
  },
  REVERSIBLE_THERMAL_EXP: {
    code: 'REVERSIBLE_THERMAL_EXP',
    name: 'Reversible Thermal Expansion',
    shortName: 'Expansion Rate',
    meaning: 'Measures reversible length change during heating and cooling cycles',
    standard: 'EN 993-19',
    unit: '% / 10⁻⁶/K',
    discipline: 'Thermo-Mechanical',
  },
  ASH_CONTENT: {
    code: 'ASH_CONTENT',
    name: 'Ash Content',
    shortName: 'Carbon Ash %',
    meaning: 'Measures non-combustible mineral ash residue in carbonaceous/SiC blocks',
    standard: 'DIN 51903',
    unit: '%',
    discipline: 'Chemical',
  },
  RESIDUAL_QUARTZ: {
    code: 'RESIDUAL_QUARTZ',
    name: 'Residual Quartz (XRD)',
    shortName: 'Quartz Conversion',
    meaning: 'X-Ray Diffraction check of unconverted quartz in fired Silica stove bricks',
    standard: 'DCTS-XRD',
    unit: '%',
    discipline: 'Chemical',
  },
};

export const R01_TESTS = Object.keys(TEST_CATALOGUE);

export interface TestPreset {
  key: string;
  label: string;
  description: string;
  tests: string[];
  plcTemp: string;
  plcHours: string;
}

export const TEST_PRESETS: TestPreset[] = [
  {
    key: 'STANDARD_R01',
    label: 'Standard R-01 Core Suite (5 Tests)',
    description: 'Routine Procedure R-01 acceptance tests: BD, AP, CCS, PLC & Chemical XRF',
    tests: ['BD', 'AP', 'CCS', 'PLC', 'CHEMICAL_ANALYSIS'],
    plcTemp: '1500',
    plcHours: '5.0',
  },
  {
    key: 'DENSE_SILICA',
    label: 'Dense Brick — Silica SLC (BFS) (9 Tests)',
    description: 'Full stove checker suite including Creep, RUL, Residual Quartz & Thermal Expansion',
    tests: ['BD', 'AP', 'CCS', 'PLC', 'CREEP', 'RUL', 'CHEMICAL_ANALYSIS', 'RESIDUAL_QUARTZ', 'REVERSIBLE_THERMAL_EXP'],
    plcTemp: '1500',
    plcHours: '5.0',
  },
  {
    key: 'DENSE_ALUMINA',
    label: 'Dense Brick — High Alumina / Fireclay (6 Tests)',
    description: 'Dense shaped alumina & fireclay bricks (ISO 5017, ISO 10059-1, ISO 2478, ISO 5013)',
    tests: ['BD', 'AP', 'CCS', 'PLC', 'MOR', 'CHEMICAL_ANALYSIS'],
    plcTemp: '1500',
    plcHours: '5.0',
  },
  {
    key: 'INSULATION_BRICK',
    label: 'Insulating Firebrick (IFB) (5 Tests)',
    description: 'Lightweight insulating bricks (ISO 5016, ISO 8895, ISO 2477, Thermal Conductivity)',
    tests: ['BD', 'CCS', 'PLC', 'TC', 'CHEMICAL_ANALYSIS'],
    plcTemp: '1400',
    plcHours: '5.0',
  },
  {
    key: 'CASTABLE_MONOLITHIC',
    label: 'Castable / Gunning / Ramming Mix (8 Tests)',
    description: 'Monolithics suite adding Grain Size, Flowability & Abrasion Resistance (ISO 1927)',
    tests: ['BD', 'AP', 'CCS', 'PLC', 'GRAIN_SIZE', 'FLOW', 'ABRASION', 'CHEMICAL_ANALYSIS'],
    plcTemp: '1500',
    plcHours: '5.0',
  },
  {
    key: 'CARBON_BLOCK',
    label: 'Carbon & Microporous Block (5 Tests)',
    description: 'Hearth & bosh carbon blocks including Thermal Conductivity & Ash Content (DIN 51903)',
    tests: ['BD', 'AP', 'CCS', 'TC', 'ASH_CONTENT'],
    plcTemp: '1500',
    plcHours: '5.0',
  },
  {
    key: 'MORTAR',
    label: 'Refractory Jointing Mortar (4 Tests)',
    description: 'Mortar suite: Chemical XRF, Grain Size, Bonding Strength & Joint Stability (ISO 13765)',
    tests: ['CHEMICAL_ANALYSIS', 'GRAIN_SIZE', 'BONDING_STRENGTH', 'JOINT_STABILITY'],
    plcTemp: '1500',
    plcHours: '5.0',
  },
];

export function inferPresetKey(sampleCategory: string, materialName = ''): string {
  const mat = materialName.toLowerCase();
  if (sampleCategory === 'MORTAR' || mat.includes('mortar')) return 'MORTAR';
  if (sampleCategory === 'CASTABLE' || mat.includes('castable') || mat.includes('lcc')) return 'CASTABLE_MONOLITHIC';
  if (sampleCategory === 'INSULATION' || mat.includes('ifb') || mat.includes('insulat')) return 'INSULATION_BRICK';
  if (mat.includes('carbon') || mat.includes('mc-01')) return 'CARBON_BLOCK';
  if (mat.includes('silica') || mat.includes('slc')) return 'DENSE_SILICA';
  if (mat.includes('alumina') || mat.includes('ha-') || mat.includes('fireclay') || mat.includes('dfc')) {
    return 'DENSE_ALUMINA';
  }
  return 'STANDARD_R01';
}
