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
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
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

const getStudentName = (tc) => tc?.student?.name || tc?.studentId?.name || 'Unknown Student';

const getStatusLabel = (status) =>
  status === 'pending_approval' || status === 'submitted'
    ? 'Awaiting approval'
    : status || 'Unknown';

const getRowInstituteId = (record, fallback) =>
  record?.instituteId?._id || record?.instituteId || fallback;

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

  // Selected student/application
  const [selectedRecordId, setSelectedRecordId] = useState(null);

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

  const selectedRecord = records.find((record) => record._id === selectedRecordId) || null;
  const activeInstituteId = getRowInstituteId(selectedRecord, instituteId);

  const busy = approveRequest.loading || rejectRequest.loading;

  const detailsLoading = Boolean(
    selectedRecord?._id && activeInstituteId && detailsState.recordId !== selectedRecord._id,
  );

  const student = detailsState.recordId === selectedRecord?._id ? detailsState.data : null;

  // Load selected student's complete TC details
  useEffect(() => {
    if (!selectedRecord?._id || !activeInstituteId) {
      return undefined;
    }

    let cancelled = false;

    const loadDetails = async () => {
      try {
        const result = await tcsApi.getById(selectedRecord._id, activeInstituteId);

        if (!cancelled) {
          const tc = result?.tc || result;

          setDetailsState({
            recordId: selectedRecord._id,
            data: {
              ...tc,
              student: result?.student || tc?.student,
              course: result?.course || tc?.course,
              result: result?.result || null,
              resultAvailable: result?.resultAvailable ?? false,
              warnings: result?.warnings || [],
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
  }, [selectedRecord?._id, activeInstituteId, notify]);

  // Open a student's approval details
  const handleSelectStudent = (record) => {
    setDetailsState({
      recordId: null,
      data: null,
    });

    setSelectedRecordId(record._id);
  };

  // Return to pending students list
  const handleBackToList = () => {
    if (busy) return;

    setSelectedRecordId(null);

    setDetailsState({
      recordId: null,
      data: null,
    });
  };

  // Preview TC template
  const handlePreview = async () => {
    if (!selectedRecord?._id || !activeInstituteId) {
      notify.error('Please select a TC application and institute first.');
      return;
    }

    setPreviewOpen(true);
    setPreviewHtml('');
    setPreviewError('');
    setPreviewLoading(true);

    try {
      const html = await tcsApi.getPreview(selectedRecord._id, activeInstituteId);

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

  // Approve TC
  const handleApprove = async () => {
    if (!student?._id || !canApprove || !activeInstituteId) {
      return;
    }

    try {
      const result = await approveRequest.run(student._id, activeInstituteId);

      const approvedTC = result?.tc || result;

      notify.success(
        `TC approved successfully. Reference: ${
          approvedTC?.refNo || 'Generated'
        }, Serial: ${approvedTC?.bookSerial || 'Generated'}`,
      );

      setSelectedRecordId(null);

      setDetailsState({
        recordId: null,
        data: null,
      });

      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  // Send TC back to clerk
  const handleSendBack = async () => {
    if (!student?._id || !canApprove || !activeInstituteId) {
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
      await rejectRequest.run(student._id, trimmedReason, activeInstituteId);

      notify.success('TC sent back to the clerk successfully.');

      setSendBackOpen(false);
      setReason('');
      setSelectedRecordId(null);

      setDetailsState({
        recordId: null,
        data: null,
      });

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
        title="TC Approvals"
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

      {/* ================= STUDENT LIST VIEW ================= */}
      {!selectedRecord && (
        <Box>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={1}
            mb={2}
          >
            <Box>
              <Typography variant="h6" fontWeight={800}>
                Pending Student Approvals
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Select a student to review their Transfer Certificate application.
              </Typography>
            </Box>

            <Chip color="warning" label={`${records.length} Pending`} variant="outlined" />
          </Box>

          {list.loading && records.length === 0 && (
            <Typography color="text.secondary">Loading pending approvals...</Typography>
          )}

          {!list.loading && !list.error && records.length === 0 && (
            <Alert severity="success">No pending TC approvals found.</Alert>
          )}

          {records.length > 0 && (
            <Stack spacing={1.5}>
              {records.map((record) => (
                <Card
                  key={record._id}
                  variant="outlined"
                  component="button"
                  type="button"
                  onClick={() => handleSelectStudent(record)}
                  sx={{
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: 'inherit',
                    bgcolor: 'background.paper',
                    borderColor: 'divider',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      borderColor: 'primary.main',
                      bgcolor: 'action.hover',
                    },
                    '&:focus-visible': {
                      outline: '2px solid',
                      outlineColor: 'primary.main',
                      outlineOffset: 2,
                    },
                  }}
                >
                  <CardContent
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 2,
                      '&:last-child': {
                        pb: 2,
                      },
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="subtitle1" fontWeight={700} noWrap>
                        {getStudentName(record)}
                      </Typography>

                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Submitted: {formatDate(record.submittedAt)}
                      </Typography>
                    </Box>

                    <Stack direction="row" alignItems="center" spacing={1} flexShrink={0}>
                      <Chip size="small" color="warning" label={getStatusLabel(record.status)} />

                      <ChevronRightOutlinedIcon color="action" />
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </Box>
      )}

      {/* ================= SELECTED STUDENT DETAILS VIEW ================= */}
      {selectedRecord && (
        <>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            mb={2.5}
          >
            <Box>
              <Button
                startIcon={<ArrowBackOutlinedIcon />}
                onClick={handleBackToList}
                disabled={busy}
                sx={{ mb: 1, px: 0 }}
              >
                Back to Student List
              </Button>

              <Typography variant="h6" fontWeight={800}>
                {getStudentName(selectedRecord)}
              </Typography>

              <Typography variant="body2" color="text.secondary" mt={0.5}>
                Submitted: {formatDate(selectedRecord.submittedAt)}
              </Typography>
            </Box>

            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
              <Chip size="small" color="warning" label={getStatusLabel(selectedRecord.status)} />

              <Button
                variant="outlined"
                onClick={handlePreview}
                disabled={!activeInstituteId || previewLoading}
              >
                Preview TC Template
              </Button>
            </Stack>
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

                    <DetailItem label="Physical TC No. (Book Serial)" value={student.bookSerial} />

                    <DetailItem label="Reason for Leaving" value={student.reasonForLeaving} />

                    <DetailItem label="Conduct" value={student.conduct} />

                    <DetailItem label="Last Fees Paid" value={student.lastFeesPaid} />

                    <DetailItem
                      label="Last Fees Paid Date"
                      value={formatDate(student.lastFeesPaidDate)}
                    />

                    <DetailItem label="Pending Fees" value={student.pendingFees} />

                    <DetailItem label="Last Examination" value={student.result?.lastExamination} />

                    <DetailItem label="Result Status" value={student.result?.resultStatus} />

                    <DetailItem label="Division" value={student.result?.division} />

                    <DetailItem
                      label="CGPA"
                      value={
                        student.result?.cgpa !== null && student.result?.cgpa !== undefined
                          ? String(student.result.cgpa)
                          : ''
                      }
                    />

                    <DetailItem
                      label="Date of Result"
                      value={formatDate(student.result?.resultDate)}
                    />
                  </Box>

                  {Array.isArray(student.warnings) && student.warnings.length > 0 && (
                    <Alert severity="warning" sx={{ mt: 2 }}>
                      {student.warnings.join(' ')}
                    </Alert>
                  )}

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
                      disabled={busy || detailsLoading || !activeInstituteId}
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
                      disabled={busy || detailsLoading || !activeInstituteId}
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

      {/* ================= TEMPLATE PREVIEW DIALOG ================= */}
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

      {/* ================= SEND BACK DIALOG ================= */}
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
