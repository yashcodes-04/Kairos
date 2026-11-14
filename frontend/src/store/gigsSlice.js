import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../services/api';

export const loadAllGigs = createAsyncThunk('gigs/loadAll', (params) => api.getGigs(params));
export const loadRecruiterGigs = createAsyncThunk('gigs/loadRecruiter', (recruiterId) => api.getRecruiterGigs(recruiterId));
export const loadStudentProposals = createAsyncThunk('gigs/loadStudentProposals', (studentId) => api.getStudentProposals(studentId));
export const createNewGig = createAsyncThunk('gigs/create', (gigData) => api.createGig(gigData));
export const updateGigStatusAction = createAsyncThunk('gigs/updateStatus', ({ gigId, recruiterId, status }) => api.updateGigStatus(gigId, recruiterId, status));
export const deleteGigAction = createAsyncThunk('gigs/delete', ({ gigId, recruiterId }) => api.deleteGig(gigId, recruiterId));

const gigsSlice = createSlice({
  name: 'gigs',
  initialState: {
    items: [],
    recruiterGigs: [],
    studentProposals: [],
    status: 'idle',
    error: null,
  },
  reducers: {
    clearGigError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => builder
    .addCase(loadAllGigs.pending, (state) => {
      state.status = 'loading';
      state.error = null;
    })
    .addCase(loadAllGigs.fulfilled, (state, action) => {
      state.status = 'succeeded';
      state.items = action.payload;
    })
    .addCase(loadAllGigs.rejected, (state, action) => {
      state.status = 'failed';
      state.error = action.error.message;
    })
    .addCase(loadRecruiterGigs.pending, (state) => {
      state.status = 'loading';
      state.error = null;
    })
    .addCase(loadRecruiterGigs.fulfilled, (state, action) => {
      state.status = 'succeeded';
      state.recruiterGigs = action.payload;
    })
    .addCase(loadRecruiterGigs.rejected, (state, action) => {
      state.status = 'failed';
      state.error = action.error.message;
    })
    .addCase(loadStudentProposals.fulfilled, (state, action) => {
      state.studentProposals = action.payload;
    })
    .addCase(createNewGig.fulfilled, (state, action) => {
      state.items.unshift(action.payload);
      state.recruiterGigs.unshift(action.payload);
    })
    .addCase(deleteGigAction.fulfilled, (state, action) => {
      const id = action.meta.arg.gigId;
      state.items = state.items.filter((g) => Number(g.id) !== Number(id));
      state.recruiterGigs = state.recruiterGigs.filter((g) => Number(g.id) !== Number(id));
    }),
});

export const { clearGigError } = gigsSlice.actions;
export default gigsSlice.reducer;
