import { createSignal, createMemo, For, Show } from 'solid-js';
import type { Theme } from '../types/theme';
import ThemeCard from './ThemeCard';

interface ThemeGalleryProps {
  themes: Theme[];
}

export default function ThemeGallery(props: ThemeGalleryProps) {
  const [searchQuery, setSearchQuery] = createSignal('');
  const [selectedTag, setSelectedTag] = createSignal<string | null>(null);
  const [sortBy, setSortBy] = createSignal<'stars' | 'updated' | 'name'>('stars');

  // Extract all unique tags
  const allTags = createMemo(() => {
    const tags = new Set<string>();
    props.themes.forEach(theme => theme.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags).sort();
  });

  // Filter and sort themes
  const filteredThemes = createMemo(() => {
    let themes = [...props.themes];

    // Filter by search query
    const query = searchQuery().toLowerCase();
    if (query) {
      themes = themes.filter(theme =>
        theme.name.toLowerCase().includes(query) ||
        theme.description.toLowerCase().includes(query) ||
        theme.author.toLowerCase().includes(query)
      );
    }

    // Filter by tag
    const tag = selectedTag();
    if (tag) {
      themes = themes.filter(theme => theme.tags.includes(tag));
    }

    // Sort
    const sort = sortBy();
    themes.sort((a, b) => {
      if (sort === 'stars') return b.stars - a.stars;
      if (sort === 'updated') return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
      return a.name.localeCompare(b.name);
    });

    return themes;
  });

  return (
    <div>
      {/* Filters */}
      <div class="flex flex-col lg:flex-row gap-4 mb-8">
        {/* Search */}
        <div class="relative flex-1">
          <svg class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input
            type="text"
            placeholder="Search themes..."
            value={searchQuery()}
            onInput={(e) => setSearchQuery(e.currentTarget.value)}
            class="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all"
          />
        </div>

        {/* Sort */}
        <select
          value={sortBy()}
          onChange={(e) => setSortBy(e.currentTarget.value as 'stars' | 'updated' | 'name')}
          class="px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 cursor-pointer"
        >
          <option value="stars">Most Stars</option>
          <option value="updated">Recently Updated</option>
          <option value="name">Name</option>
        </select>
      </div>

      {/* Tags */}
      <div class="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => setSelectedTag(null)}
          class={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
            selectedTag() === null
              ? 'bg-primary-600 text-white'
              : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50'
          }`}
        >
          All
        </button>
        <For each={allTags()}>
          {(tag) => (
            <button
              onClick={() => setSelectedTag(tag === selectedTag() ? null : tag)}
              class={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                selectedTag() === tag
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50'
              }`}
            >
              {tag}
            </button>
          )}
        </For>
      </div>

      {/* Results count */}
      <p class="text-slate-400 text-sm mb-6">
        Showing {filteredThemes().length} of {props.themes.length} themes
      </p>

      {/* Grid */}
      <Show
        when={filteredThemes().length > 0}
        fallback={
          <div class="text-center py-16">
            <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800/50 flex items-center justify-center">
              <svg class="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h3 class="text-xl font-semibold text-white mb-2">No themes found</h3>
            <p class="text-slate-400">Try adjusting your search or filters</p>
          </div>
        }
      >
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <For each={filteredThemes()}>
            {(theme) => <ThemeCard theme={theme} />}
          </For>
        </div>
      </Show>
    </div>
  );
}
