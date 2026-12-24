import type { SVGProps } from 'react';
import type { VehicleId } from '../types';
import { SHAPES } from './shapes';
export const Shape = ({ id, ...p }: { id: VehicleId } & SVGProps<SVGSVGElement>) =>
  <svg viewBox="0 0 64 28" fill="currentColor" aria-hidden="true" {...p} dangerouslySetInnerHTML={{ __html: SHAPES[id] }} />;
