import { api, unwrapList } from './client';
import { inwardApi } from './inward';

export const reportsApi = {
  // Get not-received documents
  notReceived: (params = {}) => api.get('/reports/not-received', { params }).then(unwrapList),

  // Update missing document through the Inward API
  updateFollowUp: (record, payload) =>
    inwardApi.updateMissing(record.inwardBatch?._id, record._id, payload, record.instituteId),
};
