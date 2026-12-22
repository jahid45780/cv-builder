import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UserRole } from "@/types/api";

/**
 * Safe authenticated user summary matching backend AuthUserDTO.
 * Tokens are intentionally excluded from Redux state.
 */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AuthStatus = "idle" | "checking" | "authenticated" | "unauthenticated";

export interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  isInitialized: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  status: "idle",
  isInitialized: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthChecking(state) {
      state.status = "checking";
      state.error = null;
    },
    setAuthenticatedUser(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
      state.status = "authenticated";
      state.isInitialized = true;
      state.error = null;
    },
    setAuthError(state, action: PayloadAction<string>) {
      state.error = action.payload;
      if (!state.user) {
        state.status = "unauthenticated";
      }
      state.isInitialized = true;
    },
    clearAuth(state) {
      state.user = null;
      state.status = "unauthenticated";
      state.isInitialized = true;
      state.error = null;
    },
  },
});

export const { setAuthChecking, setAuthenticatedUser, setAuthError, clearAuth } = authSlice.actions;
export const authReducer = authSlice.reducer;
export default authReducer;
