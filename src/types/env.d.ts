declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL?: string;
      APP_URL?: string;
      APP_INTERNAL_URL?: string;
      AUTH_SECRET?: string;
      AUTH_TRUST_HOST?: string;
      GOOGLE_CLIENT_ID?: string;
      GOOGLE_CLIENT_SECRET?: string;
      ALLOWED_AUTH_DOMAINS?: string;
      DEMO_AUTH_ENABLED?: string;
      SMTP_HOST?: string;
      SMTP_PORT?: string;
      SMTP_FROM?: string;
      SMTP_USER?: string;
      SMTP_PASSWORD?: string;
      MINIO_ENDPOINT?: string;
      MINIO_REGION?: string;
      MINIO_BUCKET?: string;
      MINIO_ACCESS_KEY?: string;
      MINIO_SECRET_KEY?: string;
      MAX_UPLOAD_BYTES?: string;
      EVENTS_URL?: string;
      EVENTS_INTERNAL_TOKEN?: string;
      EVENTS_PORT?: string;
      NEXT_PUBLIC_EVENTS_URL?: string;
    }
  }
}

export {};
