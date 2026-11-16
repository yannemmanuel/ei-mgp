'use client'

import type { ReactNode } from 'react'
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'

export function DetailEvenement({ titre, resume, enfants }: {
  titre: string
  resume: string
  enfants: ReactNode
}) {
  return (
    <Sheet>
      <SheetTrigger className="rounded-lg border border-border px-3 py-2 text-left text-xs font-medium text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {resume} <span aria-hidden>↗</span>
      </SheetTrigger>
      <SheetContent className="w-full! overflow-y-auto sm:max-w-2xl!">
        <SheetHeader className="min-w-0 border-b pr-12 [overflow-wrap:anywhere]">
          <SheetTitle>{titre}</SheetTitle>
          <SheetDescription>Détail de l’événement · journal en lecture seule</SheetDescription>
        </SheetHeader>
        <div className="min-w-0 space-y-5 px-4 pb-8 [overflow-wrap:anywhere]">{enfants}</div>
      </SheetContent>
    </Sheet>
  )
}
