import { QueryClient } from "@tanstack/react-query";

/** Cliente de react-query compartido por la app. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // 1 min: los datos de catálogo (países) cambian poco
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
