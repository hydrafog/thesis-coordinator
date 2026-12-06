import { describe, expect, it } from "vitest";
import { parseMinioEndpoint } from "@/core/storage/minio";

describe("parseMinioEndpoint", () => {
  it("parses host:port endpoints without a scheme", () => {
    expect(parseMinioEndpoint("localhost:9000")).toEqual({
      endPoint: "localhost",
      port: 9000,
      useSSL: false,
    });
  });

  it("parses http and https URLs with explicit or default ports", () => {
    expect(parseMinioEndpoint("http://minio:9000")).toEqual({
      endPoint: "minio",
      port: 9000,
      useSSL: false,
    });
    expect(parseMinioEndpoint("https://s3.example.com")).toEqual({
      endPoint: "s3.example.com",
      port: 443,
      useSSL: true,
    });
    expect(parseMinioEndpoint("minio.internal")).toEqual({
      endPoint: "minio.internal",
      port: 80,
      useSSL: false,
    });
  });
});
