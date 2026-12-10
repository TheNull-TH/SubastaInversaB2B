export async function checkDatabaseConnection(
  database: D1Database,
): Promise<boolean> {
  const result = await database
    .prepare("SELECT 1 AS connected")
    .first<{ connected: number }>();

  return result?.connected === 1;
}
