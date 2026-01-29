import type { APIContext } from 'astro';
import { getSession, generateUserId } from '../../../lib/auth';
import { db, themes } from '../../../db';
import { eq } from 'drizzle-orm';

interface GitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  owner: {
    login: string;
    avatar_url: string;
  };
  updated_at: string;
  homepage: string | null;
}

export async function POST(context: APIContext): Promise<Response> {
  const { user } = await getSession(context.request);

  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await context.request.json();
    const { repoUrl, name, description, demoUrl, previewImage, tags } = body;

    if (!repoUrl) {
      return new Response(JSON.stringify({ error: 'Repository URL is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Check if theme already exists
    const existingTheme = await db.query.themes.findFirst({
      where: eq(themes.repoUrl, repoUrl),
    });

    if (existingTheme) {
      return new Response(JSON.stringify({ error: 'This theme has already been submitted' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Fetch repo info from GitHub
    const githubMatch = repoUrl.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/);
    if (!githubMatch) {
      return new Response(JSON.stringify({ error: 'Invalid GitHub URL' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const [, owner, repo] = githubMatch;
    const apiUrl = `https://api.github.com/repos/${owner}/${repo.replace(/\.git$/, '')}`;
    
    const repoResponse = await fetch(apiUrl, {
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Antora-Themes-Site',
      },
    });

    if (!repoResponse.ok) {
      return new Response(JSON.stringify({ error: 'Could not fetch repository information' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const repoData: GitHubRepo = await repoResponse.json();

    // Create theme entry
    const themeId = generateUserId();
    const finalDemoUrl = demoUrl || repoData.homepage || `https://${owner}.github.io/${repo.replace(/\.git$/, '')}/`;
    const finalPreviewImage = previewImage || `https://raw.githubusercontent.com/${owner}/${repo.replace(/\.git$/, '')}/main/preview.png`;

    await db.insert(themes).values({
      id: themeId,
      name: name || repoData.name,
      description: description || repoData.description || 'An Antora documentation theme',
      authorId: user.id,
      authorName: user.name,
      repoUrl: repoData.html_url,
      demoUrl: finalDemoUrl,
      previewImage: finalPreviewImage,
      stars: repoData.stargazers_count,
      tags: JSON.stringify(tags || ['antora', 'documentation']),
      status: 'pending', // Themes go to pending for review
    });

    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Theme submitted successfully! It will appear in the gallery after review.',
      themeId,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Theme submission error:', error);
    return new Response(JSON.stringify({ error: 'Failed to submit theme' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
