import type { FurnitureInstance } from "../../domain/project.js";
export type CatalogId = FurnitureInstance["catalogId"];
export type CatalogItem = {
  id: CatalogId;
  name: string;
  category: string;
  dimensions: [number, number, number];
  color: string;
  symbol: string;
  modelUrl: string;
  version: string;
  license: string;
};
export const catalog: CatalogItem[] = [
  {
    id: "sofa",
    name: "Sofá Horizonte",
    category: "Sala",
    dimensions: [2.2, 0.85, 0.9],
    color: "#a5ad93",
    symbol: "sofa",
  },
  {
    id: "armchair",
    name: "Poltrona Nuvem",
    category: "Sala",
    dimensions: [0.85, 0.85, 0.85],
    color: "#c5ac93",
    symbol: "armchair",
  },
  {
    id: "table",
    name: "Mesa de centro",
    category: "Sala",
    dimensions: [1.05, 0.4, 0.6],
    color: "#b2885d",
    symbol: "table",
  },
  {
    id: "chair",
    name: "Cadeira Aura",
    category: "Sala",
    dimensions: [0.48, 0.85, 0.52],
    color: "#b99975",
    symbol: "chair",
  },
  {
    id: "bed",
    name: "Cama Serena",
    category: "Quarto",
    dimensions: [1.6, 0.95, 2.1],
    color: "#ded2bc",
    symbol: "bed",
  },
  {
    id: "plant",
    name: "Ficus de piso",
    category: "Decoração",
    dimensions: [0.6, 1.55, 0.6],
    color: "#5d7957",
    symbol: "plant",
  },
  {
    id: "lamp",
    name: "Luminária Arco",
    category: "Decoração",
    dimensions: [0.5, 1.6, 0.5],
    color: "#dcccae",
    symbol: "lamp",
  },
  {
    id: "counter",
    name: "Bancada Freijó",
    category: "Cozinha",
    dimensions: [2.4, 0.9, 0.6],
    color: "#a9b19b",
    symbol: "counter",
  },
].map((i) => ({
  ...i,
  modelUrl: `/catalog/models/${i.id}.glb`,
  version: "1",
  license: "Original Arquia — CC0-1.0",
})) as CatalogItem[];
export function getCatalogItem(id: string): CatalogItem {
  const item = catalog.find((i) => i.id === id);
  if (!item) throw new Error("Móvel indisponível no catálogo.");
  return item;
}
