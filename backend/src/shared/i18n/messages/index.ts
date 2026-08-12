import { Locale } from '../locales';
import { en as authEn } from './auth/en';
import { id as authId } from './auth/id';
import { en as commonEn } from './common/en';
import { id as commonId } from './common/id';
import { en as taskEn } from './task/en';
import { id as taskId } from './task/id';

const enCatalog = { ...commonEn, ...authEn, ...taskEn };
const idCatalog = { ...commonId, ...authId, ...taskId };

export type MessageKey = keyof typeof enCatalog;

export const catalogs: Record<Locale, Record<MessageKey, string>> = {
  en: enCatalog,
  id: idCatalog,
};

export function isMessageKey(value: string): value is MessageKey {
  return Object.prototype.hasOwnProperty.call(enCatalog, value);
}
