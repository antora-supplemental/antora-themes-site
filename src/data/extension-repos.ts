import type { KnownExtensionRepo } from '../types/ui-module';
import { ANTORA_APPEARANCE_TOPICS, ANTORA_TOPICS } from './github-topics';

/**
 * Curated extension repositories. GitHub topic search (`antora-extension`) supplements this.
 *
 * valentus-theme: composable doc-site chrome (ui-modules registry).
 * antora-dark-mode: dark-mode overlay only — no ui-modules catalog (see known-theme-repos / extension gallery filters).
 */
export const knownExtensionRepos: KnownExtensionRepo[] = [
  {
    owner: 'antora-supplemental',
    repo: 'valentus-theme',
    branch: 'main',
    discoveredVia: 'curated',
    githubTopics: [ANTORA_TOPICS.EXTENSION],
    localRegistryIndex: '../valentus-theme/ui-modules/registry-index.json',
  },
];
