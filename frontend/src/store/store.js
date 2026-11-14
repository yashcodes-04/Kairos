import { configureStore } from '@reduxjs/toolkit';
import jobsReducer from './jobsSlice';
import sessionsReducer from './sessionsSlice';
import gigsReducer from './gigsSlice';

export const store = configureStore({
  reducer: { jobs: jobsReducer, sessions: sessionsReducer, gigs: gigsReducer },
});
