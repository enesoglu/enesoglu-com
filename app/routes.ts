import { index, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  index('home.tsx'),
  route('projects', 'projects.tsx'),
  route('designs', 'designs.tsx'),
  route('about', 'about.tsx'),
  route('contact', 'contact.tsx'),
  route('*', 'not-found.tsx'),
] satisfies RouteConfig
