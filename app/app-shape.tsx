import type { apps } from './content'

type App = (typeof apps)[number]['name']

// The paths of the brand's app dots. They are inline so the dark theme can give them its lighter colours.
const shapes: Record<App, { viewBox: string; path: string; partner?: string }> = {
  rolla: {
    viewBox: '20 0 60 100',
    path: 'M20 30A30 30 0 1 1 60 58.28V68H40V40H50A10 10 0 1 0 40 30Z',
    partner: 'M37 87A13 13 0 0 1 63 87A13 13 0 0 1 37 87Z',
  },
  receipt: {
    viewBox: '13 0 74 100',
    path: 'M13 0H87V100L74.7 86L62.3 100L50 86L37.7 100L25.3 86L13 100ZM28 18H52V29H28ZM28 42H72V53H28Z',
  },
  qr: {
    viewBox: '0 0 100 100',
    path: 'M0 0H100V100H0ZM18 18H82V82H18ZM34 34H66V66H34Z',
  },
  cv: {
    viewBox: '10 0 80 100',
    path: 'M10 0H62L90 28V100H10ZM36 40A14 14 0 0 0 64 40A14 14 0 0 0 36 40ZM28 66H72V79H28Z',
  },
  relay: {
    viewBox: '0 0 127.78 100',
    path: 'M14.81 0H62.96A14.81 14.81 0 0 1 77.78 14.81V44.44A14.81 14.81 0 0 1 62.96 59.26H14.81A14.81 14.81 0 0 1 0 44.44V14.81A14.81 14.81 0 0 1 14.81 0ZM14.81 11.11H62.96A3.70 3.70 0 0 1 66.67 14.81V44.44A3.70 3.70 0 0 1 62.96 48.15H14.81A3.70 3.70 0 0 1 11.11 44.44V14.81A3.70 3.70 0 0 1 14.81 11.11ZM101.85 1.85H116.67A11.11 11.11 0 0 1 127.78 12.96V53.7A11.11 11.11 0 0 1 116.67 64.81H101.85A11.11 11.11 0 0 1 90.74 53.7V12.96A11.11 11.11 0 0 1 101.85 1.85Z',
    partner: 'M33.33 59.26V72.22A27.78 27.78 0 0 0 61.11 100H87.04A27.78 27.78 0 0 0 114.81 72.22V64.81H103.7V72.22A16.67 16.67 0 0 1 87.04 88.89H61.11A16.67 16.67 0 0 1 44.44 72.22V59.26Z',
  },
}

export function AppShape({ name, className }: { name: App; className: string }) {
  const { viewBox, path, partner } = shapes[name]
  return (
    <svg className={`shape ${className}`} data-app={name} viewBox={viewBox} aria-hidden="true" focusable="false">
      <path fillRule="evenodd" d={path} />
      {partner && <path className="shape-partner" d={partner} />}
    </svg>
  )
}
