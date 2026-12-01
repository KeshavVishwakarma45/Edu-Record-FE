import { api, inInstitute, unwrap, unwrapList } from './client';

export const handoverApi = {
  // Get all documents belonging to a student (Student Documents Tab)
  listStudentDocuments: (studentId, instituteId) =>
    api.get(`/handover/students/${studentId}/documents`, inInstitute(instituteId)).then(unwrap),

  // Backward compatibility for HandoverPage
  // Returns { rows, total }
  listDocuments: (studentId, instituteId) =>
    api
      .get(`/handover/students/${studentId}/documents`, inInstitute(instituteId))
      .then((response) => {
        const data = unwrap(response);
        const rows = Array.isArray(data?.documents) ? data.documents : [];

        return {
          rows,
          total: rows.length,
        };
      }),

  // Upload receiver photo (JPG / PNG, max 2 MB)
  uploadReceiverPhoto: (studentId, file, instituteId) => {
    const formData = new FormData();
    formData.append('studentId', studentId);
    formData.append('photo', file);

    return api.post('/handover/upload-photo', formData, inInstitute(instituteId)).then(unwrap);
  },

  // Backward compatibility for HandoverPage
  uploadPhoto: (studentId, file, instituteId) =>
    handoverApi.uploadReceiverPhoto(studentId, file, instituteId),

  // Upload signed receipt / signature
  uploadSignature: (studentId, file, instituteId) => {
    const formData = new FormData();
    formData.append('studentId', studentId);
    formData.append('signature', file);

    return api.post('/handover/upload-signature', formData, inInstitute(instituteId)).then(unwrap);
  },

  // Submit final hand-over
  submit: (payload, instituteId) =>
    api.post('/handover', payload, inInstitute(instituteId)).then(unwrap),

  // Backward compatibility for HandoverPage
  create: (payload, instituteId) => handoverApi.submit(payload, instituteId),

  // Get hand-over history for a student (Student Documents Tab)
  listHistory: (studentId, instituteId) =>
    api
      .get('/handover/history', {
        ...inInstitute(instituteId),
        params: {
          studentId,
          page: 1,
          limit: 20,
        },
      })
      .then(unwrapList),

  // Backward compatibility for HandoverHistory
  // Supports search, pagination and date filters
  getHistory: (params = {}, instituteId) => {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined,
      ),
    );

    return api
      .get('/handover/history', {
        params: filteredParams,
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
      });
  },
};
