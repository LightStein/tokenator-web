import { apiFetch } from "./client";
import type { Model } from "@/types";

export async function getModels(): Promise<Model[]> {
  const response = await apiFetch<{ models: Model[] }>("/models");
  return response.models;
}
