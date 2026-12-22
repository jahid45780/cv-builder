import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";

export type NotificationVariant = "success" | "error" | "info" | "warning";

export interface NotificationItem {
  id: string;
  title?: string;
  message: string;
  variant: NotificationVariant;
  createdAt: number;
  durationMs: number;
}

export interface AddNotificationInput {
  id?: string;
  title?: string;
  message: string;
  variant?: NotificationVariant;
  durationMs?: number;
}

export interface NotificationState {
  items: NotificationItem[];
}

const MAX_NOTIFICATIONS = 20;
const DEFAULT_DURATION_MS = 5000;

const initialState: NotificationState = {
  items: [],
};

const notificationSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    addNotification: {
      reducer(state, action: PayloadAction<NotificationItem>) {
        state.items.unshift(action.payload);
        if (state.items.length > MAX_NOTIFICATIONS) {
          state.items.length = MAX_NOTIFICATIONS;
        }
      },
      prepare(input: AddNotificationInput) {
        return {
          payload: {
            id: input.id ?? nanoid(),
            ...(input.title ? { title: input.title } : {}),
            message: input.message,
            variant: input.variant ?? "info",
            createdAt: Date.now(),
            durationMs: input.durationMs ?? DEFAULT_DURATION_MS,
          },
        };
      },
    },
    dismissNotification(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    clearNotifications(state) {
      state.items = [];
    },
  },
});

export const { addNotification, dismissNotification, clearNotifications } =
  notificationSlice.actions;
export const notificationReducer = notificationSlice.reducer;
export default notificationReducer;
