import { fr } from './fr';
import { en } from './en';
import { es } from './es';
import { de } from './de';
import { it } from './it';

export type Language = 'fr' | 'en' | 'es' | 'de' | 'it';

export const translations = {
  fr,
  en,
  es,
  de,
  it,
};

export type TranslationKeys = typeof fr;
