export const DOCUMENT_BUCKET = "account-documents";
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_KINDS = {
  identity: "Identity document",
  address: "Proof of address",
  other: "Other supporting document",
};
export type DocumentKind = keyof typeof DOCUMENT_KINDS;

const DOCUMENT_FORMATS = {
  "application/pdf": { extension: "pdf", header: [37, 80, 68, 70, 45] },
  "image/jpeg": { extension: "jpg", header: [255, 216, 255] },
  "image/png": { extension: "png", header: [137, 80, 78, 71, 13, 10, 26, 10] },
};

export const ACCEPTED_DOCUMENTS = Object.keys(DOCUMENT_FORMATS).join(",");

export async function validateDocument(file: File) {
  if (file.size === 0 || file.size > MAX_DOCUMENT_BYTES) {
    throw new Error("Choose a non-empty document up to 5 MB.");
  }
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const entry = Object.entries(DOCUMENT_FORMATS).find(([, format]) =>
    format.header.every((value, index) => bytes[index] === value),
  );
  if (!entry) throw new Error("Choose a valid PDF, JPEG, or PNG file.");
  const [contentType, format] = entry;
  return { contentType, extension: format.extension };
}

export function documentLabel(name: string) {
  const kind = name.split("-")[0];
  return kind && Object.hasOwn(DOCUMENT_KINDS, kind) ? DOCUMENT_KINDS[kind as DocumentKind] : "Supporting document";
}
