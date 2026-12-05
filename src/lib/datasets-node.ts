import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATASET_FILES, type DatasetMap } from './datasets';

/** Read all built-in CSV datasets from public/datasets for Node CLI runners and tests. */
export async function loadDatasetsFromDisk(
  datasetsDir: string = join(process.cwd(), 'public', 'datasets'),
): Promise<DatasetMap> {
  const entries = await Promise.all(
    DATASET_FILES.map(async (filename) => {
      const content = await readFile(join(datasetsDir, filename), 'utf8');
      return [filename, content] as const;
    }),
  );
  return Object.fromEntries(entries);
}
