import axios from 'axios';
import { toast } from 'react-toastify';

const api = axios.create({ baseURL: '/api', withCredentials: true });

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.skipAuthRedirect) onUnauthorized();
    return Promise.reject(err);
  }
);

export const errMsg = (err) => err?.response?.data?.message || err?.message || 'Something went wrong';
export const toastError = (err) => toast.error(errMsg(err));

export default api;
