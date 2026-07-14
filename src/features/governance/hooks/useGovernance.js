/**
 * Hooks de react-query para la jerarquía de gobernanza (governanceApi.js):
 * confederaciones, federaciones y asociaciones (queries + CRUD).
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que
 * la UI se refresque sin trabajo manual. Requieren estar autenticado.
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchConfederations,
  fetchConfederation,
  createConfederation,
  updateConfederation,
  deleteConfederation,
  fetchFederations,
  fetchFederation,
  createFederation,
  updateFederation,
  deleteFederation,
  fetchAssociations,
  fetchAssociation,
  createAssociation,
  updateAssociation,
  deleteAssociation,
} from "../api/governanceApi";

/** Claves de cache de react-query para gobernanza. */
export const governanceKeys = {
  confederations: (page, limit) => ["confederations", "list", { page, limit }],
  confederation: (id) => ["confederations", "detail", id],
  federations: (page, limit) => ["federations", "list", { page, limit }],
  federation: (id) => ["federations", "detail", id],
  associations: (page, limit) => ["associations", "list", { page, limit }],
  association: (id) => ["associations", "detail", id],
};

/* ─────────────── Confederaciones ─────────────── */

export function useConfederations({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: governanceKeys.confederations(page, limit),
    queryFn: ({ signal }) => fetchConfederations({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useConfederation(id) {
  return useQuery({
    queryKey: governanceKeys.confederation(id),
    queryFn: ({ signal }) => fetchConfederation(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateConfederation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createConfederation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["confederations"] }),
  });
}

export function useUpdateConfederation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateConfederation(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["confederations"] }),
  });
}

export function useDeleteConfederation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteConfederation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["confederations"] }),
  });
}

/* ─────────────── Federaciones ─────────────── */

export function useFederations({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: governanceKeys.federations(page, limit),
    queryFn: ({ signal }) => fetchFederations({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useFederation(id) {
  return useQuery({
    queryKey: governanceKeys.federation(id),
    queryFn: ({ signal }) => fetchFederation(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateFederation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createFederation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["federations"] }),
  });
}

export function useUpdateFederation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateFederation(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["federations"] }),
  });
}

export function useDeleteFederation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteFederation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["federations"] }),
  });
}

/* ─────────────── Asociaciones ─────────────── */

export function useAssociations({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: governanceKeys.associations(page, limit),
    queryFn: ({ signal }) => fetchAssociations({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useAssociation(id) {
  return useQuery({
    queryKey: governanceKeys.association(id),
    queryFn: ({ signal }) => fetchAssociation(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateAssociation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAssociation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["associations"] }),
  });
}

export function useUpdateAssociation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateAssociation(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["associations"] }),
  });
}

export function useDeleteAssociation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteAssociation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["associations"] }),
  });
}
