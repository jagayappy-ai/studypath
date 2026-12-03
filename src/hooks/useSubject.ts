import { useTranslation } from 'react-i18next';

/** Subject names are published in Uzbek; translate the known ones. */
export function useSubject() {
  const { t, i18n } = useTranslation();
  return (s: string) => {
    const key = `subjects.${s}`;
    return i18n.exists(key) ? t(key as 'subjects.Matematika') : s;
  };
}
