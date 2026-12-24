import type { Config } from '@react-router/dev/config'

export default {
  ssr: false,
  prerender: ['/', '/projects', '/designs', '/about', '/contact', '/404.html'],
} satisfies Config
