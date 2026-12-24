export const domain = 'enesoglu.com'
export const pages = ['projects', 'designs', 'about', 'contact'] as const
export const apps = [
  { name: 'rolla', description: 'A word game: 26 letters, 5 minutes', shapeWidth: 'rolla-shape' },
  { name: 'receipt', description: 'Turns receipts into spending reports', shapeWidth: 'receipt-shape' },
  { name: 'qr', description: 'QR codes, made in your browser', shapeWidth: 'qr-shape' },
  { name: 'cv', description: 'A LaTeX CV editor', shapeWidth: 'cv-shape' },
  { name: 'relay', description: 'A PC’s internet on your phone, over USB', shapeWidth: 'relay-shape' },
] as const

export function appUrl(name: (typeof apps)[number]['name']) {
  return name === 'relay'
    ? 'https://projects.enesoglu.com/android-usb-reverse-tethering/'
    : `https://${name}.${domain}`
}

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Enes Yıldız',
  url: `https://${domain}/`,
  jobTitle: 'Computer engineer',
  sameAs: ['https://github.com/enesoglu', 'https://www.linkedin.com/in/enesoglu'],
}

export function metadata(page: (typeof pages)[number] | 'home' | 'nothing', description: string) {
  const title = page === 'home' ? domain : `${domain}/${page}`
  const origin = `https://${domain}`
  const url = origin + (page === 'home' ? '/' : `/${page}`)
  const image = `${origin}/social/${page}.png`
  return [
    { title },
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: image },
    { name: 'twitter:card', content: 'summary_large_image' },
    // A missing page has no address of its own to announce.
    ...(page === 'nothing'
      ? [{ name: 'robots', content: 'noindex' }]
      : [{ tagName: 'link' as const, rel: 'canonical', href: url }, { property: 'og:url', content: url }]),
    ...(page === 'home' ? [{ 'script:ld+json': person }] : []),
  ]
}
