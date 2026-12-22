export type Part = "wire" | "rebar" | "slab" | "column" | "core" | "cube" | null;
export const PART_LABEL: Record<string, string> = {
  wire: "BIM model layer", rebar: "Reinforcement", slab: "Slabs and quantities",
  column: "Columns and site execution", core: "Core and commercial tracking", cube: "Test cube and QC",
};
