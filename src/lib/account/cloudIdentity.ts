const CLOUD_PREFIX = "cloud:";

export function cloudPaperId(id: string) {
  return `${CLOUD_PREFIX}${id}`;
}

export function isCloudPaperId(id: string | null) {
  return id?.startsWith(CLOUD_PREFIX) ?? false;
}
