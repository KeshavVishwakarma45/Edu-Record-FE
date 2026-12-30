import { api, inInstitute, unwrap, unwrapList } from './client';

export const clearanceApi = {
  // TC applications
  createApplication: (data, instituteId) =>
    api.post('/clearance/applications', data, inInstitute(instituteId)).then(unwrap),

  updateApplication: (applicationId, data, instituteId) =>
    api
      .patch(`/clearance/applications/${applicationId}`, data, inInstitute(instituteId))
      .then(unwrap),

  listApplications: (params) => api.get('/clearance/applications', { params }).then(unwrapList),

  // Department in-charge queue
  getQueue: (params) => api.get('/clearance/queue', { params }).then(unwrapList),

  getPendingCount: () => api.get('/clearance/queue/pending-count').then(unwrap),

  updateItem: (itemId, data) => api.patch(`/clearance/items/${itemId}`, data).then(unwrap),

  // Student-wise clearance
  getStudentClearance: (studentId, instituteId) =>
    api.get(`/clearance/students/${studentId}`, inInstitute(instituteId)).then(unwrap),

  // Accounts pending dues
  getPendingDues: (params) =>
    api.get('/clearance/accounts/pending-dues', { params }).then(unwrapList),

  getAccountsPendingCount: () => api.get('/clearance/accounts/pending-count').then(unwrap),

  getAccountsHistory: (params = {}) => {
    const query = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined,
      ),
    );
    return api.get('/clearance/accounts/history', { params: query }).then(unwrapList);
  },

  updateDues: (itemId, data) => api.patch(`/clearance/items/${itemId}/dues`, data).then(unwrap),
};
