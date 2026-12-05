import { api, inInstitute, unwrap, unwrapList } from './client';

export const handoverApi = {
  // Get all documents belonging to a student.
  listStudentDocuments: (studentId, instituteId) =>
    api.get(`/handover/students/${studentId}/documents`, inInstitute(instituteId)).then(unwrap),

  // Backward compatibility for HandoverPage.
  listDocuments: (studentId, instituteId) =>
    api
      .get(`/handover/students/${studentId}/documents`, inInstitute(instituteId))
      .then((response) => {
        const data = unwrap(response);
        const rows = Array.isArray(data?.documents) ? data.documents : [];
        return { rows, total: rows.length };
      }),

  uploadReceiverPhoto: (studentId, file, instituteId) => {
    const formData = new FormData();
    formData.append('studentId', studentId);
    formData.append('photo', file);
    return api.post('/handover/upload-photo', formData, inInstitute(instituteId)).then(unwrap);
  },

  uploadPhoto: (studentId, file, instituteId) =>
    handoverApi.uploadReceiverPhoto(studentId, file, instituteId),

  uploadSignature: (studentId, file, instituteId) => {
    const formData = new FormData();
    formData.append('studentId', studentId);
    formData.append('signature', file);
    return api.post('/handover/upload-signature', formData, inInstitute(instituteId)).then(unwrap);
  },

  submit: (payload, instituteId) =>
    api.post('/handover', payload, inInstitute(instituteId)).then(unwrap),

  create: (payload, instituteId) => handoverApi.submit(payload, instituteId),

  // Supports both student-specific history and paginated history filters.
  listHistory: (studentIdOrParams, instituteId) => {
    const params =
      typeof studentIdOrParams === 'object' && studentIdOrParams !== null
        ? studentIdOrParams
        : { studentId: studentIdOrParams, page: 1, limit: 20 };

    const query = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined,
      ),
    );

    return api
      .get('/handover/history', { ...inInstitute(instituteId), params: query })
      .then(unwrapList);
  },

  // Backward compatibility for HandoverHistory.
  getHistory: (params = {}, instituteId) =>
    api
      .get('/handover/history', {
        params: Object.fromEntries(
          Object.entries(params).filter(
            ([, value]) => value !== '' && value !== null && value !== undefined,
          ),
        ),
        ...inInstitute(instituteId),
      })
      .then((response) => {
        const data = response.data.data;
        const meta = response.data.meta;
        return {
          rows: Array.isArray(data) ? data : [],
          page: meta?.page ?? 1,
          limit: meta?.limit ?? 20,
          total: meta?.total ?? 0,
        };
      }),
};
