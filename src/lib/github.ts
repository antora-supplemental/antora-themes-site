import type { GitHubRepo, Theme, ValidationResult } from '../types/theme';

/**
 * Parse a GitHub URL to extract owner and repo name
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  const patterns = [
    /github\.com\/([^\/]+)\/([^\/]+)/,
    /^([^\/]+)\/([^\/]+)$/,
  ];

  for (const pattern of patterns) {
    const match = url.replace(/\.git$/, '').match(pattern);
    if (match) {
      return { owner: match[1], repo: match[2] };
    }
  }
  return null;
}

/**
 * Fetch repository info from GitHub API
 */
export async function fetchRepoInfo(owner: string, repo: string): Promise<GitHubRepo | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Check if preview image exists in the repository
 */
export async function checkPreviewExists(owner: string, repo: string, branch = 'main'): Promise<boolean> {
  const urls = [
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/preview.png`,
    `https://raw.githubusercontent.com/${owner}/${repo}/master/preview.png`,
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (response.ok) return true;
    } catch {
      continue;
    }
  }
  return false;
}

/**
 * Get the GitHub Pages URL for a repository
 */
export function getGitHubPagesUrl(owner: string, repo: string): string {
  return `https://${owner.toLowerCase()}.github.io/${repo}/`;
}

/**
 * Get the preview image URL
 */
export function getPreviewImageUrl(owner: string, repo: string, branch = 'main'): string {
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/preview.png`;
}

/**
 * Validate a theme submission
 */
export async function validateTheme(repoUrl: string): Promise<ValidationResult> {
  const parsed = parseGitHubUrl(repoUrl);
  if (!parsed) {
    return { valid: false, error: 'Invalid GitHub URL format' };
  }

  const { owner, repo } = parsed;

  // Fetch repo info
  const repoInfo = await fetchRepoInfo(owner, repo);
  if (!repoInfo) {
    return { valid: false, error: 'Repository not found or not accessible' };
  }

  // Check for preview image
  const hasPreview = await checkPreviewExists(owner, repo);
  if (!hasPreview) {
    return { 
      valid: false, 
      error: 'No preview.png found in repository root. Please add a preview screenshot.' 
    };
  }

  // Build theme object
  const theme: Theme = {
    id: `${owner}-${repo}`.toLowerCase(),
    name: repo.replace(/-/g, ' ').replace(/antora|theme|ui/gi, '').trim() || repo,
    description: repoInfo.description || 'An Antora documentation theme',
    author: repoInfo.owner.login,
    repoUrl: repoInfo.html_url,
    demoUrl: repoInfo.homepage || getGitHubPagesUrl(owner, repo),
    previewImage: getPreviewImageUrl(owner, repo),
    stars: repoInfo.stargazers_count,
    tags: extractTags(repoInfo.name, repoInfo.description),
    lastUpdated: repoInfo.updated_at,
  };

  return { valid: true, theme };
}

/**
 * Extract relevant tags from repo name and description
 */
function extractTags(name: string, description: string | null): string[] {
  const tags: string[] = [];
  const text = `${name} ${description || ''}`.toLowerCase();

  const tagKeywords: Record<string, string[]> = {
    'dark': ['dark', 'night', 'black'],
    'light': ['light', 'bright', 'white'],
    'minimal': ['minimal', 'simple', 'clean'],
    'modern': ['modern', 'contemporary'],
    'material': ['material', 'google'],
    'documentation': ['docs', 'documentation'],
    'responsive': ['responsive', 'mobile'],
  };

  for (const [tag, keywords] of Object.entries(tagKeywords)) {
    if (keywords.some(k => text.includes(k))) {
      tags.push(tag);
    }
  }

  return tags.length > 0 ? tags : ['documentation'];
}
