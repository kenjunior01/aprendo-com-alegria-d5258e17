import { useMemo } from "react";
import { loadProfile } from "@/lib/storage";
import { detectRegion } from "@/lib/region";
import { t, langFor, type Lang } from "@/lib/i18n";

/** Fornece traduções da interface conforme a região do perfil (ou deteção do browser). */
export function useI18n() {
  const profile = loadProfile();
  const region = profile?.region ?? detectRegion().code;
  const lang = langFor(region);

  const tr = useMemo(
    () => (key: string) => t(key, region),
    [region],
  );

  return { t: tr, lang, region };
}

export type { Lang };
