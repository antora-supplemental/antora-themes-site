import type { Theme } from '../types/theme';

/**
 * Sample themes for demonstration.
 * In production, this would be fetched from a database or JSON file.
 */
export const sampleThemes: Theme[] = [
  {
    id: 'antora-default-ui',
    name: 'Default UI',
    description: 'The official Antora default UI bundle. A clean, professional documentation theme with excellent readability.',
    author: 'antora',
    repoUrl: 'https://github.com/antora/antora-ui-default',
    demoUrl: 'https://docs.antora.org',
    previewImage: 'https://raw.githubusercontent.com/antora/antora-ui-default/main/preview.png',
    stars: 156,
    tags: ['official', 'minimal', 'documentation'],
    lastUpdated: '2025-12-15T10:30:00Z',
  },
  {
    id: 'hazelcast-docs-ui',
    name: 'Hazelcast Docs',
    description: 'A modern, feature-rich documentation theme with dark mode support and enhanced navigation.',
    author: 'hazelcast',
    repoUrl: 'https://github.com/hazelcast/hazelcast-docs-ui',
    demoUrl: 'https://docs.hazelcast.com',
    previewImage: 'https://raw.githubusercontent.com/hazelcast/hazelcast-docs-ui/main/preview.png',
    stars: 45,
    tags: ['dark', 'modern', 'responsive'],
    lastUpdated: '2025-11-20T14:45:00Z',
  },
  {
    id: 'couchbase-docs-ui',
    name: 'Couchbase UI',
    description: 'Enterprise-grade documentation theme with sophisticated navigation and search capabilities.',
    author: 'couchbase',
    repoUrl: 'https://github.com/couchbase/docs-ui',
    demoUrl: 'https://docs.couchbase.com',
    previewImage: 'https://raw.githubusercontent.com/couchbase/docs-ui/main/preview.png',
    stars: 38,
    tags: ['enterprise', 'dark', 'modern'],
    lastUpdated: '2025-10-05T09:15:00Z',
  },
];

/**
 * Load themes from local storage (for demo persistence)
 */
export function loadThemes(): Theme[] {
  if (typeof window === 'undefined') return sampleThemes;
  
  try {
    const stored = localStorage.getItem('antora-themes');
    if (stored) {
      const userThemes = JSON.parse(stored) as Theme[];
      // Merge with sample themes, avoiding duplicates
      const ids = new Set(userThemes.map(t => t.id));
      return [...userThemes, ...sampleThemes.filter(t => !ids.has(t.id))];
    }
  } catch {
    // Ignore localStorage errors
  }
  
  return sampleThemes;
}

/**
 * Save a new theme to local storage
 */
export function saveTheme(theme: Theme): void {
  if (typeof window === 'undefined') return;
  
  try {
    const stored = localStorage.getItem('antora-themes');
    const themes = stored ? (JSON.parse(stored) as Theme[]) : [];
    
    // Check for duplicate
    const existing = themes.findIndex(t => t.id === theme.id);
    if (existing !== -1) {
      themes[existing] = theme;
    } else {
      themes.unshift(theme);
    }
    
    localStorage.setItem('antora-themes', JSON.stringify(themes));
  } catch {
    // Ignore localStorage errors
  }
}
