import { LabelMeta } from '../api/models/curriculum.model';

export function taxonomyLabel(map: Record<string, LabelMeta> | undefined, key: string): string {
  return map?.[key]?.label ?? key;
}
