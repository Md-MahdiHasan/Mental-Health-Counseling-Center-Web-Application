import { createSlice } from '@reduxjs/toolkit';

// Same slice shape as the original project (currentUser / loading / error).
const initialState = { currentUser: null, loading: false, error: null };

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    signInStart: (state) => { state.loading = true; state.error = null; },
    signInSuccess: (state, action) => { state.currentUser = action.payload; state.loading = false; state.error = null; },
    signInFailure: (state, action) => { state.loading = false; state.error = action.payload; },
    updateUserSuccess: (state, action) => { state.currentUser = action.payload; },
    signOut: (state) => { state.currentUser = null; state.loading = false; state.error = null; },
  },
});

export const { signInStart, signInSuccess, signInFailure, updateUserSuccess, signOut } = userSlice.actions;
export default userSlice.reducer;
