export interface Poster {
  slug: string
  title: string | null
  width: number
  height: number
}

export const posters: Poster[] = [
  { slug: 'architect', title: 'architect', width: 500, height: 709 },
  { slug: 'daniel-avery', title: 'daniel avery', width: 485, height: 750 },
  { slug: 'delusion', title: 'delusion', width: 500, height: 705 },
  { slug: 'emergencies', title: 'emergencies', width: 500, height: 507 },
  { slug: 'eyes-on-you', title: 'eyes on you', width: 500, height: 709 },
  { slug: 'hammer-spaces', title: 'hammer spaces', width: 500, height: 707 },
  { slug: 'jazz', title: 'jazz', width: 500, height: 725 },
  { slug: 'television', title: 'television', width: 500, height: 704 },
  { slug: 'the-drums', title: 'the drums', width: 500, height: 750 },
  { slug: 'the-shining', title: 'the shining', width: 500, height: 705 },
  { slug: 'whiplash', title: 'whiplash', width: 500, height: 667 },
  { slug: 'macintosh', title: null, width: 500, height: 360 },
  { slug: 'modern-art', title: null, width: 500, height: 356 },
  { slug: 'the-cure', title: null, width: 500, height: 500 },
]
