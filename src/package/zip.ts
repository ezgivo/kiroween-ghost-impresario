import JSZip from 'jszip';
import type { PackageFile } from '../engine/types';

// 'blob' is for browsers (download link). 'uint8array' works in Node, so tests use it.
export function buildZip(files: PackageFile[], type: 'blob'): Promise<Blob>;
export function buildZip(files: PackageFile[], type: 'uint8array'): Promise<Uint8Array>;
export function buildZip(files: PackageFile[], type: 'blob' | 'uint8array'): Promise<Blob | Uint8Array> {
  const zip = new JSZip();
  for (const f of files) zip.file(f.path, f.content);
  return type === 'blob' ? zip.generateAsync({ type: 'blob' }) : zip.generateAsync({ type: 'uint8array' });
}
