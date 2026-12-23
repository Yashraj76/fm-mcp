'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

const SECTIONS: Record<string, string> = {
  connections: 'Connections',
  servers: 'Servers',
  branches: 'Branches',
  tools: 'Tools',
  playground: 'Playground',
  deployments: 'Deployments',
  settings: 'Settings',
}

export function HeaderBreadcrumb() {
  const [section, detail] = usePathname().split('/').filter(Boolean)
  const label = section ? (SECTIONS[section] ?? 'Console') : 'Dashboard'

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild><Link href="/">kilink</Link></BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          {detail ? (
            <BreadcrumbLink asChild><Link href={`/${section}`}>{label}</Link></BreadcrumbLink>
          ) : (
            <BreadcrumbPage>{label}</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {detail && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Details</BreadcrumbPage></BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
