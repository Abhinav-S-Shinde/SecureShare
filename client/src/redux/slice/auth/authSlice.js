// src/features/auth/authSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { registerUser, loginUser,updateUser,deleteUser, getUser } from './authThunk';
const stored = localStorage.getItem('user');
const token = localStorage.getItem('token');
const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: stored && token ? JSON.parse(stored) : null,
    isLoggedIn: !!(stored && token),
    loading: false,
    error: null,
  },
  reducers: {
    logoutUser: (state) => {
      state.user = null;
      state.isLoggedIn = false;
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    },
    loadUserFromStorage: (state) => {
      const stored = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      if (stored && token) {
        state.user = JSON.parse(stored);
        state.isLoggedIn = true;
      } else {
        state.user = null;
        state.isLoggedIn = false;
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // REGISTER
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.isLoggedIn = true;
        localStorage.setItem('user', JSON.stringify(action.payload.user));
        if (action.payload.token) {
          localStorage.setItem('token', action.payload.token);
        }
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Registration failed';
      })

      // LOGIN
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;        
        state.user = action.payload.user;
        state.isLoggedIn = true;
        localStorage.setItem('user', JSON.stringify(action.payload.user));
        if (action.payload.token) {
          localStorage.setItem('token', action.payload.token);
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        console.log(action);
        
        state.loading = false;
        state.error = action.payload || 'Login failed';
      })
        // updateUser
      .addCase(updateUser.pending,(state)=>{
        state.loading=true;
        state.error=null;
      })
      .addCase(updateUser.fulfilled,(state,action)=>{
        state.loading=false;
        state.user=action.payload;
        localStorage.setItem('user',JSON.stringify(action.payload));
      })
        .addCase(updateUser.rejected,(state,action)=>{
            state.loading=false;
            state.error=action.payload?.error || 'Update failed';
        })
        // deleteUser
        .addCase(deleteUser.pending,(state)=>{
            state.loading=true;
            state.error=null;
        })
        .addCase(deleteUser.fulfilled,(state)=>{
            state.loading=false;
            state.user=null;
            state.isLoggedIn=false;
            localStorage.removeItem('user');
            localStorage.removeItem('token');
        })
        .addCase(deleteUser.rejected,(state,action)=>{
            state.loading=false;
            state.error=action.payload?.error || 'Delete failed';
        })
        // getUser
        .addCase(getUser.pending,(state)=>{
            state.loading=true;
            state.error=null;
        })
        .addCase(getUser.fulfilled,(state,action)=>{
            state.loading=false;
            console.log(action.payload);
            
            state.user=action.payload;
            // localStorage.setItem('user',JSON.stringify(action.payload));
        })
        .addCase(getUser.rejected,(state,action)=>{
            state.loading=false;
            state.error=action.payload?.error || 'Get user failed';
        })
     

  }
});

export const { logoutUser, loadUserFromStorage } = authSlice.actions;
export default authSlice.reducer;
