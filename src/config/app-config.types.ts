export interface DatabaseConfig {
  url: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

export interface FirebaseConfig {
  projectId: string;
  serviceAccountPath: string;
}

export interface AppCheckConfig {
  debugToken: string;
}

export interface AiConfig {
  geminiApiKey: string;
}

export interface FeatureFlagsConfig {
  streamingEnabled: boolean;
  paginationLimit: number;
  aiToolsEnabled: boolean;
  chatHistoryEnabled: boolean;
  rateLimitPerMinute: number;
}

export interface AppConfig {
  port: number;
  isDev: boolean;
  database: DatabaseConfig;
  jwt: JwtConfig;
  firebase: FirebaseConfig;
  appCheck: AppCheckConfig;
  ai: AiConfig;
  featureFlags: FeatureFlagsConfig;
}
