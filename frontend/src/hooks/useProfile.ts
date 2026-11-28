import { useCallback, useEffect, useState } from "react";
import { createProfile, deleteProfile, getProfile } from "../services/api";
import type { Lang, Profile } from "../types";

const STORAGE_KEY = "kisanvoice_profile_id";

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      setLoading(false);
      return;
    }
    getProfile(id)
      .then((p) => setProfile(p))
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY);
        setProfile(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const saveProfile = useCallback(
    async (data: {
      name?: string | null;
      place: string;
      latitude: number;
      longitude: number;
      language: Lang;
    }) => {
      const p = await createProfile(data);
      localStorage.setItem(STORAGE_KEY, p.id);
      setProfile(p);
      return p;
    },
    [],
  );

  const removeProfile = useCallback(async () => {
    if (!profile) return;
    await deleteProfile(profile.id);
    localStorage.removeItem(STORAGE_KEY);
    setProfile(null);
  }, [profile]);

  return { profile, loading, saveProfile, removeProfile };
}
