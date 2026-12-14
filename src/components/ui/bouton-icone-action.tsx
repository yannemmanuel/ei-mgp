import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

type Props = Omit<ComponentProps<typeof Button>, 'children' | 'size' | 'title' | 'aria-label'> & {
  icone: LucideIcon
  libelle: string
  danger?: boolean
}

/** Action compacte : libellé au survol via `title`, et toujours exposé aux technologies d’assistance. */
export function BoutonIconeAction({ icone: Icone, libelle, danger = false, className, ...props }: Props) {
  return (
    <Button
      {...props}
      type={props.type ?? 'button'}
      size="icon-sm"
      variant="ghost"
      aria-label={libelle}
      title={libelle}
      className={cn(
        'shrink-0 text-secondary-600 hover:bg-primary-50 hover:text-primary-800',
        danger && 'text-destructive hover:bg-destructive/10 hover:text-destructive',
        className,
      )}
    >
      <Icone className="size-4" aria-hidden />
    </Button>
  )
}
