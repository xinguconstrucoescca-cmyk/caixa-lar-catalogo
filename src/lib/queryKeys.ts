export const queryKeys = {
  properties: () => ["properties"] as const,
  property: (id: string) => ["properties", id] as const,
  simulationConfig: () => ["simulationConfig"] as const,
  builderLogo: () => ["builderLogo"] as const,
};
