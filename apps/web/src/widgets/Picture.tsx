import { pictureUrl } from '../pictures/index.ts';
import type { WidgetProps } from './types.ts';

export function Picture({ params }: WidgetProps<'image'>) {
  return <img className="lesson-image" src={pictureUrl(params.src)} alt={params.alt} />;
}
