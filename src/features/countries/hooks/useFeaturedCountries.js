import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchFeaturedCountries,
  createFeaturedCountry,
  updateFeaturedCountry,
  deleteFeaturedCountry,
} from "../api/featuredCountriesApi";

export const featuredCountryKeys = {
  all: ["featuredCountries"],
  list: (page, limit, activeOnly) => ["featuredCountries", "list", { page, limit, activeOnly }],
};

/** Public/admin list of featured countries. */
export function useFeaturedCountries({ page = 1, limit = 50, activeOnly = false } = {}) {
  return useQuery({
    queryKey: featuredCountryKeys.list(page, limit, activeOnly),
    queryFn: ({ signal }) => fetchFeaturedCountries({ page, limit, activeOnly, signal }),
    staleTime: 5 * 60_000,
  });
}

const useInvalidateFeaturedCountries = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: featuredCountryKeys.all });
};

export function useCreateFeaturedCountry() {
  const invalidate = useInvalidateFeaturedCountries();
  return useMutation({ mutationFn: createFeaturedCountry, onSuccess: invalidate });
}

export function useUpdateFeaturedCountry() {
  const invalidate = useInvalidateFeaturedCountries();
  return useMutation({
    mutationFn: ({ id, input }) => updateFeaturedCountry({ id, ...input }),
    onSuccess: invalidate,
  });
}

export function useDeleteFeaturedCountry() {
  const invalidate = useInvalidateFeaturedCountries();
  return useMutation({ mutationFn: deleteFeaturedCountry, onSuccess: invalidate });
}