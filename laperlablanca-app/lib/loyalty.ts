// Règle de fidélité : commande 3 du cycle = -10%, commande 4 du cycle = -30%, puis le cycle recommence.
// Modifiez uniquement ce fichier pour changer la règle partout (site public + admin).
export function computeLoyalty(completedOrders: number) {
  const upcomingOrderNumber = completedOrders + 1;
  const positionInCycle = ((upcomingOrderNumber - 1) % 4) + 1;
  let discountPct = 0;
  if (positionInCycle === 3) discountPct = 10;
  if (positionInCycle === 4) discountPct = 30;
  return { upcomingOrderNumber, positionInCycle, discountPct };
}

export const BASE_PRICES: Record<string, number> = {
  'Pose simple': 1200,
  'French': 1600,
  'Baby boomer': 1600,
  'Chrome': 1400,
  'Cat eye': 1500,
  'Dessin compliqué': 1800,
  'Dessin 3D': 2200
};
