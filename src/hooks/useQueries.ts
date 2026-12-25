import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "../lib/api";
import { fetchOzdemirSurah } from "../lib/meal";
import type { City } from "../lib/prayer";

export function useListBooks() {
  return useQuery({ queryKey: ["books"], queryFn: api.listBooks });
}

export function useAdminSession() {
  return useQuery({ queryKey: ["admin"], queryFn: api.isAdmin });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.login,
    onSuccess: () => qc.setQueryData(["admin"], true),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      qc.setQueryData(["admin"], false);
      qc.removeQueries({ queryKey: ["statistics"] });
    },
  });
}

export function useStatistics(enabled: boolean) {
  return useQuery({
    queryKey: ["statistics"],
    queryFn: api.fetchStats,
    enabled,
    staleTime: 0,
  });
}

/** `date` is part of the key so that a page left open moves on at midnight. */
export function usePrayerTimes(city: City, date: string) {
  return useQuery({
    queryKey: ["prayer-times", city, date],
    queryFn: () => api.fetchPrayerTimes(city),
  });
}

export function useOzdemirSurah(surah: number, enabled: boolean) {
  return useQuery({
    queryKey: ["ozdemir", surah],
    queryFn: () => fetchOzdemirSurah(surah),
    enabled,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useFetchQuranVerse() {
  return useMutation<string, Error, { surah: number; ayah: number }>({
    mutationFn: async ({ surah, ayah }) => {
      const url = `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/editions/quran-simple,az.mammadaliyev,en.transliteration`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`API xətası: ${res.status}`);
      api.countSearch("quran");
      return res.text();
    },
  });
}

export function useFetchQuranSurah() {
  return useMutation<string, Error, { surah: number }>({
    mutationFn: async ({ surah }) => {
      const url = `https://api.alquran.cloud/v1/surah/${surah}/editions/quran-simple,az.mammadaliyev,en.transliteration`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`API xətası: ${res.status}`);
      api.countSearch("quran");
      return res.text();
    },
  });
}

export function useAddBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.uploadBook,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["books"] }),
  });
}

export function useDeleteBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteBook,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["books"] }),
  });
}
