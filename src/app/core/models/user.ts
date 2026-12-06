export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  createdAt?: string; // YYYY-MM-DD, used for "Member since"
}
