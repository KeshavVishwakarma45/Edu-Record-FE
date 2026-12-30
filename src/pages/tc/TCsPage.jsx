import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PreviewOutlinedIcon from '@mui/icons-material/PreviewOutlined';

import { tcsApi } from '@/api/tcs';
import { studentsApi } from '@/api/students';
import { PERMISSIONS } from '@/constants/permissions';
import PageHeader from '@/components/PageHeader';
import DataTable from '@/components/DataTable';
import { useAuth } from '@/hooks/useAuth';
import { useList } from '@/hooks/useList';
import { useRequest } from '@/hooks/useRequest';
import { useNotify } from '@/hooks/useNotify';
import { formatDate } from '@/utils/format';

const EMPTY_FORM = {
  studentId: '',
  reasonForLeaving: '',
  conduct: '',
  bookSerial: '',
  lastFeesPaid: '',
  lastFeesPaidDate: '',
  pendingFees: '',
};

const CONDUCT_OPTIONS = ['Excellent', 'Good', 'Average', 'Poor'];
const YES_NO_OPTIONS = ['Yes', 'No'];

const EMPTY_STUDENTS = [];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending_approval', label: 'Pending Approval' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'issued', label: 'Issued' },
  { value: 'cancelled', label: 'Cancelled' },
];

const normalizeStatus = (status) =>
  String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

const statusLabel = (status) => {
  const value = normalizeStatus(status);

  return STATUS_OPTIONS.find((item) => item.value === value)?.label || status || 'Unknown';
};

const statusColor = (status) => {
  switch (normalizeStatus(status)) {
    case 'pending_approval':
    case 'submitted':
      return 'warning';
    case 'approved':
      return 'success';
    case 'rejected':
    case 'cancelled':
      return 'error';
    case 'issued':
      return 'info';
    default:
      return 'default';
  }
};

const getStudentName = (tc) =>
  tc?.studentId?.name || tc?.student?.name || tc?.snapshot?.student?.name || tc?.studentName || '—';

const getScholarNo = (tc) =>
  tc?.studentId?.scholarNo ||
  tc?.student?.scholarNo ||
  tc?.snapshot?.student?.scholarNo ||
  tc?.scholarNo ||
  '—';

// Handles Course data from different possible API response shapes.
const getCourseName = (tc) => {
  const course =
    tc?.studentId?.courseId ||
    tc?.student?.courseId ||
    tc?.course ||
    tc?.snapshot?.course ||
    tc?.snapshot?.student?.courseId;

  if (typeof course === 'string') {
    return course;
  }

  if (course && typeof course === 'object') {
    return course.name || course.courseName || course.shortCode || course.branch || '—';
  }

  return tc?.courseName || tc?.studentId?.courseName || tc?.student?.courseName || '—';
};

// Handles Academic Year from student, academicDetails and snapshot.
const getAcademicYear = (tc) => {
  const student = tc?.studentId || tc?.student || tc?.snapshot?.student || {};

  const academicYear =
    student.academicYear ??
    tc?.academicDetails?.academicYear ??
    tc?.snapshot?.academicDetails?.academicYear ??
    student.batch ??
    tc?.academicYear ??
    tc?.batch;

  return academicYear !== undefined && academicYear !== null && academicYear !== ''
    ? academicYear
    : '—';
};

const getRowInstituteId = (row, fallback) => row?.instituteId?._id || row?.instituteId || fallback;

const normalizeDetails = (result) => {
  const tc = result?.tc || result;

  return {
    ...tc,
    student: result?.student || tc?.student,
    course: result?.course || tc?.course,
    result: result?.result || tc?.result || null,
    resultAvailable: result?.resultAvailable ?? Boolean(result?.result),
    warnings: result?.warnings || [],
    academicDetails: result?.academicDetails || tc?.academicDetails,
    clearanceSummary: result?.clearanceSummary || tc?.clearanceSummary,
  };
};

const columns = [
  {
    field: 'studentName',
    header: 'Student Name',
    render: (row) => getStudentName(row),
  },
  {
    field: 'scholarNo',
    header: 'Scholar No.',
    render: (row) => getScholarNo(row),
  },
  {
    field: 'course',
    header: 'Course',
    render: (row) => getCourseName(row),
  },
  {
    field: 'academicYear',
    header: 'Academic Year',
    render: (row) => getAcademicYear(row),
  },
  {
    field: 'status',
    header: 'Status',
    render: (row) => (
      <Chip size="small" label={statusLabel(row.status)} color={statusColor(row.status)} />
    ),
  },
  {
    field: 'submittedAt',
    header: 'Submitted At',
    render: (row) => formatDate(row.submittedAt),
  },
];

