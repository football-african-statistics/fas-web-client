import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import {
  createEpisode,
  createPodcast,
  deleteEpisode,
  deletePodcast,
  fetchEpisodes,
  fetchPodcasts,
  updateEpisode,
  updatePodcast,
} from "../api/fascastApi";

export const fascastKeys = {
  all: ["fascast"],
  episodes: (params) => ["fascast", "episodes", params],
  podcasts: (params) => ["fascast", "podcasts", params],
};

/**
 * Episodios publicados para la web pública. Si la API falla o no hay
 * episodios, `data` queda vacío y la página conserva el contenido generado.
 */
export function usePublishedEpisodes({
  season,
  category,
  format,
  language,
  search,
  limit = 100,
  enabled = true,
} = {}) {
  return useQuery({
    queryKey: fascastKeys.episodes({
      status: "PUBLISHED",
      season,
      category,
      format,
      language,
      search,
      limit,
    }),
    queryFn: ({ signal }) =>
      fetchEpisodes({
        page: 1,
        limit,
        status: "PUBLISHED",
        season,
        category,
        format,
        language,
        search,
        signal,
      }),
    staleTime: 60_000,
    enabled,
  });
}

export function useAdminEpisodes({
  page = 1,
  limit = 20,
  status,
  podcastId,
  search,
} = {}) {
  return useQuery({
    queryKey: fascastKeys.episodes({
      admin: true,
      page,
      limit,
      status,
      podcastId,
      search,
    }),
    queryFn: ({ signal }) =>
      fetchEpisodes({
        page,
        limit,
        status,
        podcastId,
        search,
        auth: true,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminPodcasts({ status } = {}) {
  return useQuery({
    queryKey: fascastKeys.podcasts({ status }),
    queryFn: ({ signal }) => fetchPodcasts({ status, auth: true, signal }),
  });
}

const useInvalidate = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: fascastKeys.all });
};

export function useCreatePodcast() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: createPodcast, onSuccess: invalidate });
}

export function useUpdatePodcast() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: updatePodcast, onSuccess: invalidate });
}

export function useDeletePodcast() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: deletePodcast, onSuccess: invalidate });
}

export function useCreateEpisode() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: createEpisode, onSuccess: invalidate });
}

export function useUpdateEpisode() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: updateEpisode, onSuccess: invalidate });
}

export function useDeleteEpisode() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: deleteEpisode, onSuccess: invalidate });
}
