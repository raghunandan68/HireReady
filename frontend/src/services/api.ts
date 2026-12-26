import axios from 'axios';

const apiBase = import.meta.env.VITE_API_URL?.replace(/\/$/, '');

const api = axios.create({
  baseURL: apiBase ? `${apiBase}/api` : '/api',
  timeout: 120000,
});

api.interceptors.request.use((config) => {
  const user = localStorage.getItem('user');
  if (user) {
    const parsed = JSON.parse(user);
    config.headers['X-User-Id'] = parsed.id;
  }
  return config;
});

export interface User {
  id: string;
  full_name: string;
  email: string;
}

export interface LoginResponse {
  success: boolean;
  user?: User;
  error?: string;
}

export interface InterviewHistory {
  id: string;
  user_id: string;
  role: string;
  round_type: string;
  question: string;
  user_answer: string;
  feedback_report: string;
  created_at: string;
}

export interface GenerateQuestionRequest {
  role: string;
  round_type: string;
  difficulty: string;
  category: string;
}

export interface ExecuteCodeRequest {
  language: string;
  code: string;
}

export interface GenerateFeedbackRequest {
  transcript: Array<{ question: string; answer: string }>;
  round: string;
  role: string;
  user_id: string;
}

export interface ChatRequest {
  messages: Array<{ role: string; content: string }>;
}

export const authAPI = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },
  register: async (email: string, password: string, name: string): Promise<LoginResponse> => {
    const { data } = await api.post('/auth/register', { email, password, name });
    return data;
  },
  googleLogin: async (code: string, redirectUri: string): Promise<LoginResponse> => {
    const { data } = await api.post('/auth/google', { code, redirect_uri: redirectUri });
    return data;
  },
  supabaseSync: async (accessToken: string): Promise<LoginResponse> => {
    const { data } = await api.post('/auth/supabase-sync', { access_token: accessToken });
    return data;
  },
};

export const historyAPI = {
  getHistory: async (userId: string): Promise<InterviewHistory[]> => {
    const { data } = await api.get(`/history/${userId}`);
    return data;
  },
};

export const interviewAPI = {
  generateQuestion: async (req: GenerateQuestionRequest): Promise<{ question: string }> => {
    const { data } = await api.post('/interview/generate-question', req);
    return data;
  },
  executeCode: async (req: ExecuteCodeRequest): Promise<any> => {
    const { data } = await api.post('/interview/execute-code', req);
    return data;
  },
  generateFeedback: async (req: GenerateFeedbackRequest): Promise<{ feedback: string }> => {
    const { data } = await api.post('/interview/generate-feedback', req);
    return data;
  },
};

export const chatAPI = {
  sendMessage: async (req: ChatRequest): Promise<{ response: string }> => {
    const { data } = await api.post('/chat/send', req);
    return data;
  },
};

export default api;
