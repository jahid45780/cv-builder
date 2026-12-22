import { NotFoundError } from "../../errors";
import { toUserAccountDTO, toUserProfileDTO } from "./user.mapper";
import { UserRepository } from "./user.repository";
import type {
  UpdateUserAccountInput,
  UpsertUserProfileInput,
  UserAccountDTO,
  UserProfileDTO,
} from "./user.types";

export class UserService {
  constructor(private readonly repository: UserRepository = new UserRepository()) {}

  async getAccount(userId: string): Promise<UserAccountDTO> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("User");
    }
    return toUserAccountDTO(user);
  }

  async updateAccount(userId: string, data: UpdateUserAccountInput): Promise<UserAccountDTO> {
    const existing = await this.repository.findById(userId);
    if (!existing) {
      throw new NotFoundError("User");
    }
    const updated = await this.repository.updateAccount(userId, data);
    return toUserAccountDTO(updated);
  }

  async getProfile(userId: string): Promise<UserProfileDTO> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("User");
    }
    const profile = await this.repository.findProfileByUserId(userId);
    if (!profile) {
      throw new NotFoundError("User profile");
    }
    return toUserProfileDTO(profile);
  }

  async upsertProfile(userId: string, data: UpsertUserProfileInput): Promise<UserProfileDTO> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("User");
    }
    const profile = await this.repository.upsertProfile(userId, data);
    return toUserProfileDTO(profile);
  }
}
