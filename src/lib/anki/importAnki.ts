import { readApkg, isZip, AnkiFormatError, type OpenSqlite } from './collection';
import { convertCollection, convertText, type ConvertedImport, type ImportOptions } from './convert';

/** Parse an Anki .apkg or a plain-text/CSV export into decks and cards. */
export async function parseAnkiFile(
  name: string,
  bytes: Uint8Array,
  opts: Omit<ImportOptions, 'sourceName'>,
  open: OpenSqlite,
): Promise<ConvertedImport> {
  const full: ImportOptions = { ...opts, sourceName: name };
  if (/\.(apkg|colpkg)$/i.test(name) && !isZip(bytes)) {
    throw new AnkiFormatError('This is not a valid Anki package. Export the deck again as "Anki Deck Package (.apkg)".');
  }
  if (isZip(bytes)) return convertCollection(await readApkg(bytes, open), full);
  // SQLite / other binary files can't be plain text.
  if (bytes.length > 16 && new TextDecoder().decode(bytes.subarray(0, 15)) === 'SQLite format 3') {
    throw new AnkiFormatError('This is a raw Anki database. Export the deck as an .apkg package instead.');
  }
  return convertText(new TextDecoder().decode(bytes), full);
}

export { AnkiFormatError };
