import { api, inInstitute, unwrap, unwrapList } from './client';

export const inwardApi = {
  list: (params, instituteId) =>
    api
      .get('/inward-batches', {
        ...inInstitute(instituteId),
        params,
      })
      .then(unwrapList),

  universities: (instituteId) =>
    api.get('/inward-batches/universities', inInstitute(instituteId)).then(unwrap),

  create: (data, instituteId) =>
    api.post('/inward-batches', data, inInstitute(instituteId)).then(unwrap),

  get: (id, instituteId) => api.get(`/inward-batches/${id}`, inInstitute(instituteId)).then(unwrap),

  getCounts: (id, instituteId) =>
    api.get(`/inward-batches/${id}/counts`, inInstitute(instituteId)).then(unwrap),

  getStudents: (batchId, instituteId) =>
    api.get(`/inward-batches/${batchId}/students`, inInstitute(instituteId)).then(unwrap),

  receive: (batchId, data, instituteId) =>
    api.post(`/inward-batches/${batchId}/receipts`, data, inInstitute(instituteId)).then(unwrap),

  updateReceipt: (batchId, receiptId, data, instituteId) =>
    api
      .patch(`/inward-batches/${batchId}/receipts/${receiptId}`, data, inInstitute(instituteId))
      .then(unwrap),

  markMissing: (batchId, data, instituteId) =>
    api.post(`/inward-batches/${batchId}/missing`, data, inInstitute(instituteId)).then(unwrap),

  getMissing: (batchId, instituteId) =>
    api.get(`/inward-batches/${batchId}/missing`, inInstitute(instituteId)).then(unwrap),

  updateMissing: (batchId, missingId, data, instituteId) =>
    api
      .patch(`/inward-batches/${batchId}/missing/${missingId}`, data, inInstitute(instituteId))
      .then(unwrap),

  receiveMissing: (newBatchId, missingId, data, instituteId) =>
    api
      .post(
        `/inward-batches/${newBatchId}/missing/${missingId}/receive`,
        data,
        inInstitute(instituteId),
      )
      .then(unwrap),

  getPending: (params, instituteId) =>
    api
      .get('/inward-batches/pending', {
        ...inInstitute(instituteId),
        params,
      })
      .then(unwrapList),
};
