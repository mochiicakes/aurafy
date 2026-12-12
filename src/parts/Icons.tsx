/* One place for interface icons, so the pack can be swapped without touching screens.
   Pack: Phosphor Icons, light weight. All icons are decorative; the control that holds them carries the accessible name. */
import { ArrowLeft, BookOpenText, EnvelopeSimple, Info } from '@phosphor-icons/react'

const P = { size: 22, weight: 'light' as const, 'aria-hidden': true }
export const BackIcon = () => <ArrowLeft {...P} />
export const AboutIcon = () => <Info {...P} />
export const SourcesIcon = () => <BookOpenText {...P} />
export const ContactIcon = () => <EnvelopeSimple {...P} />
