import {
  ChemicalInteraction,
  DissolutionPoint,
  DosageForm,
  FormulaMetrics,
  FormulaStatus,
  Ingredient,
  MedicineFormula,
  PKPoint,
  ReleaseProfile,
} from '../types/lab';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function blendHex(hexList: string[]): string {
  if (hexList.length === 0) return '#0284c7';
  let r = 0;
  let g = 0;
  let b = 0;
  for (const hex of hexList) {
    const clean = hex.replace('#', '');
    if (clean.length === 6) {
      r += parseInt(clean.slice(0, 2), 16);
      g += parseInt(clean.slice(2, 4), 16);
      b += parseInt(clean.slice(4, 6), 16);
    }
  }
  const n = hexList.length;
  const toHex = (v: number) => clamp(Math.round(v / n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function generatePKCurve(
  dosageForm: DosageForm,
  releaseProfile: ReleaseProfile,
  activeMassMg: number,
  solubilityMgMl: number,
  bioavailabilityScore: number
): { points: PKPoint[]; cMax: number; tMax: number } {
  const formRate =
    dosageForm === 'Inyectable IV'
      ? 2.8
      : dosageForm === 'Gotas Orales' || dosageForm === 'Jarabe'
      ? 1.45
      : dosageForm === 'Gel Tópico'
      ? 0.55
      : 1.0;

  const ka =
    releaseProfile === 'Inmediata'
      ? 0.92 * formRate
      : releaseProfile === 'Prolongada'
      ? 0.28 * formRate
      : 0.48 * formRate;

  const ke = releaseProfile === 'Prolongada' ? 0.14 : 0.22;
  const lag = releaseProfile === 'Entérica' ? 1.8 : 0;
  const solFactor = clamp(Math.log10(solubilityMgMl + 2) / 1.9, 0.45, 1.15);
  const doseScale = clamp(activeMassMg / 300, 0.35, 2.2) * solFactor;

  const hours = [0, 1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24];
  const rawPoints = hours.map((h) => {
    const t = Math.max(0, h - lag);
    let conc = 0;
    if (dosageForm === 'Inyectable IV') {
      conc = h === 0 ? 48 * doseScale : 48 * doseScale * Math.exp(-ke * 1.15 * h);
    } else if (t > 0) {
      const denom = Math.max(0.08, Math.abs(ka - ke));
      conc = ((ka * doseScale * 44) / denom) * Math.abs(Math.exp(-ke * t) - Math.exp(-ka * t));
    }
    const bioCurve =
      dosageForm === 'Inyectable IV'
        ? Math.min(bioavailabilityScore, bioavailabilityScore * (0.85 + 0.15 * (1 - Math.exp(-0.5 * h))))
        : clamp(bioavailabilityScore * (1 - Math.exp(-0.42 * t)) * (0.94 + 0.06 * Math.sin(h * 0.4)), 0, 99);

    return {
      hour: h,
      label: `${h}h`,
      plasmaConcentration: Number(conc.toFixed(1)),
      bioavailability: Number(bioCurve.toFixed(1)),
    };
  });

  let cMax = 0;
  let tMax = 0;
  for (const pt of rawPoints) {
    if (pt.plasmaConcentration > cMax) {
      cMax = pt.plasmaConcentration;
      tMax = pt.hour;
    }
  }

  return { points: rawPoints, cMax: Number(cMax.toFixed(1)), tMax };
}

export function evaluateFormula(
  formula: MedicineFormula,
  catalog: Ingredient[]
): FormulaMetrics {
  const ingMap = new Map(catalog.map((i) => [i.id, i]));
  const items = formula.ingredients
    .map((fi) => ({ entry: fi, ing: ingMap.get(fi.ingredientId) }))
    .filter((x): x is { entry: { ingredientId: string; amountMg: number }; ing: Ingredient } => Boolean(x.ing));

  const totalMassMg = items.reduce((acc, x) => acc + x.entry.amountMg, 0);
  const activeItems = items.filter((x) => x.ing.role === 'activo');
  const excipientItems = items.filter((x) => x.ing.role !== 'activo');
  const activeMassMg = activeItems.reduce((acc, x) => acc + x.entry.amountMg, 0);
  const excipientRatio = totalMassMg > 0 ? ((totalMassMg - activeMassMg) / totalMassMg) * 100 : 0;

  const interactions: ChemicalInteraction[] = [];
  const hasId = (id: string) => items.some((x) => x.ing.id === id);
  const getAmt = (id: string) => items.find((x) => x.ing.id === id)?.entry.amountMg ?? 0;

  // Empty formulation check
  if (activeItems.length === 0) {
    interactions.push({
      severity: 'critica',
      title: 'Sin principio activo',
      detail: 'Agrega al menos un principio activo (API) para evaluar la actividad terapéutica de la fórmula.',
      involvedNames: [],
    });
  }

  // Synergies
  if (hasId('ing-paracetamol') && hasId('ing-ibuprofeno')) {
    interactions.push({
      severity: 'positiva',
      title: 'Sinergia analgésica favorable',
      detail: 'La combinación de paracetamol e ibuprofeno potencia el control del dolor mediante vías complementarias (SNC y COX periférica).',
      involvedNames: ['Paracetamol', 'Ibuprofeno'],
    });
  }

  if (hasId('ing-vitc') && hasId('ing-magnesio')) {
    interactions.push({
      severity: 'positiva',
      title: 'Estabilidad antioxidante reforzada',
      detail: 'El citrato de magnesio amortigua la acidez del ácido ascórbico y mejora la tolerabilidad gastrointestinal.',
      involvedNames: ['Ácido Ascórbico', 'Citrato de Magnesio'],
    });
  }

  if (hasId('ing-lidocaina') && hasId('ing-ibuprofeno') && formula.dosageForm === 'Gel Tópico') {
    interactions.push({
      severity: 'positiva',
      title: 'Acción tópica dual',
      detail: 'Efecto anestésico local inmediato complementado con acción antiinflamatoria sostenida en tejido superficial.',
      involvedNames: ['Lidocaína HCl', 'Ibuprofeno'],
    });
  }

  // Risks & degradations
  if (hasId('ing-omeprazol') && !hasId('ing-eudragit') && formula.releaseProfile !== 'Entérica') {
    interactions.push({
      severity: 'critica',
      title: 'Riesgo de degradación ácida gástrica',
      detail: 'El omeprazol se inactiva rápidamente a pH < 5.5. Agrega Copolímero Entérico L100 o cambia la liberación a Entérica.',
      involvedNames: ['Omeprazol Base'],
    });
  }

  if (hasId('ing-omeprazol') && hasId('ing-citrico')) {
    interactions.push({
      severity: 'critica',
      title: 'Incompatibilidad ácido-base',
      detail: 'El ácido cítrico reduce el pH del microentorno y acelera la hidrólisis del omeprazol en más de 40%.',
      involvedNames: ['Omeprazol Base', 'Ácido Cítrico Anhidro'],
    });
  }

  if (hasId('ing-paracetamol') && hasId('ing-naproxeno') && hasId('ing-ibuprofeno')) {
    interactions.push({
      severity: 'advertencia',
      title: 'Solapamiento de dos AINE',
      detail: 'Combinar ibuprofeno y naproxeno en la misma dosis aumenta el riesgo de irritación gástrica sin beneficio adicional.',
      involvedNames: ['Ibuprofeno', 'Naproxeno Sódico'],
    });
  }

  const estearatoAmt = getAmt('ing-estearato');
  if (estearatoAmt > 20) {
    interactions.push({
      severity: 'advertencia',
      title: 'Exceso de lubricante hidrofóbico',
      detail: `Con ${estearatoAmt} mg de estearato de magnesio puede formarse una película que retrasa la disolución. Rango sugerido: 4–12 mg.`,
      involvedNames: ['Estearato de Magnesio'],
    });
  }

  if (formula.dosageForm === 'Gel Tópico' && !hasId('ing-carbopol') && !hasId('ing-glicerina')) {
    interactions.push({
      severity: 'advertencia',
      title: 'Falta matriz gelificante',
      detail: 'Los geles tópicos requieren Carbopol 940 o Glicerina Purificada para lograr viscosidad y estabilidad física.',
      involvedNames: [],
    });
  }

  if ((formula.dosageForm === 'Cápsula' || formula.dosageForm === 'Comprimido') && excipientItems.length === 0) {
    interactions.push({
      severity: 'advertencia',
      title: 'Cohesión de núcleo insuficiente',
      detail: 'Agrega Celulosa Microcristalina o HPMC para mejorar la compresión y estabilidad mecánica.',
      involvedNames: [],
    });
  }

  // Max dose safety checks
  let safetyPenalty = 0;
  for (const x of activeItems) {
    if (x.entry.amountMg > x.ing.maxSafeDoseMg) {
      safetyPenalty += 28;
      interactions.push({
        severity: 'critica',
        title: `Dosis superior al límite en ${x.ing.name}`,
        detail: `${x.entry.amountMg} mg excede la dosis máxima recomendada por toma (${x.ing.maxSafeDoseMg} mg).`,
        involvedNames: [x.ing.name],
      });
    } else if (x.entry.amountMg > x.ing.maxSafeDoseMg * 0.85) {
      safetyPenalty += 8;
    }
  }

  // pH compatibility
  let phPenalty = 0;
  for (const x of activeItems) {
    const { optimalPhMin, optimalPhMax } = x.ing;
    if (formula.process.targetPh < optimalPhMin) {
      const diff = optimalPhMin - formula.process.targetPh;
      phPenalty += diff * (x.ing.acidSensitive ? 18 : 8);
      if (diff > 0.8) {
        interactions.push({
          severity: x.ing.acidSensitive ? 'critica' : 'advertencia',
          title: `pH ácido para ${x.ing.name}`,
          detail: `El pH objetivo (${formula.process.targetPh.toFixed(1)}) está por debajo del rango óptimo (${optimalPhMin}–${optimalPhMax}).`,
          involvedNames: [x.ing.name],
        });
      }
    } else if (formula.process.targetPh > optimalPhMax) {
      const diff = formula.process.targetPh - optimalPhMax;
      phPenalty += diff * 8;
      if (diff > 1.0) {
        interactions.push({
          severity: 'advertencia',
          title: `pH alcalino para ${x.ing.name}`,
          detail: `El pH objetivo (${formula.process.targetPh.toFixed(1)}) supera el rango recomendado (${optimalPhMin}–${optimalPhMax}).`,
          involvedNames: [x.ing.name],
        });
      }
    }
  }

  // Thermal sensitivity
  let thermalPenalty = 0;
  const temp = formula.process.temperatureC;
  for (const x of activeItems) {
    if (x.ing.heatSensitive && temp > 32) {
      thermalPenalty += (temp - 32) * 1.4;
      interactions.push({
        severity: temp > 45 ? 'critica' : 'advertencia',
        title: `Estrés térmico en ${x.ing.name}`,
        detail: `Temperatura de mezcla (${temp} °C) elevada para un compuesto termolábil. Mantener bajo 30 °C.`,
        involvedNames: [x.ing.name],
      });
    } else if (temp > 55) {
      thermalPenalty += (temp - 55) * 0.9;
    }
  }

  // Weighted purity
  const weightedPurity =
    totalMassMg > 0
      ? items.reduce((acc, x) => acc + x.ing.purity * x.entry.amountMg, 0) / totalMassMg
      : 0;

  const rpmPenalty = formula.process.rpm > 680 ? (formula.process.rpm - 680) * 0.025 : 0;
  const purityScore =
    activeItems.length === 0
      ? 0
      : clamp(weightedPurity - phPenalty * 0.25 - thermalPenalty * 0.3 - rpmPenalty, 52, 99.6);

  const thermalStability =
    activeItems.length === 0
      ? 0
      : clamp(98 - thermalPenalty - Math.max(0, Math.abs(temp - 23) * 0.28) - phPenalty * 0.15, 45, 99.2);

  // Solubility
  const weightedSolubility =
    totalMassMg > 0
      ? items.reduce((acc, x) => acc + Math.min(x.ing.solubilityMgMl, 250) * x.entry.amountMg, 0) / totalMassMg
      : 0;

  const cosolventBonus = (hasId('ing-peg') ? 16 : 0) + (hasId('ing-glicerina') ? 10 : 0);
  const solubilityMgMl = Number(clamp(weightedSolubility + cosolventBonus, 0.5, 290).toFixed(1));

  // Bioavailability
  const baseBio =
    formula.dosageForm === 'Inyectable IV'
      ? 99
      : formula.dosageForm === 'Gotas Orales'
      ? 89
      : formula.dosageForm === 'Jarabe'
      ? 84
      : formula.dosageForm === 'Gel Tópico'
      ? 62
      : 78;

  const coatingBonus = hasId('ing-hpmc') && formula.releaseProfile === 'Prolongada' ? 6 : 0;
  const entericBonus = hasId('ing-eudragit') && hasId('ing-omeprazol') ? 11 : 0;
  const estearatoPenalty = estearatoAmt > 20 ? (estearatoAmt - 20) * 0.45 : 0;
  const bioavailabilityScore =
    activeItems.length === 0
      ? 0
      : clamp(
          baseBio +
            Math.log10(solubilityMgMl + 1) * 4.2 +
            coatingBonus +
            entericBonus -
            estearatoPenalty -
            phPenalty * 0.25,
          35,
          99.0
        );

  const criticalCount = interactions.filter((i) => i.severity === 'critica').length;
  const warningCount = interactions.filter((i) => i.severity === 'advertencia').length;
  const synergyCount = interactions.filter((i) => i.severity === 'positiva').length;

  const safetyIndex =
    activeItems.length === 0
      ? 0
      : clamp(97 - safetyPenalty - criticalCount * 11 - warningCount * 4 + synergyCount * 2, 32, 99.5);

  const viabilityScore =
    activeItems.length === 0
      ? 0
      : clamp(
          purityScore * 0.3 +
            thermalStability * 0.24 +
            bioavailabilityScore * 0.2 +
            safetyIndex * 0.26,
          20,
          98.9
        );

  const shelfLifeMonths = Math.round(clamp((thermalStability * 0.24 + purityScore * 0.14) - criticalCount * 5, 6, 36));

  const estimatedUnitCostUsd = Number(
    items.reduce((acc, x) => acc + (x.entry.amountMg / 1000) * x.ing.costPerGram, 0.06).toFixed(3)
  );

  // Representative chemical formula & molar weight
  const primaryActive = [...activeItems].sort((a, b) => b.entry.amountMg - a.entry.amountMg)[0];
  const molecularFormulaSummary = primaryActive ? primaryActive.ing.chemicalFormula : 'Sin API';
  const estimatedMolarWeight =
    activeItems.length > 0
      ? Number(
          (
            activeItems.reduce((acc, x) => acc + x.ing.molarWeight * x.entry.amountMg, 0) /
            Math.max(1, activeMassMg)
          ).toFixed(2)
        )
      : 0;

  let derivedStatus: FormulaStatus = 'Borrador';
  if (activeItems.length === 0 || criticalCount > 0) {
    derivedStatus = 'Alerta Química';
  } else if (viabilityScore >= 86 && warningCount <= 1) {
    derivedStatus = 'Aprobada';
  } else {
    derivedStatus = 'En Revisión';
  }

  const colorList = items.map((x) => x.ing.colorHex);
  const liquidColorHex = blendHex(activeItems.length > 0 ? activeItems.map((x) => x.ing.colorHex) : colorList);

  const { points: pkCurve, cMax, tMax } = generatePKCurve(
    formula.dosageForm,
    formula.releaseProfile,
    activeMassMg,
    solubilityMgMl,
    bioavailabilityScore
  );

  return {
    totalMassMg: Number(totalMassMg.toFixed(1)),
    activeMassMg: Number(activeMassMg.toFixed(1)),
    excipientRatio: Number(excipientRatio.toFixed(1)),
    purityScore: Number(purityScore.toFixed(1)),
    thermalStability: Number(thermalStability.toFixed(1)),
    bioavailabilityScore: Number(bioavailabilityScore.toFixed(1)),
    safetyIndex: Number(safetyIndex.toFixed(1)),
    viabilityScore: Number(viabilityScore.toFixed(1)),
    solubilityMgMl,
    shelfLifeMonths,
    estimatedUnitCostUsd,
    molecularFormulaSummary,
    estimatedMolarWeight,
    interactions,
    pkCurve,
    derivedStatus,
    liquidColorHex,
    cMaxMgL: cMax,
    tMaxHours: tMax,
  };
}

export function simulateDissolution(
  formula: MedicineFormula,
  metrics: FormulaMetrics,
  mediumPh: number,
  tempC: number
): DissolutionPoint[] {
  const minutes = [0, 15, 30, 45, 60, 90, 120];
  const tempFactor = clamp(1 + (tempC - 37) * 0.04, 0.7, 1.35);

  const isEnteric = formula.releaseProfile === 'Entérica';
  const isExtended = formula.releaseProfile === 'Prolongada';
  const hasEntericCoat = formula.ingredients.some((f) => f.ingredientId === 'ing-eudragit');

  return minutes.map((min) => {
    let target = 0;
    let actual = 0;

    if (isEnteric) {
      if (mediumPh < 3.5) {
        target = min === 0 ? 0 : Math.min(10, 2 + min * 0.065);
        actual = hasEntericCoat
          ? Math.min(8.5, 0.9 + min * 0.056)
          : Math.min(88, 100 * (1 - Math.exp(-0.025 * min)));
      } else {
        target = Math.min(96, 100 * (1 - Math.exp(-0.032 * min)));
        actual = Math.min(98, 100 * (1 - Math.exp(-0.03 * min * tempFactor)) * (metrics.bioavailabilityScore / 92));
      }
    } else if (isExtended) {
      target = Math.min(95, 100 * (1 - Math.exp(-0.019 * min)));
      actual = Math.min(96, 100 * (1 - Math.exp(-0.0175 * min * tempFactor)) * (0.92 + (metrics.solubilityMgMl > 40 ? 0.06 : -0.02)));
    } else {
      target = Math.min(98, 100 * (1 - Math.exp(-0.046 * min)));
      actual = Math.min(
        99,
        100 * (1 - Math.exp(-0.044 * min * tempFactor)) * clamp(metrics.bioavailabilityScore / 88, 0.78, 1.05)
      );
    }

    return {
      minute: min,
      percentDissolved: Number(clamp(actual, 0, 99.5).toFixed(1)),
      referenceTarget: Number(clamp(target, 0, 99).toFixed(1)),
    };
  });
}

export function exportFormulasCsv(formulas: MedicineFormula[], catalog: Ingredient[]): string {
  const header = ['Código', 'Nombre', 'Categoría', 'Forma', 'Liberación', 'Estado', 'Pureza (%)', 'Biodisponibilidad (%)', 'Viabilidad (%)', 'Masa Total (mg)', 'Costo Estimado (USD)', 'Lotes'];
  const rows = formulas.map((f) => {
    const m = evaluateFormula(f, catalog);
    return [
      f.code,
      `"${f.name.replace(/"/g, '""')}"`,
      f.category,
      f.dosageForm,
      f.releaseProfile,
      m.derivedStatus,
      m.purityScore.toFixed(1),
      m.bioavailabilityScore.toFixed(1),
      m.viabilityScore.toFixed(1),
      m.totalMassMg.toFixed(1),
      m.estimatedUnitCostUsd.toFixed(3),
      f.batchesCount.toString(),
    ].join(',');
  });
  return [header.join(','), ...rows].join('\n');
}
