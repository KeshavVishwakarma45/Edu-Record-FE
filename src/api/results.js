import { api, unwrap, unwrapList } from './client';

export const resultsApi = {
  // Get results using course, exam term, session or student filters.
  // Returns { rows, total }.
  list: (params = {}) => api.get('/results', { params }).then(unwrapList),

  // Get course-wise result summary.
  // Returns an array containing total, pass, atkt and fail.
  summary: (params = {}) => api.get('/results/summary', { params }).then(unwrap),

  // Get one student's result for a particular exam.
  getStudentResult: (studentId, params = {}) =>
    api.get(`/results/students/${studentId}`, { params }).then(unwrap),

  // Get one result by ID.
  getById: (id) => api.get(`/results/${id}`).then(unwrap),

  // Create a result for one student.
  create: (data) => api.post('/results', data).then(unwrap),

  // Update an existing result.
  update: (id, data) => api.patch(`/results/${id}`, data).then(unwrap),
};
