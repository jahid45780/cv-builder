import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/lib/auth-token";
import { makeStore, store } from "@/store";
import { baseApi } from "@/store/api/baseApi";
import { useAppDispatch, useAppSelector, useAppStore } from "@/store/hooks";
import { StoreProvider } from "@/store/provider";
import {
  addNotification,
  clearAuth,
  clearNotifications,
  dismissNotification,
  resetCvEditor,
  setActiveCvId,
  setActiveEditorPanel,
  setAuthenticatedUser,
  setAuthChecking,
  setAuthError,
  setHasUnsavedChanges,
  setMobileNavOpen,
  setPreviewVisible,
  setSelectedSectionId,
  setSidebarCollapsed,
  setSidebarOpen,
  setThemePreference,
  setZoomPercent,
  toggleMobileNav,
  togglePreviewVisible,
  toggleSidebar,
  toggleSidebarCollapsed,
  type AuthUser,
} from "@/store/slices";

const MOCK_USER: AuthUser = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Ada Lovelace",
  email: "ada@example.com",
  role: "USER",
  isActive: true,
  emailVerifiedAt: null,
  createdAt: "2026-12-22T00:00:00.000Z",
  updatedAt: "2026-12-22T00:00:00.000Z",
};

describe("Redux store configuration & typed hooks", () => {
  it("registers RTK Query reducer and all client-side slices", () => {
    const testStore = makeStore();
    const state = testStore.getState();

    expect(state).toHaveProperty(baseApi.reducerPath);
    expect(state).toHaveProperty("auth");
    expect(state).toHaveProperty("ui");
    expect(state).toHaveProperty("cvEditor");
    expect(state).toHaveProperty("notifications");
    expect(store).toBeDefined();
    expect(typeof useAppDispatch).toBe("function");
    expect(typeof useAppSelector).toBe("function");
    expect(typeof useAppStore).toBe("function");
  });

  it("creates isolated store instances per makeStore call (prevents SSR leakage)", () => {
    const storeA = makeStore();
    const storeB = makeStore();

    storeA.dispatch(setAuthenticatedUser(MOCK_USER));
    expect(storeA.getState().auth.status).toBe("authenticated");
    expect(storeB.getState().auth.status).toBe("idle");
    expect(storeB.getState().auth.user).toBeNull();
  });

  it("renders StoreProvider cleanly during SSR without hydration errors", () => {
    const html = renderToStaticMarkup(
      createElement(StoreProvider, null, createElement("div", null, "CareerForge Ready"))
    );
    expect(html).toContain("CareerForge Ready");
  });
});

describe("authSlice & in-memory token isolation", () => {
  it("manages auth lifecycle without storing tokens inside Redux state", () => {
    const testStore = makeStore();
    setAccessToken("short-lived-access-token");
    expect(getAccessToken()).toBe("short-lived-access-token");

    testStore.dispatch(setAuthChecking());
    expect(testStore.getState().auth.status).toBe("checking");

    testStore.dispatch(setAuthenticatedUser(MOCK_USER));
    const authState = testStore.getState().auth;
    expect(authState.status).toBe("authenticated");
    expect(authState.isInitialized).toBe(true);
    expect(authState.user?.email).toBe("ada@example.com");
    expect(JSON.stringify(testStore.getState())).not.toContain("short-lived-access-token");

    testStore.dispatch(clearAuth());
    expect(testStore.getState().auth.status).toBe("unauthenticated");
    expect(testStore.getState().auth.user).toBeNull();

    testStore.dispatch(setAuthError("Session expired"));
    expect(testStore.getState().auth.error).toBe("Session expired");

    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });
});

describe("uiSlice, cvEditorSlice, and notificationSlice", () => {
  it("updates sidebar, mobile nav, and theme preferences", () => {
    const testStore = makeStore();

    testStore.dispatch(setSidebarOpen(false));
    expect(testStore.getState().ui.sidebarOpen).toBe(false);
    testStore.dispatch(toggleSidebar());
    expect(testStore.getState().ui.sidebarOpen).toBe(true);

    testStore.dispatch(setSidebarCollapsed(true));
    expect(testStore.getState().ui.sidebarCollapsed).toBe(true);
    testStore.dispatch(toggleSidebarCollapsed());
    expect(testStore.getState().ui.sidebarCollapsed).toBe(false);

    testStore.dispatch(setMobileNavOpen(true));
    expect(testStore.getState().ui.mobileNavOpen).toBe(true);
    testStore.dispatch(toggleMobileNav());
    expect(testStore.getState().ui.mobileNavOpen).toBe(false);

    testStore.dispatch(setThemePreference("dark"));
    expect(testStore.getState().ui.theme).toBe("dark");
  });

  it("manages CV editor UI state, clamps zoom, and resets on CV change", () => {
    const testStore = makeStore();

    testStore.dispatch(setActiveCvId("cv-1"));
    testStore.dispatch(setSelectedSectionId("sec-1"));
    testStore.dispatch(setHasUnsavedChanges(true));
    testStore.dispatch(setActiveEditorPanel("design"));
    testStore.dispatch(setPreviewVisible(false));
    testStore.dispatch(togglePreviewVisible());
    testStore.dispatch(setZoomPercent(300));

    let editor = testStore.getState().cvEditor;
    expect(editor.activeCvId).toBe("cv-1");
    expect(editor.selectedSectionId).toBe("sec-1");
    expect(editor.hasUnsavedChanges).toBe(true);
    expect(editor.activePanel).toBe("design");
    expect(editor.previewVisible).toBe(true);
    expect(editor.zoomPercent).toBe(150);

    testStore.dispatch(setZoomPercent(10));
    expect(testStore.getState().cvEditor.zoomPercent).toBe(50);

    testStore.dispatch(setActiveCvId("cv-2"));
    editor = testStore.getState().cvEditor;
    expect(editor.selectedSectionId).toBeNull();
    expect(editor.hasUnsavedChanges).toBe(false);

    testStore.dispatch(resetCvEditor());
    expect(testStore.getState().cvEditor.activeCvId).toBeNull();
  });

  it("queues, dismisses, caps, and clears notifications", () => {
    const testStore = makeStore();

    testStore.dispatch(addNotification({ id: "n1", message: "Saved", variant: "success" }));
    testStore.dispatch(addNotification({ id: "n2", message: "Error occurred", variant: "error" }));
    expect(testStore.getState().notifications.items).toHaveLength(2);
    expect(testStore.getState().notifications.items[0]?.id).toBe("n2");

    testStore.dispatch(dismissNotification("n2"));
    expect(testStore.getState().notifications.items).toHaveLength(1);

    for (let i = 0; i < 25; i++) {
      testStore.dispatch(addNotification({ message: `Notice ${i}` }));
    }
    expect(testStore.getState().notifications.items.length).toBeLessThanOrEqual(20);

    testStore.dispatch(clearNotifications());
    expect(testStore.getState().notifications.items).toHaveLength(0);
  });
});
