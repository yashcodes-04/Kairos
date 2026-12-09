import { configureStore } from '@reduxjs/toolkit';
import jobsReducer from './jobsSlice';
import sessionsReducer from './sessionsSlice';
import constellationReducer from './constellationSlice';

export const store = configureStore({
  reducer: {
    jobs: jobsReducer,
    sessions: sessionsReducer,
    constellation: constellationReducer,
  },
});
