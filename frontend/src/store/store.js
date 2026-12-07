import { configureStore } from '@reduxjs/toolkit';
import jobsReducer from './jobsSlice';
import sessionsReducer from './sessionsSlice';
import gigsReducer from './gigsSlice';
import constellationReducer from './constellationSlice';

export const store = configureStore({
  reducer: {
    jobs: jobsReducer,
    sessions: sessionsReducer,
    gigs: gigsReducer,
    constellation: constellationReducer,
  },
});
