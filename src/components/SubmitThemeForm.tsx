import { createSignal, Show } from 'solid-js';
import { validateTheme, parseGitHubUrl } from '../lib/github';
import type { Theme } from '../types/theme';

interface SubmitThemeFormProps {
  userName?: string;
  onSuccess?: (theme: Theme) => void;
}

export default function SubmitThemeForm(props: SubmitThemeFormProps) {
  const [repoUrl, setRepoUrl] = createSignal('');
  const [isLoading, setIsLoading] = createSignal(false);
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [validatedTheme, setValidatedTheme] = createSignal<Theme | null>(null);
  const [submitted, setSubmitted] = createSignal(false);

  const handleValidate = async (e: Event) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setValidatedTheme(null);

    const url = repoUrl().trim();
    if (!url) {
      setError('Please enter a repository URL');
      setIsLoading(false);
      return;
    }

    const result = await validateTheme(url);
    
    if (result.valid && result.theme) {
      setValidatedTheme(result.theme);
    } else {
      setError(result.error || 'Validation failed');
    }
    
    setIsLoading(false);
  };

  const handleSubmit = async () => {
    const theme = validatedTheme();
    if (!theme) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/themes/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          repoUrl: theme.repoUrl,
          name: theme.name,
          description: theme.description,
          demoUrl: theme.demoUrl,
          previewImage: theme.previewImage,
          tags: theme.tags,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Submission failed');
        setIsSubmitting(false);
        return;
      }

      setSubmitted(true);
      props.onSuccess?.(theme);
    } catch (err) {
      setError('Failed to submit theme. Please try again.');
    }
    
    setIsSubmitting(false);
  };

  const parsed = () => parseGitHubUrl(repoUrl());

  return (
    <div class="max-w-2xl mx-auto">
      {/* Submitted Success */}
      <Show when={submitted()}>
        <div class="p-6 bg-green-500/10 border border-green-500/50 rounded-xl text-center">
          <svg class="w-16 h-16 text-green-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <h3 class="text-xl font-semibold text-green-400 mb-2">Theme Submitted!</h3>
          <p class="text-green-300/80">
            Your theme has been submitted for review. It will appear in the gallery once approved.
          </p>
          <a
            href="/browse"
            class="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-medium rounded-xl transition-colors"
          >
            Browse Themes
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
            </svg>
          </a>
        </div>
      </Show>

      <Show when={!submitted()}>
        <form onSubmit={handleValidate} class="space-y-6">
          {/* Repository URL Input */}
          <div>
            <label for="repo-url" class="block text-sm font-medium text-slate-300 mb-2">
              GitHub Repository URL
            </label>
            <input
              id="repo-url"
              type="text"
              value={repoUrl()}
              onInput={(e) => setRepoUrl(e.currentTarget.value)}
              placeholder="https://github.com/username/antora-theme"
              disabled={!!validatedTheme()}
              class="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all disabled:opacity-50"
            />
            <Show when={parsed() && !validatedTheme()}>
              <p class="mt-2 text-sm text-slate-400">
                Repository: <span class="text-primary-400">{parsed()!.owner}/{parsed()!.repo}</span>
              </p>
            </Show>
          </div>

          {/* Error Message */}
          <Show when={error()}>
            <div class="p-4 bg-red-500/10 border border-red-500/50 rounded-xl">
              <div class="flex items-start gap-3">
                <svg class="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <div>
                  <p class="text-red-400 font-medium">Error</p>
                  <p class="text-red-300/80 text-sm mt-1">{error()}</p>
                </div>
              </div>
            </div>
          </Show>

          {/* Validated Theme Preview */}
          <Show when={validatedTheme()}>
            <div class="p-4 bg-green-500/10 border border-green-500/50 rounded-xl">
              <div class="flex items-start gap-3">
                <svg class="w-5 h-5 text-green-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <div class="flex-1">
                  <p class="text-green-400 font-medium">Theme Validated!</p>
                  <p class="text-green-300/80 text-sm mt-1">
                    <strong>{validatedTheme()!.name}</strong> by {validatedTheme()!.author}
                  </p>
                  <p class="text-slate-400 text-sm mt-2">{validatedTheme()!.description}</p>
                  
                  <div class="mt-4 flex flex-wrap gap-3">
                    <a
                      href={validatedTheme()!.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      Preview Demo
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
                      </svg>
                    </a>
                    <button
                      type="button"
                      onClick={() => { setValidatedTheme(null); setRepoUrl(''); }}
                      class="px-4 py-2 text-slate-400 hover:text-white text-sm transition-colors"
                    >
                      Use different URL
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Show>

          {/* Buttons */}
          <Show when={!validatedTheme()}>
            <button
              type="submit"
              disabled={isLoading()}
              class="w-full py-3 px-4 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-600/50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors shadow-lg shadow-primary-600/25 flex items-center justify-center gap-2"
            >
              <Show
                when={!isLoading()}
                fallback={
                  <>
                    <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    Validating...
                  </>
                }
              >
                Validate Theme
              </Show>
            </button>
          </Show>

          <Show when={validatedTheme()}>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting()}
              class="w-full py-3 px-4 bg-green-600 hover:bg-green-500 disabled:bg-green-600/50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors shadow-lg shadow-green-600/25 flex items-center justify-center gap-2"
            >
              <Show
                when={!isSubmitting()}
                fallback={
                  <>
                    <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    Submitting...
                  </>
                }
              >
                Submit Theme for Review
              </Show>
            </button>
          </Show>
        </form>

        {/* Requirements */}
        <div class="mt-12 p-6 bg-slate-800/30 rounded-xl border border-slate-700/50">
          <h3 class="text-lg font-semibold text-white mb-4">Submission Requirements</h3>
          <ul class="space-y-3 text-slate-300 text-sm">
            <li class="flex items-start gap-3">
              <svg class="w-5 h-5 text-primary-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              <span>Public GitHub repository with your Antora UI theme</span>
            </li>
            <li class="flex items-start gap-3">
              <svg class="w-5 h-5 text-primary-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              <span>A <code class="px-1.5 py-0.5 bg-slate-700/50 rounded text-primary-300">preview.png</code> screenshot in the repository root</span>
            </li>
            <li class="flex items-start gap-3">
              <svg class="w-5 h-5 text-primary-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              <span>GitHub Pages enabled with a live demo of the theme</span>
            </li>
            <li class="flex items-start gap-3">
              <svg class="w-5 h-5 text-primary-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              <span>Include our GitHub Action for automated screenshot generation (optional)</span>
            </li>
          </ul>
        </div>
      </Show>
    </div>
  );
}