export default function TCsPage() {
  const notify = useNotify();
  const { can, selectedInstitute, isSuperAdmin } = useAuth();

  const canCreate = can(PERMISSIONS.TC_APPLY) && !isSuperAdmin;
  const canEdit = can(PERMISSIONS.TC_DRAFT) && !isSuperAdmin;
  const canSubmit = can(PERMISSIONS.TC_APPLY) && !isSuperAdmin;
  const canApprove = can(PERMISSIONS.TC_APPROVE) && !isSuperAdmin;
  const canIssue = can(PERMISSIONS.TC_ISSUE) && !isSuperAdmin;
  const canRead = can(PERMISSIONS.TC_READ);

  const instituteId = selectedInstitute?.id;

  const handoverPhotoInputRef = useRef(null);
  const receiverSignatureInputRef = useRef(null);

  const list = useList(tcsApi.list, {
    page: 1,
    limit: 10,
    sort: '-createdAt',
  });

  const studentsList = useList(studentsApi.list, {
    page: 1,
    limit: 100,
  });

  const createRequest = useRequest(tcsApi.create);
  const updateRequest = useRequest(tcsApi.update);
  const submitRequest = useRequest(tcsApi.submit);
  const approveRequest = useRequest(tcsApi.approve);
  const rejectRequest = useRequest(tcsApi.reject);
  const cancelRequest = useRequest(tcsApi.cancel);
  const issueRequest = useRequest(tcsApi.issue);
  const reprintRequest = useRequest(tcsApi.reprint);

  const [status, setStatus] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createStep, setCreateStep] = useState(0);
  const [createValidationErrors, setCreateValidationErrors] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const createInProgressRef = useRef(false);

  const [eligibilityResult, setEligibilityResult] = useState({
    key: '',
    data: null,
    tcData: null,
    error: '',
  });

  const [selectedTC, setSelectedTC] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [editReason, setEditReason] = useState('');
  const [editConduct, setEditConduct] = useState('');
  const [editBookSerial, setEditBookSerial] = useState('');
  const [editLastFeesPaid, setEditLastFeesPaid] = useState('');
  const [editLastFeesPaidDate, setEditLastFeesPaidDate] = useState('');
  const [editPendingFees, setEditPendingFees] = useState('');

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');

  const [reprintOpen, setReprintOpen] = useState(false);
  const [reprintReason, setReprintReason] = useState('');

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);

  const [issueOpen, setIssueOpen] = useState(false);
  const [receivedBy, setReceivedBy] = useState('');
  const [handoverPhoto, setHandoverPhoto] = useState(null);
  const [receiverSignature, setReceiverSignature] = useState(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [tcHistory, setTcHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const selectedStatus = normalizeStatus(selectedTC?.status);

  const students = studentsList.rows ?? EMPTY_STUDENTS;

  const selectedStudent = useMemo(
    () => students.find((student) => student._id === form.studentId) || null,
    [students, form.studentId],
  );

  const createStudentInstituteId = getRowInstituteId(selectedStudent, instituteId);
  const eligibilityKey =
    form.studentId && createStudentInstituteId
      ? `${createStudentInstituteId}:${form.studentId}`
      : '';

  useEffect(() => {
    if (!eligibilityKey) return undefined;

    let cancelled = false;

    const checkEligibility = async () => {
      try {
        const [result, tcData] = await Promise.all([
          tcsApi.getEligibility(form.studentId, createStudentInstituteId),
          tcsApi.getTCData(form.studentId, createStudentInstituteId).catch(() => null),
        ]);

        if (!cancelled) {
          setEligibilityResult({
            key: eligibilityKey,
            data: result,
            tcData,
            error: '',
          });

          if (tcData?.application?.leavingReason) {
            setForm((previous) => ({
              ...previous,
              reasonForLeaving: previous.reasonForLeaving || tcData.application.leavingReason,
            }));
          }
        }
      } catch (error) {
        if (!cancelled) {
          setEligibilityResult({
            key: eligibilityKey,
            data: null,
            tcData: null,
            error: error?.message || 'Unable to check student TC eligibility.',
          });
        }
      }
    };

    void checkEligibility();

    return () => {
      cancelled = true;
    };
  }, [eligibilityKey, form.studentId, createStudentInstituteId]);

  const hasCurrentEligibility = Boolean(eligibilityKey) && eligibilityResult.key === eligibilityKey;

  const eligibility = hasCurrentEligibility ? eligibilityResult.data : null;

  const tcData = hasCurrentEligibility ? eligibilityResult.tcData : null;

  const eligibilityError = hasCurrentEligibility ? eligibilityResult.error : '';

  const eligibilityLoading = Boolean(eligibilityKey) && !hasCurrentEligibility;

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const closeCreate = () => {
    setCreateOpen(false);
    setCreateStep(0);
    setCreateValidationErrors([]);
    setForm(EMPTY_FORM);
  };

  const resetIssueForm = () => {
    setReceivedBy('');
    setHandoverPhoto(null);
    setReceiverSignature(null);

    if (handoverPhotoInputRef.current) {
      handoverPhotoInputRef.current.value = '';
    }

    if (receiverSignatureInputRef.current) {
      receiverSignatureInputRef.current.value = '';
    }
  };

  const closeIssue = () => {
    setIssueOpen(false);
    resetIssueForm();
  };

  const handleClosePdf = () => {
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
    }
    setPdfOpen(false);
    setPdfUrl('');
  };

  const closeDetails = () => {
    setSelectedTC(null);
    setRejectOpen(false);
    setCancelOpen(false);
    setReprintOpen(false);
    setPreviewOpen(false);
    setHistoryOpen(false);
    setRejectionReason('');
    setCancellationReason('');
    setReprintReason('');
    setPreviewHtml('');
    setPreviewError('');
    setTcHistory([]);
    setEditReason('');
    setEditConduct('');
    setEditBookSerial('');
    setEditLastFeesPaid('');
    setEditLastFeesPaidDate('');
    setEditPendingFees('');
    closeIssue();
    handleClosePdf();
  };

  const syncEditFields = (details) => {
    setEditReason(details.reasonForLeaving || '');
    setEditConduct(details.conduct || '');
    setEditBookSerial(
      details.bookSerial !== null && details.bookSerial !== undefined
        ? String(details.bookSerial)
        : '',
    );
    setEditLastFeesPaid(details.lastFeesPaid || '');
    setEditLastFeesPaidDate(
      details.lastFeesPaidDate ? String(details.lastFeesPaidDate).slice(0, 10) : '',
    );
    setEditPendingFees(details.pendingFees || '');
  };

  const openDetails = async (row) => {
    const rowInstituteId = getRowInstituteId(row, instituteId);
    setSelectedTC(row);
    syncEditFields(row);
    setDetailsLoading(true);

    try {
      const result = await tcsApi.getById(row._id, rowInstituteId);
      const details = normalizeDetails(result);

      setSelectedTC(details);
      syncEditFields(details);
    } catch (error) {
      notify.error(error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const validateCreateTemplate = () => {
    const errors = [];

    if (!form.studentId) {
      errors.push('Please select a student.');
    }
    if (!createStudentInstituteId || createStudentInstituteId === 'all') {
      errors.push('Please select an institute.');
    }
    if (eligibilityLoading) {
      errors.push('Please wait while student eligibility is being checked.');
    } else if (eligibilityError) {
      errors.push('Unable to verify student eligibility. Please try again.');
    } else if (!eligibility?.eligible) {
      errors.push(
        'Student is not eligible for Transfer Certificate (mandatory clearances pending).',
      );
    }

    if (tcData) {
      if (!tcData.student?.name) errors.push('Student name is missing in student profile.');
      if (!tcData.student?.fatherName) errors.push("Father's name is missing in student profile.");
      if (!tcData.course?.name) errors.push('Course information is missing in student profile.');
    }

    if (form.bookSerial.trim()) {
      const parsedSerial = Number(form.bookSerial);
      if (!Number.isInteger(parsedSerial) || parsedSerial < 1) {
        errors.push('Physical TC number (Book Serial) must be a positive whole number.');
      }
    }

    if (!form.reasonForLeaving.trim()) {
      errors.push('Reason for leaving is required.');
    }
    if (!form.conduct.trim()) {
      errors.push('Please select Conduct.');
    }
    if (!form.lastFeesPaid) {
      errors.push('Please select Last Fees Paid (Yes/No).');
    }
    if (form.lastFeesPaid === 'Yes' && !form.lastFeesPaidDate) {
      errors.push('Last Fees Paid Date is required when Last Fees Paid is Yes.');
    }
    if (!form.pendingFees) {
      errors.push('Please select Pending Fees (Yes/No).');
    }

    return errors;
  };

  const handlePreviewBeforeCreate = () => {
    const errors = validateCreateTemplate();
    setCreateValidationErrors(errors);
    if (errors.length > 0) {
      notify.error(errors[0]);
      return;
    }
    setCreateStep(1);
  };

  const handleCreate = async () => {
    if (createInProgressRef.current) return;

    const errors = validateCreateTemplate();
    setCreateValidationErrors(errors);
    if (errors.length > 0) {
      setCreateStep(0);
      notify.error(errors[0]);
      return;
    }

    const parsedSerial = form.bookSerial ? Number(form.bookSerial) : null;

    createInProgressRef.current = true;
    try {
      const created = await createRequest.run(
        {
          studentId: form.studentId,
          reasonForLeaving: form.reasonForLeaving.trim(),
          conduct: form.conduct.trim(),
          bookSerial: parsedSerial,
          lastFeesPaid: form.lastFeesPaid,
          lastFeesPaidDate: form.lastFeesPaidDate || null,
          pendingFees: form.pendingFees,
        },
        createStudentInstituteId,
      );

      notify.success('TC draft created successfully.');
      closeCreate();
      list.reload();
      if (created?._id) {
        void openDetails(created);
      }
    } catch (error) {
      notify.error(error);
    } finally {
      createInProgressRef.current = false;
    }
  };

  const selectedInstituteId = getRowInstituteId(selectedTC, instituteId);

  const handleSaveDraft = async () => {
    if (!selectedTC || !canEdit) return;

    const payload = {
      reasonForLeaving: editReason.trim(),
      conduct: editConduct.trim(),
      lastFeesPaid: editLastFeesPaid,
      lastFeesPaidDate: editLastFeesPaidDate || null,
      pendingFees: editPendingFees,
    };

    const isRejected = selectedStatus === 'rejected';
    if (!isRejected && editBookSerial.trim()) {
      const parsedSerial = Number(editBookSerial);
      if (!Number.isInteger(parsedSerial) || parsedSerial < 1) {
        notify.error('Physical TC number must be a positive whole number.');
        return;
      }
      payload.bookSerial = parsedSerial;
    }

    try {
      const updated = await updateRequest.run(selectedTC._id, payload, selectedInstituteId);

      if (updated) {
        const result = await tcsApi.getById(selectedTC._id, selectedInstituteId);
        const details = normalizeDetails(result);
        setSelectedTC(details);
        syncEditFields(details);
      }

      notify.success('TC details updated successfully.');
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleSubmit = async () => {
    if (!selectedTC || !canSubmit) return;

    const hasNoSerial = selectedTC.bookSerial === null || selectedTC.bookSerial === undefined;
    const parsedSerial = hasNoSerial && editBookSerial.trim() ? Number(editBookSerial) : null;
    if (
      hasNoSerial &&
      editBookSerial.trim() &&
      (!Number.isInteger(parsedSerial) || parsedSerial < 1)
    ) {
      notify.error('Physical TC number must be a positive whole number.');
      return;
    }

    try {
      await submitRequest.run(
        selectedTC._id,
        parsedSerial ? { bookSerial: parsedSerial } : {},
        selectedInstituteId,
      );

      notify.success(
        selectedStatus === 'rejected'
          ? 'TC corrected and resubmitted for approval.'
          : 'TC submitted for approval.',
      );
      closeDetails();
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleApprove = async () => {
    if (!selectedTC || !canApprove) return;

    try {
      const result = await approveRequest.run(selectedTC._id, selectedInstituteId);

      const approvedTC = result?.tc || result;

      notify.success(
        `TC approved successfully. Reference: ${
          approvedTC?.refNo || 'Generated'
        }, Serial: ${approvedTC?.bookSerial || 'Generated'}`,
      );

      closeDetails();
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleReject = async () => {
    if (!selectedTC || !canApprove) return;

    if (rejectionReason.trim().length < 3) {
      notify.error('Please enter a valid rejection reason.');
      return;
    }

    if (rejectionReason.length > 500) {
      notify.error('Rejection reason cannot exceed 500 characters.');
      return;
    }

    try {
      await rejectRequest.run(selectedTC._id, rejectionReason.trim(), selectedInstituteId);

      notify.success('TC rejected and returned to TC Clerk for correction.');
      closeDetails();
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleCancelTC = async () => {
    if (!selectedTC || !canApprove) return;

    const trimmed = cancellationReason.trim();
    if (trimmed.length < 3) {
      notify.error('Please enter a valid cancellation reason.');
      return;
    }

    try {
      await cancelRequest.run(selectedTC._id, trimmed, selectedInstituteId);
      notify.success('TC cancelled successfully.');
      closeDetails();
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleIssue = async () => {
    if (!selectedTC || !canIssue) return;

    if (!receivedBy.trim() || !handoverPhoto || !receiverSignature) {
      notify.error('Received By, handover photo and receiver signature are required.');
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    const maxSize = 2 * 1024 * 1024;

    for (const file of [handoverPhoto, receiverSignature]) {
      if (!allowedTypes.includes(file.type)) {
        notify.error('Only JPG, PNG and WEBP images are allowed.');
        return;
      }

      if (file.size > maxSize) {
        notify.error('Each image must be 2 MB or smaller.');
        return;
      }
    }

    try {
      await issueRequest.run(
        selectedTC._id,
        {
          receivedBy: receivedBy.trim(),
          handoverPhoto,
          receiverSignature,
        },
        selectedInstituteId,
      );

      notify.success('TC issued successfully.');
      closeDetails();
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const handleHistory = async () => {
    if (!selectedTC) return;

    try {
      setHistoryLoading(true);

      const result = await tcsApi.history(selectedTC._id, selectedInstituteId);

      const history = Array.isArray(result)
        ? result
        : result?.history || result?.rows || result?.activities || [];

      setTcHistory(history);
      setHistoryOpen(true);
    } catch (error) {
      notify.error(error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handlePreview = async () => {
    if (!selectedTC || !canRead) return;

    setPreviewOpen(true);
    setPreviewHtml('');
    setPreviewError('');
    setPreviewLoading(true);

    try {
      const html = await tcsApi.getPreview(selectedTC._id, selectedInstituteId);
      if (typeof html !== 'string' || !html.trim()) {
        throw new Error('The template preview response is empty.');
      }
      setPreviewHtml(html);
    } catch (error) {
      setPreviewError(error?.message || 'Unable to load TC template preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePdf = async () => {
    if (!selectedTC || !canRead) return;

    try {
      setPdfLoading(true);

      const blob = await tcsApi.getPdf(selectedTC._id, selectedInstituteId);

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error('Invalid or empty PDF received from server.');
      }

      const url = URL.createObjectURL(blob);

      setPdfUrl(url);
      setPdfOpen(true);
      const updated = await tcsApi.getById(selectedTC._id, selectedInstituteId);
      setSelectedTC(normalizeDetails(updated));
    } catch (error) {
      notify.error(error);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleReprint = async () => {
    if (!selectedTC || !canIssue) return;

    const trimmed = reprintReason.trim();
    if (trimmed.length < 3) {
      notify.error('Please enter a mandatory reprint reason (at least 3 characters).');
      return;
    }

    try {
      const blob = await reprintRequest.run(selectedTC._id, trimmed, selectedInstituteId);

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error('Invalid or empty reprint PDF received from server.');
      }

      const url = URL.createObjectURL(blob);
      setReprintOpen(false);
      setReprintReason('');
      setPdfUrl(url);
      setPdfOpen(true);
      notify.success('Audited reprint generated and recorded.');
      const updated = await tcsApi.getById(selectedTC._id, selectedInstituteId);
      setSelectedTC(normalizeDetails(updated));
      list.reload();
    } catch (error) {
      notify.error(error);
    }
  };

  const rowActions = canRead
    ? [
        {
          label: 'View',
          icon: VisibilityOutlinedIcon,
          onClick: openDetails,
        },
      ]
    : [];

  const busy =
    createRequest.loading ||
    updateRequest.loading ||
    submitRequest.loading ||
    approveRequest.loading ||
    rejectRequest.loading ||
    cancelRequest.loading ||
    reprintRequest.loading ||
    issueRequest.loading;

  return (
    <>
      <PageHeader
        title="Transfer Certificates"
        subtitle={
          selectedInstitute
            ? `Transfer Certificates for ${selectedInstitute.name}`
            : 'Manage TC drafts, approvals and student handovers'
        }
        actions={
          canCreate && (
            <Button
              variant="contained"
              startIcon={<AddOutlinedIcon />}
              onClick={() => setCreateOpen(true)}
            >
              Create TC
            </Button>
          )
        }
      />

      <Box sx={{ mb: 2, maxWidth: { xs: '100%', sm: 260 } }}>
        <TextField
          select
          fullWidth
          size="small"
          label="Filter by status"
          value={status}
          onChange={(event) => {
            const value = event.target.value;

            setStatus(value);

            list.setParams({
              status: value || undefined,
              page: 1,
            });
          }}
        >
          {STATUS_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <DataTable
        columns={columns}
        rows={list.rows}
        total={list.total}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        params={list.params}
        onParamsChange={list.setParams}
        rowActions={rowActions}
        searchPlaceholder="Search student, reference number or TC ID"
        emptyText="No transfer certificates found"
      />

      {/* CREATE TC */}
      <Dialog
        open={createOpen}
        onClose={closeCreate}
        fullWidth
        maxWidth={createStep === 1 ? 'md' : 'sm'}
      >
        <DialogTitle>
          {createStep === 0
            ? 'Create Transfer Certificate (Step 1 of 2: Details & Validation)'
            : 'Create Transfer Certificate (Step 2 of 2: Review Template & Confirm)'}
        </DialogTitle>

        <DialogContent dividers>
          {createStep === 0 ? (
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              {createValidationErrors.length > 0 && (
                <Alert severity="error">
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    Please fix the following before previewing/creating the TC draft:
                  </Typography>
                  <Box component="ul" sx={{ m: 0, pl: 2 }}>
                    {createValidationErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </Box>
                </Alert>
              )}

              <Autocomplete
                options={students}
                loading={studentsList.loading}
                value={selectedStudent}
                getOptionLabel={(student) =>
                  `${student.name || ''} (${student.scholarNo || 'No Scholar No.'})`
                }
                isOptionEqualToValue={(option, value) => option._id === value._id}
                onChange={(_, student) => {
                  updateForm('studentId', student?._id || '');
                  setCreateValidationErrors([]);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Student"
                    required
                    placeholder="Search student name or scholar number"
                  />
                )}
              />

              {selectedStudent && (
                <Alert severity="info">
                  Selected: {selectedStudent.name} · Scholar No.: {selectedStudent.scholarNo || '—'}
                </Alert>
              )}

              {eligibilityLoading && (
                <Alert severity="info">Checking student clearance eligibility...</Alert>
              )}

              {eligibilityError && <Alert severity="error">{eligibilityError}</Alert>}

              {eligibility && !eligibilityLoading && (
                <Alert severity={eligibility.eligible ? 'success' : 'warning'}>
                  {eligibility.eligible
                    ? 'Student is eligible for a Transfer Certificate.'
                    : eligibility.eligibilityStatus === 'no_clearance_application'
                      ? 'No clearance application found for this student. TC cannot be created yet.'
                      : 'Student has pending mandatory clearances.'}

                  {!eligibility.eligible && eligibility.pending?.length > 0 && (
                    <Box component="ul" sx={{ mt: 1, mb: 0, pl: 2 }}>
                      {[
                        ...new Map(
                          eligibility.pending.map((item) => [
                            (item.departmentName || 'Department').trim().toLowerCase(),
                            item,
                          ]),
                        ).values(),
                      ].map((item) => (
                        <li key={item.departmentName}>
                          {item.departmentName || 'Department'} — {item.status || 'Pending'}
                        </li>
                      ))}
                    </Box>
                  )}
                </Alert>
              )}

              {tcData && !eligibilityLoading && (
                <>
                  {Array.isArray(tcData.warnings) && tcData.warnings.length > 0 && (
                    <Alert severity="warning">
                      {tcData.warnings.map((warning) => (
                        <Typography key={warning} variant="body2">
                          {warning}
                        </Typography>
                      ))}
                    </Alert>
                  )}

                  <Box
                    sx={{ p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
                  >
                    <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                      Auto-Fetched Student &amp; Academic Summary
                    </Typography>
                    <Typography variant="body2">
                      Father: {tcData.student?.fatherName || '—'} · Mother:{' '}
                      {tcData.student?.motherName || '—'}
                    </Typography>
                    <Typography variant="body2">
                      Enrollment: {tcData.student?.enrollmentNo || '—'} · Course:{' '}
                      {tcData.course?.name || '—'}
                    </Typography>
                    <Typography variant="body2">
                      DOB: {formatDate(tcData.student?.dob)} · Category:{' '}
                      {tcData.student?.category || '—'}
                    </Typography>
                    {tcData.result ? (
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        Last Exam: {tcData.result.lastExamination || '—'} · Status:{' '}
                        {tcData.result.resultStatus || '—'} · Division:{' '}
                        {tcData.result.division || '—'}
                        {tcData.result.cgpa !== null && tcData.result.cgpa !== undefined
                          ? ` · CGPA: ${tcData.result.cgpa}`
                          : ''}{' '}
                        · Date: {formatDate(tcData.result.resultDate)}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="warning.main" sx={{ mt: 0.5 }}>
                        Result: Not available / unverified in Results module
                      </Typography>
                    )}
                  </Box>
                </>
              )}

              <TextField
                label="Physical TC Number (Book Serial)"
                type="number"
                value={form.bookSerial}
                onChange={(event) => updateForm('bookSerial', event.target.value)}
                slotProps={{ htmlInput: { min: 1, step: 1 } }}
                helperText="Enter the next available TC number from the physical TC register"
                fullWidth
              />

              <TextField
                label="Reason for Leaving"
                required
                value={form.reasonForLeaving}
                onChange={(event) => updateForm('reasonForLeaving', event.target.value)}
                multiline
                minRows={2}
                fullWidth
              />

              <TextField
                select
                required
                label="Conduct"
                value={form.conduct}
                onChange={(event) => updateForm('conduct', event.target.value)}
                fullWidth
              >
                <MenuItem value="">Select Conduct</MenuItem>
                {CONDUCT_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  required
                  label="Last Fees Paid (Rs.)"
                  value={form.lastFeesPaid}
                  onChange={(event) => updateForm('lastFeesPaid', event.target.value)}
                  fullWidth
                >
                  <MenuItem value="">Select</MenuItem>
                  {YES_NO_OPTIONS.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  label="Last Fees Paid Date"
                  type="date"
                  required={form.lastFeesPaid === 'Yes'}
                  value={form.lastFeesPaidDate}
                  onChange={(event) => updateForm('lastFeesPaidDate', event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                />

                <TextField
                  select
                  required
                  label="Pending Fees (Rs.)"
                  value={form.pendingFees}
                  onChange={(event) => updateForm('pendingFees', event.target.value)}
                  fullWidth
                >
                  <MenuItem value="">Select</MenuItem>
                  {YES_NO_OPTIONS.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={2}>
              <Alert severity="info">
                No TC draft has been created yet. Review the complete certificate preview below and
                click <strong>Confirm &amp; Create Draft</strong> to save.
              </Alert>

              {Array.isArray(tcData?.warnings) && tcData.warnings.length > 0 && (
                <Alert severity="warning">
                  {tcData.warnings.map((warning) => (
                    <Typography key={warning} variant="body2">
                      {warning}
                    </Typography>
                  ))}
                </Alert>
              )}

              <Box
                sx={{
                  p: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1.5,
                  bgcolor: '#fffdf9',
                }}
              >
                <Typography variant="subtitle1" fontWeight={700} align="center" gutterBottom>
                  COLLEGE LEAVING CERTIFICATE (PREVIEW)
                </Typography>
                <Divider sx={{ mb: 1.5 }} />
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 1,
                  }}
                >
                  <Typography variant="body2">
                    <strong>Student Name:</strong>{' '}
                    {tcData?.student?.name || selectedStudent?.name || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Father&apos;s Name:</strong> {tcData?.student?.fatherName || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Mother&apos;s Name:</strong> {tcData?.student?.motherName || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Scholar No.:</strong> {tcData?.student?.scholarNo || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Enrollment No.:</strong> {tcData?.student?.enrollmentNo || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Date of Birth:</strong> {formatDate(tcData?.student?.dob)}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Category:</strong> {tcData?.student?.category || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Course:</strong> {tcData?.course?.name || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Address:</strong> {tcData?.student?.address || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Mobile No.:</strong> {tcData?.student?.mobile || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Last Examination:</strong> {tcData?.result?.lastExamination || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Result Status:</strong> {tcData?.result?.resultStatus || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Division / CGPA:</strong> {tcData?.result?.division || '—'}
                    {tcData?.result?.cgpa !== null && tcData?.result?.cgpa !== undefined
                      ? ` (${tcData.result.cgpa})`
                      : ''}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Date of Result:</strong> {formatDate(tcData?.result?.resultDate)}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Leaving Year:</strong> {tcData?.application?.leavingYear || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Physical TC No.:</strong> {form.bookSerial || 'Assigned at approval'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Reason for Leaving:</strong> {form.reasonForLeaving || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Conduct (Character Certificate):</strong> {form.conduct || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Last Fees Paid (Rs.):</strong> {form.lastFeesPaid || '—'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Last Fees Paid Date:</strong> {formatDate(form.lastFeesPaidDate)}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Pending Fees (Rs.):</strong> {form.pendingFees || '—'}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={closeCreate} disabled={createRequest.loading}>
            Cancel
          </Button>

          {createStep === 0 ? (
            <Button
              variant="contained"
              startIcon={<PreviewOutlinedIcon />}
              onClick={handlePreviewBeforeCreate}
              disabled={!form.studentId || !eligibility?.eligible || eligibilityLoading}
            >
              Preview Template
            </Button>
          ) : (
            <>
              <Button
                variant="outlined"
                onClick={() => setCreateStep(0)}
                disabled={createRequest.loading}
              >
                Back to Edit
              </Button>
              <Button
                variant="contained"
                color="success"
                onClick={handleCreate}
                disabled={createRequest.loading}
              >
                {createRequest.loading ? 'Creating...' : 'Confirm & Create Draft'}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* TC DETAILS */}
      <Dialog open={Boolean(selectedTC)} onClose={closeDetails} fullWidth maxWidth="md">
        <DialogTitle>Transfer Certificate Details</DialogTitle>

        <DialogContent dividers>
          {detailsLoading ? (
            <Typography color="text.secondary">Loading TC details...</Typography>
          ) : (
            selectedTC && (
              <Stack spacing={2}>
                {Array.isArray(selectedTC.warnings) && selectedTC.warnings.length > 0 && (
                  <Alert severity="warning">
                    {selectedTC.warnings.map((warning) => (
                      <Typography key={warning} variant="body2">
                        {warning}
                      </Typography>
                    ))}
                  </Alert>
                )}

                <Typography variant="h6">Student Information</Typography>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 1,
                  }}
                >
                  <Typography>Student Name: {getStudentName(selectedTC)}</Typography>
                  <Typography>
                    Father&apos;s Name: {selectedTC.student?.fatherName || '—'}
                  </Typography>
                  <Typography>
                    Mother&apos;s Name: {selectedTC.student?.motherName || '—'}
                  </Typography>
                  <Typography>Scholar Number: {getScholarNo(selectedTC)}</Typography>
                  <Typography>
                    Enrollment Number: {selectedTC.student?.enrollmentNo || '—'}
                  </Typography>
                  <Typography>Date of Birth: {formatDate(selectedTC.student?.dob)}</Typography>
                  <Typography>Category: {selectedTC.student?.category || '—'}</Typography>
                  <Typography>Mobile: {selectedTC.student?.mobile || '—'}</Typography>
                  <Typography>Address: {selectedTC.student?.address || '—'}</Typography>
                  <Typography>Course: {getCourseName(selectedTC)}</Typography>
                  <Typography>Academic Year: {getAcademicYear(selectedTC)}</Typography>
                  <Typography>
                    Admission Date: {formatDate(selectedTC.student?.admissionDate)}
                  </Typography>
                </Box>

                <Divider />

                <Typography variant="h6">Academic / Result Details</Typography>

                {selectedTC.result ? (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                      gap: 1,
                    }}
                  >
                    <Typography>
                      Last Examination: {selectedTC.result.lastExamination || '—'}
                    </Typography>
                    <Typography>Result Status: {selectedTC.result.resultStatus || '—'}</Typography>
                    <Typography>Division: {selectedTC.result.division || '—'}</Typography>
                    <Typography>
                      CGPA:{' '}
                      {selectedTC.result.cgpa !== null && selectedTC.result.cgpa !== undefined
                        ? String(selectedTC.result.cgpa)
                        : '—'}
                    </Typography>
                    <Typography>
                      Date of Result: {formatDate(selectedTC.result.resultDate)}
                    </Typography>
                  </Box>
                ) : (
                  <Alert severity="warning">
                    No verified examination result record found in the Results module.
                  </Alert>
                )}

                <Divider />

                <Typography variant="h6">TC &amp; Fees Information</Typography>

                {(selectedStatus === 'draft' || selectedStatus === 'rejected') && canEdit ? (
                  <>
                    <TextField
                      label="Physical TC Number (Book Serial)"
                      type="number"
                      value={editBookSerial}
                      onChange={(event) => setEditBookSerial(event.target.value)}
                      disabled={
                        selectedStatus === 'rejected' &&
                        selectedTC.bookSerial !== null &&
                        selectedTC.bookSerial !== undefined
                      }
                      helperText={
                        selectedStatus === 'rejected' &&
                        selectedTC.bookSerial !== null &&
                        selectedTC.bookSerial !== undefined
                          ? 'Reserved physical TC number is retained after rejection and cannot be changed.'
                          : 'Enter the next available TC number from the physical TC register'
                      }
                      slotProps={{ htmlInput: { min: 1, step: 1 } }}
                      fullWidth
                    />

                    <TextField
                      label="Reason for Leaving"
                      value={editReason}
                      onChange={(event) => setEditReason(event.target.value)}
                      fullWidth
                      multiline
                      minRows={2}
                    />

                    <TextField
                      select
                      label="Conduct"
                      value={editConduct}
                      onChange={(event) => setEditConduct(event.target.value)}
                      fullWidth
                    >
                      <MenuItem value="">Select Conduct</MenuItem>
                      {CONDUCT_OPTIONS.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </TextField>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField
                        select
                        label="Last Fees Paid (Rs.)"
                        value={editLastFeesPaid}
                        onChange={(event) => setEditLastFeesPaid(event.target.value)}
                        fullWidth
                      >
                        <MenuItem value="">Select</MenuItem>
                        {YES_NO_OPTIONS.map((option) => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </TextField>

                      <TextField
                        label="Last Fees Paid Date"
                        type="date"
                        value={editLastFeesPaidDate}
                        onChange={(event) => setEditLastFeesPaidDate(event.target.value)}
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                      />

                      <TextField
                        select
                        label="Pending Fees (Rs.)"
                        value={editPendingFees}
                        onChange={(event) => setEditPendingFees(event.target.value)}
                        fullWidth
                      >
                        <MenuItem value="">Select</MenuItem>
                        {YES_NO_OPTIONS.map((option) => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Stack>
                  </>
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                      gap: 1,
                    }}
                  >
                    <Typography>
                      Reason for Leaving: {selectedTC.reasonForLeaving || '—'}
                    </Typography>
                    <Typography>Conduct: {selectedTC.conduct || '—'}</Typography>
                    <Typography>Last Fees Paid (Rs.): {selectedTC.lastFeesPaid || '—'}</Typography>
                    <Typography>
                      Last Fees Paid Date: {formatDate(selectedTC.lastFeesPaidDate)}
                    </Typography>
                    <Typography>Pending Fees (Rs.): {selectedTC.pendingFees || '—'}</Typography>
                  </Box>
                )}

                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography>Status:</Typography>

                  <Chip
                    size="small"
                    label={statusLabel(selectedTC.status)}
                    color={statusColor(selectedTC.status)}
                  />
                </Stack>

                {selectedTC.refNo && <Typography>Reference No.: {selectedTC.refNo}</Typography>}

                {selectedTC.bookSerial && (
                  <Typography>Physical TC / Book Serial: {selectedTC.bookSerial}</Typography>
                )}

                {selectedTC.rejectionReason && (
                  <Alert severity="error">Rejection Reason: {selectedTC.rejectionReason}</Alert>
                )}

                {selectedTC.cancellationReason && (
                  <Alert severity="error">
                    Cancellation Reason: {selectedTC.cancellationReason}
                    {selectedTC.cancelledAt ? ` (${formatDate(selectedTC.cancelledAt)})` : ''}
                  </Alert>
                )}

                {selectedTC.receivedBy && (
                  <Typography>Received By: {selectedTC.receivedBy}</Typography>
                )}

                {selectedTC.issuedAt && (
                  <Typography>Issued At: {formatDate(selectedTC.issuedAt)}</Typography>
                )}

                {Array.isArray(selectedTC.printVersions) && selectedTC.printVersions.length > 0 && (
                  <>
                    <Divider />
                    <Typography variant="subtitle1" fontWeight={700}>
                      Print &amp; Reprint Version History ({selectedTC.printVersions.length})
                    </Typography>
                    <Stack spacing={0.5}>
                      {selectedTC.printVersions.map((pv) => (
                        <Typography key={pv.version} variant="body2" color="text.secondary">
                          v{pv.version} ({pv.type}) · {formatDate(pv.printedAt)}
                          {pv.reason ? ` · Reason: ${pv.reason}` : ''}
                        </Typography>
                      ))}
                    </Stack>
                  </>
                )}

                {selectedTC.clearanceSummary && (
                  <>
                    <Divider />

                    <Typography variant="h6">Clearance Summary</Typography>

                    <Alert severity="info">
                      {typeof selectedTC.clearanceSummary === 'string'
                        ? selectedTC.clearanceSummary
                        : selectedTC.clearanceSummary.message ||
                          (selectedTC.clearanceSummary.eligible === true
                            ? 'Clearance requirements completed.'
                            : selectedTC.clearanceSummary.eligible === false
                              ? 'Some clearance requirements are pending.'
                              : 'Clearance information is available.')}
                    </Alert>
                  </>
                )}
              </Stack>
            )
          )}
        </DialogContent>

        <DialogActions sx={{ flexWrap: 'wrap', gap: 1, p: 2 }}>
          <Button onClick={handleHistory} disabled={historyLoading || busy || detailsLoading}>
            {historyLoading ? 'Loading History...' : 'View History'}
          </Button>

          {canRead && selectedStatus !== 'cancelled' && (
            <Button
              variant="outlined"
              startIcon={<PreviewOutlinedIcon />}
              onClick={handlePreview}
              disabled={busy || detailsLoading || previewLoading}
            >
              Preview Template
            </Button>
          )}

          {(selectedStatus === 'draft' || selectedStatus === 'rejected') && canEdit && (
            <Button onClick={handleSaveDraft} disabled={busy || detailsLoading}>
              Save Changes
            </Button>
          )}

          {(selectedStatus === 'draft' || selectedStatus === 'rejected') && canSubmit && (
            <Button variant="contained" onClick={handleSubmit} disabled={busy || detailsLoading}>
              {selectedStatus === 'rejected' ? 'Resubmit for Approval' : 'Submit for Approval'}
            </Button>
          )}

          {canApprove &&
            (selectedStatus === 'pending_approval' || selectedStatus === 'submitted') && (
              <>
                <Button
                  color="error"
                  variant="outlined"
                  onClick={() => setRejectOpen(true)}
                  disabled={busy}
                >
                  Reject
                </Button>

                <Button color="success" variant="contained" onClick={handleApprove} disabled={busy}>
                  Approve
                </Button>
              </>
            )}

          {canIssue &&
            (selectedStatus === 'approved' || selectedStatus === 'issued') &&
            !selectedTC?.pdfPrintedAt && (
              <Button
                variant="contained"
                startIcon={<PictureAsPdfOutlinedIcon />}
                onClick={handlePdf}
                disabled={pdfLoading}
              >
                {pdfLoading ? 'Generating PDF...' : 'Generate Official PDF'}
              </Button>
            )}

          {canIssue &&
            (selectedStatus === 'approved' || selectedStatus === 'issued') &&
            selectedTC?.pdfPrintedAt && (
              <Button
                variant="outlined"
                color="warning"
                startIcon={<PrintOutlinedIcon />}
                onClick={() => setReprintOpen(true)}
                disabled={busy}
              >
                Audited Reprint
              </Button>
            )}

          {selectedStatus === 'approved' && canIssue && (
            <Button
              variant="contained"
              color="success"
              onClick={() => setIssueOpen(true)}
              disabled={busy}
            >
              Issue TC
            </Button>
          )}

          {canApprove && (selectedStatus === 'approved' || selectedStatus === 'issued') && (
            <Button
              color="error"
              variant="outlined"
              startIcon={<CancelOutlinedIcon />}
              onClick={() => setCancelOpen(true)}
              disabled={busy}
            >
              Cancel TC
            </Button>
          )}

          <Button onClick={closeDetails}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* CANCEL TC */}
      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Cancel Transfer Certificate</DialogTitle>

        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Are you sure you want to cancel this Transfer Certificate? Please provide a mandatory
            cancellation reason. The TC record and audit history will be preserved.
          </DialogContentText>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Cancellation Reason"
            value={cancellationReason}
            onChange={(event) => setCancellationReason(event.target.value)}
            slotProps={{
              htmlInput: { maxLength: 500 },
            }}
            required
            helperText={`${cancellationReason.length}/500 characters`}
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setCancelOpen(false)} disabled={busy}>
            Keep TC
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleCancelTC}
            disabled={
              cancellationReason.trim().length < 3 ||
              cancellationReason.length > 500 ||
              busy ||
              !canApprove
            }
          >
            {cancelRequest.loading ? 'Cancelling...' : 'Confirm Cancel TC'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* AUDITED REPRINT */}
      <Dialog open={reprintOpen} onClose={() => setReprintOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Audited TC Reprint</DialogTitle>

        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Reprinting an already issued TC creates a new audited version without overwriting the
            previous version. Please enter the mandatory reprint reason.
          </DialogContentText>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Reprint Reason"
            value={reprintReason}
            onChange={(event) => setReprintReason(event.target.value)}
            slotProps={{
              htmlInput: { maxLength: 500 },
            }}
            required
            helperText={`${reprintReason.length}/500 characters`}
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setReprintOpen(false)} disabled={busy}>
            Cancel
          </Button>

          <Button
            color="warning"
            variant="contained"
            onClick={handleReprint}
            disabled={
              reprintReason.trim().length < 3 || reprintReason.length > 500 || busy || !canIssue
            }
          >
            {reprintRequest.loading ? 'Reprinting...' : 'Confirm Reprint'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* TEMPLATE PREVIEW */}
      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="xl">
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
                height: { xs: '65vh', md: '78vh' },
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
                sandbox="allow-same-origin allow-modals"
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

        <DialogActions>
          <Button onClick={() => setPreviewOpen(false)}>Close Preview</Button>
        </DialogActions>
      </Dialog>

      {/* REJECT */}
      <Dialog open={rejectOpen} onClose={() => setRejectOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Reject Transfer Certificate</DialogTitle>

        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Please provide a mandatory reason for rejecting this TC.
          </DialogContentText>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Rejection Reason"
            value={rejectionReason}
            onChange={(event) => setRejectionReason(event.target.value)}
            slotProps={{
              htmlInput: { maxLength: 500 },
            }}
            required
            helperText={`${rejectionReason.length}/500 characters`}
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setRejectOpen(false)}>Cancel</Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleReject}
            disabled={
              rejectionReason.trim().length < 3 ||
              rejectionReason.length > 500 ||
              busy ||
              !canApprove
            }
          >
            {rejectRequest.loading ? 'Rejecting...' : 'Confirm Reject'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* BACKEND PDF */}
      <Dialog open={pdfOpen} onClose={handleClosePdf} fullWidth maxWidth="lg">
        <DialogTitle>Transfer Certificate PDF</DialogTitle>

        <DialogContent dividers sx={{ height: '75vh', p: 0 }}>
          {pdfUrl ? (
            <Box
              component="iframe"
              src={pdfUrl}
              title="Transfer Certificate PDF"
              sx={{
                width: '100%',
                height: '100%',
                border: 0,
              }}
            />
          ) : (
            <Typography sx={{ p: 3 }}>PDF preview unavailable.</Typography>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClosePdf}>Close</Button>

          {pdfUrl && (
            <>
              <Button
                component="a"
                href={pdfUrl}
                download={`TC-${selectedTC?.refNo || selectedTC?._id || 'certificate'}.pdf`}
                startIcon={<DownloadOutlinedIcon />}
                variant="outlined"
              >
                Download PDF
              </Button>
              <Button
                variant="contained"
                onClick={() => window.open(pdfUrl, '_blank', 'noopener,noreferrer')}
              >
                Open / Print PDF
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* ISSUE TC */}
      <Dialog open={issueOpen} onClose={closeIssue} maxWidth="sm" fullWidth>
        <DialogTitle>Issue Transfer Certificate</DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="Received By"
              value={receivedBy}
              onChange={(event) => setReceivedBy(event.target.value)}
              slotProps={{
                htmlInput: { maxLength: 100 },
              }}
              required
            />

            <Button component="label" variant="outlined">
              Upload Handover Photo
              <input
                ref={handoverPhotoInputRef}
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setHandoverPhoto(event.target.files?.[0] || null)}
              />
            </Button>

            <Typography variant="body2">
              {handoverPhoto?.name || 'No handover photo selected'}
            </Typography>

            <Button component="label" variant="outlined">
              Upload Receiver Signature
              <input
                ref={receiverSignatureInputRef}
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setReceiverSignature(event.target.files?.[0] || null)}
              />
            </Button>

            <Typography variant="body2">
              {receiverSignature?.name || 'No receiver signature selected'}
            </Typography>

            <Alert severity="info">
              Both images must be JPG, PNG or WEBP and must not exceed 2 MB each.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={closeIssue}>Cancel</Button>

          <Button
            variant="contained"
            color="success"
            onClick={handleIssue}
            disabled={
              !receivedBy.trim() || !handoverPhoto || !receiverSignature || !canIssue || busy
            }
          >
            {issueRequest.loading ? 'Issuing...' : 'Confirm Issue'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* HISTORY */}
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>TC History / Audit Trail</DialogTitle>

        <DialogContent dividers>
          {tcHistory.length === 0 ? (
            <Typography color="text.secondary">No history available.</Typography>
          ) : (
            <Stack spacing={2}>
              {tcHistory.map((item, index) => (
                <Box key={item._id || `${item.action}-${index}`}>
                  <Typography fontWeight="bold">{item.action || 'Workflow update'}</Typography>

                  {item.details?.after?.rejectionReason && (
                    <Typography variant="body2">
                      Rejection Reason: {item.details.after.rejectionReason}
                    </Typography>
                  )}

                  {item.details?.after?.refNo && (
                    <Typography variant="body2">
                      Reference No.: {item.details.after.refNo}
                    </Typography>
                  )}

                  {item.details?.after?.bookSerial && (
                    <Typography variant="body2">
                      Book Serial: {item.details.after.bookSerial}
                    </Typography>
                  )}

                  {item.details?.after?.receivedBy && (
                    <Typography variant="body2">
                      Received By: {item.details.after.receivedBy}
                    </Typography>
                  )}

                  {item.performedBy?.name && (
                    <Typography variant="body2">By: {item.performedBy.name}</Typography>
                  )}

                  <Typography variant="caption" color="text.secondary">
                    {formatDate(item.timestamp)}
                  </Typography>

                  <Divider sx={{ mt: 1 }} />
                </Box>
              ))}
            </Stack>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setHistoryOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
