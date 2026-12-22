import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type CVEditorPanel = "sections" | "design" | "settings" | "preview";

export interface CVEditorState {
  activeCvId: string | null;
  selectedSectionId: string | null;
  activePanel: CVEditorPanel;
  previewVisible: boolean;
  zoomPercent: number;
  hasUnsavedChanges: boolean;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 150;

const initialState: CVEditorState = {
  activeCvId: null,
  selectedSectionId: null,
  activePanel: "sections",
  previewVisible: true,
  zoomPercent: 100,
  hasUnsavedChanges: false,
};

/**
 * Client-only UI state for the CV editor workspace.
 * Persisted CV records and sections live in RTK Query (cvApi), not here.
 */
const cvEditorSlice = createSlice({
  name: "cvEditor",
  initialState,
  reducers: {
    setActiveCvId(state, action: PayloadAction<string | null>) {
      if (state.activeCvId !== action.payload) {
        state.selectedSectionId = null;
        state.hasUnsavedChanges = false;
      }
      state.activeCvId = action.payload;
    },
    setSelectedSectionId(state, action: PayloadAction<string | null>) {
      state.selectedSectionId = action.payload;
    },
    setActiveEditorPanel(state, action: PayloadAction<CVEditorPanel>) {
      state.activePanel = action.payload;
    },
    setPreviewVisible(state, action: PayloadAction<boolean>) {
      state.previewVisible = action.payload;
    },
    togglePreviewVisible(state) {
      state.previewVisible = !state.previewVisible;
    },
    setZoomPercent(state, action: PayloadAction<number>) {
      const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(action.payload)));
      state.zoomPercent = clamped;
    },
    setHasUnsavedChanges(state, action: PayloadAction<boolean>) {
      state.hasUnsavedChanges = action.payload;
    },
    resetCvEditor() {
      return initialState;
    },
  },
});

export const {
  setActiveCvId,
  setSelectedSectionId,
  setActiveEditorPanel,
  setPreviewVisible,
  togglePreviewVisible,
  setZoomPercent,
  setHasUnsavedChanges,
  resetCvEditor,
} = cvEditorSlice.actions;
export const cvEditorReducer = cvEditorSlice.reducer;
export default cvEditorReducer;
