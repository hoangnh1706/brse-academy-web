export interface Vocab {
  id: string;
  word: string;
  language: string;
  meaning_vi: string;
  meaning_en?: string;
  meaning_ja?: string;
  pronunciation?: string;
  part_of_speech?: string;
  example?: string;
  example_translation?: string;
  is_it_term: boolean;
  category?: string; // e.g. Infra, BrSE, Security
  level?: string; // e.g. N2, N3
}
