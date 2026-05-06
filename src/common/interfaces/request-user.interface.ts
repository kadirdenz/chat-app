export interface RequestUser {
  id: string;
  email: string;
  name: string;
  tier: 'FREE' | 'STARTUP' | 'ENTERPRISE';
}
