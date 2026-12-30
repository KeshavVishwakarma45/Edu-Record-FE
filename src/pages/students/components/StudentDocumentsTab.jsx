import { useCallback, useEffect, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';

import { handoverApi } from '@/api/handover';
import { useNotify } from '@/hooks/useNotify';

const COLORS = {
  primary: '#3662E3',
  navy: '#2741AE',
  text: '#0B0F1D',
  secondary: '#4D5562',
  border: '#E6E8EC',
  softBlue: '#EFF2FD',
  background: '#FEFAF6',
  softOrange: '#FBEEE4',
  orange: '#E5873C',
  white: '#FFFFFF',
};

const formatDate = (value) => {
  if (!value) return '—';

  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split('-');

  if (!year || !month || !day) return '—';

  return `${day}/${month}/${year}`;
};

const getErrorMessage = (error) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  error?.message ||
  'Something went wrong. Please try again.';

const formatFileSize = (size) => {
  if (!size) return '0 KB';

  return `${(size / 1024).toFixed(1)} KB`;
};

const getDocumentStatus = (status) => {
  if (status === 'In custody') {
    return { color: 'success', label: status };
  }

  if (status === 'Issued') {
    return { color: 'info', label: status };
  }

  return { color: 'default', label: status || 'Unknown' };
};

const SectionHeading = ({ icon, title, subtitle, action }) => (
  <Stack
    direction={{ xs: 'column', sm: 'row' }}
    justifyContent="space-between"
    alignItems={{ xs: 'flex-start', sm: 'center' }}
    spacing={1.5}
    sx={{
      width: '100%',
      mb: 2.5,
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
      alignItems: 'center',
    }}
  >
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 2,
          bgcolor: COLORS.softBlue,
          color: COLORS.primary,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>

      <Box>
        <Typography fontWeight={700} color={COLORS.text}>
          {title}
        </Typography>

        {subtitle && (
          <Typography variant="body2" color={COLORS.secondary} sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>

    {action}
  </Stack>
);

const EmptyState = ({ icon, title, description }) => (
  <Box
    sx={{
      py: 5,
      px: 2,
      textAlign: 'center',
      border: '1px dashed',
      borderColor: COLORS.border,
      borderRadius: 2.5,
      bgcolor: '#FCFCFD',
    }}
  >
    <Box
      sx={{
        width: 48,
        height: 48,
        borderRadius: 2,
        bgcolor: COLORS.softBlue,
        color: COLORS.primary,
        display: 'grid',
        placeItems: 'center',
        mx: 'auto',
        mb: 1.5,
      }}
    >
      {icon}
    </Box>

    <Typography fontWeight={600} color={COLORS.text}>
      {title}
    </Typography>

    <Typography variant="body2" color={COLORS.secondary} sx={{ mt: 0.5 }}>
      {description}
    </Typography>
  </Box>
);

const FileUploadButton = ({ label, file, onChange, accept, disabled = false }) => (
  <Stack spacing={1.25}>
    <Button
      component="label"
      variant="outlined"
      disabled={disabled}
      startIcon={<UploadFileOutlinedIcon />}
      sx={{
        minHeight: 42,
        width: 'fit-content',
        maxWidth: '100%',
        borderRadius: 5,
        textTransform: 'none',
        fontWeight: 600,
        borderColor: COLORS.border,
        color: COLORS.navy,
        px: 2,
      }}
    >
      {label}

      <input hidden type="file" accept={accept} onChange={onChange} />
    </Button>

    {file && (
      <Paper
        variant="outlined"
        sx={{
          p: 1.5,
          borderRadius: 2,
          borderColor: COLORS.border,
          bgcolor: '#FCFCFD',
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 1.5,
              bgcolor: COLORS.softBlue,
              color: COLORS.primary,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <DescriptionOutlinedIcon fontSize="small" />
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {file.name}
            </Typography>

            <Typography variant="caption" color={COLORS.secondary}>
              {formatFileSize(file.size)}
            </Typography>
          </Box>

          <CheckCircleOutlineRoundedIcon color="success" fontSize="small" />
        </Stack>
      </Paper>
    )}
  </Stack>
);

const StudentDocumentsTab = ({
  studentId,
  student,
  instituteId,
  canIssueHandover = true,
  onHandoverCompleted,
}) => {
  const notify = useNotify();

  const [documents, setDocuments] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedDocuments, setSelectedDocuments] = useState([]);

  const [handoverOpen, setHandoverOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [receiverName, setReceiverName] = useState('');
  const [receiverMobile, setReceiverMobile] = useState('');

  const [receiverPhoto, setReceiverPhoto] = useState(null);
  const [signedReceipt, setSignedReceipt] = useState(null);

  const loadDocuments = useCallback(
    async ({ showLoading = true, clearError = true } = {}) => {
      if (!studentId || !instituteId) return;

      if (showLoading) {
        setLoading(true);
      }

      if (clearError) {
        setError('');
      }

      try {
        const result = await handoverApi.listStudentDocuments(studentId, instituteId);

        setDocuments(result?.documents ?? []);
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    },
    [studentId, instituteId],
  );

  const loadHistory = useCallback(
    async ({ showLoading = true } = {}) => {
      if (!studentId || !instituteId) return;

      if (showLoading) {
        setHistoryLoading(true);
      }

      try {
        const result = await handoverApi.listHistory(studentId, instituteId);

        setHistory(result?.rows ?? []);
      } catch {
        setHistory([]);
      } finally {
        setHistoryLoading(false);
      }
    },
    [studentId, instituteId],
  );

  const refreshData = useCallback(
    async ({ showLoading = true } = {}) => {
      await Promise.all([loadDocuments({ showLoading }), loadHistory({ showLoading })]);
    },
    [loadDocuments, loadHistory],
  );

  useEffect(() => {
    if (!studentId || !instituteId) return undefined;

    let ignore = false;

    const loadInitialData = async () => {
      const [documentsResult, historyResult] = await Promise.allSettled([
        handoverApi.listStudentDocuments(studentId, instituteId),
        handoverApi.listHistory(studentId, instituteId),
      ]);

      if (ignore) return;

      if (documentsResult.status === 'fulfilled') {
        setDocuments(documentsResult.value?.documents ?? []);
        setError('');
      } else {
        setError(getErrorMessage(documentsResult.reason));
      }

      if (historyResult.status === 'fulfilled') {
        setHistory(historyResult.value?.rows ?? []);
      } else {
        setHistory([]);
      }

      setLoading(false);
      setHistoryLoading(false);
    };

    void loadInitialData();

    return () => {
      ignore = true;
    };
  }, [studentId, instituteId]);

  const eligibleDocuments = documents.filter((document) => document.isEligibleForHandover);

  const handleDocumentSelect = (documentId) => {
    setSelectedDocuments((previous) =>
      previous.includes(documentId)
        ? previous.filter((id) => id !== documentId)
        : [...previous, documentId],
    );
  };

  const resetHandoverForm = () => {
    setSelectedDocuments([]);
    setReceiverName(student?.name ?? '');
    setReceiverMobile(student?.mobile ?? '');
    setReceiverPhoto(null);
    setSignedReceipt(null);
  };

  const handleOpenHandover = () => {
    resetHandoverForm();
    setHandoverOpen(true);
  };

  const handleCloseHandover = () => {
    if (submitting) return;

    setHandoverOpen(false);
    resetHandoverForm();
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      notify.error('Receiver photo must be JPG or PNG.');
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      notify.error('Receiver photo must not exceed 2 MB.');
      event.target.value = '';
      return;
    }

    setReceiverPhoto(file);
    event.target.value = '';
  };

  const handleSignatureChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

    if (!allowedTypes.includes(file.type)) {
      notify.error('Signature must be JPG, PNG, WEBP or PDF.');
      event.target.value = '';
      return;
    }

    const maxSize = file.type === 'application/pdf' ? 5 * 1024 * 1024 : 2 * 1024 * 1024;

    if (file.size > maxSize) {
      notify.error(
        file.type === 'application/pdf'
          ? 'PDF must not exceed 5 MB.'
          : 'Signature image must not exceed 2 MB.',
      );

      event.target.value = '';
      return;
    }

    setSignedReceipt(file);
    event.target.value = '';
  };

  const handleSubmitHandover = async () => {
    if (selectedDocuments.length === 0) {
      notify.error('Please select at least one document.');
      return;
    }

    if (!receiverName.trim()) {
      notify.error('Receiver name is required.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(receiverMobile.trim())) {
      notify.error('Enter a valid 10-digit mobile number.');
      return;
    }

    if (!receiverPhoto) {
      notify.error('Receiver photo is required.');
      return;
    }

    if (!signedReceipt) {
      notify.error('Signed receipt is required.');
      return;
    }

    setSubmitting(true);

    try {
      const photoResult = await handoverApi.uploadReceiverPhoto(
        studentId,
        receiverPhoto,
        instituteId,
      );

      const signatureResult = await handoverApi.uploadSignature(
        studentId,
        signedReceipt,
        instituteId,
      );

      const payload = {
        studentId,
        documentIds: selectedDocuments,
        receiverType: 'SELF',
        receiverName: receiverName.trim(),
        receiverMobile: receiverMobile.trim(),
        isTcHandover: true,
        receiverPhotoId: photoResult.fileId,
        signedReceiptId: signatureResult.fileId,
      };

      await handoverApi.submit(payload, instituteId);

      notify.success('Hand-over completed successfully.');

      setHandoverOpen(false);
      resetHandoverForm();

      await refreshData();
      onHandoverCompleted?.();
    } catch (requestError) {
      notify.error(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  if (!instituteId) {
    return (
      <Alert severity="warning" sx={{ borderRadius: 2 }}>
        Please select one institute before viewing student documents.
      </Alert>
    );
  }

  return (
    <Box>
      {/* Page header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        sx={{
          width: '100%',
          mb: 3,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
          alignItems: 'center',
        }}
      >
        <Box>
          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 700,
              color: COLORS.text,
            }}
          >
            Student Documents
          </Typography>

          <Typography variant="body2" color={COLORS.secondary} sx={{ mt: 0.5 }}>
            View document status and manage student hand-over.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.25}
          sx={{
            justifySelf: { xs: 'stretch', sm: 'end' },
            alignItems: { xs: 'stretch', sm: 'center' },
          }}
        >
          <Button
            variant="outlined"
            startIcon={<RefreshOutlinedIcon />}
            onClick={() => refreshData()}
            disabled={loading || historyLoading}
            sx={{
              minWidth: 112,
              height: 40,
              borderRadius: 5,
              textTransform: 'none',
              fontWeight: 600,
              borderColor: COLORS.border,
              color: COLORS.navy,
            }}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<AssignmentTurnedInOutlinedIcon />}
            onClick={handleOpenHandover}
            disabled={!canIssueHandover || eligibleDocuments.length === 0 || loading}
            sx={{
              minWidth: 190,
              height: 40,
              borderRadius: 5,
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: 'none',
              bgcolor: COLORS.primary,
              '&:hover': {
                bgcolor: COLORS.navy,
                boxShadow: 'none',
              },
            }}
          >
            Hand-over Documents
          </Button>
        </Stack>
      </Stack>

      {!canIssueHandover && (
        <Alert severity="info" sx={{ mb: 2.5, borderRadius: 2 }}>
          You do not have permission to issue student documents.
        </Alert>
      )}

      {/* Document register */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 3,
          borderRadius: 3,
          borderColor: COLORS.border,
          bgcolor: COLORS.white,
        }}
      >
        <SectionHeading
          icon={<DescriptionOutlinedIcon />}
          title="Document Register"
          subtitle="View issued documents and their current custody status."
          action={
            !loading && !error && documents.length > 0 ? (
              <Chip
                label={`${documents.length} ${documents.length === 1 ? 'Document' : 'Documents'}`}
                size="small"
                sx={{
                  bgcolor: COLORS.softBlue,
                  color: COLORS.navy,
                  fontWeight: 600,
                  borderRadius: 5,
                }}
              />
            ) : null
          }
        />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress size={28} />
          </Box>
        ) : error ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => loadDocuments()}>
                Retry
              </Button>
            }
            sx={{ borderRadius: 2 }}
          >
            {error}
          </Alert>
        ) : documents.length === 0 ? (
          <EmptyState
            icon={<FolderOpenOutlinedIcon />}
            title="No documents available"
            description="No document records are available for this student yet."
          />
        ) : (
          <Stack spacing={1.5}>
            {documents.map((document) => {
              const status = getDocumentStatus(document.status);

              return (
                <Paper
                  key={document.documentId}
                  variant="outlined"
                  sx={{
                    p: { xs: 1.75, sm: 2 },
                    borderRadius: 2.5,
                    borderColor: COLORS.border,
                    transition: 'border-color 0.2s, background-color 0.2s',
                    '&:hover': {
                      borderColor: '#C8D3F5',
                      bgcolor: '#FCFCFF',
                    },
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'stretch', sm: 'flex-start' }}
                    spacing={2}
                  >
                    <Stack direction="row" spacing={1.5} sx={{ minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 2,
                          bgcolor: COLORS.softBlue,
                          color: COLORS.primary,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <DescriptionOutlinedIcon />
                      </Box>

                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          fontWeight={700}
                          color={COLORS.text}
                          sx={{ overflowWrap: 'anywhere' }}
                        >
                          {document.documentName}
                        </Typography>

                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={{ xs: 0.5, sm: 2 }}
                          flexWrap="wrap"
                          sx={{ mt: 0.75 }}
                        >
                          <Typography variant="body2" color={COLORS.secondary}>
                            Type: {document.documentType || '—'}
                          </Typography>

                          <Typography variant="body2" color={COLORS.secondary}>
                            Number: {document.documentNumber || '—'}
                          </Typography>

                          <Typography variant="body2" color={COLORS.secondary}>
                            Issue Date: {formatDate(document.issueDate)}
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>

                    <Chip
                      label={status.label}
                      color={status.color}
                      variant="outlined"
                      sx={{
                        height: 28,
                        borderRadius: 5,
                        fontWeight: 600,
                        alignSelf: { xs: 'flex-start', sm: 'flex-start' },
                      }}
                    />
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Paper>

      {/* Hand-over history */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 2.5 },
          borderRadius: 3,
          borderColor: COLORS.border,
          bgcolor: COLORS.white,
        }}
      >
        <SectionHeading
          icon={<HistoryOutlinedIcon />}
          title="Hand-over History"
          subtitle="Track previously completed student document hand-overs."
          action={
            !historyLoading && history.length > 0 ? (
              <Chip
                label={`${history.length} Records`}
                size="small"
                sx={{
                  bgcolor: COLORS.softBlue,
                  color: COLORS.navy,
                  fontWeight: 600,
                  borderRadius: 5,
                }}
              />
            ) : null
          }
        />

        {historyLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : history.length === 0 ? (
          <EmptyState
            icon={<HistoryOutlinedIcon />}
            title="No hand-over history"
            description="Completed hand-over records will appear here."
          />
        ) : (
          <Stack spacing={2}>
            {history.map((item, index) => (
              <Box key={item.handoverId}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                  sx={{ mb: 1.5 }}
                >
                  <Stack direction="row" alignItems="center" spacing={1.25}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: 2,
                        bgcolor: COLORS.softBlue,
                        color: COLORS.primary,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <PersonOutlineOutlinedIcon fontSize="small" />
                    </Box>

                    <Box>
                      <Typography fontWeight={700} color={COLORS.text}>
                        {item.receiverName}
                      </Typography>

                      <Typography variant="caption" color={COLORS.secondary}>
                        Issued by: {item.issuingStaffName || '—'}
                      </Typography>
                    </Box>
                  </Stack>

                  <Chip
                    size="small"
                    label={item.status}
                    color="success"
                    variant="outlined"
                    sx={{ fontWeight: 600, borderRadius: 5 }}
                  />
                </Stack>

                <Stack spacing={1} sx={{ pl: { xs: 0, sm: 6.5 } }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <CalendarTodayOutlinedIcon sx={{ fontSize: 16, color: COLORS.secondary }} />

                    <Typography variant="body2" color={COLORS.secondary}>
                      Date: {formatDate(item.handoverDate)}
                    </Typography>
                  </Stack>

                  <Box>
                    <Typography variant="body2" fontWeight={600} color={COLORS.text}>
                      Documents handed over
                    </Typography>

                    <Typography
                      variant="body2"
                      color={COLORS.secondary}
                      sx={{ mt: 0.25, overflowWrap: 'anywhere' }}
                    >
                      {item.documents
                        ?.map((document) => document.documentName)
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </Typography>
                  </Box>
                </Stack>

                {index !== history.length - 1 && (
                  <Divider sx={{ mt: 2, borderColor: COLORS.border }} />
                )}
              </Box>
            ))}
          </Stack>
        )}
      </Paper>

      {/* Hand-over dialog */}
      <Dialog
        open={handoverOpen}
        onClose={handleCloseHandover}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 3,
            overflow: 'hidden',
          },
        }}
      >
        <DialogTitle
          sx={{
            px: 3,
            py: 2.5,
            borderBottom: `1px solid ${COLORS.border}`,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: COLORS.softBlue,
                color: COLORS.primary,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <AssignmentTurnedInOutlinedIcon />
            </Box>

            <Box>
              <Typography fontWeight={700} fontSize={18} color={COLORS.text}>
                Hand-over Student Documents
              </Typography>

              <Typography variant="caption" color={COLORS.secondary}>
                Complete the details to issue selected documents.
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>

        <DialogContent dividers sx={{ px: 3, py: 2.5 }}>
          <Stack spacing={2.5}>
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              Select one or more documents that are currently in custody.
            </Alert>

            {/* Document selection */}
            <Box>
              <Typography fontWeight={700} color={COLORS.text} sx={{ mb: 1.5 }}>
                1. Select Documents
              </Typography>

              {eligibleDocuments.length === 0 ? (
                <Alert severity="warning" sx={{ borderRadius: 2 }}>
                  No documents are currently eligible for hand-over.
                </Alert>
              ) : (
                <Stack spacing={1}>
                  {eligibleDocuments.map((document) => (
                    <Paper
                      key={document.documentId}
                      variant="outlined"
                      sx={{
                        px: 1.5,
                        py: 1,
                        borderRadius: 2,
                        borderColor: selectedDocuments.includes(document.documentId)
                          ? COLORS.primary
                          : COLORS.border,
                        bgcolor: selectedDocuments.includes(document.documentId)
                          ? '#F7F8FF'
                          : COLORS.white,
                        transition: 'all 0.2s',
                      }}
                    >
                      <FormControlLabel
                        sx={{ width: '100%', m: 0 }}
                        control={
                          <Checkbox
                            checked={selectedDocuments.includes(document.documentId)}
                            onChange={() => handleDocumentSelect(document.documentId)}
                          />
                        }
                        label={
                          <Box sx={{ minWidth: 0 }}>
                            <Typography fontWeight={600} color={COLORS.text}>
                              {document.documentName}
                            </Typography>

                            <Typography variant="caption" color={COLORS.secondary}>
                              {document.documentType || 'Document'}
                            </Typography>
                          </Box>
                        }
                      />
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>

            <Divider />

            {/* Receiver details */}
            <Box>
              <Typography fontWeight={700} color={COLORS.text} sx={{ mb: 1.5 }}>
                2. Receiver Details
              </Typography>

              <Stack spacing={2}>
                <TextField
                  label="Receiver Name"
                  value={receiverName}
                  onChange={(event) => setReceiverName(event.target.value)}
                  fullWidth
                  required
                  size="small"
                  InputProps={{
                    startAdornment: (
                      <PersonOutlineOutlinedIcon
                        sx={{ color: COLORS.secondary, mr: 1, fontSize: 20 }}
                      />
                    ),
                  }}
                />

                <TextField
                  label="Receiver Mobile"
                  value={receiverMobile}
                  onChange={(event) => setReceiverMobile(event.target.value)}
                  fullWidth
                  required
                  size="small"
                  inputProps={{ maxLength: 10 }}
                  InputProps={{
                    startAdornment: (
                      <PhoneOutlinedIcon sx={{ color: COLORS.secondary, mr: 1, fontSize: 20 }} />
                    ),
                  }}
                />
              </Stack>
            </Box>

            <Divider />

            {/* Receiver photo */}
            <Box>
              <Typography fontWeight={700} color={COLORS.text} sx={{ mb: 1.5 }}>
                3. Receiver Photo
              </Typography>

              <Typography variant="body2" color={COLORS.secondary} sx={{ mb: 1.5 }}>
                Upload a JPG or PNG image. Maximum file size: 2 MB.
              </Typography>

              <FileUploadButton
                label="Upload Receiver Photo"
                file={receiverPhoto}
                onChange={handlePhotoChange}
                accept="image/jpeg,image/png"
                disabled={submitting}
              />
            </Box>

            <Divider />

            {/* Signed receipt */}
            <Box>
              <Typography fontWeight={700} color={COLORS.text} sx={{ mb: 1.5 }}>
                4. Signed Receipt / Signature
              </Typography>

              <Typography variant="body2" color={COLORS.secondary} sx={{ mb: 1.5 }}>
                Accepted formats: JPG, PNG, WEBP or PDF.
              </Typography>

              <FileUploadButton
                label="Upload Signed Receipt"
                file={signedReceipt}
                onChange={handleSignatureChange}
                accept="image/jpeg,image/png,image/webp,application/pdf"
                disabled={submitting}
              />
            </Box>

            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Once submitted, selected documents will be marked as Issued. This hand-over cannot be
              edited or deleted.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            gap: 1,
            borderTop: `1px solid ${COLORS.border}`,
          }}
        >
          <Button
            onClick={handleCloseHandover}
            disabled={submitting}
            sx={{
              minWidth: 90,
              height: 40,
              borderRadius: 5,
              textTransform: 'none',
              fontWeight: 600,
              color: COLORS.secondary,
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSubmitHandover}
            disabled={
              submitting || selectedDocuments.length === 0 || !receiverPhoto || !signedReceipt
            }
            sx={{
              minWidth: 175,
              height: 40,
              borderRadius: 5,
              textTransform: 'none',
              fontWeight: 600,
              bgcolor: COLORS.primary,
              boxShadow: 'none',
              '&:hover': {
                bgcolor: COLORS.navy,
                boxShadow: 'none',
              },
            }}
          >
            {submitting ? <CircularProgress size={21} color="inherit" /> : 'Complete Hand-over'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default StudentDocumentsTab;
