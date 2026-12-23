import { describe, expect, it } from "vitest";

import { configuracionPostgres } from "@/lib/db";

const URL_POOLER = "postgresql://postgres.ref:cl%40ve@aws-0-sa-east-1.pooler.supabase.com:5432/postgres";

describe("configuración de Postgres", () => {
  it("sin certificado deja la URL como está", () => {
    expect(configuracionPostgres(`${URL_POOLER}?sslmode=require`, undefined)).toEqual({
      connectionString: `${URL_POOLER}?sslmode=require`,
    });
  });

  it("con certificado verifica al servidor y saca los parámetros SSL de la URL", () => {
    const config = configuracionPostgres(`${URL_POOLER}?sslmode=require&application_name=loteria`, "-----BEGIN\\nABC\\n-----END");
    expect(config.connectionString).toBe(`${URL_POOLER}?application_name=loteria`);
    expect(config.ssl).toEqual({ ca: "-----BEGIN\nABC\n-----END", rejectUnauthorized: true });
  });
});
