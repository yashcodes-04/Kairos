import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const loadSkillConstellation = createAsyncThunk(
  'constellation/load',
  (studentId) => api.getSkillConstellation(studentId)
);

export const addConstellationSkill = createAsyncThunk(
  'constellation/addSkill',
  async (payload, { dispatch }) => {
    const res = await api.addStudentSkill(payload);
    await dispatch(loadSkillConstellation(payload.studentId));
    return res;
  }
);

export const updateConstellationSkill = createAsyncThunk(
  'constellation/updateSkill',
  async (payload, { dispatch }) => {
    const res = await api.updateStudentSkill(payload);
    await dispatch(loadSkillConstellation(payload.studentId));
    return res;
  }
);

export const removeConstellationSkill = createAsyncThunk(
  'constellation/removeSkill',
  async (payload, { dispatch }) => {
    const res = await api.removeStudentSkill(payload);
    await dispatch(loadSkillConstellation(payload.studentId));
    return res;
  }
);

export const addConstellationEvidence = createAsyncThunk(
  'constellation/addEvidence',
  async (payload, { dispatch }) => {
    const res = await api.addSkillEvidence(payload);
    await dispatch(loadSkillConstellation(payload.studentId));
    return res;
  }
);

export const requestConstellationVerification = createAsyncThunk(
  'constellation/requestVerification',
  async (payload, { dispatch }) => {
    const res = await api.requestEvidenceVerification(payload);
    await dispatch(loadSkillConstellation(payload.studentId));
    return res;
  }
);

export const removeConstellationEvidence = createAsyncThunk(
  'constellation/removeEvidence',
  async (payload, { dispatch }) => {
    const res = await api.removeSkillEvidence(payload);
    await dispatch(loadSkillConstellation(payload.studentId));
    return res;
  }
);

const constellationSlice = createSlice({
  name: 'constellation',
  initialState: {
    data: null,
    status: 'idle',
    error: null,
  },
  reducers: {
    clearConstellationError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => builder
    .addCase(loadSkillConstellation.pending, (state) => {
      if (!state.data) state.status = 'loading';
      state.error = null;
    })
    .addCase(loadSkillConstellation.fulfilled, (state, action) => {
      state.status = 'succeeded';
      state.data = action.payload;
    })
    .addCase(loadSkillConstellation.rejected, (state, action) => {
      state.status = 'failed';
      state.error = action.error.message || 'Could not load Skill Constellation.';
    }),
});

export const { clearConstellationError } = constellationSlice.actions;
export default constellationSlice.reducer;
