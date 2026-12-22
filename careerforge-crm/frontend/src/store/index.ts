import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "./api/baseApi";
import { authReducer } from "./slices/authSlice";
import { cvEditorReducer } from "./slices/cvEditorSlice";
import { notificationReducer } from "./slices/notificationSlice";
import { uiReducer } from "./slices/uiSlice";

export function makeStore() {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      auth: authReducer,
      ui: uiReducer,
      cvEditor: cvEditorReducer,
      notifications: notificationReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: true }).concat(baseApi.middleware),
    devTools: process.env.NODE_ENV !== "production",
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

/**
 * Default client store export for non-React utilities that require store typing/access.
 * In Next.js App Router, always mount `StoreProvider`, which calls `makeStore()` per
 * client mount to prevent cross-request state leakage during SSR.
 */
export const store = makeStore();
