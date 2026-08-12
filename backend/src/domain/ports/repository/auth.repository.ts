import {
  CreateRefreshTokenInput,
  RefreshTokenRecord,
} from '../../entities/auth.entity';
import { UserRecord } from '../../entities/user.entity';

export interface AuthRepositoryDatabase {
  FindUserByEmail(email: string): Promise<UserRecord | null>;
  FindUserById(userId: string): Promise<UserRecord | null>;
  CreateUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord>;

  CreateRefreshToken(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord>;
  FindRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  MarkRefreshTokenRotated(id: string, replacedBy: string): Promise<boolean>;
  RevokeRefreshToken(id: string, reason: string): Promise<boolean>;
  RevokeRefreshTokenFamily(familyId: string, reason: string): Promise<number>;
}
