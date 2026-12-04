import type { Asset } from "@/types/desk";

/** Synthetic-only asset fixtures for isolated UI tests. */
export const ASSETS: Asset[] = [
  {
    id: "dev-asset-1",
    schoolId: "00000000-0000-4000-8000-000000000001",
    tag: "DEV-LT-001",
    name: "Development laptop",
    categoryId: "laptop",
    brand: "Example",
    model: "Model A",
    serialNumber: "SYNTHETIC-001",
    departmentId: "dev-it",
    locationId: "dev-lab",
    assignedUserId: "dev-tech",
    status: "in_use",
  },
  {
    id: "dev-asset-2",
    schoolId: "00000000-0000-4000-8000-000000000001",
    tag: "DEV-DSP-001",
    name: "Development display",
    categoryId: "display",
    brand: "Example",
    model: "Model B",
    serialNumber: "SYNTHETIC-002",
    departmentId: "dev-it",
    locationId: "dev-lab",
    assignedUserId: null,
    status: "in_stock",
  },
];
