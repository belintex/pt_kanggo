import {
  ClientMetadata,
  LoginRequest,
  LoginResponse,
  LogoutRequest,
  RefreshRequest,
  RegisterRequest,
  TokenPair,
} from '../entities/auth.entity';
import { UserResponse } from '../entities/user.entity';

export interface AuthPort {
  Register(input: RegisterRequest, meta: ClientMetadata): Promise<LoginResponse>;
  Login(input: LoginRequest, meta: ClientMetadata): Promise<LoginResponse>;
  Refresh(input: RefreshRequest, meta: ClientMetadata): Promise<TokenPair>;
  Logout(input: LogoutRequest): Promise<{ message: string }>;
  Me(userId: string): Promise<UserResponse>;
}
