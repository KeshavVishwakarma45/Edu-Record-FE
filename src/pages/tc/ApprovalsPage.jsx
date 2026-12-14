import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { tcsApi } from '@/api/tcs';
import { PERMISSIONS } from '@/constants/permissions';
import PageHeader from '@/components/PageHeader';
import { useAuth } from '@/hooks/useAuth';
import { useList } from '@/hooks/useList';
import { useRequest } from '@/hooks/useRequest';
import { useNotify } from '@/hooks/useNotify';
import { formatDate } from '@/utils/format';

function DetailItem({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>

      <Typography variant="body2" fontWeight={600}>
        {value || '—'}
      </Typography>
    </Box>
  );
}

function CheckItem({ children }) {
  return (
    <Box display="flex" alignItems="flex-start" gap={1.2}>
      <CheckCircleOutlineOutlinedIcon color="primary" fontSize="small" sx={{ mt: 0.2 }} />

      <Typography variant="body2">{children}</Typography>
    </Box>
  );
}

const getStudentName = (tc) => tc?.student?.name || tc?.studentId?.name || '—';

const getStatusLabel = (status) =>
  status === 'pending_approval' || status === 'submitted'
    ? 'Awaiting approval'
    : status || 'Unknown';

export default function ApprovalsPage() {
  const notify = useNotify();
  const { can, selectedInstitute } = useAuth();

  const canApprove = can(PERMISSIONS.TC_APPROVE);
  const instituteId = selectedInstitute?.id;

  const list = useList(tcsApi.list, {
    page: 1,
    limit: 10,
    sort: '-createdAt',
    status: 'pending_approval',
  });

  const approveRequest = useRequest(tcsApi.approve);
  const rejectRequest = useRequest(tcsApi.reject);

  const [currentIndex, setCurrentIndex] = useState(0);

  const [detailsState, setDetailsState] = useState({
    recordId: null,
    data: null,
  });

  const [sendBackOpen, setSendBackOpen] = useState(false);
  const [reason, setReason] = useState('');

  // Template preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const records = list.rows || [];
  const selectedRecord = records[currentIndex] || null;

  const busy = approveRequest.loading || rejectRequest.loading;

  const detailsLoading = Boolean(
    selectedRecord?._id && instituteId && detailsState.recordId !== selectedRecord._id,
  );

  const student = detailsState.recordId === selectedRecord?._id ? detailsState.data : null;

  useEffect(() => {
    if (!selectedRecord?._id || !instituteId) {
      return undefined;
    }

    let cancelled = false;

    const loadDetails = async () => {
      try {
        const result = await tcsApi.getById(selectedRecord._id, instituteId);

        if (!cancelled) {
          const tc = result?.tc || result;

          setDetailsState({
            recordId: selectedRecord._id,
            data: {
              ...tc,
              student: result?.student || tc?.student,
              course: result?.course || tc?.course,
              academicDetails: result?.academicDetails || null,
              clearanceSummary: result?.clearanceSummary || null,
            },
          });
        }
      } catch (error) {
        if (!cancelled) {
          setDetailsState({
            recordId: selectedRecord._id,
            data: null,
          });

          notify.error(error);
        }
      }
    };

    void loadDetails();

    return () => {
      cancelled = true;
    };
  }, [selectedRecord?._id, instituteId, notify]);

  const handleNext = () => {
    setCurrentIndex((previous) => Math.min(previous + 1, records.length - 1));
  };

  const handlePrevious = () => {
    setCurrentIndex((previous) => Math.max(previous - 1, 0));
  };

  const handlePreview = async () => {
    if (!selectedRecord?._id || !instituteId) {
      notify.error('Please select a TC application and institute first.');
      return;
    }

    setPreviewOpen(true);
    setPreviewHtml('');
    setPreviewError('');
    setPreviewLoading(true);

    try {
      const html = await tcsApi.getPreview(selectedRecord._id, instituteId);

      if (typeof html !== 'string' || !html.trim()) {
        throw new Error('The template preview response is empty.');
      }

      setPreviewHtml(html);
    } catch (error) {
      setPreviewError(
        error?.message || 'Unable to load the TC template preview. Please try again.',
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewLoading) return;

    setPreviewOpen(false);
    setPreviewHtml('');
    setPreviewError('');
  };

  const handleApprove = async () => {
    if (!student?._id || !canApprove || !instituteId) {
      return;
    }

    try {
      const result = await approveRequest.run(student._id, instituteId);

      const approvedTC = result?.tc || result;

      notify.success(
        `TC approved successfully. Reference: ${
          approvedTC?.refNo || 'Generated'
        }, Serial: ${approvedTC?.bookSerial || 'Generated'}`,
      );

      setDetailsState({
        recordId: null,
        data: null,
      });

      setCurrentIndex(0);
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleSendBack = async () => {
    if (!student?._id || !canApprove || !instituteId) {
      return;
    }

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 3) {
      notify.error('Please enter a valid reason of at least 3 characters.');
      return;
    }

    if (trimmedReason.length > 500) {
      notify.error('Reason cannot exceed 500 characters.');
      return;
    }

    try {
      await rejectRequest.run(student._id, trimmedReason, instituteId);

      notify.success('TC sent back to the clerk successfully.');

      setSendBackOpen(false);
      setReason('');
      setDetailsState({
        recordId: null,
        data: null,
      });
      setCurrentIndex(0);

      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const closeSendBack = () => {
    if (busy) return;

    setSendBackOpen(false);
    setReason('');
  };

  const clearanceDepartments = student?.clearanceSummary?.mandatoryDepartments || [];

  if (!canApprove) {
    return (
      <>
        <PageHeader title="TC Approvals" />

        <Alert severity="error">You do not have permission to approve Transfer Certificates.</Alert>
      </>
    );
  }

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      <PageHeader
        title="Approve Transfer Certificate"
        subtitle={
          selectedInstitute
            ? `Pending approvals for ${selectedInstitute.name}`
            : 'Review and approve submitted Transfer Certificates'
        }
      />

      {!instituteId && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Please select an institute before reviewing TC approvals.
        </Alert>
      )}

      {list.error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={list.reload}>
              Retry
            </Button>
          }
        >
          Unable to load pending TC applications.
        </Alert>
      )}

      {list.loading && records.length === 0 && (
        <Typography color="text.secondary">Loading pending approvals...</Typography>
      )}

      {!list.loading && !list.error && records.length === 0 && (
        <Alert severity="success">No pending TC approvals found.</Alert>
      )}

      {selectedRecord && (
        <>
          <Box
            mb={2.5}
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
          >
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="h6" fontWeight={800}>
                  {getStudentName(selectedRecord)}
                </Typography>

                <Chip size="small" color="warning" label={getStatusLabel(selectedRecord.status)} />
              </Stack>

              <Typography variant="body2" color="text.secondary" mt={0.5}>
                Application {currentIndex + 1} of {records.length}
                {' · '}
                Submitted: {formatDate(selectedRecord.submittedAt)}
              </Typography>
            </Box>

            <Box display="flex" gap={1} flexWrap="wrap">
              <Button
                variant="outlined"
                onClick={handlePreview}
                disabled={!instituteId || previewLoading}
              >
                Preview TC Template
              </Button>

              <IconButton
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                aria-label="Previous approval"
                sx={{ border: '1px solid', borderColor: 'divider' }}
              >
                <ChevronLeftOutlinedIcon />
              </IconButton>

              <IconButton
                onClick={handleNext}
                disabled={currentIndex >= records.length - 1}
                aria-label="Next approval"
                sx={{ border: '1px solid', borderColor: 'divider' }}
              >
                <ChevronRightOutlinedIcon />
              </IconButton>
            </Box>
          </Box>

          {detailsLoading ? (
            <Typography color="text.secondary">Loading TC details...</Typography>
          ) : student ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  lg: 'minmax(0, 1.6fr) minmax(300px, 1fr)',
                },
                gap: 3,
                alignItems: 'start',
              }}
            >
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" fontWeight={800} mb={2}>
                    Transfer Certificate Details
                  </Typography>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: {
                        xs: '1fr',
                        sm: '1fr 1fr',
                      },
                      gap: 2,
                    }}
                  >
                    <DetailItem label="Student Name" value={student.student?.name} />

                    <DetailItem label="Father's Name" value={student.student?.fatherName} />

                    <DetailItem label="Mother's Name" value={student.student?.motherName} />

                    <DetailItem label="Scholar Number" value={student.student?.scholarNo} />

                    <DetailItem label="Enrollment Number" value={student.student?.enrollmentNo} />

                    <DetailItem label="Date of Birth" value={formatDate(student.student?.dob)} />

                    <DetailItem label="Gender" value={student.student?.gender} />

                    <DetailItem label="Category" value={student.student?.category} />

                    <DetailItem label="Address" value={student.student?.address} />

                    <DetailItem label="Mobile" value={student.student?.mobile} />

                    <DetailItem
                      label="Admission Date"
                      value={formatDate(student.student?.admissionDate)}
                    />

                    <DetailItem label="Course" value={student.course?.name} />

                    <DetailItem label="Reason for Leaving" value={student.reasonForLeaving} />

                    <DetailItem label="Conduct" value={student.conduct} />
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="subtitle1" fontWeight={700} mb={1}>
                    Application Status
                  </Typography>

                  <Chip size="small" color="warning" label={getStatusLabel(student.status)} />

                  <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                    Approval will generate the official reference number and book serial through the
                    backend.
                  </Typography>
                </CardContent>
              </Card>

              <Stack spacing={2}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" fontWeight={800} mb={1.5}>
                      Mandatory Clearance Checks
                    </Typography>

                    {clearanceDepartments.length > 0 ? (
                      <Stack spacing={1.2}>
                        {clearanceDepartments.map((department, index) => (
                          <CheckItem key={department.departmentId || index}>
                            {department.departmentName || department.name || 'Department'}
                            {' — '}
                            {department.status || 'Cleared'}
                          </CheckItem>
                        ))}
                      </Stack>
                    ) : (
                      <Alert severity="info">
                        Clearance details are not available in this response. Backend will verify
                        mandatory clearances again during approval.
                      </Alert>
                    )}
                  </CardContent>
                </Card>

                <Card variant="outlined">
                  <CardContent>
                    <Alert
                      icon={<LockOutlinedIcon fontSize="small" />}
                      severity="info"
                      variant="outlined"
                      sx={{ mb: 2 }}
                    >
                      The backend verifies approval eligibility and locks the TC after successful
                      approval.
                    </Alert>

                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      size="large"
                      onClick={handleApprove}
                      disabled={busy || detailsLoading || !instituteId}
                      sx={{ mb: 1.5 }}
                    >
                      {approveRequest.loading ? 'Approving...' : 'Approve and Lock TC'}
                    </Button>

                    <Button
                      fullWidth
                      variant="outlined"
                      color="error"
                      size="large"
                      onClick={() => setSendBackOpen(true)}
                      disabled={busy || detailsLoading || !instituteId}
                    >
                      Send Back to TC Clerk
                    </Button>
                  </CardContent>
                </Card>
              </Stack>
            </Box>
          ) : (
            <Alert severity="warning">Unable to load the selected TC details.</Alert>
          )}
        </>
      )}

      {/* Read-only institute-specific HTML template preview */}
      <Dialog open={previewOpen} onClose={closePreview} fullWidth maxWidth="xl">
        <DialogTitle>Transfer Certificate Template Preview</DialogTitle>

        <DialogContent dividers>
          {previewLoading && (
            <Typography color="text.secondary">Loading institute TC template...</Typography>
          )}

          {previewError && <Alert severity="error">{previewError}</Alert>}

          {!previewLoading && previewHtml && (
            <Box
              sx={{
                width: '100%',
                height: {
                  xs: '65vh',
                  md: '78vh',
                },
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                overflow: 'hidden',
                bgcolor: '#fff',
              }}
            >
              <iframe
                title="TC template preview"
                srcDoc={previewHtml}
                sandbox=""
                referrerPolicy="no-referrer"
                style={{
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  border: 0,
                  background: '#fff',
                }}
              />
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closePreview} disabled={previewLoading}>
            Close Preview
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={sendBackOpen} onClose={closeSendBack} fullWidth maxWidth="sm">
        <DialogTitle>Send Back to TC Clerk</DialogTitle>

        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Enter the reason for sending this TC application back. The reason will be saved in the
            backend.
          </DialogContentText>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Reason for sending back"
            placeholder="Enter reason..."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            slotProps={{
              htmlInput: {
                maxLength: 500,
              },
            }}
            helperText={`${reason.length}/500 characters`}
            required
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeSendBack} disabled={busy}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleSendBack}
            disabled={reason.trim().length < 3 || reason.length > 500 || busy}
          >
            {rejectRequest.loading ? 'Sending...' : 'Confirm Send Back'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
