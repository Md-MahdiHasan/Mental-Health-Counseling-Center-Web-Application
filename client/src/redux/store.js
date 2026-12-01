import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { persistReducer, persistStore } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import userReducer from './user/userSlice.js';

const rootReducer = combineReducers({ user: userReducer });
const persistedReducer = persistReducer({ key: 'serenade', version: 2, storage, whitelist: ['user'] }, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (gdm) => gdm({ serializableCheck: false }),
});
export const persistor = persistStore(store);
