import { productMessages } from '@hermes/shared/product-branding'
import { ar } from './ar'
import { en } from './en'
import { ja } from './ja'
import type { Locale, Translations } from './types'
import { zh } from './zh'
import { zhHant } from './zh-hant'

export const TRANSLATIONS: Record<Locale, Translations> = productMessages({
  en,
  zh,
  'zh-hant': zhHant,
  ja,
  ar
})
